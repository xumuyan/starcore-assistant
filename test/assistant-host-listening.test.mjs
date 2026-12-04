import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createProtocolOutput} from '../test-helpers/protocol-output.mjs';

for(const transition of ['restart','configure'])for(const outcome of ['success','failure']){
 test(`real assistant host ignores stale ${outcome} after ${transition}`,{timeout:5000},async t=>{
  const root=mkdtempSync(join(tmpdir(),'moss-host-listen-'));
  const model=join(root,'synthetic.gguf');writeFileSync(model,'synthetic',{mode:0o600});
  const child=spawn(process.execPath,['--import',fileURLToPath(new URL('../test-helpers/assistant-host-asr-hook.mjs',import.meta.url)),
   fileURLToPath(new URL('../src/assistant-host.mjs',import.meta.url))],{
   env:{HOME:root,TMPDIR:root,PATH:'/usr/bin:/bin',CODEX_WEIXIN_STATE_DIR:join(root,'state')},
   stdio:['pipe','pipe','pipe','ipc'],
  });
  let spawnError,bytes=0,overflow=false,watchdog=false;
  child.on('error',error=>{spawnError=error;});child.stdin.on('error',()=>{});
  const closed=new Promise(resolve=>child.once('close',(code,signal)=>resolve({code,signal})));
  const timer=setTimeout(()=>{watchdog=true;child.kill('SIGKILL');},4000);
  t.after(async()=>{clearTimeout(timer);if(child.exitCode===null&&child.signalCode===null)child.kill('SIGKILL');await closed;rmSync(root,{recursive:true,force:true});});
  const output=createProtocolOutput();
  const count=chunk=>{bytes+=chunk.length;if(bytes>65536){overflow=true;child.kill('SIGKILL');}};
  child.stdout.on('data',chunk=>{count(chunk);if(!overflow)output.append(chunk);});child.stderr.on('data',count);
  const records=()=>output.lines().map(line=>JSON.parse(line));
  async function wait(predicate){
   const deadline=performance.now()+3000;
   while(performance.now()<deadline){
    if(spawnError)throw spawnError;assert.equal(overflow,false);assert.equal(watchdog,false);
    const found=records().find(predicate);if(found)return found;
    assert.equal(child.exitCode,null,'host exited before expected record');
    await new Promise(resolve=>setTimeout(resolve,5));
   }
   assert.fail('host protocol response missing');
  }
  const send=event=>child.stdin.write(JSON.stringify(event)+'\n');
  send({type:'configure',settings:{modelPath:model},keys:{}});
  await wait(e=>e.type==='configured');
  send({type:'listen',enabled:true});await wait(e=>e.type==='fixture-load'&&e.id===1);
  if(transition==='restart'){
   send({type:'listen',enabled:false});await wait(e=>e.type==='capture'&&!e.enabled);
  }else{
   send({type:'configure',settings:{modelPath:model,name:'合成测试'},keys:{}});
   await wait(e=>e.type==='configured'&&e.settings.name==='合成测试');
  }
  send({type:'listen',enabled:true});await wait(e=>e.type==='fixture-load'&&e.id===2);
  const before=records().length;
  child.send({id:1,outcome});await wait(e=>e.type==='fixture-settled'&&e.id===1);
  assert.deepEqual(records().slice(before),[{type:'fixture-settled',id:1}]);
  child.send({id:2,outcome:'success'});await wait(e=>e.type==='fixture-settled'&&e.id===2);
  const all=records();
  assert.deepEqual(all.filter(e=>e.type==='asr'),[{type:'asr',ready:true,backend:'synthetic-2'}]);
  assert.deepEqual(all.filter(e=>e.type==='capture'),[
   ...(transition==='restart'?[{type:'capture',enabled:false}]:[]),{type:'capture',enabled:true},
  ]);
  assert.equal(all.filter(e=>e.type==='error').length,0);
  // All synthetic loads have settled before EOF. This does not test active drain.
  child.stdin.end();assert.deepEqual(await closed,{code:0,signal:null});
  assert.equal(overflow,false);assert.equal(watchdog,false);
 });
}

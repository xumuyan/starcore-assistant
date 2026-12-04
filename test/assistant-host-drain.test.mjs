import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createProtocolOutput} from '../test-helpers/protocol-output.mjs';

for(const mode of ['load','transcribe','dispose-failure'])test(`host EOF waits actual ${mode} settlement before memory close and exit`,{timeout:5000},async t=>{
 const root=mkdtempSync(join(tmpdir(),'moss-host-drain-')),model=join(root,'synthetic.gguf');
 writeFileSync(model,'synthetic',{mode:0o600});
 const child=spawn(process.execPath,['--import',fileURLToPath(new URL('../test-helpers/assistant-host-drain-hook.mjs',import.meta.url)),fileURLToPath(new URL('../src/assistant-host.mjs',import.meta.url))],{
  env:{HOME:root,TMPDIR:root,PATH:'/usr/bin:/bin',CODEX_WEIXIN_STATE_DIR:join(root,'state')},stdio:['pipe','pipe','pipe','ipc'],
 });
 const output=createProtocolOutput();let bytes=0,overflow=false,timedOut=false,spawnError;
 child.on('error',e=>{spawnError=e;});child.stdin.on('error',()=>{});
 const closed=new Promise(resolve=>child.once('close',(code,signal)=>resolve({code,signal})));
 const timer=setTimeout(()=>{timedOut=true;child.kill('SIGKILL');},4000);
 t.after(async()=>{clearTimeout(timer);if(child.exitCode===null&&child.signalCode===null)child.kill('SIGKILL');await closed;rmSync(root,{recursive:true,force:true});});
 const count=chunk=>{bytes+=chunk.length;if(bytes>65536){overflow=true;child.kill('SIGKILL');}};
 child.stdout.on('data',chunk=>{count(chunk);if(!overflow)output.append(chunk);});child.stderr.on('data',count);
 const events=()=>output.lines().map(line=>JSON.parse(line));
 async function wait(predicate){
  const until=performance.now()+3000;
  while(performance.now()<until){
   if(spawnError)throw spawnError;assert.equal(overflow,false);assert.equal(timedOut,false);
   const event=events().find(predicate);if(event)return event;
   assert.equal(child.exitCode,null,'host exited before settlement');
   await new Promise(resolve=>setTimeout(resolve,5));
  }
  assert.fail('host drain response missing');
 }
 const send=e=>child.stdin.write(JSON.stringify(e)+'\n');
 send({type:'configure',settings:{modelPath:model},keys:{}});await wait(e=>e.type==='configured');
 send({type:'listen',enabled:true});await wait(e=>e.type==='fixture-work'&&e.kind==='load');
 let active=1;
 if(mode==='transcribe'){
  child.send({id:1});await wait(e=>e.type==='capture'&&e.enabled);
  send({type:'audio',audio:Buffer.alloc(3200).toString('base64')});
  await wait(e=>e.type==='fixture-work'&&e.kind==='transcribe');active=2;
 }
 const before=events().length;child.stdin.end();await wait(e=>e.type==='fixture-eof-observed');
 assert.equal(events().some(e=>e.type==='fixture-memory-closed'),false);
 assert.equal(events().some(e=>e.type==='fixture-work'&&e.kind==='dispose'),false);
 assert.equal(child.exitCode,null);
 child.send({id:active,value:'沐言，synthetic stale request'});
 const disposal=await wait(e=>e.type==='fixture-work'&&e.kind==='dispose');
 assert.equal(events().some(e=>e.type==='fixture-memory-closed'),false);
 const late=events().slice(before);
 assert.equal(late.some(e=>e.type==='asr'||e.type==='message'||e.type==='speak'||(e.type==='capture'&&e.enabled)),false);
 child.send({id:disposal.id,fail:mode==='dispose-failure'});
 assert.deepEqual(await closed,{code:mode==='dispose-failure'?1:0,signal:null});
 assert.equal(events().filter(e=>e.type==='fixture-memory-closed').length,1);
 assert.equal(events().filter(e=>e.type==='fixture-work'&&e.kind==='dispose').length,1);
 assert.equal(overflow,false);assert.equal(timedOut,false);
});

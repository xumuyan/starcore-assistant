import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createProtocolOutput} from '../test-helpers/protocol-output.mjs';

test('actual host attempts model cleanup and closes storage after published ASR session dispose throws undefined',{timeout:5000},async t=>{
 const root=mkdtempSync(join(tmpdir(),'moss-host-drain-')),model=join(root,'synthetic.gguf');
 writeFileSync(model,'synthetic',{mode:0o600});
 const child=spawn(process.execPath,['--import',fileURLToPath(new URL('../test-helpers/asr-dispose-host-hook.mjs',import.meta.url)),fileURLToPath(new URL('../src/assistant-host.mjs',import.meta.url))],{
  env:{HOME:root,TMPDIR:root,PATH:'/usr/bin:/bin',CODEX_WEIXIN_STATE_DIR:join(root,'state')},stdio:['pipe','pipe','pipe'],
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
 send({type:'listen',enabled:true});await wait(e=>e.type==='capture'&&e.enabled);
 child.stdin.end();assert.deepEqual(await closed,{code:1,signal:null});
 assert.deepEqual(events().filter(e=>e.type.startsWith('fixture-')),[
  {type:'fixture-session-dispose'},{type:'fixture-model-dispose'},{type:'fixture-memory-closed'},
 ]);
 assert.equal(overflow,false);assert.equal(timedOut,false);
});

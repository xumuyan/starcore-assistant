import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createProtocolOutput} from '../test-helpers/protocol-output.mjs';

for(const mode of ['drain-throw','drain-getter','drain-reject','drain-delayed-reject','drain-delayed-resolve','drain-reject-asr','drain-reject-memory'])test(`host retains cancellation and cleanup after work drain ${mode}`,{timeout:5000},async t=>{
 const root=mkdtempSync(join(tmpdir(),'moss-drain-failure-')),model=join(root,'synthetic.gguf');
 writeFileSync(model,'synthetic',{mode:0o600});
 const child=spawn(process.execPath,['--import',fileURLToPath(new URL('../test-helpers/assistant-drain-failure-hook.mjs',import.meta.url)),fileURLToPath(new URL('../src/assistant-host.mjs',import.meta.url))],{
  env:{MOSS_TEST_CANCEL:mode,HOME:root,TMPDIR:root,PATH:'/usr/bin:/bin',CODEX_WEIXIN_STATE_DIR:join(root,'state')},stdio:['pipe','pipe','pipe','ipc'],
 });
 const output=createProtocolOutput(),diagnostic=createProtocolOutput();let bytes=0,overflow=false,timedOut=false,spawnError;
 child.on('error',e=>{spawnError=e;});child.stdin.on('error',()=>{});
 const closed=new Promise(resolve=>child.once('close',(code,signal)=>resolve({code,signal})));
 const timer=setTimeout(()=>{timedOut=true;child.kill('SIGKILL');},4000);
 t.after(async()=>{clearTimeout(timer);if(child.exitCode===null&&child.signalCode===null)child.kill('SIGKILL');await closed;rmSync(root,{recursive:true,force:true});});
 const count=chunk=>{bytes+=chunk.length;if(bytes>65536){overflow=true;child.kill('SIGKILL');}};
 child.stdout.on('data',chunk=>{count(chunk);if(!overflow)output.append(chunk);});child.stderr.on('data',chunk=>{count(chunk);if(!overflow)diagnostic.append(chunk);});
 const events=()=>diagnostic.lines().filter(line=>line.startsWith('{')).map(line=>JSON.parse(line));
 async function wait(predicate){
  const until=performance.now()+3000;
  while(performance.now()<until){
   if(spawnError)throw spawnError;assert.equal(overflow,false);assert.equal(timedOut,false);
   if(predicate())return;
   assert.equal(child.exitCode,null,'host exited before settlement');
   await new Promise(resolve=>setTimeout(resolve,5));
  }
  assert.fail('drain failure response missing');
 }
 const has=type=>events().some(e=>e.type===type),send=e=>child.stdin.write(JSON.stringify(e)+'\n');
 send({type:'configure',settings:{modelPath:model},keys:{}});await wait(()=>output.lines().some(line=>JSON.parse(line).type==='configured'));
 send({type:'listen',enabled:true});await wait(()=>has('fixture-load'));
 child.stdin.end();await wait(()=>has('fixture-retirement-observed'));
 assert.deepEqual(events().filter(e=>e.type==='fixture-cancel-attempt').map(e=>e.kind),['dictation','tasks','assistant']);
 assert.equal(child.exitCode,null);assert.equal(has('fixture-asr-disposed'),false);assert.equal(has('fixture-memory-closed'),false);
 // All cancellation gates are observed immediately, even before work drains.
 child.send({kind:'work'});await wait(()=>has('fixture-work-settled')&&has('fixture-drain-attempt'));
 if(mode.startsWith('drain-delayed'))await wait(()=>has('fixture-drain-waiting'));
 const remaining=['dictation','tasks','assistant'];
 for(const kind of remaining){
  assert.equal(has('fixture-asr-disposed'),false);assert.equal(has('fixture-memory-closed'),false);assert.equal(child.exitCode,null);
  child.send({kind});await wait(()=>events().some(e=>e.type==='fixture-cancel-settled'&&e.kind===kind));
 }
 if(mode.startsWith('drain-delayed')){
  assert.equal(has('fixture-asr-disposed'),false);assert.equal(has('fixture-memory-closed'),false);assert.equal(child.exitCode,null);
  child.send({kind:'drain',fail:mode==='drain-delayed-reject'});
 }
 assert.deepEqual(await closed,{code:mode==='drain-delayed-resolve'?0:1,signal:null});
 const types=events().map(e=>e.type),disposed=types.indexOf('fixture-asr-disposed');
 assert.equal(types.filter(x=>x==='fixture-drain-attempt').length,1);
 if(mode.startsWith('drain-delayed'))assert.ok(disposed>types.indexOf('fixture-drain-settled'));
 assert.ok(disposed>types.lastIndexOf('fixture-cancel-settled'));assert.ok(types.indexOf('fixture-memory-closed')>disposed);
 assert.equal(types.filter(x=>x==='fixture-asr-disposed').length,1);assert.equal(types.filter(x=>x==='fixture-memory-closed').length,1);
 assert.equal(overflow,false);assert.equal(timedOut,false);
});

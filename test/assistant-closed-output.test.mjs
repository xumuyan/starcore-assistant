import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createProtocolOutput} from '../test-helpers/protocol-output.mjs';

for(const terminal of ['close','finish'])for(const fail of [false,true])test(`unexpected stdout ${terminal} retires host with stdin open and waits ASR settlement fail=${fail}`,{timeout:5000},async t=>{
 const root=mkdtempSync(join(tmpdir(),'moss-broken-output-')),model=join(root,'synthetic.gguf');
 writeFileSync(model,'synthetic',{mode:0o600});
 const child=spawn(process.execPath,['--import',fileURLToPath(new URL('../test-helpers/assistant-closed-output-hook.mjs',import.meta.url)),fileURLToPath(new URL('../src/assistant-host.mjs',import.meta.url))],{
  env:{MOSS_TEST_OUTPUT_END:terminal,HOME:root,TMPDIR:root,PATH:'/usr/bin:/bin',CODEX_WEIXIN_STATE_DIR:join(root,'state')},stdio:['pipe','pipe','pipe','ipc'],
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
  assert.fail('broken output response missing');
 }
 const has=type=>events().some(e=>e.type===type),send=e=>child.stdin.write(JSON.stringify(e)+'\n');
 send({type:'configure',settings:{modelPath:model},keys:{}});await wait(()=>output.lines().some(line=>JSON.parse(line).type==='configured'));
 send({type:'listen',enabled:true});await wait(()=>has('fixture-load'));
 const beforeCancel=events().filter(e=>e.type==='fixture-cancel').length;
 send({type:'fixtureCloseOutput'});await wait(()=>events().some(e=>e.type==='fixture-output-terminal'&&e.terminal===terminal));
 assert.equal(has('fixture-output-error'),false,'terminal loss must be handled without a write error');
 assert.equal(events().filter(e=>e.type==='fixture-cancel').length,beforeCancel+1,'broken output must cancel without waiting for stdin EOF');
 assert.equal(child.stdin.writableEnded,false);assert.equal(child.exitCode,null);
 assert.equal(has('fixture-asr-disposed'),false);assert.equal(has('fixture-memory-closed'),false);
 const beforeInput=events().filter(e=>e.type==='fixture-input-observed').length;
 send({type:'configure',settings:{},keys:{}});
 await wait(()=>events().filter(e=>e.type==='fixture-input-observed').length>beforeInput);
 assert.equal(events().filter(e=>e.type==='fixture-configure').length,1,'no new work after channel loss');
 child.send({release:true,fail});assert.deepEqual(await closed,{code:1,signal:null});
 assert.deepEqual(events().filter(e=>['fixture-settled','fixture-asr-disposed','fixture-memory-closed'].includes(e.type)).map(e=>e.type),['fixture-settled','fixture-asr-disposed','fixture-memory-closed']);
 assert.equal(overflow,false);assert.equal(timedOut,false);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {countNewlines} from '../test-helpers/count-newlines.mjs';

test('production output budget bounds a real unread pipe and finishes after parent resumes without IPC',{timeout:5000},async t=>{
 const started=performance.now(), phases={}; let readCallbacks=0, readMilliseconds=0;
 const mark=name=>{if(phases[name]===undefined)phases[name]=Math.round((performance.now()-started)*1000)/1000;};
 const child=spawn(process.execPath,[fileURLToPath(new URL('../test-helpers/assistant-real-pipe.mjs',import.meta.url))],{env:{PATH:'/usr/bin:/bin'},stdio:['pipe','pipe','pipe']});
 let spawnError,timedOut=false,diagnostic='',received=0,lines=0,overflow=false;
 child.once('spawn',()=>mark('spawn'));child.once('exit',()=>mark('exit'));
 child.on('error',error=>{spawnError=error;});child.stdin.on('error',()=>{});
 const closed=new Promise(resolve=>child.once('close',(code,signal)=>{mark('close');resolve({code,signal});}));
 const watchdog=setTimeout(()=>{mark('watchdog');timedOut=true;child.kill('SIGKILL');},4000);
 t.after(async()=>{clearTimeout(watchdog);if(child.exitCode===null&&child.signalCode===null)child.kill('SIGKILL');await closed;
  const finished=events().find(e=>e.type==='finished');
  t.diagnostic(JSON.stringify({phases,received,lines,readCallbacks,readMilliseconds:Math.round(readMilliseconds*1000)/1000,timedOut,overflow,finished:!!finished,pending:finished?.pending??null,writable:finished?.writable??null}));
 });
 child.stderr.on('data',chunk=>{diagnostic+=chunk;if(Buffer.byteLength(diagnostic)>65536){overflow=true;child.kill('SIGKILL');}});
 const events=()=>diagnostic.split('\n').filter(line=>line.startsWith('{')&&line.endsWith('}')).map(line=>JSON.parse(line));
 async function wait(type){
  const until=performance.now()+3000;
  while(performance.now()<until){
   if(spawnError)throw spawnError;
   assert.equal(overflow,false);assert.equal(timedOut,false);
   const event=events().find(e=>e.type===type);if(event)return event;
   assert.equal(child.exitCode,null);await new Promise(resolve=>setTimeout(resolve,5));
  }
  assert.fail('real pipe checkpoint missing: '+type);
 }
 // stdout has no data/readable listener and is not consumed until both checkpoints.
 const blocked=await wait('blocked');mark('blocked');
 child.stdin.write('probe\n');const probe=await wait('probe');mark('probe');
 for(const value of [blocked,probe]){
  assert.equal(value.finished,false);assert.equal(value.failures,1);
  assert.ok(value.pending>0&&value.pending<=32*1024*1024);
  assert.ok(value.writable>0&&value.writable<=32*1024*1024);
  assert.equal(value.accepted,blocked.accepted);
 }
 assert.equal(child.exitCode,null);
 const lineBytes=Buffer.byteLength(JSON.stringify({type:'synthetic-pipe',text:'x'.repeat(64*1024)})+'\n');
 const expected=blocked.accepted*lineBytes;
 assert.ok(expected<=32*1024*1024);assert.ok(expected>31*1024*1024);
 mark('resume');child.stdout.once('end',()=>mark('stdoutEnd'));
 child.stdout.on('data',chunk=>{
  const begin=performance.now();mark('firstRead');readCallbacks++;
  received+=chunk.length;
  if(received>expected){overflow=true;child.kill('SIGKILL');return;}
  lines+=countNewlines(chunk);
  readMilliseconds+=performance.now()-begin;phases.lastRead=Math.round((performance.now()-started)*1000)/1000;
 });
 assert.deepEqual(await closed,{code:0,signal:null});
 assert.equal(received,expected);assert.equal(lines,blocked.accepted);
 const finished=events().find(e=>e.type==='finished');assert.ok(finished);
 assert.equal(finished.pending,0);assert.equal(finished.writable,0);assert.equal(finished.failures,1);
 assert.equal(timedOut,false);assert.equal(overflow,false);
});

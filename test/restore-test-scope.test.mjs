import {spawn} from 'node:child_process';
import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter,once} from 'node:events';
import {Worker} from 'node:worker_threads';
import {mkdtempSync,rmSync,existsSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createRestoreTestScope} from '../test-helpers/restore-test-scope.mjs';
import {superviseRestore} from '../desktop/sidecar/restore-worker.mjs';
test('test cancellation and terminate rejection cannot delete fixture before actual worker exit',async()=>{
 const outer=new AbortController();let cleaned=0,terminated=0;
 const worker=new EventEmitter();worker.terminate=()=>{terminated++;return Promise.reject(Error('not exited'));};
 const scope=createRestoreTestScope(outer.signal,()=>cleaned++);
 const pending=scope.run(signal=>superviseRestore('/synthetic','service-AbC123',{signal,launch:()=>worker}));
 const rejected=assert.rejects(pending,{name:'AbortError'});await Promise.resolve();worker.emit('message',{ok:true});
 outer.abort();const closed=scope.close();assert.equal(closed,scope.close());
 await new Promise(r=>setImmediate(r));assert.equal(cleaned,0);assert.equal(terminated,1);
 worker.emit('exit',1);await rejected;await closed;assert.equal(cleaned,1);
 assert.throws(()=>scope.run(()=>assert.fail('late launch')),{name:'AbortError'});
});
test('scope keeps successful and failed operation identities and cleanup failure visible once',async()=>{
 const outer=new AbortController();let cleaned=0;const cleanupError=Error('cleanup');
 const scope=createRestoreTestScope(outer.signal,()=>{cleaned++;throw cleanupError;});
 const failure=Error('validation');await assert.rejects(scope.run(()=>{throw failure;}),e=>e===failure);
 assert.equal(await scope.run(()=>42),42);
 const closed=scope.close();await assert.rejects(closed,e=>e===cleanupError);assert.equal(scope.close(),closed);assert.equal(cleaned,1);
});
test('abort before queued launch prevents work and reentrant close waits all reserved work',async()=>{
 const outer=new AbortController();const scope=createRestoreTestScope(outer.signal,()=>{});
 const pending=scope.run(()=>assert.fail('aborted launch'));outer.abort();await assert.rejects(pending,{name:'AbortError'});await scope.close();
 const other=new AbortController();let cleaned=0,finish,closed;
 const live=createRestoreTestScope(other.signal,()=>cleaned++);
 const work=live.run(()=>{closed=live.close();return new Promise(r=>finish=r);});
 await Promise.resolve();await Promise.resolve();assert.equal(cleaned,0);finish(9);assert.equal(await work,9);await closed;assert.equal(cleaned,1);
});
test('real stalled worker exits before temporary fixture removal on external test cancellation',{timeout:5000},async()=>{
 const root=mkdtempSync(join(tmpdir(),'moss-scope-exit-'));const outer=new AbortController();let worker,exited=false;
 const scope=createRestoreTestScope(outer.signal,()=>{assert.equal(exited,true);assert.equal(worker.threadId,-1);rmSync(root,{recursive:true,force:true});});
 const pending=scope.run(signal=>superviseRestore(root,'service-AbC123',{signal,launch:()=>{
 worker=new Worker(`require('node:worker_threads').parentPort.postMessage({ok:true});Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,30000);`,{eval:true,execArgv:[],env:{},stdout:true,stderr:true});worker.once('exit',()=>exited=true);return worker;
 }}));const rejected=assert.rejects(pending,{name:'AbortError'});
 await Promise.resolve();await once(worker,'message');assert.equal(existsSync(root),true);outer.abort();await scope.close();await rejected;assert.equal(existsSync(root),false);
});
test('maximum-row test owns every validation and preserves original timeout and concurrency',()=>{
 const source=readFileSync(new URL('./desktop-restore-worker.test.mjs',import.meta.url),'utf8');
 for(const text of ['timeout:15000','createRestoreTestScope(t.signal',"t.after(async()=>{try{await scope.close();}finally{parentPhase('closed');}})",'scope.run(signal=>superviseRestore' ,'scope.run(signal=>validateInWorker','assert.ok(ticks>0)','50000','50001'])assert.ok(source.includes(text));
 const helper=readFileSync(new URL('../test-helpers/restore-test-scope.mjs',import.meta.url),'utf8');
 assert.doesNotMatch(helper,/setTimeout|setInterval|\.terminate\(|\.postMessage\(|console\./);
});

test('actual node test timeout stays failed while after hook drains worker before removal',{timeout:10000},async()=>{
 const observerUrl=new URL('../test-helpers/restore-parent-observation.mjs',import.meta.url).href;
 const scopeUrl=new URL('../test-helpers/restore-test-scope.mjs',import.meta.url).href;
 const supervisorUrl=new URL('../desktop/sidecar/restore-worker.mjs',import.meta.url).href;
 const script=`
 import test from 'node:test';import assert from 'node:assert/strict';
 import {Worker} from 'node:worker_threads';
 import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
 import {createRestoreTestScope} from ${JSON.stringify(scopeUrl)};
 import {observeRestoreParent} from ${JSON.stringify(observerUrl)};
 import {superviseRestore} from ${JSON.stringify(supervisorUrl)};
 test('intentional timeout',{timeout:500},async t=>{
  const parentPhase=observeRestoreParent(fact=>console.log(fact));parentPhase('setup');
  const root=mkdtempSync(join(tmpdir(),'moss-real-timeout-'));let worker,exited=false;
  const scope=createRestoreTestScope(t.signal,()=>{
   assert.equal(exited,true);assert.equal(worker.threadId,-1);
   rmSync(root,{recursive:true,force:true});console.log('FIXTURE_REMOVED_AFTER_EXIT');
  });t.after(async()=>{try{await scope.close();}finally{parentPhase('closed');}});
  await scope.run(signal=>superviseRestore(root,'service-AbC123',{signal,launch:()=>{
   worker=new Worker("require('node:worker_threads').parentPort.postMessage({ok:true});Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,30000);",{eval:true,execArgv:[],env:{},stdout:true,stderr:true});
   worker.once('exit',()=>exited=true);return worker;
  }}));
 });
 `;
 const child=spawn(process.execPath,['--input-type=module','--eval',script],{stdio:['ignore','pipe','pipe'],timeout:8000});
 let output='';child.stdout.on('data',b=>output+=b);child.stderr.on('data',b=>output+=b);
 const [code,signal]=await once(child,'close');assert.equal(signal,null);assert.equal(code,1);
 assert.match(output,/RESTORE_PARENT_PHASE closed wall=\d+ cpu=\d+\/\d+ loop=\d+\/\d+/);
 assert.ok(output.indexOf('RESTORE_PARENT_PHASE closed')>output.indexOf('FIXTURE_REMOVED_AFTER_EXIT'));
 assert.doesNotMatch(output,/RESTORE_PARENT_PHASE complete/);
 assert.match(output,/test timed out after 500ms/);assert.equal(output.split('FIXTURE_REMOVED_AFTER_EXIT').length-1,1);
});

test('WAL fixture routes every recovery through scope and retains original rejection matrix and deadlines',()=>{
 const source=readFileSync(new URL('./desktop-wal-recovery.test.mjs',import.meta.url),'utf8');
 for(const text of ['createRestoreTestScope(t.signal','t.after(()=>scope.close())','scope.run(signal=>recoverSession(root,id','AbortSignal.any([signal,external])','await f.scope.run(async signal=>',"signal.removeEventListener('abort',abort);await a.close();}","['header','page','salt','checksum','truncated','empty','version']",'timeout:3000','timeout:5000','assert.deepEqual(f.snapshot(),before)'])assert.ok(source.includes(text),text);
 assert.equal(source.split('recoverSession(').length,2);
 assert.doesNotMatch(source,/t\.after\(\(\)=>rmSync|recoverSession\(f\.root|timeout:15000/);
});

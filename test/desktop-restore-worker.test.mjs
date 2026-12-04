import { observeRestoreParent } from '../test-helpers/restore-parent-observation.mjs';
import { launchPhaseWorker } from '../test-helpers/restore-phase-worker.mjs';
import { createRestoreTestScope } from '../test-helpers/restore-test-scope.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter, once } from 'node:events';
import { Worker } from 'node:worker_threads';
import { mkdtempSync, realpathSync, rmSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { DatabaseSync } from 'node:sqlite';
import { LocalVault } from '../src/assistant-vault.mjs';
import { createServiceAdapter } from '../desktop/sidecar/service-adapter.mjs';
import { superviseRestore, validateInWorker, launchRestoreWorker } from '../desktop/sidecar/restore-worker.mjs';
import { observeRestoreWorker } from '../test-helpers/restore-worker-observation.mjs';
function fixture() {
 const worker=new EventEmitter();let terminated=0,callback,cleared=0;
 worker.terminate=()=>{terminated++;return Promise.resolve(1);};
 const controller=new AbortController();
 const promise=superviseRestore('/synthetic','service-AbC123',{signal:controller.signal,launch:()=>worker,
 schedule:(fn,ms)=>{assert.equal(ms,10000);callback=fn;return 123;},unschedule:id=>{assert.equal(id,123);cleared++;}});
 return {worker,controller,promise,timeout:()=>callback(),terminated:()=>terminated,cleared:()=>cleared};
}
test('worker receipt and terminate resolution are not completion; actual exit owns drain',async()=>{
 const h=fixture();let done=false;h.promise.then(()=>done=true);
 h.worker.emit('message',{ok:true});await Promise.resolve();assert.equal(done,false);
 h.worker.emit('exit',0);assert.equal(await h.promise,'/synthetic/service-AbC123');assert.equal(h.cleared(),1);
 const a=fixture();const rejected=assert.rejects(a.promise,{name:'AbortError'});a.controller.abort();await Promise.resolve();
 let settled=false;rejected.then(()=>settled=true);await Promise.resolve();assert.equal(settled,false);assert.equal(a.terminated(),1);
 a.worker.emit('message',{ok:true});a.worker.emit('exit',1);await rejected;assert.equal(a.cleared(),1);
});
test('deadline does not renew on receipt and still retains ownership until exit',async()=>{
 const h=fixture();const rejected=assert.rejects(h.promise,/deadline/);h.worker.emit('message',{ok:true});h.timeout();
 assert.equal(h.terminated(),1);h.controller.abort();assert.equal(h.terminated(),1);
 h.worker.emit('exit',1);await rejected;
});
test('malformed, duplicate, missing, failed and errored receipts fail closed without raw error disclosure',async()=>{
 for(const mode of ['malformed','duplicate','missing','failed','error','bad-exit']) {
  const h=fixture(),rejected=assert.rejects(h.promise,/invalid restore worker receipt|restore worker failed|unsupported retained session/);
  if(mode==='malformed')h.worker.emit('message',{ok:true,path:'private'});
  if(mode==='duplicate'){h.worker.emit('message',{ok:true});h.worker.emit('message',{ok:true});}
  if(mode==='failed')h.worker.emit('message',{ok:false,code:'unsupported retained session'});
  if(mode==='error')h.worker.emit('error',new Error('private-path-or-content'));
  if(mode==='bad-exit')h.worker.emit('message',{ok:true});
  h.worker.emit('exit',mode==='bad-exit'?1:0);await rejected;
 }
});
test('invalid ID and pre-aborted signal never spawn; launch failure is sanitized',async()=>{
 let launched=false;const launch=()=>{launched=true;throw new Error('private');};
 await assert.rejects(superviseRestore('/unused','../bad',{launch}),/invalid retained session/);
 const controller=new AbortController();controller.abort();assert.throws(()=>superviseRestore('/unused','service-AbC123',{launch,signal:controller.signal}),{name:'AbortError'});assert.equal(launched,false);
 await assert.rejects(superviseRestore('/unused','service-AbC123',{launch}),/^Error: restore worker unavailable$/);
});
test('actual synchronously stalled worker cannot block parent and cancellation waits for its actual exit',async()=>{
 let worker;const controller=new AbortController();
 const promise=superviseRestore('/synthetic','service-AbC123',{signal:controller.signal,launch:()=>{
 worker=new Worker(`require('node:worker_threads').parentPort.postMessage({ok:true});Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,30000);`,{eval:true,execArgv:[],env:{},stdout:true,stderr:true});return worker;
 }});
 const rejected=assert.rejects(promise,{name:'AbortError'});await once(worker,'message');
 let tick=false;await new Promise(resolve=>setImmediate(()=>{tick=true;resolve();}));assert.equal(tick,true);
 const exit=once(worker,'exit');controller.abort();await rejected;assert.deepEqual(await exit,[1]);assert.equal(worker.threadId,-1);
});
test('actual worker authenticates 50000 encrypted rows, rejects row 50001, preserves bytes and parent responsiveness',{timeout:15000},async t=>{
 const begin=performance.now();
 const parentPhase=observeRestoreParent(fact=>t.diagnostic(fact));
 const mark=phase=>{parentPhase(phase);t.diagnostic('RESTORE_LIMIT_PHASE '+phase+' '+Math.round(performance.now()-begin)+'ms');};
 mark('setup');
 const root=realpathSync(mkdtempSync(join(tmpdir(),'moss-worker-limit-')));
 const scope=createRestoreTestScope(t.signal,()=>rmSync(root,{recursive:true,force:true}));t.after(async()=>{try{await scope.close();}finally{parentPhase('closed');}});
 const adapter=createServiceAdapter({root,emit(){}});await adapter.start();const id=adapter.retainedSession();await adapter.close();
 const dir=join(root,id,'assistant'),path=join(dir,'conversations.sqlite'),vault=new LocalVault(dir),db=new DatabaseSync(path);
 mark('populate');
 const insert=db.prepare('INSERT INTO sealed_messages(id,data) VALUES (?,?)');db.exec('BEGIN');
 for(let id=1;id<=50000;id++)insert.run(id,vault.seal({role:'user',content:'synthetic maximum'},`message/${id}`));db.exec('COMMIT');db.close();
 mark('authenticate');
 const before=readFileSync(path);let ticks=0;const timer=setInterval(()=>ticks++,5);
 try {assert.equal(await scope.run(signal=>superviseRestore(root,id,{launch:data=>observeRestoreWorker(launchPhaseWorker(data,fact=>t.diagnostic(fact)),fact=>t.diagnostic(fact)),signal})),join(root,id));} finally {clearInterval(timer);}
 assert.ok(ticks>0);assert.deepEqual(readFileSync(path),before);
 mark('over-limit');
 const writer=new DatabaseSync(path);writer.prepare('INSERT INTO sealed_messages(id,data) VALUES (?,?)').run(50001,vault.seal({role:'user',content:'synthetic over limit'},'message/50001'));writer.close();
 const over=readFileSync(path);await assert.rejects(scope.run(signal=>validateInWorker(root,id,{signal})),/restore limits exceeded/);assert.deepEqual(readFileSync(path),over);
 // Population check must precede decryption, not spend a full pass before refusal.
 mark('corrupt-over-limit');
 const corrupt=new DatabaseSync(path);corrupt.prepare('UPDATE sealed_messages SET data=? WHERE id=1').run(Buffer.alloc(40));corrupt.close();
 const rejectedBytes=readFileSync(path);await assert.rejects(scope.run(signal=>validateInWorker(root,id,{signal})),/restore limits exceeded/);assert.deepEqual(readFileSync(path),rejectedBytes);
 mark('complete');
});

test('failed terminate promise cannot release ownership before an exit event',async()=>{
 const worker=new EventEmitter();worker.terminate=()=>Promise.reject(new Error('still running'));
 const controller=new AbortController();const promise=superviseRestore('/synthetic','service-AbC123',{signal:controller.signal,launch:()=>worker});
 let done=false;const rejected=assert.rejects(promise,{name:'AbortError'}).then(()=>done=true);
 controller.abort();await new Promise(resolve=>setImmediate(resolve));assert.equal(done,false);
 worker.emit('exit',1);await rejected;assert.equal(done,true);
});

test('real stalled worker is terminated on supervisor deadline without treating receipt as drain',async()=>{
 let worker,deadline;const promise=superviseRestore('/synthetic','service-AbC123',{launch:()=>{
 worker=new Worker(`require('node:worker_threads').parentPort.postMessage({ok:true});Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,30000);`,{eval:true,execArgv:[],env:{},stdout:true,stderr:true});return worker;
 },schedule:(fn,ms)=>{assert.equal(ms,10000);deadline=fn;return 1;},unschedule:()=>{}});
 const rejected=assert.rejects(promise,/deadline/);await once(worker,'message');const exited=once(worker,'exit');deadline();await rejected;
 assert.deepEqual(await exited,[1]);assert.equal(worker.threadId,-1);
});

test('embedded worker remains fixed and private, with no runtime file resolution in its bundled path',async()=>{
 const {bundleSidecar}=await import('../desktop/build-sidecar.mjs');const bundle=await bundleSidecar();
 assert.ok(Buffer.byteLength(bundle)<100000);assert.equal(bundle.includes('restore-worker-entry.mjs'),false);
 const read=path=>readFileSync(new URL(`../${path}`,import.meta.url),'utf8');
 const worker=read('desktop/sidecar/restore-worker.mjs');
 for(const value of ['execArgv: []','env: {}','stdout: true','stderr: true','maxOldGenerationSizeMb: 32',"worker.once('exit'",'worker.terminate().catch'])assert.ok(worker.includes(value));
 const entry=read('desktop/sidecar/restore-worker-entry.mjs');assert.doesNotMatch(entry,/AssistantService|fetch\(|LocalVault|console\.|process\.stdout/);
 assert.ok(read('desktop/sidecar/service-adapter.mjs').includes('await validateInWorker(root, resume, { signal: startupAbort.signal })'));
});

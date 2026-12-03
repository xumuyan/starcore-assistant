import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readFileSync } from 'node:fs';
import { observeRestoreWorker } from '../test-helpers/restore-worker-observation.mjs';
function fixture() {
 const worker=new EventEmitter(),facts=[];let clock=0,sample,cleared=0;
 worker.performance={eventLoopUtilization:()=>({active:3000.2,idle:4000.8})};
 worker.cpuUsage=async()=>({user:1000000,system:200000});
 observeRestoreWorker(worker,fact=>facts.push(fact),{now:()=>clock,schedule:(fn,ms)=>{assert.equal(ms,8000);sample=fn;return 7;},unschedule:id=>{assert.equal(id,7);cleared++;}});
 return {worker,facts,sample:()=>sample(),time:n=>clock=n,cleared:()=>cleared};
}
test('observer records fixed lifecycle and one sample without serializing worker payloads',async()=>{
 const h=fixture();h.time(50);h.worker.emit('online');h.time(8000);h.sample();await Promise.resolve();
 h.time(8500);h.worker.emit('message',{secret:'never disclose'});h.time(8600);h.worker.emit('exit',42);
 assert.deepEqual(h.facts,['RESTORE_WORKER_PHASE launched 0ms','RESTORE_WORKER_PHASE online 50ms','RESTORE_WORKER_PHASE sample 8000ms','RESTORE_WORKER_PHASE loop 8000ms active=3000ms idle=4001ms','RESTORE_WORKER_PHASE cpu 8000ms user=1000ms system=200ms','RESTORE_WORKER_PHASE receipt 8500ms','RESTORE_WORKER_PHASE exit 8600ms']);
 assert.equal(h.cleared(),1);assert.deepEqual(h.worker.eventNames(),[]);h.sample();assert.equal(h.facts.length,7);
});
test('exit clears sample and ignores late CPU resolution without gating actual exit',async()=>{
 const h=fixture();let resolve;h.worker.cpuUsage=()=>new Promise(r=>resolve=r);h.sample();h.worker.emit('exit',0);
 const before=[...h.facts];resolve({user:200,system:100});await Promise.resolve();assert.deepEqual(h.facts,before);assert.equal(h.cleared(),1);
});
test('unsupported sampling and failing reporter never replace worker outcomes',async()=>{
 const h=fixture();h.worker.performance.eventLoopUtilization=()=>{throw Error('private');};h.worker.cpuUsage=()=>Promise.reject(Error('private'));h.sample();await Promise.resolve();await Promise.resolve();
 h.worker.emit('error',Error('private'));h.worker.emit('exit',1);
 assert.ok(h.facts.some(f=>f.includes('loop-unavailable')));assert.ok(h.facts.some(f=>f.includes('cpu-unavailable')));assert.ok(!h.facts.join('').includes('private'));
 const worker=new EventEmitter();observeRestoreWorker(worker,()=>{throw Error('report failure');},{schedule:()=>1,unschedule:()=>{}});assert.doesNotThrow(()=>worker.emit('exit',0));
});
test('maximum-row observation retains original supervisor, worker factory, deadlines and assertions',()=>{
 const source=readFileSync(new URL('./desktop-restore-worker.test.mjs',import.meta.url),'utf8');
 for(const text of ['timeout:15000','superviseRestore(root,id,{launch:data=>observeRestoreWorker(launchRestoreWorker(data)','assert.ok(ticks>0)','assert.deepEqual(readFileSync(path),before)','50000','50001'])assert.ok(source.includes(text));
 const helper=readFileSync(new URL('../test-helpers/restore-worker-observation.mjs',import.meta.url),'utf8');
 assert.doesNotMatch(helper,/\.terminate\(|\.postMessage\(|setInterval\(|\.workerData|JSON\.stringify/);
});

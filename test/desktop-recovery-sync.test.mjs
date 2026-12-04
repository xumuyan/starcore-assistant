import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,realpathSync,rmSync,writeFileSync,symlinkSync,constants} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {syncRecoveryNode} from '../desktop/sidecar/recovery-sync.mjs';

test('async sync closes once, uses nofollow, and preserves primary error over close failure',async()=>{
 const calls=[],failure=new Error('synthetic fsync failure');
 await assert.rejects(syncRecoveryNode('synthetic',{async open(path,flags){calls.push(['open',path,flags]);return {async sync(){calls.push('sync');throw failure;},async close(){calls.push('close');throw Error('close');}};}}),e=>e===failure);
 assert.deepEqual(calls,[['open','synthetic',constants.O_RDONLY|constants.O_NOFOLLOW],'sync','close']);
 await assert.rejects(syncRecoveryNode('synthetic',{async open(){throw failure;}}),e=>e===failure);
 await assert.rejects(syncRecoveryNode('synthetic',{async open(){return {async sync(){},async close(){throw failure;}};}}),e=>e===failure);
});
test('pending sync and close each retain ownership without blocking the event loop',async()=>{
 let finishSync,finishClose,entered,closing,settled=false;
 const syncGate=new Promise(r=>finishSync=r),closeGate=new Promise(r=>finishClose=r);
 const reached=new Promise(r=>entered=r),closeReached=new Promise(r=>closing=r);
 const work=syncRecoveryNode('synthetic',{async open(){return {async sync(){entered();await syncGate;},async close(){closing();await closeGate;}};}});
 void work.then(()=>settled=true);
 try {
  await reached;await new Promise(r=>setImmediate(r));assert.equal(settled,false);
  finishSync();await closeReached;await new Promise(r=>setImmediate(r));assert.equal(settled,false);
 } finally {finishSync();finishClose();}
 await work;assert.equal(settled,true);
});
test('actual private file and directory async fsync succeed and symlink is rejected',async t=>{
 const root=realpathSync(mkdtempSync(join(tmpdir(),'moss-recovery-sync-')));t.after(()=>rmSync(root,{recursive:true,force:true}));
 const file=join(root,'synthetic');writeFileSync(file,'synthetic',{mode:0o600});await syncRecoveryNode(file);await syncRecoveryNode(root);
 const link=join(root,'link');symlinkSync(file,link);await assert.rejects(syncRecoveryNode(link));
});

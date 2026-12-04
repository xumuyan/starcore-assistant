import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,realpathSync,rmSync,writeFileSync,symlinkSync,constants} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {syncRecoveryNode} from '../desktop/sidecar/recovery-sync.mjs';

test('sync closes once, uses nofollow, and preserves primary sync error over close failure',()=>{
 const calls=[],failure=new Error('synthetic fsync failure');
 assert.throws(()=>syncRecoveryNode('synthetic',{open(path,flags){calls.push(['open',path,flags]);return 17;},sync(fd){calls.push(['sync',fd]);throw failure;},close(fd){calls.push(['close',fd]);throw Error('close');}}),e=>e===failure);
 assert.deepEqual(calls,[['open','synthetic',constants.O_RDONLY|constants.O_NOFOLLOW],['sync',17],['close',17]]);
 let closed=0;assert.throws(()=>syncRecoveryNode('synthetic',{open(){throw failure;},close(){closed++;}}),e=>e===failure);assert.equal(closed,0);
 assert.throws(()=>syncRecoveryNode('synthetic',{open(){return 17;},sync(){},close(){throw failure;}}),e=>e===failure);
});
test('actual private file and directory fsync succeed and final-component symlink is rejected',t=>{
 const root=realpathSync(mkdtempSync(join(tmpdir(),'moss-recovery-sync-')));t.after(()=>rmSync(root,{recursive:true,force:true}));
 const file=join(root,'synthetic');writeFileSync(file,'synthetic',{mode:0o600});syncRecoveryNode(file);syncRecoveryNode(root);
 const link=join(root,'link');symlinkSync(file,link);assert.throws(()=>syncRecoveryNode(link));
});

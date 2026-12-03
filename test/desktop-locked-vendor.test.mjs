import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
test('streamed complete-lock directory sources enforce budgets, bytes, modes, membership and cleanup',()=>{
 const r=spawnSync('python3',['-B','test-helpers/locked-vendor.py'],{encoding:'utf8',timeout:15000,maxBuffer:65536});
 assert.equal(r.error,undefined);assert.equal(r.signal,null);assert.equal(r.status,0,r.stdout+r.stderr);assert.match(r.stderr,/Ran 8 tests/);assert.match(r.stderr,/OK/);
});
test('complete-lock materialization requires explicit inputs',()=>{
 const r=spawnSync('python3',['-B','desktop/materialize-locked-vendor.py'],{encoding:'utf8',timeout:5000});
 assert.equal(r.status,1);assert.equal(r.stdout,'');assert.equal(r.stderr.trim(),'LOCKED_VENDOR_FAILED');
});

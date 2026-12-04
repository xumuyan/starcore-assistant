import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';

test('npm archive comparison rejects corrupt, drifting, linked, unbound and unsafe source inputs',()=>{
 const r=spawnSync('python3',['-B','test-helpers/npm-build-inputs.py'],{encoding:'utf8',timeout:10000});
 assert.equal(r.error,undefined);assert.equal(r.status,0,r.stdout+r.stderr);assert.match(r.stderr,/Ran 6 tests/);
});
test('npm byte checker requires explicit inputs and fails without writes or network',()=>{
 const r=spawnSync('python3',['-B','desktop/check-npm-build-inputs.py'],{encoding:'utf8',timeout:5000});
 assert.equal(r.status,1);assert.equal(r.stdout,'');assert.equal(r.stderr.trim(),'NPM_BUILD_INPUT_CHECK_FAILED');
});

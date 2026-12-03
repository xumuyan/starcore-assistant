import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
test('native vendor preparation checks real archive bytes, Cargo checksums, isolation and failure cleanup',()=>{
 const r=spawnSync('python3',['-B','test-helpers/native-vendor.py'],{encoding:'utf8',timeout:25000,maxBuffer:65536});
 assert.equal(r.error,undefined);assert.equal(r.signal,null);assert.equal(r.status,0,r.stdout+r.stderr);assert.match(r.stderr,/Ran 6 tests/);assert.match(r.stderr,/OK/);
});
test('native vendor preparation requires explicit paths and does not build, fetch or configure the workspace',()=>{
 const r=spawnSync('python3',['-B','desktop/prepare-native-vendor.py'],{encoding:'utf8',timeout:5000});assert.equal(r.status,1);assert.equal(r.stdout,'');assert.equal(r.stderr.trim(),'NATIVE_VENDOR_FAILED');
 const code=readFileSync(new URL('../desktop/prepare-native-vendor.py',import.meta.url),'utf8');assert.doesNotMatch(code,/subprocess|os\.system|extractall\(|\.extract\(|hdiutil/);for(const s of ['O_EXCL','O_NOFOLLOW','comparison.compare_archive','comparison.compare_sources','cargo-directory-source-preparation-only','offline = true'])assert.ok(code.includes(s));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
test('native source comparison exercises real gzip/tar, byte drift, membership, paths, links and limits',()=>{
 const r=spawnSync('python3',['-B','test-helpers/native-source-comparison.py'],{encoding:'utf8',timeout:15000,maxBuffer:65536});
 assert.equal(r.error,undefined);assert.equal(r.signal,null);assert.equal(r.status,0,r.stdout+r.stderr);assert.match(r.stderr,/Ran 7 tests/);assert.match(r.stderr,/OK/);
});
test('source comparison requires explicit paths and does not extract, modify or execute source',()=>{
 const r=spawnSync('python3',['-B','desktop/check-native-sources.py'],{encoding:'utf8',timeout:5000});assert.equal(r.status,1);assert.equal(r.stdout,'');assert.equal(r.stderr.trim(),'NATIVE_SOURCE_COMPARISON_FAILED');
 const code=readFileSync(new URL('../desktop/check-native-sources.py',import.meta.url),'utf8');assert.doesNotMatch(code,/extractall\(|\.extract\(|subprocess|os\.system|write_bytes|write_text/);for(const s of ['O_NOFOLLOW','O_NONBLOCK','64 * 1024 * 1024','512 * 1024 * 1024','postcheck changes','build input attestation'])assert.ok(code.includes(s));
});

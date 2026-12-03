import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
test('isolated source materialization exercises real archives, safe writes, cleanup and filesystem case behavior',()=>{
 const r=spawnSync('python3',['-B','test-helpers/native-source-materialization.py'],{encoding:'utf8',timeout:15000,maxBuffer:65536});
 assert.equal(r.error,undefined);assert.equal(r.signal,null);assert.equal(r.status,0,r.stdout+r.stderr);assert.match(r.stderr,/Ran 6 tests/);assert.match(r.stderr,/OK/);
});
test('source materialization needs explicit paths and never runs code or mounts volumes',()=>{
 const r=spawnSync('python3',['-B','desktop/materialize-native-sources.py'],{encoding:'utf8',timeout:5000});assert.equal(r.status,1);assert.equal(r.stdout,'');assert.equal(r.stderr.trim(),'NATIVE_SOURCE_TREE_FAILED');
 const code=readFileSync(new URL('../desktop/materialize-native-sources.py',import.meta.url),'utf8');assert.doesNotMatch(code,/extractall\(|\.extract\(|subprocess|os\.system|hdiutil/);for(const s of ['O_EXCL','O_NOFOLLOW','0o600','0o700','comparison.compare_sources','not-build-or-distribution-clearance'])assert.ok(code.includes(s));
});

import {spawnResultDiagnostic} from '../test-helpers/spawn-result-diagnostic.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,symlinkSync,readFileSync,chmodSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {buildInputStamp,BUILD_INPUTS} from '../desktop/build-runtime-probe.mjs';
import {assertStableSource,sourceStamp} from '../desktop/package-probe.mjs';
function fixture(t){
 const root=mkdtempSync(join(tmpdir(),'runtime-build-test-'));t.after(()=>rmSync(root,{recursive:true,force:true}));
 function git(args){const r=spawnSync('git',args,{cwd:root,encoding:'utf8',timeout:5000});assert.equal(r.status,0,spawnResultDiagnostic(r,5000));}
 git(['init','-q']);mkdirSync(join(root,'desktop'));mkdirSync(join(root,'.local'));
 writeFileSync(join(root,'desktop','entry.mjs'),'synthetic');writeFileSync(join(root,'package.json'),'{}');
 git(['add','desktop','package.json']);git(['-c','user.name=Synthetic','-c','user.email=synthetic@example.invalid','-c','commit.gpgsign=false','commit','-qm','fixture']);return{root,git};
}
test('build fingerprint tracks scoped dirty files while excluding unrelated private data',t=>{
 const {root}=fixture(t);const before=buildInputStamp(root);assert.equal(before.dirty,false);assert.match(before.commit,/^[0-9a-f]{40}$/);
 symlinkSync('/nonexistent-private-data',join(root,'.local','secret'));writeFileSync(join(root,'unrelated.txt'),'not a build input');assert.deepEqual(buildInputStamp(root),before);
 const input=join(root,'desktop','new.mjs');writeFileSync(input,'new');let after=buildInputStamp(root);assert.equal(after.dirty,true);assert.throws(()=>assertStableSource(before,after));
 writeFileSync(input,'changed');assert.notEqual(buildInputStamp(root).sourceSha256,after.sourceSha256);rmSync(input);assert.deepEqual(buildInputStamp(root),before);
 chmodSync(join(root,'desktop','entry.mjs'),0o755);assert.notEqual(buildInputStamp(root).sourceSha256,before.sourceSha256);
});
test('build fingerprint refuses linked, missing and excessive input files',t=>{
 const {root}=fixture(t),path=join(root,'desktop','entry.mjs');rmSync(path);assert.throws(()=>buildInputStamp(root));symlinkSync('../package.json',path);assert.throws(()=>buildInputStamp(root),/unsupported/);rmSync(path);writeFileSync(path,Buffer.alloc(16*1024*1024+1));assert.throws(()=>buildInputStamp(root),/unsupported/);
});
test('current runtime build checks copy and source stability, retains debug provenance, never installs',()=>{
 const code=readFileSync(new URL('../desktop/build-runtime-probe.mjs',import.meta.url),'utf8');assert.deepEqual(BUILD_INPUTS,['desktop','src','package.json','package-lock.json']);
 for(const text of ["'--debug','--bundles','app'",'current build copy mismatch','assertStableSource(before,buildInputStamp())',"flag:'wx'",'preRuntimeBinarySha256','buildInputScope:BUILD_INPUTS','current-source-debug-build-and-local-seal-only','installed:false,launched:false,notarized:false,releaseRuntimeEnabled:false'])assert.ok(code.includes(text),text);
 assert.ok(code.indexOf('current build copy mismatch')<code.indexOf("['--force','--sign','-',source]"));
 assert.doesNotMatch(code,/\/Applications|launchctl|osascript|npx|--self-check/);
});
test('current runtime build CLI requires an explicit runtime before any build',()=>{
 const r=spawnSync(process.execPath,['desktop/build-runtime-probe.mjs'],{encoding:'utf8',timeout:5000});assert.equal(r.error,undefined);assert.equal(r.status,1);assert.equal(r.stdout,'');assert.equal(r.stderr.trim(),'CURRENT_RUNTIME_PROBE_BUILD_FAILED');
});

test('both packagers use identical scoped stamps without traversing unrelated private inputs',t=>{
 const {root,git}=fixture(t),before=buildInputStamp(root);
 assert.deepEqual(sourceStamp(root),before);
 // A synthetic tracked private path, broken link and unreadable directory must
 // not be hashed or used for the scoped dirty flag by either entry point.
 writeFileSync(join(root,'.local','private.txt'),'synthetic-private');git(['add','.local/private.txt']);
 mkdirSync(join(root,'.local','blocked'));chmodSync(join(root,'.local','blocked'),0o000);
 try {
 symlinkSync('/nonexistent-private-input',join(root,'.local','broken'));
 for(const stamp of [buildInputStamp,sourceStamp])assert.deepEqual(stamp(root),before);
 writeFileSync(join(root,'desktop','new.mjs'),'new input');
 assert.equal(sourceStamp(root).dirty,true);assert.deepEqual(sourceStamp(root),buildInputStamp(root));
 assert.throws(()=>assertStableSource(before,sourceStamp(root)));
 } finally {chmodSync(join(root,'.local','blocked'),0o700);}
});
test('both packagers reject a tracked input redirected through a linked ancestor',t=>{
 const {root}=fixture(t);mkdirSync(join(root,'outside'));writeFileSync(join(root,'outside','entry.mjs'),'synthetic');
 rmSync(join(root,'desktop'),{recursive:true});symlinkSync('outside',join(root,'desktop'));
 for(const stamp of [buildInputStamp,sourceStamp])assert.throws(()=>stamp(root),/unsupported build input/);
});
test('scoped input list is immutable and regular-file hashing preserves the old digest format',t=>{
 const {root}=fixture(t);assert.throws(()=>BUILD_INPUTS.push('.local'));
 // Include an empty regular file: absence/unsupported types are different.
 writeFileSync(join(root,'desktop','empty.mjs'),'');
 const r=sourceStamp(root);assert.match(r.sourceSha256,/^[a-f0-9]{64}$/);assert.equal(r.dirty,true);
 const hash=createHash('sha256');
 for(const [path,bytes] of [['desktop/empty.mjs',''],['desktop/entry.mjs','synthetic'],['package.json','{}']]){hash.update(JSON.stringify([path,0o644]));hash.update(createHash('sha256').update(bytes).digest());}
 // Modes are part of the contract; set fixture modes explicitly.
 for(const path of ['desktop/empty.mjs','desktop/entry.mjs','package.json'])chmodSync(join(root,path),0o644);
 assert.equal(sourceStamp(root).sourceSha256,hash.digest('hex'));
 const text=readFileSync(new URL('../desktop/package-probe.mjs',import.meta.url),'utf8');
 assert.ok(text.includes('buildInputScope: BUILD_INPUTS'));assert.doesNotMatch(text,/ls-files|--untracked-files/);
});

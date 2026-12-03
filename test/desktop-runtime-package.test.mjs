import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,symlinkSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {validateProbeTree,assertRuntimeSlotsEmpty,verifyEmbeddedRuntime,RUNTIME_BINARY,RUNTIME_RESOURCES} from '../desktop/package-runtime-probe.mjs';
function fixture(t){const root=mkdtempSync(join(tmpdir(),'runtime-package-test-'));t.after(()=>rmSync(root,{recursive:true,force:true}));const app=join(root,'Probe.app');mkdirSync(join(app,'Contents/MacOS'),{recursive:true});writeFileSync(join(app,'Contents/Info.plist'),'synthetic');writeFileSync(join(app,'Contents/MacOS/moss-desktop-probe'),'synthetic');return {root,app};}
test('runtime package tree accepts regular probe but refuses every symlink position',t=>{
 const {root,app}=fixture(t);validateProbeTree(app);assertRuntimeSlotsEmpty(app);
 const link=join(root,'alias');symlinkSync(app,link);assert.throws(()=>validateProbeTree(link));
 for(const entry of ['Contents/Info.plist','Contents/MacOS/moss-desktop-probe']){const path=join(app,entry);rmSync(path);symlinkSync(join(root,'missing'),path);assert.throws(()=>validateProbeTree(app));rmSync(path);writeFileSync(path,'synthetic');}
 symlinkSync('/tmp',join(app,'external'));assert.throws(()=>validateProbeTree(app));
});
test('runtime package refuses pre-existing destinations including dangling links',t=>{
 const {app}=fixture(t);mkdirSync(join(app,'Contents/Resources'));
 for(const relative of [RUNTIME_BINARY,RUNTIME_RESOURCES]){const path=join(app,relative);for(const type of ['file','link','directory']){if(type==='link')symlinkSync('missing',path);else if(type==='directory')mkdirSync(path);else writeFileSync(path,'synthetic');assert.throws(()=>assertRuntimeSlotsEmpty(app),/already exists/);rmSync(path,{recursive:true,force:true});}}
 assertRuntimeSlotsEmpty(app);
});
test('runtime package verifies pinned executable before any code signing check',t=>{
 const {app}=fixture(t);writeFileSync(join(app,RUNTIME_BINARY),'synthetic binary');assert.throws(()=>verifyEmbeddedRuntime(app),/hash mismatch/);
});
test('runtime packaging CLI fails closed without explicit pair of arguments',()=>{
 const result=spawnSync(process.execPath,['desktop/package-runtime-probe.mjs'],{encoding:'utf8',timeout:5000});assert.equal(result.error,undefined);assert.equal(result.status,1);assert.equal(result.stdout,'');assert.equal(result.stderr.trim(),'RUNTIME_PROBE_PACKAGE_FAILED');
});
test('runtime package is copy-only, keeps nested signature, identity and source provenance limits',()=>{
 const code=readFileSync(new URL('../desktop/package-runtime-probe.mjs',import.meta.url),'utf8');
 assert.doesNotMatch(code,/\/Applications|launchctl|osascript|execFile|--deep','--sign|tauri build/);
 for(const text of ["mkdtempSync", "validateIdentity", "hashTree(app)!==before", "hashTree(source)!==before", "probe executable changed before seal", "sourceBinarySha256:binary", "['--force','--sign','-',app]", "sourceProvenance:'supplied-probe-not-current-build-proof'", "installed:false,launched:false,notarized:false,releaseRuntimeEnabled:false", "flag:'wx'", "env:{}", "timeout:30000"])assert.ok(code.includes(text),text);
 assert.ok(code.indexOf("run('/usr/bin/codesign',['--verify','--deep','--strict',source])")<code.indexOf('const directory=realpathSync'));
 assert.ok(code.indexOf('probe executable changed before seal')<code.indexOf("['--force','--sign','-',app]"));
 assert.ok(code.indexOf('const hashes=verifyEmbeddedRuntime(app)')>code.indexOf("['--force','--sign','-',app]"));
 assert.ok(readFileSync(new URL('../desktop/src-tauri/src/sidecar.rs',import.meta.url),'utf8').includes('bundled runtime not available'));
});

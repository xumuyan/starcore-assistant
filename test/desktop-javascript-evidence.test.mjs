import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync,symlinkSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {observeJavaScriptInputs,buildJavaScriptEvidence} from '../desktop/build-javascript-evidence.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
function fixture(t){
 const root=mkdtempSync(join(tmpdir(),'moss-js-input-test-'));t.after(()=>rmSync(root,{recursive:true,force:true}));
 mkdirSync(join(root,'node_modules/@scope/pkg'),{recursive:true});mkdirSync(join(root,'desktop'));
 writeFileSync(join(root,'desktop/main.mjs'),'import "@scope/pkg";');writeFileSync(join(root,'node_modules/@scope/pkg/main.js'),'export default 1;');
 writeFileSync(join(root,'node_modules/@scope/pkg/package.json'),JSON.stringify({name:'@scope/pkg',version:'1.0.0'}));
 const lock={lockfileVersion:3,packages:{'node_modules/@scope/pkg':{version:'1.0.0',integrity:'sha512-AA=='}}};
 writeFileSync(join(root,'package-lock.json'),JSON.stringify(lock));
 const meta={inputs:{'desktop/main.mjs':{},'node_modules/@scope/pkg/main.js':{}}};return{root,lock,meta};
}
test('input observation deduplicates graphs, records scoped packages and does not claim archive integrity',t=>{
 const f=fixture(t),r=observeJavaScriptInputs(f.root,[f.meta,f.meta]);assert.equal(r.inputs.length,2);assert.equal(r.packages.length,1);
 assert.equal(r.packages[0].name,'@scope/pkg');assert.equal(r.npmArchiveIntegrityVerified,false);assert.equal(r.concurrentMutationExcluded,false);
 writeFileSync(join(f.root,'node_modules/@scope/pkg/main.js'),'changed');assert.notEqual(observeJavaScriptInputs(f.root,[f.meta]).inputs[1].sha256,r.inputs[1].sha256);
 f.lock.packages['node_modules/@scope/pkg'].version='2.0.0';writeFileSync(join(f.root,'package-lock.json'),JSON.stringify(f.lock));assert.throws(()=>observeJavaScriptInputs(f.root,[f.meta]),/lock mismatch/);
});
test('observation rejects private paths, traversal, synthetic modules, links and oversized files',t=>{
 const f=fixture(t);
 for(const path of ['.local/private','../src/x','/tmp/x','desktop/../x','<define:x>','desktop/line\nx'])assert.throws(()=>observeJavaScriptInputs(f.root,[{inputs:{[path]:{}}}]),/path invalid/);
 const path=join(f.root,'desktop/main.mjs');rmSync(path);symlinkSync('../package-lock.json',path);assert.throws(()=>observeJavaScriptInputs(f.root,[f.meta]),/link rejected/);rmSync(path);writeFileSync(path,Buffer.alloc(16*1024*1024+1));assert.throws(()=>observeJavaScriptInputs(f.root,[f.meta]),/size invalid/);
});
test('isolated real frontend and embedded worker build records exact produced bytes without installing',async t=>{
 const root=await buildJavaScriptEvidence();t.after(()=>rmSync(root,{recursive:true,force:true}));
 const r=JSON.parse(readFileSync(join(root,'evidence.json')));assert.equal(r.complete,false);assert.equal(r.nativeBuild,false);assert.equal(r.installed,false);
 assert.ok(r.inputs.some(i=>i.path==='desktop/sidecar/restore-worker-entry.mjs'));assert.ok(r.inputs.some(i=>i.path==='desktop/frontend/probe.jsx'));
 assert.deepEqual(r.graphs.map(g=>g.name),['frontend','restore-worker','sidecar']);assert.equal(r.tools.node,process.version);assert.equal(r.tools.binaryHashesVerified,false);
 for(const name of ['framer-motion','motion-dom','motion-utils'])assert.ok(r.auxiliaryInputs.some(i=>i.path===`node_modules/${name}/LICENSE.md`));
 assert.ok(r.auxiliaryInputs.some(i=>i.path==='node_modules/@tauri-apps/api/LICENSE-APACHE-2.0'));
 assert.ok(r.packages.some(p=>p.name==='react'));assert.ok(r.auxiliaryInputs.some(i=>i.path==='node_modules/react/LICENSE'));
 for(const a of r.artifacts){const b=readFileSync(join(root,a.path));assert.equal(b.length,a.bytes);assert.equal(sha(b),a.sha256);}
 assert.ok(r.artifacts.some(a=>a.path==='frontend/THIRD_PARTY_LICENSES.txt'));assert.ok(r.artifacts.some(a=>a.path==='restore-worker.cjs'));
});
test('evidence CLI requires explicit isolated opt-in',()=>{
 const r=spawnSync(process.execPath,['desktop/build-javascript-evidence.mjs'],{encoding:'utf8',timeout:5000});assert.equal(r.status,1);assert.equal(r.stdout,'');assert.equal(r.stderr.trim(),'JS_BUILD_EVIDENCE_FAILED');
});

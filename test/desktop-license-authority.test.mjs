import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,rmSync,cpSync,symlinkSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {collectNativeLicenses} from '../desktop/audit-native-licenses.mjs';
const committed=fileURLToPath(new URL('../licenses/native-supplements',import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
function fixture(t){
 const root=mkdtempSync(join(tmpdir(),'moss-authority-test-'));t.after(()=>rmSync(root,{recursive:true,force:true}));const cache=join(root,'cache'),base=join(cache,'crate'),sup=join(root,'supplements');mkdirSync(base,{recursive:true});cpSync(committed,sup,{recursive:true});
 const path=join(sup,'manifest.json'),manifest=JSON.parse(readFileSync(path)),entry=manifest.dependencies.find(d=>d.name==='selectors'),file=entry.files[0];
 const source=file.declaration.prefix+'\n\n// Synthetic fixture; no upstream source copied.\n';file.declaration.sha256=sha(source);writeFileSync(join(base,'lib.rs'),source);writeFileSync(path,JSON.stringify(manifest));
 writeFileSync(join(base,'.cargo_vcs_info.json'),JSON.stringify({git:{sha1:entry.revision},path_in_vcs:entry.pathInVcs}));const dep={id:'dep',name:entry.name,version:entry.version,license:entry.license,repository:entry.repository,source:'registry+https://github.com/rust-lang/crates.io-index',manifest_path:join(base,'Cargo.toml')};
 const metadata={version:1,packages:[{id:'root',name:'moss-desktop-probe',source:null},dep],resolve:{root:'root',nodes:[{id:'root',dependencies:['dep']},{id:'dep',dependencies:[]}]}};
 return{base,sup,dep,entry,file,source,save:()=>writeFileSync(path,JSON.stringify(manifest)),collect:()=>collectNativeLicenses(metadata,cache,sup)};
}
test('canonical MPL terms attach only through explicit source declaration and retain pending obligations',t=>{
 const f=fixture(t),r=f.collect(),row=r.inventory.dependencies[0],material=row.upstreamMaterials[0];assert.equal(row.review,'text-collected-review-required');assert.equal(row.files.length,0);assert.equal(r.inventory.complete,false);assert.match(material.obligations,/source-availability/);assert.equal(material.authority,'https://www.mozilla.org/media/MPL/2.0/index.txt');assert.equal(material.blob,undefined);assert.equal(material.declaration.sha256,sha(f.source));assert.deepEqual(r.texts.get(material.sha256),readFileSync(join(committed,'mozilla-MPL-2.0.txt')));assert.equal(r.texts.size,1);
});
test('source drift and declaration mismatch fail closed before export',t=>{
 const f=fixture(t);writeFileSync(join(f.base,'lib.rs'),f.source+'// changed');assert.throws(f.collect,/declaration mismatch/);writeFileSync(join(f.base,'lib.rs'),f.source);f.file.declaration.prefix='https://mozilla.org/MPL/2.0/';f.save();assert.throws(f.collect,/declaration mismatch/);
});
test('different authority, unpinned terms or invented upstream blob cannot acquire missing-text credit',t=>{
 const f=fixture(t),url=f.file.authority;f.file.authority='https://example.invalid/MPL';f.save();assert.throws(f.collect,/unsupported license authority/);f.file.authority=url;
 f.file.blob='0'.repeat(40);f.save();assert.throws(f.collect,/unsupported license authority/);delete f.file.blob;
 const bytes=Buffer.from('replacement terms');writeFileSync(join(f.sup,f.file.file),bytes);f.file.sha256=sha(bytes);f.file.bytes=bytes.length;f.save();assert.throws(f.collect,/unsupported license authority/);
});
test('declaration path escape, symlink and empty source are rejected',t=>{
 const f=fixture(t);f.file.declaration.path='../source';f.save();assert.throws(f.collect,/invalid license declaration/);f.file.declaration.path='lib.rs';f.save();rmSync(join(f.base,'lib.rs'));symlinkSync(join(committed,'mozilla-MPL-2.0.txt'),join(f.base,'lib.rs'));assert.throws(f.collect,/unsafe crate entry/);rmSync(join(f.base,'lib.rs'));writeFileSync(join(f.base,'lib.rs'),'');assert.throws(f.collect,/size\/type invalid/);
});
test('different version gets no implicit supplement and MIT cannot inherit canonical MPL',t=>{
 const f=fixture(t);f.dep.version='0.38.1';assert.equal(f.collect().inventory.dependencies[0].review,'missing-license-text');f.dep.version='0.38.0';f.dep.license=f.entry.license='MIT';f.save();assert.throws(f.collect,/unsupported license authority/);
});

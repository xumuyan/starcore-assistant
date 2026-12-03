import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,rmSync,cpSync,symlinkSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {collectNativeLicenses} from '../desktop/audit-native-licenses.mjs';
const committed=fileURLToPath(new URL('../licenses/native-supplements',import.meta.url));
function fixture(t,name='alloc-stdlib'){
 const root=mkdtempSync(join(tmpdir(),'moss-supplement-test-'));t.after(()=>rmSync(root,{recursive:true,force:true}));
 const cache=join(root,'cache'),base=join(cache,'crate'),sup=join(root,'supplements');mkdirSync(base,{recursive:true});cpSync(committed,sup,{recursive:true});
 const entry=JSON.parse(readFileSync(join(sup,'manifest.json'))).dependencies.find(d=>d.name===name);
 writeFileSync(join(base,'.cargo_vcs_info.json'),JSON.stringify({git:{sha1:entry.revision},path_in_vcs:entry.pathInVcs}));
 const dep={id:'dep',name:entry.name,version:entry.version,license:entry.license,repository:entry.repository,source:'registry+https://github.com/rust-lang/crates.io-index',manifest_path:join(base,'Cargo.toml')};
 const metadata={version:1,packages:[{id:'root',name:'moss-desktop-probe',source:null},dep],resolve:{root:'root',nodes:[{id:'root',dependencies:['dep']},{id:'dep',dependencies:[]}]}};
 return{base,sup,dep,entry,collect:()=>collectNativeLicenses(metadata,cache,sup)};
}
test('version-pinned BSD text supplements missing local text without claiming clearance',t=>{
 const f=fixture(t),r=f.collect(),row=r.inventory.dependencies[0];assert.equal(row.files.length,0);assert.equal(row.upstreamMaterials.length,1);assert.equal(row.review,'text-collected-review-required');assert.equal(r.inventory.complete,false);
 const text=r.texts.get(row.upstreamMaterials[0].sha256);assert.deepEqual(text,readFileSync(join(committed,'alloc.txt')));assert.equal(row.upstreamMaterials[0].revision,f.entry.revision);
});
test('objc2 upstream explanation stays missing-license-text; linked terms are not fetched or invented',t=>{
 const f=fixture(t,'objc2-app-kit'),row=f.collect().inventory.dependencies[0];assert.equal(row.upstreamMaterials[0].kind,'declaration-only');assert.equal(row.review,'missing-license-text');assert.match(readFileSync(join(committed,'objc2.txt'),'utf8'),/Apple SDKs/);
});
test('exact version and provenance prevent silently applying supplements after dependency changes',t=>{
 const f=fixture(t);f.dep.version='9.9.9';assert.equal(f.collect().inventory.dependencies[0].upstreamMaterials.length,0);f.dep.version=f.entry.version;
 for(const key of ['license','repository']){const saved=f.dep[key];f.dep[key]='changed';assert.throws(f.collect,/provenance mismatch/);f.dep[key]=saved;}
 writeFileSync(join(f.base,'.cargo_vcs_info.json'),JSON.stringify({git:{sha1:'0'.repeat(40)},path_in_vcs:f.entry.pathInVcs}));assert.throws(f.collect,/provenance mismatch/);
});
test('text tamper and linked supplement fail closed without changing original files',t=>{
 const f=fixture(t),file=join(f.sup,'alloc.txt');writeFileSync(file,'modified');assert.throws(f.collect,/text mismatch/);rmSync(file);symlinkSync(join(committed,'alloc.txt'),file);assert.throws(f.collect,/linked license member/);
 assert.match(readFileSync(join(committed,'alloc.txt'),'utf8'),/Copyright \(c\) 2016 Dropbox/);
});
test('supplement manifest rejects duplicate package, wrong blob and traversal',t=>{
 const f=fixture(t),path=join(f.sup,'manifest.json'),original=JSON.parse(readFileSync(path));
 const mutate=fn=>{const copy=structuredClone(original);fn(copy.dependencies.find(e=>e.name==='alloc-stdlib'),copy);writeFileSync(path,JSON.stringify(copy));};
 mutate((e,m)=>m.dependencies.push(e));assert.throws(f.collect,/duplicate supplement/);
 mutate(e=>e.files[0].blob='0'.repeat(40));assert.throws(f.collect,/text mismatch/);
 mutate(e=>e.files[0].file='../alloc.txt');assert.throws(f.collect,/unsafe license member/);
 mutate(e=>e.files[0].kind='approved');assert.throws(f.collect,/invalid supplement file/);
});
test('tauri retains both upstream license alternatives without automatic selection',t=>{
 const f=fixture(t,'tauri-plugin'),row=f.collect().inventory.dependencies[0];assert.equal(row.license,'Apache-2.0 OR MIT');assert.equal(row.upstreamMaterials.length,2);assert.ok(row.upstreamMaterials.every(m=>m.kind==='license-text'));assert.equal(row.review,'text-collected-review-required');
});

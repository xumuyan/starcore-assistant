import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,rmSync,cpSync,symlinkSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {collectNativeLicenses} from '../desktop/audit-native-licenses.mjs';
const committed=fileURLToPath(new URL('../licenses/native-supplements',import.meta.url));
function fixture(t,name='alloc-stdlib',version){
 const root=mkdtempSync(join(tmpdir(),'moss-supplement-test-'));t.after(()=>rmSync(root,{recursive:true,force:true}));
 const cache=join(root,'cache'),base=join(cache,'crate'),sup=join(root,'supplements');mkdirSync(base,{recursive:true});cpSync(committed,sup,{recursive:true});
 const entry=JSON.parse(readFileSync(join(sup,'manifest.json'))).dependencies.find(d=>d.name===name&&(!version||d.version===version));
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
test('expanded lock supplements bind all nine versions and retain complete alternatives',t=>{
 const expected=new Map([
  ['dlopen2',['0.8.2',1]],['dlopen2_derive',['0.4.3',1]],
  ['jni-sys-macros',['0.4.1',2]],['ndk',['0.9.0',2]],
  ['ndk-sys',['0.6.0+11769913',2]],['ndk-context',['0.1.1',2]],
  ['webview2-com',['0.39.1',1]],['webview2-com-sys',['0.39.1',1]],
  ['webview2-com-macros',['0.8.1',1]],
 ]);
 for(const[name,[version,count]]of expected){
  const f=fixture(t,name),r=f.collect(),row=r.inventory.dependencies[0];
  assert.equal(row.version,version);assert.equal(row.upstreamMaterials.length,count);
  assert.equal(row.review,'text-collected-review-required');assert.equal(r.inventory.complete,false);
  for(const material of row.upstreamMaterials){
   assert.equal(material.kind,'license-text');assert.equal(material.revision,f.entry.revision);
   const file=f.entry.files.find(x=>x.sha256===material.sha256);
   assert.deepEqual(r.texts.get(material.sha256),readFileSync(join(committed,file.file)));
  }
  f.dep.version+='-unreviewed';assert.equal(f.collect().inventory.dependencies[0].review,'missing-license-text');
  f.dep.version=version;
  writeFileSync(join(f.base,'.cargo_vcs_info.json'),JSON.stringify({git:{sha1:f.entry.revision},path_in_vcs:'other-crate'}));
  assert.throws(f.collect,/provenance mismatch/);
 }
});
test('upstream copyright bytes remain intact and NDK missing notice is not fabricated',()=>{
 assert.match(readFileSync(join(committed,'dlopen-license.txt'),'utf8'),/Copyright \(c\) 2017 Szymon Wieloch/);
 assert.match(readFileSync(join(committed,'jni-license-mit.txt'),'utf8'),/Copyright \(c\) 2015 The rust-jni-sys Developers/);
 assert.match(readFileSync(join(committed,'webview-license.txt'),'utf8'),/Copyright \(c\) 2021 Bill Avery/);
 const ndk=readFileSync(join(committed,'ndk-license-mit.txt'),'utf8');
 assert.match(ndk,/The above copyright notice/);assert.doesNotMatch(ndk,/Copyright \(c\)/);
});

test('r-efi AUTHORS contains MIT terms and copyright for each exact version without choosing an alternative',t=>{
 const hashes=[];
 for(const version of ['5.3.0','6.0.0']){
  const f=fixture(t,'r-efi',version),r=f.collect(),row=r.inventory.dependencies[0],material=row.upstreamMaterials[0];
  assert.equal(row.license,'MIT OR Apache-2.0 OR LGPL-2.1-or-later');
  assert.equal(row.review,'text-collected-review-required');assert.equal(r.inventory.complete,false);
  assert.equal(material.path,'AUTHORS');assert.equal(material.kind,'license-text');
  const text=r.texts.get(material.sha256).toString();hashes.push(material.sha256);
  for(const literal of ['AUTHORS-MIT:','Permission is hereby granted, free of charge','AUTHORS-ASL:','AUTHORS-LGPL:','COPYRIGHT:','Copyright (C) 2017-2023 Red Hat, Inc.'])assert.ok(text.includes(literal));
  const other=JSON.parse(readFileSync(join(committed,'manifest.json'))).dependencies.find(d=>d.name==='r-efi'&&d.version!==version);
  writeFileSync(join(f.base,'.cargo_vcs_info.json'),JSON.stringify({git:{sha1:other.revision},path_in_vcs:''}));assert.throws(f.collect,/provenance mismatch/);
 }
 assert.notEqual(hashes[0],hashes[1]);
});

const indicatorManifest="[package]\nname = \"libappindicator-sys\"\nversion = \"0.9.0\"\ndescription = \"Rust sys bindings for libappindicator\"\nlicense = \"Apache-2.0 OR MIT\"\nkeywords = [ \"linux\", \"gui\" ]\nedition = \"2018\"\ncategories = [ \"external-ffi-bindings\" ]\n\n[dependencies]\ngtk-sys = \"0.18\"\nlibloading = \"0.7\"\nonce_cell = \"1.12\"\n\n[features]\ndefault = [ \"backcompat\" ]\nbackcompat = [ ]\n";
test('missing repository is bound only through exact reviewed sys manifest and archive revision',t=>{
 const f=fixture(t,'libappindicator-sys');writeFileSync(join(f.base,'Cargo.toml.orig'),indicatorManifest);
 const row=f.collect().inventory.dependencies[0];assert.equal(f.dep.repository,null);
 assert.equal(row.license,'Apache-2.0 OR MIT');assert.equal(row.review,'text-collected-review-required');
 assert.equal(row.upstreamMaterials.length,2);assert.equal(f.collect().inventory.complete,false);
 for(const material of row.upstreamMaterials){assert.equal(material.repository,'https://github.com/tauri-apps/libappindicator-rs');assert.equal(material.repositoryBinding.upstreamPath,'sys/Cargo.toml');}
 writeFileSync(join(f.base,'Cargo.toml.orig'),indicatorManifest+'\n');assert.throws(f.collect,/binding source mismatch/);
});
test('repository binding rejects another version, guessed metadata, path or source and symlinks',t=>{
 const f=fixture(t,'libappindicator-sys'),path=join(f.sup,'manifest.json'),original=JSON.parse(readFileSync(path));
 writeFileSync(join(f.base,'Cargo.toml.orig'),indicatorManifest);
 const mutate=fn=>{const copy=structuredClone(original);fn(copy.dependencies.find(e=>e.name==='libappindicator-sys'));writeFileSync(path,JSON.stringify(copy));};
 mutate(e=>{e.version='0.9.1';});f.dep.version='0.9.1';assert.throws(f.collect,/unsupported repository binding/);f.dep.version='0.9.0';
 for(const change of [e=>{e.repositoryBinding.repository='https://github.com/other/repo';},e=>{e.repositoryBinding.path='../Cargo.toml.orig';},e=>{e.repositoryBinding.sha256='0'.repeat(64);},e=>{e.repositoryBinding.extra=true;},e=>{e.repositoryBinding=null;}]){mutate(change);assert.throws(f.collect,/unsupported repository binding/);}
 mutate(e=>{e.repositoryBinding=Object.fromEntries(Object.entries(e.repositoryBinding).reverse());});assert.equal(f.collect().inventory.dependencies[0].review,'text-collected-review-required');
 mutate(e=>delete e.repositoryBinding);assert.throws(f.collect,/provenance mismatch/);
 writeFileSync(path,JSON.stringify(original));f.dep.repository='https://github.com/tauri-apps/libappindicator-rs';assert.throws(f.collect,/unsupported repository binding/);f.dep.repository=null;
 writeFileSync(join(f.base,'.cargo_vcs_info.json'),JSON.stringify({git:{sha1:'0'.repeat(40)},path_in_vcs:'sys'}));assert.throws(f.collect,/provenance mismatch/);
 writeFileSync(join(f.base,'.cargo_vcs_info.json'),JSON.stringify({git:{sha1:f.entry.revision},path_in_vcs:'sys'}));
 rmSync(join(f.base,'Cargo.toml.orig'));symlinkSync(join(committed,'indicator-license-mit.txt'),join(f.base,'Cargo.toml.orig'));assert.throws(f.collect,/unsafe crate entry/);
});

test('seven all-lock framework declarations retain individual archive identity and missing full terms',t=>{
 const evidence=JSON.parse(readFileSync(new URL('../docs/verification/2026-12-04-tauri-framework-bindings.json',import.meta.url)));
 const lock=readFileSync(new URL('../desktop/src-tauri/Cargo.lock',import.meta.url),'utf8');
 assert.equal(evidence.complete,false);assert.equal(evidence.acceptance,'archive-and-upstream-declaration-association-only');
 assert.deepEqual(evidence.packages.map(p=>p.name),['objc2-cloud-kit','objc2-core-data','objc2-core-image','objc2-core-location','objc2-core-text','objc2-ui-kit','objc2-user-notifications']);
 for(const binding of evidence.packages){
  const f=fixture(t,binding.name,binding.version),r=f.collect(),row=r.inventory.dependencies[0],material=row.upstreamMaterials[0];
  const block=lock.split('[[package]]').find(b=>b.includes(`\nname = "${binding.name}"\n`)&&b.includes(`\nversion = "${binding.version}"\n`));
  assert.ok(block.includes(`checksum = "${binding.archiveSha256}"`));
  for(const k of ['name','version','license','repository','revision','pathInVcs'])assert.equal(f.entry[k],binding[k]);
  assert.equal(binding.version,'0.3.2');assert.equal(binding.revision,evidence.revision);
  assert.equal(binding.pathInVcs,'framework-crates/'+binding.name);
  assert.match(binding.manifestBlob,/^[a-f0-9]{40}$/);assert.match(binding.manifestSha256,/^[a-f0-9]{64}$/);assert.ok(binding.manifestBytes>0);
  assert.equal(row.review,'missing-license-text');assert.equal(r.inventory.complete,false);
  assert.equal(row.license,'Zlib OR Apache-2.0 OR MIT');assert.equal(row.upstreamMaterials.length,1);
  assert.equal(material.kind,'declaration-only');assert.equal(material.blob,evidence.licenseBlob);assert.equal(material.sha256,evidence.licenseSha256);
  assert.match(r.texts.get(material.sha256).toString(),/unclear whether distributing derived works/);
  assert.deepEqual(r.texts.get(material.sha256),readFileSync(join(committed,'objc2.txt')));
  f.dep.version='0.3.3';assert.equal(f.collect().inventory.dependencies[0].upstreamMaterials.length,0);f.dep.version=binding.version;
  for(const changed of [{git:{sha1:'0'.repeat(40)},path_in_vcs:binding.pathInVcs},{git:{sha1:binding.revision},path_in_vcs:'framework-crates/objc2-app-kit'}]){
   writeFileSync(join(f.base,'.cargo_vcs_info.json'),JSON.stringify(changed));assert.throws(f.collect,/provenance mismatch/);
  }
 }
});

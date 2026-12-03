import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,symlinkSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {collectNativeLicenses} from '../desktop/audit-native-licenses.mjs';
const source='registry+https://github.com/rust-lang/crates.io-index';
function fixture(t){
 const root=mkdtempSync(join(tmpdir(),'moss-license-test-')),cache=join(root,'registry');mkdirSync(cache);const base=join(cache,'synthetic-1.0.0');mkdirSync(base);
 t.after(()=>rmSync(root,{recursive:true,force:true}));
 const app={id:'root',name:'moss-desktop-probe',source:null};const dep={id:'dep',name:'synthetic',version:'1.0.0',source,manifest_path:join(base,'Cargo.toml'),license:'MIT',license_file:null};
 const metadata={version:1,packages:[app,dep],resolve:{root:'root',nodes:[{id:'root',dependencies:['dep']},{id:'dep',dependencies:[]}]}};
 return{root,cache,base,dep,metadata,collect:()=>collectNativeLicenses(metadata,cache)};
}
test('inventory preserves exact license bytes, deduplicates texts, reports missing without granting clearance',t=>{
 const f=fixture(t),bytes=Buffer.from('Synthetic copyright\r\nMIT text\r\n');writeFileSync(join(f.base,'LICENSE'),bytes);mkdirSync(join(f.base,'licenses'));writeFileSync(join(f.base,'licenses','copy.txt'),bytes);
 mkdirSync(join(f.base,'LICENSE-MIT'));writeFileSync(join(f.base,'LICENSE-MIT','copy.txt'),bytes);writeFileSync(join(f.base,'source.rs'),'private source not copied');
 const first=f.collect(),row=first.inventory.dependencies[0];assert.equal(row.files.length,3);assert.equal(first.texts.size,1);assert.equal(row.review,'text-collected-review-required');assert.equal(first.inventory.complete,false);assert.match(first.inventory.textProvenance,/not-registry-authenticated/);
 const hash=createHash('sha256').update(bytes).digest('hex');assert.deepEqual(first.texts.get(hash),bytes);assert.ok(!JSON.stringify(first.inventory).includes(f.root));assert.deepEqual(f.collect(),first);
 rmSync(join(f.base,'LICENSE'));rmSync(join(f.base,'LICENSE-MIT'),{recursive:true});rmSync(join(f.base,'licenses'),{recursive:true});assert.equal(f.collect().inventory.dependencies[0].review,'missing-license-text');
});
test('explicit license_file is collected but traversal and symlinks are rejected',t=>{
 const f=fixture(t);mkdirSync(join(f.base,'legal'));writeFileSync(join(f.base,'legal','terms.txt'),'synthetic terms');f.dep.license_file='legal/terms.txt';assert.equal(f.collect().inventory.dependencies[0].files[0].path,'legal/terms.txt');
 for(const name of ['../outside','/outside','legal/../terms','legal//terms','legal/./terms']){f.dep.license_file=name;assert.throws(f.collect,/unsafe license member/);}
 f.dep.license_file=null;symlinkSync(join(f.base,'legal/terms.txt'),join(f.base,'LICENSE'));assert.throws(f.collect,/unsafe crate entry/);assert.equal(readFileSync(join(f.base,'legal/terms.txt'),'utf8'),'synthetic terms');
});
test('invalid encoding, empty and oversized texts fail rather than silently disappearing',t=>{
 const f=fixture(t),path=join(f.base,'LICENSE');for(const bytes of [Buffer.from([255]),Buffer.alloc(0),Buffer.alloc(1024*1024+1,65)]){writeFileSync(path,bytes);assert.throws(f.collect);}
 writeFileSync(path,Buffer.alloc(1024*1024,65));assert.equal(f.collect().inventory.dependencies[0].files[0].bytes,1024*1024);
});
test('graph and source boundaries reject unaccounted dependencies and unsafe cache roots',t=>{
 const f=fixture(t);writeFileSync(join(f.base,'LICENSE'),'synthetic');f.metadata.resolve.nodes[0].dependencies.push('missing');assert.throws(f.collect,/incomplete resolve graph/);f.metadata.resolve.nodes[0].dependencies.pop();
 f.dep.source='git+https://example.invalid';assert.throws(f.collect,/unsupported dependency source/);f.dep.source=source;
 const saved=f.dep.manifest_path;f.dep.manifest_path=join(f.root,'outside','Cargo.toml');assert.throws(f.collect,/outside cargo cache/);f.dep.manifest_path=saved;
 f.metadata.packages.push(f.dep);assert.throws(f.collect,/duplicate package/);f.metadata.packages.pop();f.metadata.resolve.nodes.push(f.metadata.resolve.nodes[1]);assert.throws(f.collect,/invalid resolve graph/);
});
test('collector stays offline, bounded and independent of runtime release enablement',()=>{
 const code=readFileSync(new URL('../desktop/audit-native-licenses.mjs',import.meta.url),'utf8');
 for(const text of ['--locked','--offline','--filter-platform','O_NOFOLLOW','O_NONBLOCK','60000','32*1024*1024','license count limit','depth>20',"flag:'wx'",'inventory-only-not-distribution-clearance'])assert.ok(code.includes(text));
 assert.doesNotMatch(code,/fetch\(|https\.request|execSync|shell:true/);
 assert.ok(readFileSync(new URL('../desktop/src-tauri/src/runtime.rs',import.meta.url),'utf8').includes('bundled runtime not available'));
});

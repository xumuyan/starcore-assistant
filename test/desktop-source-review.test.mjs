import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync,readdirSync,statSync,symlinkSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {packageSourceReview} from '../desktop/package-source-review.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const source='registry+https://github.com/rust-lang/crates.io-index';
function fixture(t){
 const root=mkdtempSync(join(tmpdir(),'source-review-test-'));t.after(()=>rmSync(root,{recursive:true,force:true}));
 const inventoryRoot=join(root,'inventory'),archivesRoot=join(root,'staged');mkdirSync(inventoryRoot);mkdirSync(archivesRoot);mkdirSync(join(inventoryRoot,'texts'));mkdirSync(join(archivesRoot,'archives'));
 const bytes=Buffer.from('Synthetic archive bytes; not extracted'),text=Buffer.from('Synthetic terms\r\n'),hash=sha(text);
 const lock=Buffer.from(`version = 4\n[[package]]\nname = "one"\nversion = "1.0.0"\nsource = "${source}"\nchecksum = "${sha(bytes)}"\n`),lockPath=join(root,'Cargo.lock');writeFileSync(lockPath,lock);
 const item={path:'LICENSE',sha256:hash,bytes:text.length,text:'texts/'+hash+'.txt'};
 const inventory={schema:1,target:'all-lock-resolve-platforms',scope:'cargo-resolve-including-build-dependencies-not-link-map',acceptance:'inventory-only-not-distribution-clearance',complete:false,lockSha256:sha(lock),dependencies:[{name:'one',version:'1.0.0',source,license:'MIT OR Apache-2.0',files:[item],upstreamMaterials:[{...item,kind:'declaration-only'}],review:'text-collected-review-required'}]};
 const sources={schema:1,scope:'cargo-lock-registry-packages-not-resolve-or-link-map',acceptance:'locked-archive-staging-not-source-obligation-clearance',complete:false,lockSha256:sha(lock),archives:[{name:'one',version:'1.0.0',source,sha256:sha(bytes),bytes:bytes.length,path:'archives/one-1.0.0.crate'}]};
 const save=()=>{writeFileSync(join(inventoryRoot,'inventory.json'),JSON.stringify(inventory));writeFileSync(join(archivesRoot,'sources.json'),JSON.stringify(sources));};save();
 const archive=join(archivesRoot,sources.archives[0].path),terms=join(inventoryRoot,item.text);writeFileSync(archive,bytes);writeFileSync(terms,text);
 const run=()=>packageSourceReview({lockPath,inventoryRoot,archivesRoot});return{root,inventoryRoot,archivesRoot,lockPath,inventory,sources,save,run,archive,terms,bytes,text};
}
test('review packet preserves originals, deduplicates texts and hashes every recipient file without clearance',t=>{
 const f=fixture(t),out=f.run();t.after(()=>rmSync(out,{recursive:true,force:true}));const r=JSON.parse(readFileSync(join(out,'review.json')));
 assert.equal(r.acceptance,'offline-source-review-packet-only');for(const key of ['complete','published','distributionCleared'])assert.equal(r[key],false);
 assert.equal(r.packages,1);assert.equal(r.references,2);assert.equal(r.texts,1);assert.equal(r.reviewRequired,1);assert.deepEqual(r.missingFullTexts,[]);
 for(const file of r.files){const b=readFileSync(join(out,file.path));assert.equal(b.length,file.bytes);assert.equal(sha(b),file.sha256);assert.equal(statSync(join(out,file.path)).mode&511,384);}
 assert.equal(statSync(out).mode&511,448);assert.deepEqual(readFileSync(join(out,'archives/one-1.0.0.crate')),f.bytes);
 assert.deepEqual(readFileSync(join(out,'inventory.json')),readFileSync(join(f.inventoryRoot,'inventory.json')));assert.deepEqual(readFileSync(f.archive),f.bytes);assert.deepEqual(readFileSync(f.terms),f.text);
 assert.ok(!JSON.stringify(r).includes(f.root));assert.match(readFileSync(join(out,'README.txt'),'utf8'),/NOT RELEASE CLEARED/);
});
test('missing license entries remain missing rather than receiving deduplication credit',t=>{
 const f=fixture(t);Object.assign(f.inventory.dependencies[0],{files:[],upstreamMaterials:[],review:'missing-license-text'});f.save();const out=f.run();t.after(()=>rmSync(out,{recursive:true,force:true}));const r=JSON.parse(readFileSync(join(out,'review.json')));assert.deepEqual(r.missingFullTexts,['one@1.0.0']);assert.equal(r.reviewRequired,0);assert.equal(r.texts,0);
});
test('membership, locks, provenance flags and unsafe manifest paths fail before copying',t=>{
 const f=fixture(t),original=JSON.stringify(f.inventory),sources=JSON.stringify(f.sources);
 const changes=[()=>f.inventory.complete=true,()=>f.inventory.lockSha256='0'.repeat(64),()=>f.inventory.dependencies.push(f.inventory.dependencies[0]),()=>f.inventory.dependencies[0].version='2',()=>f.inventory.dependencies[0].source='git+invalid',()=>f.sources.archives=[],()=>f.sources.archives[0].path='../outside',()=>f.sources.archives[0].sha256='0'.repeat(64),()=>f.inventory.dependencies[0].files[0].text='../outside',()=>f.inventory.dependencies[0].upstreamMaterials[0].bytes++,()=>f.inventory.dependencies[0].review='cleared'];
 for(const change of changes){Object.assign(f.inventory,JSON.parse(original));Object.assign(f.sources,JSON.parse(sources));change();f.save();assert.throws(f.run);}
});
test('corrupt and linked archives clean only new packet; sources and prior packets survive',t=>{
 const f=fixture(t),out=f.run();t.after(()=>rmSync(out,{recursive:true,force:true}));const before=readdirSync(tmpdir()).filter(p=>p.startsWith('moss-source-review-')).sort();
 writeFileSync(f.archive,'corrupt');assert.throws(f.run,/archive mismatch/);assert.deepEqual(readdirSync(tmpdir()).filter(p=>p.startsWith('moss-source-review-')).sort(),before);assert.equal(readFileSync(f.archive,'utf8'),'corrupt');
 rmSync(f.archive);symlinkSync(f.terms,f.archive);assert.throws(f.run);assert.deepEqual(readdirSync(tmpdir()).filter(p=>p.startsWith('moss-source-review-')).sort(),before);assert.ok(readFileSync(join(out,'review.json')).length);
});
test('linked ancestors, invalid texts, excessive inputs and missing CLI flags are rejected',t=>{
 const f=fixture(t);writeFileSync(f.terms,'changed');assert.throws(f.run,/text mismatch/);writeFileSync(f.terms,Buffer.alloc(1024*1024+1));assert.throws(f.run,/invalid review input/);writeFileSync(f.terms,f.text);
 const alias=join(f.root,'alias');symlinkSync(f.inventoryRoot,alias);assert.throws(()=>packageSourceReview({lockPath:f.lockPath,inventoryRoot:alias,archivesRoot:f.archivesRoot}),/linked review ancestor/);
 const r=spawnSync(process.execPath,['desktop/package-source-review.mjs'],{encoding:'utf8',timeout:5000});assert.equal(r.status,1);assert.equal(r.stdout,'');assert.equal(r.stderr.trim(),'SOURCE_REVIEW_PACKET_FAILED');
});

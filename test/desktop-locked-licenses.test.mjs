import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync,readdirSync,statSync,symlinkSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {auditLockedLicenses,validateLockedMetadata} from '../desktop/audit-locked-licenses.mjs';
const source='registry+https://github.com/rust-lang/crates.io-index';
function fixture(t){
 const root=mkdtempSync(join(tmpdir(),'locked-license-test-'));t.after(()=>rmSync(root,{recursive:true,force:true}));
 const sourceRoot=join(root,'sources'),supplementRoot=join(root,'supplements');mkdirSync(sourceRoot);mkdirSync(supplementRoot);
 writeFileSync(join(supplementRoot,'manifest.json'),JSON.stringify({schema:1,acceptance:'version-pinned-upstream-materials-not-distribution-clearance',dependencies:[]}));
 const base=join(sourceRoot,'one-1.0.0');mkdirSync(base);writeFileSync(join(base,'LICENSE'),'Synthetic terms\r\n');
 const packages=[{id:'root',name:'moss-desktop-probe',version:'0.1.0',source:null},{id:'one',name:'one',version:'1.0.0',source,manifest_path:join(base,'Cargo.toml'),license:'MIT'}];
 const metadata={version:1,packages,resolve:{root:'root',nodes:[{id:'root',dependencies:['one']},{id:'one',dependencies:[]}]}};
 const lock=Buffer.from(`version = 4\n[[package]]\nname = "moss-desktop-probe"\nversion = "0.1.0"\n[[package]]\nname = "one"\nversion = "1.0.0"\nsource = "${source}"\nchecksum = "${'a'.repeat(64)}"\n`);
 const paths={metadataPath:join(root,'metadata.json'),lockPath:join(root,'Cargo.lock'),sourceRoot,supplementRoot};
 const save=()=>{writeFileSync(paths.metadataPath,JSON.stringify(metadata));writeFileSync(paths.lockPath,lock);};save();
 return{root,base,metadata,lock,paths,save,run:()=>auditLockedLicenses(paths)};
}
test('all-lock inventory checks exact membership and emits private raw texts without clearance',t=>{
 const f=fixture(t),before=readFileSync(f.paths.metadataPath),out=f.run();t.after(()=>rmSync(out,{recursive:true,force:true}));
 const m=JSON.parse(readFileSync(join(out,'inventory.json')));assert.equal(m.target,'all-lock-resolve-platforms');assert.equal(m.lockMembershipVerified,true);assert.equal(m.complete,false);assert.equal(m.archiveIntegrityVerified,false);assert.equal(m.sourceSnapshotImmutable,false);
 assert.equal(m.metadataSha256,createHash('sha256').update(before).digest('hex'));assert.equal(m.dependencies[0].review,'text-collected-review-required');
 const text=join(out,m.dependencies[0].files[0].text);assert.equal(readFileSync(text,'utf8'),'Synthetic terms\r\n');assert.equal(statSync(out).mode&511,448);assert.equal(statSync(text).mode&511,384);assert.deepEqual(readFileSync(f.paths.metadataPath),before);
 assert.ok(!JSON.stringify(m).includes(f.root));assert.equal(readdirSync(f.paths.sourceRoot).length,1);
});
test('subset, extra, duplicate, foreign registry and malformed resolve never gain lock membership',t=>{
 const f=fixture(t);const original=JSON.stringify(f.metadata);
 for(const change of [m=>m.packages.pop(),m=>m.packages.push({...m.packages[1]}),m=>m.packages[1].version='2.0.0',m=>m.packages[1].source='git+https://invalid',m=>m.resolve.nodes[1].id='root',m=>m.resolve.nodes[0].dependencies=['missing'],m=>m.resolve.root='missing',m=>m.packages[0].source=source,m=>m.packages[1].id='root']){
  const m=JSON.parse(original);change(m);assert.throws(()=>validateLockedMetadata(m,f.lock),/locked/);
 }
 assert.throws(()=>validateLockedMetadata(f.metadata,Buffer.from(f.lock.toString().replace('a'.repeat(64),'bad'))),/registry/);
 const reordered=JSON.parse(original);reordered.packages.reverse();reordered.resolve.nodes.reverse();assert.doesNotThrow(()=>validateLockedMetadata(reordered,f.lock));
});
test('missing texts remain explicit and unsafe input paths fail without modifying source',t=>{
 const f=fixture(t);rmSync(join(f.base,'LICENSE'));const out=f.run();t.after(()=>rmSync(out,{recursive:true,force:true}));assert.equal(JSON.parse(readFileSync(join(out,'inventory.json'))).dependencies[0].review,'missing-license-text');
 const bytes=readFileSync(f.paths.metadataPath);rmSync(f.paths.metadataPath);symlinkSync(f.paths.lockPath,f.paths.metadataPath);assert.throws(f.run);rmSync(f.paths.metadataPath);writeFileSync(f.paths.metadataPath,Buffer.from([255]));assert.throws(f.run);writeFileSync(f.paths.metadataPath,bytes);
 const ancestor=join(f.root,'alias');symlinkSync(f.root,ancestor);assert.throws(()=>auditLockedLicenses({...f.paths,metadataPath:join(ancestor,'metadata.json')}),/linked inventory ancestor/);
 const link=join(f.root,'linked');symlinkSync(f.paths.sourceRoot,link);assert.throws(()=>auditLockedLicenses({...f.paths,sourceRoot:link}),/directory/);
 symlinkSync(f.paths.lockPath,join(f.base,'LICENSE'));assert.throws(f.run,/unsafe crate entry/);assert.deepEqual(readFileSync(f.paths.lockPath),f.lock);
});
test('CLI rejects omitted arguments before collection and exposes no input paths',()=>{
 const r=spawnSync(process.execPath,['desktop/audit-locked-licenses.mjs'],{encoding:'utf8',timeout:5000});assert.equal(r.status,1);assert.equal(r.stdout,'');assert.equal(r.stderr.trim(),'LOCKED_LICENSE_INVENTORY_FAILED');
});

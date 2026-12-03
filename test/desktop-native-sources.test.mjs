import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdtempSync,mkdirSync,rmSync,symlinkSync,statSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {stageNativeSources,sourceLockEntries} from '../desktop/stage-native-sources.mjs';
const source='registry+https://github.com/rust-lang/crates.io-index';
const sha=b=>createHash('sha256').update(b).digest('hex');
function fixture(t){
 const root=mkdtempSync(join(tmpdir(),'moss-source-test-'));t.after(()=>rmSync(root,{recursive:true,force:true}));const cache=join(root,'cache');mkdirSync(cache);
 const bytes=Buffer.from('Synthetic archive bytes; never extract or execute.\r\n'),archive=join(cache,'sample-1.0.0.crate');writeFileSync(archive,bytes);
 const lock=Buffer.from(`version = 4\n\n[[package]]\nname = "sample"\nversion = "1.0.0"\nsource = "${source}"\nchecksum = "${sha(bytes)}"\n`),lockPath=join(root,'Cargo.lock');writeFileSync(lockPath,lock);
 const inventory={schema:1,target:'aarch64-apple-darwin',scope:'cargo-resolve-including-build-dependencies-not-link-map',acceptance:'inventory-only-not-distribution-clearance',complete:false,lockSha256:sha(lock),dependencies:[{name:'sample',version:'1.0.0',source,license:'MPL-2.0'}]},path=join(root,'inventory.json');
 const save=()=>writeFileSync(path,JSON.stringify(inventory));save();
 return{root,cache,archive,bytes,lock,lockPath,inventory,save,run:()=>{const out=stageNativeSources(path,lockPath,cache);t.after(()=>rmSync(out,{recursive:true,force:true}));return out;}};
}
test('staged archives preserve exact bytes and record provenance without claiming delivery or source correspondence',t=>{
 const f=fixture(t),out=f.run(),m=JSON.parse(readFileSync(join(out,'sources.json')));assert.equal(m.complete,false);assert.equal(m.published,false);assert.match(m.acceptance,/not-source-obligation-clearance/);assert.equal(m.lockSha256,sha(f.lock));assert.equal(m.archives.length,1);assert.deepEqual(readFileSync(join(out,m.archives[0].path)),f.bytes);assert.deepEqual(readFileSync(f.archive),f.bytes);assert.equal(m.archives[0].sha256,sha(f.bytes));assert.equal(statSync(out).mode&511,448);assert.equal(statSync(join(out,m.archives[0].path)).mode&511,384);assert.equal(statSync(join(out,'sources.json')).mode&511,384);assert.ok(!JSON.stringify(m).includes(f.root));assert.match(m.limitations.join(' '),/local modifications and patches/);
});
test('checksum failure removes only owned partial output and preserves source',t=>{
 const f=fixture(t),before=readdirSync(tmpdir()).filter(n=>n.startsWith('moss-native-sources-')).sort();writeFileSync(f.archive,'tampered');assert.throws(f.run,/checksum mismatch/);assert.deepEqual(readdirSync(tmpdir()).filter(n=>n.startsWith('moss-native-sources-')).sort(),before);assert.equal(readFileSync(f.archive,'utf8'),'tampered');
});
test('inventory lock drift, duplicates, foreign sources and absent versions fail closed',t=>{
 const f=fixture(t);f.inventory.lockSha256='0'.repeat(64);f.save();assert.throws(f.run,/inventory mismatch/);f.inventory.lockSha256=sha(f.lock);
 f.inventory.dependencies.push({...f.inventory.dependencies[0]});f.save();assert.throws(f.run,/mapping mismatch/);f.inventory.dependencies.pop();
 for(const [key,value]of [['name','../sample'],['version','2.0.0'],['source','git+https://example.invalid']]){const p=f.inventory.dependencies[0],saved=p[key];p[key]=value;f.save();assert.throws(f.run,/mapping mismatch/);p[key]=saved;}
});
test('archive symlink, directory, empty and oversized file rejected without reading link target',t=>{
 const f=fixture(t);rmSync(f.archive);symlinkSync(f.lockPath,f.archive);assert.throws(f.run);rmSync(f.archive);mkdirSync(f.archive);assert.throws(f.run,/size\/type/);rmSync(f.archive,{recursive:true});writeFileSync(f.archive,'');assert.throws(f.run,/size\/type/);writeFileSync(f.archive,Buffer.alloc(16*1024*1024+1));assert.throws(f.run,/size\/type/);assert.deepEqual(readFileSync(f.lockPath),f.lock);
});
test('generated-lock reader rejects duplicate, escaped and unsupported identities or sections',()=>{
 const good='version = 4\n[[package]]\nname = "a"\nversion = "1"\n';assert.equal(sourceLockEntries(Buffer.from(good)).get('a@1').name,'a');
 for(const bad of [good+'name = "b"\n',good+'[[package]]\nname = "a"\nversion = "1"\n',good+'[metadata]\n',good.replace('"a"','"../a"'),good.replace('"a"','"a\\n"'),good.replace('version = 4','version = 3'), 'version = 4\n'+good, 'unknown = 1\n'+good])assert.throws(()=>sourceLockEntries(Buffer.from(bad)));
});
test('stager has no downloader, archive extraction, application launch or release switch',()=>{
 const code=readFileSync(new URL('../desktop/stage-native-sources.mjs',import.meta.url),'utf8');assert.doesNotMatch(code,/fetch\(|spawnSync|execSync|child_process|https\.request/);for(const text of ['O_NOFOLLOW','O_NONBLOCK','128*1024*1024',"flag:'wx'",'published:false','complete:false'])assert.ok(code.includes(text));
});

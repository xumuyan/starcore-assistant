import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync,readdirSync,symlinkSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {collectLockedSources,downloadArchive,lockedPackages} from '../desktop/collect-locked-sources.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const source='registry+https://github.com/rust-lang/crates.io-index';
function fixture(t){const root=mkdtempSync(join(tmpdir(),'moss-lock-collection-test-'));t.after(()=>rmSync(root,{recursive:true,force:true}));const cache=join(root,'cache'),output=join(root,'out'),lockPath=join(root,'Cargo.lock');mkdirSync(cache);mkdirSync(output);const bytes=Buffer.from('synthetic locked bytes');const lock='version = 4\n'+['one','two'].map(name=>`[[package]]\nname = "${name}"\nversion = "1.0.0"\nsource = "${source}"\nchecksum = "${sha(bytes)}"\n`).join('');writeFileSync(lockPath,lock);return {cache,output,lockPath,bytes,run:options=>collectLockedSources({cache,output,lockPath,...options})};}
test('lock-wide collection preserves verified partial archives and resumes only missing bytes',async t=>{
 const f=fixture(t);writeFileSync(join(f.cache,'one-1.0.0.crate'),f.bytes);await assert.rejects(f.run(),/unavailable offline/);assert.deepEqual(readFileSync(join(f.output,'archives/one-1.0.0.crate')),f.bytes);assert.ok(!readdirSync(f.output).includes('sources.json'));
 let calls=0;const result=await f.run({download:true,request:async(url,options)=>{calls++;assert.equal(url,'https://static.crates.io/crates/two/two-1.0.0.crate');assert.equal(options.redirect,'error');assert.ok(options.signal);return new Response(f.bytes);}});assert.equal(calls,1);assert.equal(result.packages,2);
 await f.run({download:true,request:()=>{throw Error('must not refetch');}});const m=JSON.parse(readFileSync(join(f.output,'sources.json')));assert.equal(m.scope,'cargo-lock-registry-packages-not-resolve-or-link-map');assert.equal(m.complete,false);assert.equal(m.published,false);assert.equal(m.built,false);assert.ok(m.archives.every(p=>p.licenseReview==='pending'));assert.equal(statSync(join(f.output,'archives/two-1.0.0.crate')).mode&511,384);
});
test('checksum drift, foreign locks, links and unknown members fail without overwriting archives',async t=>{
 const f=fixture(t);writeFileSync(join(f.cache,'one-1.0.0.crate'),f.bytes);await assert.rejects(f.run());const original=readFileSync(f.lockPath);writeFileSync(f.lockPath,original.toString().replace('two','three'));await assert.rejects(f.run(),/lock mismatch/);writeFileSync(f.lockPath,original);
 const path=join(f.output,'archives/one-1.0.0.crate');writeFileSync(path,'drift');await assert.rejects(f.run(),/checksum/);assert.equal(readFileSync(path,'utf8'),'drift');rmSync(path);symlinkSync(join(f.cache,'one-1.0.0.crate'),path);await assert.rejects(f.run());rmSync(path);writeFileSync(join(f.output,'foreign'),'x');await assert.rejects(f.run(),/unknown collection/);
});
test('bounded HTTPS reader rejects status, size, truncation and checksum and cancels body',async()=>{
 const bytes=Buffer.from('synthetic'),p={name:'safe',version:'1.0.0+meta',checksum:sha(bytes)};let cancelled=0;
 const response=(chunks,headers={})=>({status:200,headers:new Headers(headers),body:{getReader(){let i=0;return {async read(){return i<chunks.length?{value:chunks[i++],done:false}:{done:true};},async cancel(){cancelled++;},releaseLock(){}};}}});
 for(const r of [{status:302},response([bytes],{'content-length':'99'}),response([Buffer.from('wrong')]),response([Buffer.alloc(16*1024*1024+1)])])await assert.rejects(downloadArchive(p,{request:async()=>r}));
 assert.equal(cancelled,3);let deniedCancelled=false;await assert.rejects(downloadArchive(p,{request:async()=>({status:403,body:{async cancel(){deniedCancelled=true;}}})}));assert.equal(deniedCancelled,true);await assert.rejects(downloadArchive(p,{request:async()=>response([] ,{'content-length':'16777217'})}));
 assert.deepEqual(await downloadArchive(p,{request:async(url)=>{assert.match(url,/1\.0\.0%2Bmeta\.crate$/);return response([bytes]);}}),bytes);
});
test('lock collection rejects non-registry sources and absent checksums',()=>{
 const lock=`version = 4\n[[package]]\nname = "a"\nversion = "1"\nsource = "${source}"\n`;
 assert.throws(()=>lockedPackages(Buffer.from(lock)),/unsupported/);assert.throws(()=>lockedPackages(Buffer.from(lock.replace(source,'git+https://example.invalid'))),/unsupported/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync,symlinkSync,realpathSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {verifyBundleNotices,FRONTEND_NOTICE_RESOURCE} from '../desktop/bundle-notices.mjs';
function fixture(t){
 const dir=realpathSync(mkdtempSync(join(tmpdir(),'moss-bundle-notices-')));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const app=join(dir,'Probe.app'),source=join(dir,'source.txt'),dest=join(app,FRONTEND_NOTICE_RESOURCE),bytes=Buffer.from('copyright\r\n许可\n');
 mkdirSync(join(app,'Contents/Resources'),{recursive:true});writeFileSync(source,bytes);writeFileSync(dest,bytes);return{dir,app,source,dest,bytes};
}
test('bundle notice check preserves exact raw bytes and records scoped resource evidence',t=>{
 const f=fixture(t),before=readFileSync(f.dest);const r=verifyBundleNotices(f.app,f.source);
 assert.deepEqual(r,{path:FRONTEND_NOTICE_RESOURCE,bytes:f.bytes.length,sha256:createHash('sha256').update(f.bytes).digest('hex'),acceptance:'frontend-notice-resource-byte-match-only'});
 assert.deepEqual(readFileSync(f.dest),before);assert.deepEqual(readFileSync(f.source),before);
 writeFileSync(f.dest,'changed');assert.throws(()=>verifyBundleNotices(f.app,f.source),/differs/);
});
test('bundle notice check refuses absent, empty, directory, oversized and linked resources',t=>{
 const f=fixture(t);
 for(const file of [f.source,f.dest]){
  rmSync(file);assert.throws(()=>verifyBundleNotices(f.app,f.source));
  writeFileSync(file,'');assert.throws(()=>verifyBundleNotices(f.app,f.source),/size\/type/);
  writeFileSync(file,Buffer.alloc(16*1024*1024+1));assert.throws(()=>verifyBundleNotices(f.app,f.source),/size\/type/);
  rmSync(file);mkdirSync(file);assert.throws(()=>verifyBundleNotices(f.app,f.source),/size\/type/);rmSync(file,{recursive:true});
  symlinkSync(file===f.source?f.dest:f.source,file);assert.throws(()=>verifyBundleNotices(f.app,f.source),/link rejected/);rmSync(file);writeFileSync(file,f.bytes);
 }
 const linked=join(f.dir,'linked.app');symlinkSync(f.app,linked);assert.throws(()=>verifyBundleNotices(linked,f.source),/link rejected/);
});
test('Tauri maps the generated notice as a standalone resource and both build paths verify after sealing',()=>{
 const read=p=>readFileSync(new URL('../desktop/'+p,import.meta.url),'utf8');
 assert.deepEqual(JSON.parse(read('src-tauri/tauri.conf.json')).bundle.resources,{'../../dist/desktop-probe/THIRD_PARTY_LICENSES.txt':'THIRD_PARTY_LICENSES.txt'});
 for(const file of ['package-probe.mjs','build-runtime-probe.mjs']){
  const s=read(file);assert.ok(s.includes('frontendNotices'));assert.ok(s.includes('verifyBundleNotices('));
  assert.ok(s.lastIndexOf('verifyBundleNotices(')>s.indexOf("['--force',"));
  assert.ok(s.lastIndexOf('verifyBundleNotices(')<s.lastIndexOf('assertStableSource(before,'));
 }
});

import { createRestoreTestScope } from '../test-helpers/restore-test-scope.mjs';
import { Worker } from 'node:worker_threads';
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, realpathSync, rmSync, readdirSync, readFileSync, writeFileSync, chmodSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createServiceAdapter } from '../desktop/sidecar/service-adapter.mjs';
import { recoverSession } from '../desktop/sidecar/recover-session.mjs';
import { validateWal } from '../desktop/sidecar/wal-validation.mjs';
const vaultUrl=new URL('../src/assistant-vault.mjs',import.meta.url).href;
async function fixture(t){
 const root=realpathSync(mkdtempSync(join(tmpdir(),'moss-wal-')));
 const scope=createRestoreTestScope(t.signal,()=>rmSync(root,{recursive:true,force:true}));t.after(()=>scope.close());
 const recover=({signal:external,...options}={})=>scope.run(signal=>recoverSession(root,id,{...options,signal:external?AbortSignal.any([signal,external]):signal}));
 const a=createServiceAdapter({root,emit(){}});await a.start();await a.text('synthetic base');const id=a.retainedSession();await a.close();
 const dir=join(root,id,'assistant'),path=join(dir,'conversations.sqlite');
 const child=spawnSync(process.execPath,['--input-type=module','-e',`import{DatabaseSync}from'node:sqlite';import{LocalVault}from ${JSON.stringify(vaultUrl)};const d=new DatabaseSync(process.argv[1]),v=new LocalVault(process.argv[2]);d.exec('PRAGMA journal_mode=WAL;PRAGMA wal_autocheckpoint=0;');d.prepare('INSERT INTO sealed_messages(id,data) VALUES(?,?)').run(2,v.seal({role:'assistant',content:'synthetic WAL committed'},'message/2'));d.exec('PRAGMA cache_size=1;BEGIN IMMEDIATE;');const q=d.prepare('INSERT INTO sealed_messages(id,data) VALUES(?,?)');for(let i=3;i<40;i++)q.run(i,Buffer.alloc(16384,7));process.kill(process.pid,'SIGKILL');`,path,dir],{timeout:3000,encoding:'utf8'});
 assert.equal(child.error,undefined);assert.equal(child.signal,'SIGKILL');
 const wal=join(dir,'conversations.sqlite-wal'),shm=join(dir,'conversations.sqlite-shm');assert.ok(readFileSync(wal).length>32);
 const snapshot=()=>Object.fromEntries(readdirSync(dir).sort().map(n=>[n,readFileSync(join(dir,n))]));
 return {root,id,dir,wal,shm,snapshot,recover,scope};
}
test('real killed WAL writer recovers committed frames only and rebuilds SHM without changing sources',{timeout:5000},async t=>{
 const f=await fixture(t),before=f.snapshot();assert.ok(validateWal(f.wal).frames>1);
 const id=await f.recover(),events=[],a=createServiceAdapter({root:f.root,resume:id,emit:e=>events.push(e)});await f.scope.run(async signal=>{signal.throwIfAborted();const abort=()=>{void a.close();};signal.addEventListener('abort',abort,{once:true});try{await a.start();signal.throwIfAborted();a.readHistory(Number.MAX_SAFE_INTEGER);}finally{signal.removeEventListener('abort',abort);await a.close();}});
 assert.deepEqual(events.find(e=>e.type==='history').messages.map(m=>m.content),['synthetic base','synthetic WAL committed']);
 assert.deepEqual(readdirSync(join(f.root,id,'assistant')).sort(),['conversations.sqlite','master.key']);assert.deepEqual(f.snapshot(),before);
 rmSync(f.shm);const noIndex=f.snapshot();await f.recover();assert.deepEqual(f.snapshot(),noIndex);
});
test('damaged, truncated or mismatched WAL cannot silently fall back to older history',{timeout:5000},async t=>{
 const f=await fixture(t),original=readFileSync(f.wal);
 for(const mode of ['header','page','salt','checksum','truncated','empty','version']){
  t.signal.throwIfAborted();let bad=Buffer.from(original);
  if(mode==='header')bad[0]^=1;if(mode==='page')bad.writeUInt32BE(513,8);if(mode==='salt')bad[40]^=1;
  if(mode==='checksum')bad[bad.length-1]^=1;if(mode==='truncated')bad=bad.subarray(0,bad.length-1);if(mode==='empty')bad=Buffer.alloc(0);if(mode==='version')bad[7]^=1;
  writeFileSync(f.wal,bad);const before=f.snapshot(),names=readdirSync(f.root);assert.throws(()=>validateWal(f.wal));await assert.rejects(f.recover());t.signal.throwIfAborted();assert.deepEqual(f.snapshot(),before);assert.deepEqual(readdirSync(f.root),names);
 }
});
test('unsafe or mixed WAL companions fail closed and cancellation keeps original files',{timeout:5000},async t=>{
 const f=await fixture(t),shm=readFileSync(f.shm);
 for(const mode of ['journal','mode','link']){
  t.signal.throwIfAborted();if(mode==='journal')writeFileSync(join(f.dir,'conversations.sqlite-journal'),'synthetic',{mode:0o600});
  if(mode==='mode')chmodSync(f.shm,0o644);
  if(mode==='link'){rmSync(f.shm);symlinkSync(join(f.dir,'master.key'),f.shm);}
  const before=f.snapshot();await assert.rejects(f.recover());t.signal.throwIfAborted();assert.deepEqual(f.snapshot(),before);
  rmSync(join(f.dir,'conversations.sqlite-journal'),{force:true});rmSync(f.shm);writeFileSync(f.shm,shm,{mode:0o600});
 }
 const before=f.snapshot(),c=new AbortController(),work=f.recover({signal:c.signal});c.abort();await assert.rejects(work,{name:'AbortError'});assert.deepEqual(f.snapshot(),before);assert.equal(readdirSync(f.root).some(n=>n.startsWith('recovery-')),false);
});

test('WAL checksums support either byte order and reject absent commit or excessive page allocation',async t=>{
 const f=await fixture(t),original=readFileSync(f.wal),page=original.readUInt32BE(8);
 const seal=(bytes,big)=>{bytes.writeUInt32BE(big?0x377f0683:0x377f0682,0);let a=0,b=0;const sum=part=>{for(let i=0;i<part.length;i+=8){a=(a+(big?part.readUInt32BE(i):part.readUInt32LE(i))+b)>>>0;b=(b+(big?part.readUInt32BE(i+4):part.readUInt32LE(i+4))+a)>>>0;}};sum(bytes.subarray(0,24));bytes.writeUInt32BE(a,24);bytes.writeUInt32BE(b,28);for(let p=32;p<bytes.length;p+=page+24){sum(bytes.subarray(p,p+8));sum(bytes.subarray(p+24,p+24+page));bytes.writeUInt32BE(a,p+16);bytes.writeUInt32BE(b,p+20);}return bytes;};
 for(const big of [false,true]){writeFileSync(f.wal,seal(Buffer.from(original),big));assert.ok(validateWal(f.wal).frames>1);}
 const noCommit=Buffer.from(original);for(let p=32;p<noCommit.length;p+=page+24)noCommit.writeUInt32BE(0,p+4);writeFileSync(f.wal,seal(noCommit,false));assert.throws(()=>validateWal(f.wal));
 const huge=Buffer.from(original);huge.writeUInt32BE(0xffffffff,32);writeFileSync(f.wal,seal(huge,false));assert.throws(()=>validateWal(f.wal));
});

test('a valid WAL cannot be silently ignored by a database in DELETE mode or with a different page size',{timeout:5000},async t=>{
 const f=await fixture(t),path=join(f.dir,'conversations.sqlite'),original=readFileSync(path);
 for(const mode of ['delete','page']){t.signal.throwIfAborted();const bad=Buffer.from(original);if(mode==='delete'){bad[18]=1;bad[19]=1;}else bad.writeUInt16BE(8192,16);writeFileSync(path,bad);const before=f.snapshot();await assert.rejects(f.recover());t.signal.throwIfAborted();assert.deepEqual(f.snapshot(),before);}
});

test('WAL scope cancellation waits actual recovery worker exit before root removal',{timeout:5000},async t=>{
 const f=await fixture(t),before=f.snapshot(),controller=new AbortController();let exits=0,terminations=0;
 const terminate=Worker.prototype.terminate;
 t.mock.method(Worker.prototype,'terminate',function(...args){
  terminations++;this.once('exit',()=>exits++);return Reflect.apply(terminate,this,args);
 });
 const work=f.recover({signal:controller.signal});
 // scope reserves work in a microtask. Abort after the synchronous recovery
 // launch, before any worker receipt; no sleep, polling or shortened deadline.
 await Promise.resolve();controller.abort();
 await assert.rejects(work,{name:'AbortError'});
 assert.equal(terminations,1);assert.equal(exits,1);
 assert.deepEqual(f.snapshot(),before);assert.equal(readdirSync(f.root).some(n=>n.startsWith('recovery-')),false);
 await f.scope.close();assert.throws(()=>readdirSync(f.root),{code:'ENOENT'});
 assert.equal(exits,1);assert.throws(()=>f.recover(),{name:'AbortError'});
});

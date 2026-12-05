import {spawnResultDiagnostic} from '../test-helpers/spawn-result-diagnostic.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, realpathSync, rmSync, readFileSync, readdirSync, writeFileSync, chmodSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { createServiceAdapter } from '../desktop/sidecar/service-adapter.mjs';
import { recoverSession } from '../desktop/sidecar/recover-session.mjs';
import { validateInWorker } from '../desktop/sidecar/restore-worker.mjs';
import { createRequestSession } from '../desktop/sidecar/request-session.mjs';
async function fixture(t) {
 const root=realpathSync(mkdtempSync(join(tmpdir(),'moss-recovery-')));
 t.after(()=>rmSync(root,{recursive:true,force:true}));
 const a=createServiceAdapter({root,emit(){}});await a.start();await a.text('synthetic committed crash history');const id=a.retainedSession();await a.close();
 const dir=join(root,id,'assistant'),path=join(dir,'conversations.sqlite');
 // Force dirty pages to disk within an uncommitted rollback transaction, then
 // kill this exact owned child. No shell or installed-product process is touched.
 const result=spawnSync(process.execPath,['--input-type=module','-e',`import {DatabaseSync} from 'node:sqlite';const db=new DatabaseSync(process.argv[1]);db.exec('PRAGMA journal_mode=DELETE; PRAGMA cache_size=1; BEGIN IMMEDIATE;');const insert=db.prepare('INSERT INTO sealed_messages(id,data) VALUES(?,?)');for(let i=2;i<100;i++)insert.run(i,Buffer.alloc(16384,7));process.kill(process.pid,'SIGKILL');`,path],{encoding:'utf8',timeout:3000});
 assert.equal(result.error,undefined,spawnResultDiagnostic(result,3000));assert.equal(result.signal,'SIGKILL');
 assert.ok(readdirSync(dir).includes('conversations.sqlite-journal'));
 // SQLite journals inherit the database's private permissions.
 const snapshot=()=>Object.fromEntries(readdirSync(dir).sort().map(n=>[n,readFileSync(join(dir,n))]));
 return {root,id,dir,snapshot};
}
test('real hot-journal crash recovers only a copy, authenticates committed data and leaves originals byte-identical',{timeout:5000},async t=>{
 const f=await fixture(t),before=f.snapshot();await assert.rejects(validateInWorker(f.root,f.id));
 const recovered=await recoverSession(f.root,f.id);assert.notEqual(recovered,f.id);await validateInWorker(f.root,recovered);
 const events=[],a=createServiceAdapter({root:f.root,resume:recovered,emit:e=>events.push(e)});await a.start();a.readHistory(Number.MAX_SAFE_INTEGER);await a.close();
 assert.equal(events.find(e=>e.type==='history').messages.length,1);assert.equal(events.find(e=>e.type==='history').messages[0].content,'synthetic committed crash history');
 assert.deepEqual(f.snapshot(),before);assert.equal(readdirSync(f.root).some(n=>n.startsWith('recovery-')),false);
});
test('unsupported files, unsafe journals and failed copied authentication never publish or modify source',{timeout:5000},async t=>{
 const f=await fixture(t);const key=join(f.dir,'master.key'),journal=join(f.dir,'conversations.sqlite-journal');
 for(const mode of ['wal','permission','wrong-key','link']) {
  const old=readFileSync(key),j=readFileSync(journal);
  if(mode==='wal')writeFileSync(join(f.dir,'conversations.sqlite-wal'),'synthetic',{mode:0o600});
  if(mode==='permission')chmodSync(journal,0o644);
  if(mode==='wrong-key')writeFileSync(key,Buffer.alloc(32,42));
  if(mode==='link'){rmSync(journal);symlinkSync(key,journal);}
  const before=f.snapshot(),names=readdirSync(f.root);await assert.rejects(recoverSession(f.root,f.id));assert.deepEqual(f.snapshot(),before);assert.deepEqual(readdirSync(f.root),names);
  rmSync(join(f.dir,'conversations.sqlite-wal'),{force:true});rmSync(journal);writeFileSync(journal,j,{mode:0o600});writeFileSync(key,old);
 }
});
test('pre-cancel and active cancellation retain source and remove only owned staging after worker exit',{timeout:5000},async t=>{
 const f=await fixture(t),before=f.snapshot(),names=readdirSync(f.root),c=new AbortController();c.abort();
 await assert.rejects(recoverSession(f.root,f.id,{signal:c.signal}),{name:'AbortError'});assert.deepEqual(readdirSync(f.root),names);
 const active=new AbortController(),work=recoverSession(f.root,f.id,{signal:active.signal});active.abort();await assert.rejects(work,{name:'AbortError'});
 assert.deepEqual(f.snapshot(),before);assert.deepEqual(readdirSync(f.root),names);
});
test('typed request recovery stays offline, uses ACK and changes authority to the authenticated copy',{timeout:5000},async t=>{
 const f=await fixture(t),before=f.snapshot(),session=createRequestSession({root:f.root});await session.start();t.after(()=>session.close());let seq=0;
 const send=(type,rest={})=>session.execute({session:session.session,sequence:++seq,type,...rest});
 async function drain(){const events=[];const deadline=performance.now()+3000;while(performance.now()<deadline){const r=send('poll');if(r.event){events.push(r.event);send('ack',{request:r.event.request,revision:r.event.revision});}if(!r.activeRequest&&!r.queued)return {r,events};await new Promise(r=>setTimeout(r,5));}assert.fail('recovery drain deadline');}
 send('recover',{id:f.id});const recovered=await drain();assert.equal(recovered.r.completion.outcome,'completed');const id=recovered.events.find(e=>e.type==='storage').id;assert.notEqual(id,f.id);
 send('history',{before:Number.MAX_SAFE_INTEGER});assert.equal((await drain()).events[0].messages[0].content,'synthetic committed crash history');
 send('recover',{id});assert.equal((await drain()).r.completion.outcome,'failed');
 send('configure',{enabled:true,key:'synthetic-no-request',model:'model'});await drain();send('recover',{id:f.id});assert.equal((await drain()).r.completion.outcome,'failed');
 assert.deepEqual(f.snapshot(),before);await session.close();
});

test('request cancellation holds recovery slot through actual work and failed selection preserves authority',{timeout:5000},async t=>{
 const f=await fixture(t),before=f.snapshot(),session=createRequestSession({root:f.root});await session.start();t.after(()=>session.close());let sequence=0;
 const send=(type,extra={})=>session.execute({session:session.session,sequence:sequence+1,type,...extra});
 const exec=(type,extra)=>{const r=send(type,extra);sequence++;return r;};
 exec('storage');await new Promise(r=>setImmediate(r));const storage=exec('poll').event;exec('ack',{request:storage.request,revision:storage.revision});
 exec('recover',{id:f.id});await new Promise(r=>setImmediate(r));assert.throws(()=>send('storage'),/draining/);
 exec('cancel',{request:2});assert.throws(()=>send('storage'),/draining/);
 const deadline=performance.now()+3000;let done;
 while(performance.now()<deadline){done=exec('poll');if(!done.activeRequest)break;await new Promise(r=>setTimeout(r,5));}
 assert.equal(done.activeRequest,null);assert.equal(done.completion.outcome,'cancelled');assert.equal(done.queued,0);
 exec('storage');await new Promise(r=>setImmediate(r));assert.equal(exec('poll').event.id,storage.id);
 assert.deepEqual(f.snapshot(),before);assert.equal(readdirSync(f.root).some(n=>n.startsWith('recovery-')),false);await session.close();
});

test('cleanup I/O failure after publication preserves returned copy ID and never removes source or published data',{timeout:5000},async t=>{
 const f=await fixture(t),before=f.snapshot(),attempts=[];
 const recovered=await recoverSession(f.root,f.id,{remove(path,options){attempts.push({path,options});throw Object.assign(new Error('synthetic cleanup failure'),{code:'EACCES'});}});
 assert.notEqual(recovered,f.id);await validateInWorker(f.root,recovered);
 assert.equal(attempts.length,1);assert.ok(attempts[0].path.startsWith(join(f.root,'recovery-')));
 assert.deepEqual(attempts[0].options,{recursive:true,force:true});
 assert.deepEqual(readdirSync(attempts[0].path),[f.id]);
 assert.deepEqual(readdirSync(join(attempts[0].path,f.id)),[]);
 assert.deepEqual(f.snapshot(),before);
 const events=[],a=createServiceAdapter({root:f.root,resume:recovered,emit:e=>events.push(e)});
 try {await a.start();a.readHistory(Number.MAX_SAFE_INTEGER);
  assert.deepEqual(events.find(e=>e.type==='history').messages.map(m=>m.content),['synthetic committed crash history']);
 } finally {await a.close();}
 assert.equal(readdirSync(f.root).filter(n=>n.startsWith('service-')).length,2);
});

test('cleanup I/O failure cannot replace validation failure or cancellation after worker drain',{timeout:5000},async t=>{
 for(const cancel of [false,true]) {
  const f=await fixture(t),controller=new AbortController(),attempts=[];
  if(!cancel)writeFileSync(join(f.dir,'master.key'),Buffer.alloc(32,42));
  const before=f.snapshot(),reason=new Error('synthetic cancellation');
  const work=recoverSession(f.root,f.id,{signal:controller.signal,remove(path){attempts.push(path);throw new Error('synthetic cleanup failure');}});
  if(cancel)controller.abort(reason);
  await assert.rejects(work,error=>cancel ? error===reason : error.message==='invalid retained session');
  assert.equal(attempts.length,1);assert.ok(attempts[0].startsWith(join(f.root,'recovery-')));
  assert.deepEqual(f.snapshot(),before);assert.equal(readdirSync(f.root).filter(n=>n.startsWith('service-')).length,1);
  assert.equal(readdirSync(f.root).filter(n=>n.startsWith('recovery-')).length,1);
 }
});

test('recovery flushes copied files before rename and destination/source parents before success',{timeout:5000},async t=>{
 const {syncRecoveryNode}=await import('../desktop/sidecar/recovery-sync.mjs');
 const f=await fixture(t),before=f.snapshot(),calls=[];
 const recovered=await recoverSession(f.root,f.id,{sync(path){calls.push(path);return syncRecoveryNode(path);}});
 const stage=calls[0].slice(0,-`/${f.id}/assistant/conversations.sqlite`.length);
 assert.deepEqual(calls,[join(stage,f.id,'assistant','conversations.sqlite'),join(stage,f.id,'assistant','master.key'),join(stage,f.id,'assistant'),join(f.root,recovered),join(stage,f.id),f.root]);
 assert.deepEqual(f.snapshot(),before);await validateInWorker(f.root,recovered);
});
for(const point of [1,2,3,4,5,6])test(`sync failure at step ${point} preserves original and respects rename publication`,{timeout:5000},async t=>{
 const f=await fixture(t),before=f.snapshot(),failure=new Error('synthetic sync failure');let count=0;
 await assert.rejects(recoverSession(f.root,f.id,{async sync(){await new Promise(r=>setImmediate(r));if(++count===point)throw failure;}}),e=>e===failure);
 assert.equal(count,point);assert.deepEqual(f.snapshot(),before);
 const published=readdirSync(f.root).filter(n=>n.startsWith('service-')&&n!==f.id);
 assert.equal(published.length,point<=3?0:1);
 assert.equal(readdirSync(f.root).some(n=>n.startsWith('recovery-')),false);
 if(published.length)await validateInWorker(f.root,published[0]);
});
test('cancel during pre-publication sync removes owned copy, late cancel leaves completed publication',{timeout:5000},async t=>{
 const f=await fixture(t),before=f.snapshot(),early=new AbortController(),late=new AbortController();let count=0;
 await assert.rejects(recoverSession(f.root,f.id,{signal:early.signal,sync(){early.abort();}}),{name:'AbortError'});
 assert.deepEqual(readdirSync(f.root),[f.id]);
 const id=await recoverSession(f.root,f.id,{signal:late.signal,sync(){if(++count===4)late.abort();}});
 assert.equal(count,6);await validateInWorker(f.root,id);assert.deepEqual(f.snapshot(),before);
});

for(const point of [1,4])test(`pending asynchronous sync ${point} holds recovery through cancellation and actual settlement`,{timeout:5000},async t=>{
 const f=await fixture(t),before=f.snapshot(),c=new AbortController();let release,entered,count=0,settled=false;
 const reached=new Promise(r=>entered=r),blocked=new Promise(r=>release=r);
 const work=recoverSession(f.root,f.id,{signal:c.signal,async sync(){if(++count===point){entered();await blocked;}}});
 void work.then(()=>settled=true,()=>settled=true);
 const outcome=point===1?assert.rejects(work,{name:'AbortError'}):work;
 try {
  await reached;c.abort();await new Promise(r=>setImmediate(r));assert.equal(settled,false);
  assert.equal(readdirSync(f.root).filter(n=>n.startsWith('recovery-')).length,1);
  assert.equal(readdirSync(f.root).filter(n=>n.startsWith('service-')).length,point===1?1:2);
 } finally {release();}
 const id=await outcome;assert.equal(settled,true);assert.deepEqual(f.snapshot(),before);
 assert.equal(readdirSync(f.root).some(n=>n.startsWith('recovery-')),false);
 if(point===4){assert.equal(count,6);await validateInWorker(f.root,id);}else assert.equal(count,1);
});

for(const mode of ['published','invalid','cancelled'])test(`pending async cleanup retains recovery ownership and primary ${mode} result`,{timeout:5000},async t=>{
 const f=await fixture(t),controller=new AbortController(),reason=Error('synthetic cancel before cleanup');
 if(mode==='invalid')writeFileSync(join(f.dir,'master.key'),Buffer.alloc(32,42));
 const before=f.snapshot();let release,entered,settled=false,owned,attempts=0;
 const gate=new Promise(r=>release=r),reached=new Promise(r=>entered=r);
 const work=recoverSession(f.root,f.id,{signal:controller.signal,async remove(path,options){
  attempts++;owned=path;assert.deepEqual(options,{recursive:true,force:true});entered();await gate;
  if(mode==='invalid')throw Error('synthetic async cleanup failure');
  const {rm}=await import('node:fs/promises');await rm(path,options);
 }});
 const observed=work.then(value=>{settled=true;return {value};},error=>{settled=true;return {error};});
 if(mode==='cancelled')controller.abort(reason);
 try {
  await reached;await new Promise(r=>setImmediate(r));assert.equal(settled,false);
  assert.ok(owned.startsWith(join(f.root,'recovery-')));assert.ok(readdirSync(f.root).includes(owned.slice(f.root.length+1)));
  controller.abort(reason);await new Promise(r=>setImmediate(r));assert.equal(settled,false);
 } finally {release();await observed;}
 const result=await observed;assert.equal(attempts,1);assert.deepEqual(f.snapshot(),before);
 if(mode==='published'){assert.equal(result.error,undefined,spawnResultDiagnostic(result,3000));await validateInWorker(f.root,result.value);}
 else if(mode==='invalid')assert.equal(result.error.message,'invalid retained session');
 else assert.equal(result.error,reason);
 assert.equal(readdirSync(f.root).some(n=>n.startsWith('recovery-')),mode==='invalid');
});

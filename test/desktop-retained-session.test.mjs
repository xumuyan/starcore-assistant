import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, realpathSync, rmSync, readFileSync, writeFileSync, readdirSync, unlinkSync, symlinkSync, linkSync, chmodSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createServiceAdapter } from '../desktop/sidecar/service-adapter.mjs';
import { validRetainedSession } from '../desktop/sidecar/retained-session.mjs';
const text='synthetic retained history';
async function fixture(t) {
 const root=realpathSync(mkdtempSync(join(tmpdir(),'moss-retained-')));t.after(()=>rmSync(root,{recursive:true,force:true}));
 const first=createServiceAdapter({root,emit(){}});t.after(()=>first.close());
 assert.equal(first.retainedSession(),null);await first.start();await first.text(text);const id=first.retainedSession();await first.close();
 return {root,id,dir:join(root,id,'assistant')};
}
test('explicit reopen decrypts actual closed history, stays offline, and default start is still fresh',async t=>{
 const {root,id,dir}=await fixture(t), events=[];
 const key=readFileSync(join(dir,'master.key'));
 const restored=createServiceAdapter({root,resume:id,emit:e=>events.push(e)});t.after(()=>restored.close());
 assert.equal(restored.retainedSession(),null);await restored.start();
 assert.equal(restored.status().network,false);assert.equal(restored.status().audio,false);assert.equal(restored.status().codex,false);
 assert.equal(events.find(e=>e.type==='configured').hasGateway,false);
 restored.readHistory(Number.MAX_SAFE_INTEGER);assert.deepEqual(events.at(-1).messages.map(m=>m.content),[text]);
 await restored.text('synthetic next');await restored.close();assert.deepEqual(readFileSync(join(dir,'master.key')),key);
 assert.equal(readFileSync(join(dir,'conversations.sqlite')).includes(Buffer.from(text)),false);
 const freshEvents=[],fresh=createServiceAdapter({root,emit:e=>freshEvents.push(e)});t.after(()=>fresh.close());await fresh.start();
 assert.notEqual(fresh.retainedSession(),id);fresh.readHistory(Number.MAX_SAFE_INTEGER);assert.deepEqual(freshEvents.at(-1).messages,[]);await fresh.close();
});
test('restore IDs are bounded local identifiers, never paths or implicit latest',()=>{
 for(const id of ['',null,1,'latest','../service-abc123','service-abc123/assistant','service-abc123\n','service-abcdefg']) {
 assert.equal(validRetainedSession(id),false);assert.throws(()=>createServiceAdapter({root:'/unused',resume:id,emit(){}}));
 }
 assert.equal(validRetainedSession('service-abc123'),true);
});
test('missing key or database fails before constructors and never creates replacement material',async t=>{
 for(const name of ['master.key','conversations.sqlite']) {
 const {root,id,dir}=await fixture(t);unlinkSync(join(dir,name));const names=readdirSync(dir),other=names[0],bytes=readFileSync(join(dir,other));
 const a=createServiceAdapter({root,resume:id,emit(){assert.fail('no events on rejected restore');}});
 await assert.rejects(a.start(),/isolated service start failed/);assert.equal(a.retainedSession(),null);await a.close();
 assert.deepEqual(readdirSync(dir),names);assert.deepEqual(readFileSync(join(dir,other)),bytes);
 }
});
test('key mismatch, corrupt database, insecure mode, links and legacy content fail without repair',async t=>{
 for(const kind of ['key','database','mode','symlink','hardlink','legacy']) {
 const {root,id,dir}=await fixture(t),key=join(dir,'master.key'),db=join(dir,'conversations.sqlite');
 if(kind==='key')writeFileSync(key,Buffer.alloc(32,7));
 if(kind==='database')writeFileSync(db,Buffer.from('not a database'));
 if(kind==='mode')chmodSync(key,0o644);
 if(kind==='symlink'){unlinkSync(key);symlinkSync(db,key);}
 if(kind==='hardlink')linkSync(key,join(root,'duplicate'));
 if(kind==='legacy')writeFileSync(join(dir,'history.json'),'[]');
 const before=readFileSync(db),mode=statSync(key).mode;
 const a=createServiceAdapter({root,resume:id,emit(){assert.fail('no rejected data publication');}});await assert.rejects(a.start());await a.close();
 assert.deepEqual(readFileSync(db),before);assert.equal(statSync(key).mode,mode);
 }
});
test('nonexistent explicit session never falls back to creating a new session',async t=>{
 const {root}=await fixture(t),before=readdirSync(root);
 const a=createServiceAdapter({root,resume:'service-AbC123',emit(){}});await assert.rejects(a.start());await a.close();assert.deepEqual(readdirSync(root),before);
});

test('restore validates ciphertext outside recent model context and preserves corrupt originals',async t=>{
 const {DatabaseSync}=await import('node:sqlite');const {root,id,dir}=await fixture(t),dbPath=join(dir,'conversations.sqlite');
 const writer=createServiceAdapter({root,resume:id,emit(){}});await writer.start();for(let i=0;i<45;i++)await writer.text(`synthetic bounded context ${i}`);await writer.close();
 const db=new DatabaseSync(dbPath);db.prepare('UPDATE sealed_messages SET data=? WHERE id=1').run(Buffer.alloc(40));db.close();
 const original=readFileSync(dbPath),key=readFileSync(join(dir,'master.key'));
 const a=createServiceAdapter({root,resume:id,emit(){assert.fail('corrupt history must not publish');}});await assert.rejects(a.start());await a.close();
 assert.deepEqual(readFileSync(dbPath),original);assert.deepEqual(readFileSync(join(dir,'master.key')),key);
});

test('separate Node lifetimes restore encrypted history without retaining network credentials',async t=>{
 const {spawnSync}=await import('node:child_process');
 const root=realpathSync(mkdtempSync(join(tmpdir(),'moss-retained-process-')));t.after(()=>rmSync(root,{recursive:true,force:true}));
 const module=new URL('../desktop/sidecar/service-adapter.mjs',import.meta.url).href;
 const run=(body,id='')=>spawnSync(process.execPath,['--input-type=module','--eval',`import assert from 'node:assert/strict';import {createServiceAdapter} from ${JSON.stringify(module)};const events=[];const a=createServiceAdapter({root:process.env.HOME,emit:e=>events.push(e),...(process.env.RESUME?{resume:process.env.RESUME}:{})});await a.start();${body}`],{env:{HOME:root,TMPDIR:root,RESUME:id},encoding:'utf8',timeout:5000});
 const first=run(`await a.text('synthetic process history');await a.configureChat({enabled:true,key:'synthetic-not-sent',model:'synthetic'});await a.close();console.log(a.retainedSession());`);
 assert.equal(first.error,undefined);assert.equal(first.signal,null);assert.equal(first.status,0);
 const id=first.stdout.trim();assert.equal(validRetainedSession(id),true);
 const second=run(`assert.equal(a.status().network,false);assert.equal(events.find(e=>e.type==='configured').hasGateway,false);a.readHistory(Number.MAX_SAFE_INTEGER);assert.deepEqual(events.at(-1).messages.map(m=>m.content),['synthetic process history']);await a.text('synthetic after restart');await a.close();console.log('RESTORE_PASS');`,id);
 assert.equal(second.error,undefined);assert.equal(second.signal,null);assert.equal(second.status,0);assert.equal(second.stdout,'RESTORE_PASS\n');
});

test('close during restore yields drains startup without publishing or constructing a service',async t=>{
 const {root,id,dir}=await fixture(t),before=readFileSync(join(dir,'conversations.sqlite')),events=[];
 const a=createServiceAdapter({root,resume:id,emit:e=>events.push(e)});
 const starting=a.start(); const rejected=assert.rejects(starting,/isolated service start failed/);
 const closing=a.close();assert.equal(a.close(),closing);assert.equal(a.status().phase,'draining');
 let closed=false;closing.then(()=>closed=true);await Promise.resolve();assert.equal(closed,false);
 await rejected;await closing;assert.equal(a.status().phase,'closed');assert.equal(a.retainedSession(),null);assert.deepEqual(events,[]);
 assert.deepEqual(readFileSync(join(dir,'conversations.sqlite')),before);
 const next=createServiceAdapter({root,resume:id,emit(){}});await next.start();await next.close();
});

test('validation yields between bounded row batches and abort closes its readonly database',async t=>{
 const {validateRetainedSession}=await import('../desktop/sidecar/retained-session.mjs');
 const {DatabaseSync}=await import('node:sqlite');const {LocalVault}=await import('../src/assistant-vault.mjs');
 const {root,id,dir}=await fixture(t),path=join(dir,'conversations.sqlite'),vault=new LocalVault(dir);
 const db=new DatabaseSync(path);const insert=db.prepare('INSERT INTO sealed_messages(id,data) VALUES (?,?)');
 db.exec('BEGIN');for(let id=2;id<=193;id++)insert.run(id,vault.seal({role:'user',content:'synthetic batch'},`message/${id}`));db.exec('COMMIT');db.close();
 const before=readFileSync(path);const controller=new AbortController();let ticks=0,stop=false;
 const tick=()=>{ticks++;if(!stop)setImmediate(tick);};setImmediate(tick);
 await validateRetainedSession(root,id);stop=true;assert.ok(ticks>=3,'must yield across 193 rows');
 const pending=validateRetainedSession(root,id,{signal:controller.signal});setImmediate(()=>controller.abort());
 await assert.rejects(pending,{name:'AbortError'});assert.deepEqual(readFileSync(path),before);
 const writer=new DatabaseSync(path);writer.exec('BEGIN EXCLUSIVE; ROLLBACK;');writer.close();
 await validateRetainedSession(root,id);
});

test('close during the initial restore yield never publishes history or resurrects readiness',async t=>{
 const {root,id,dir}=await fixture(t),before=readFileSync(join(dir,'conversations.sqlite')),events=[];
 const a=createServiceAdapter({root,resume:id,emit:e=>events.push(e)});const starting=a.start();
 const rejected=assert.rejects(starting,/isolated service start failed/);
 // start's microtask has entered the validator and is waiting on its first yield.
 await Promise.resolve();assert.equal(a.status().phase,'starting');
 const closing=a.close();assert.equal(a.status().phase,'draining');await rejected;await closing;
 assert.equal(a.status().phase,'closed');assert.deepEqual(events,[]);assert.equal(a.retainedSession(),null);
 assert.deepEqual(readFileSync(join(dir,'conversations.sqlite')),before);
});

test('close retains startup drain until noncooperative configure actually settles',async t=>{
 const {AssistantService}=await import('../src/assistant-service.mjs');const {root,id}=await fixture(t);
 const original=AssistantService.prototype.configure;let release,configured;
 const reached=new Promise(resolve=>configured=resolve);
 t.mock.method(AssistantService.prototype,'configure',async function(...args){await original.apply(this,args);configured();await new Promise(resolve=>release=resolve);});
 const a=createServiceAdapter({root,resume:id,emit(){}});const starting=a.start();await reached;
 let closed=false;const closing=a.close();closing.then(()=>closed=true);
 await new Promise(resolve=>setImmediate(resolve));assert.equal(closed,false);assert.equal(a.status().phase,'draining');
 assert.equal(a.close(),closing);assert.throws(()=>a.text('must reject'));assert.equal(a.retainedSession(),null);
 release();await starting;await closing;assert.equal(closed,true);assert.equal(a.status().phase,'closed');
});

test('pre-aborted restore never opens files or replaces missing data',async()=>{
 const {validateRetainedSession}=await import('../desktop/sidecar/retained-session.mjs');
 const controller=new AbortController();controller.abort();
 await assert.rejects(validateRetainedSession('/nonexistent-synthetic-root','service-AbC123',{signal:controller.signal}),{name:'AbortError'});
});

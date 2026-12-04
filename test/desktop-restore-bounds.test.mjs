import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, realpathSync, rmSync, readFileSync, statSync, truncateSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { DatabaseSync } from 'node:sqlite';
import { createServiceAdapter } from '../desktop/sidecar/service-adapter.mjs';
import { validateRetainedSession, RESTORE_ROW_QUERY } from '../desktop/sidecar/retained-session.mjs';
import { LocalVault } from '../src/assistant-vault.mjs';
async function fixture(t) {
 const root=realpathSync(mkdtempSync(join(tmpdir(),'moss-restore-bounds-')));
 t.after(()=>rmSync(root,{recursive:true,force:true}));
 const a=createServiceAdapter({root,emit(){}});await a.start();await a.text('synthetic bounds');const id=a.retainedSession();await a.close();
 const dir=join(root,id,'assistant');return {root,id,dir,path:join(dir,'conversations.sqlite')};
}
test('unsupported executable schema is rejected before opening mutable service constructors',async t=>{
 for(const sql of [
  'CREATE TRIGGER unexpected AFTER INSERT ON sealed_messages BEGIN DELETE FROM sealed_messages WHERE id!=new.id; END',
  'CREATE VIEW unexpected AS SELECT data FROM sealed_messages',
  'CREATE INDEX unexpected ON sealed_messages(data)',
 ]) {
  const {root,id,path}=await fixture(t),db=new DatabaseSync(path);db.exec(sql);db.close();const before=readFileSync(path);
  await assert.rejects(validateRetainedSession(root,id),/unsupported retained session/);
  assert.deepEqual(readFileSync(path),before);
 }
});
test('authenticated oversized row is refused without rewriting or truncating its original',async t=>{
 const {root,id,dir,path}=await fixture(t),vault=new LocalVault(dir),db=new DatabaseSync(path);
 db.prepare('UPDATE sealed_messages SET data=? WHERE id=1').run(vault.seal({role:'user',content:'x'.repeat(262144)},'message/1'));db.close();
 const before=readFileSync(path);await assert.rejects(validateRetainedSession(root,id),/restore limits exceeded/);assert.deepEqual(readFileSync(path),before);
});
test('file-size and key-size bounds are checked before database open and key allocation',async t=>{
 for(const which of ['database','key']) {
  const {root,id,dir,path}=await fixture(t),target=which==='key'?join(dir,'master.key'):path;
  truncateSync(target,which==='key'?1048576:67108865);const size=statSync(target).size;
  await assert.rejects(validateRetainedSession(root,id),which==='key'?/invalid retained session/:/restore limits exceeded/);
  assert.equal(statSync(target).size,size);
 }
});

test('fixed budget rejects totals and deadlines, yields by row count or slice time, never resets total time',async()=>{
 const {createRestoreBudget,RESTORE_LIMITS:L}=await import('../desktop/sidecar/restore-budget.mjs');
 assert.equal(Object.isFrozen(L),true);let now=0;let budget=createRestoreBudget(()=>now);
 for(let i=0;i<63;i++)assert.equal(budget.row(32),false);assert.equal(budget.row(32),true);budget.yielded();
 now=8;assert.equal(budget.row(32),true);budget.yielded();now=9999;budget.check();now=10000;
 assert.throws(()=>budget.check(),/deadline/);assert.throws(()=>budget.yielded(),/deadline/);
 budget=createRestoreBudget(()=>0);for(let i=0;i<L.rows;i++)budget.row(32);assert.throws(()=>budget.row(32),/limits/);
 budget=createRestoreBudget(()=>0);for(let i=0;i<L.ciphertextBytes/L.rowBytes;i++)budget.row(L.rowBytes);assert.throws(()=>budget.row(32),/limits/);
 for(const size of [31,L.rowBytes+1,NaN,Infinity,1.1])assert.throws(()=>createRestoreBudget(()=>0).row(size),/limits/);
});

test('exact row boundary authenticates, the next byte fails, and unsupported metadata schema is not repaired',async t=>{
 const {root,id,dir,path}=await fixture(t),vault=new LocalVault(dir);
 for(const delta of [0,1]) {
  const prefix=JSON.stringify({role:'user',content:''});
  const raw=Buffer.from(JSON.stringify({role:'user',content:'x'.repeat(262144-32-Buffer.byteLength(prefix)+delta)}));
  const sealed=vault.seal(raw,'message/1');assert.equal(sealed.length,262144+delta);
  const db=new DatabaseSync(path);db.prepare('UPDATE sealed_messages SET data=? WHERE id=1').run(sealed);db.close();
  if(delta)await assert.rejects(validateRetainedSession(root,id),/limits/);else await validateRetainedSession(root,id);
 }
 const db=new DatabaseSync(path);db.exec('ALTER TABLE metadata ADD COLUMN unexpected TEXT');db.close();const original=readFileSync(path);
 await assert.rejects(validateRetainedSession(root,id),/unsupported/);assert.deepEqual(readFileSync(path),original);
});

test('a multi-batch 4096-message encrypted database validates with cancellation opportunities and unchanged bytes',async t=>{
 const {root,id,dir,path}=await fixture(t),vault=new LocalVault(dir),db=new DatabaseSync(path);
 const insert=db.prepare('INSERT INTO sealed_messages(id,data) VALUES (?,?)');db.exec('BEGIN');
 for(let id=2;id<=4096;id++)insert.run(id,vault.seal({role:'user',content:'synthetic bounded history'},`message/${id}`));
 db.exec('COMMIT');db.close();const before=readFileSync(path);let ticks=0,stop=false;
 const tick=()=>{ticks++;if(!stop)setImmediate(tick);};setImmediate(tick);
 const started=performance.now();try { await validateRetainedSession(root,id); } finally { stop=true; }
 assert.ok(ticks>=64);assert.ok(performance.now()-started<10000);assert.deepEqual(readFileSync(path),before);
});

test('wire restore rejects executable schema and preserves current authority and candidate bytes',{timeout:3000},async t=>{
 const {createRequestSession}=await import('../desktop/sidecar/request-session.mjs');
 const {root,id,path}=await fixture(t),db=new DatabaseSync(path);
 db.exec('CREATE TRIGGER unexpected AFTER INSERT ON sealed_messages BEGIN DELETE FROM sealed_messages; END');db.close();const before=readFileSync(path);
 let startup=Promise.resolve();
 const session=createRequestSession({root,makeAdapter:options=>{const a=createServiceAdapter(options);return {...a,start(){const actual=a.start();startup=actual.catch(()=>{});return actual;}};}});await session.start();t.after(()=>session.close());let sequence=0;
 const send=(type,extra={})=>session.execute({session:session.session,sequence:++sequence,type,...extra});
 async function drain(){await new Promise(resolve=>setImmediate(resolve));await startup;let events=[];for(let i=0;i<100;i++){const reply=send('poll');if(reply.event){events.push(reply.event);send('ack',{request:reply.event.request,revision:reply.event.revision});}if(!reply.activeRequest&&!reply.queued)return {reply,events};await new Promise(resolve=>setImmediate(resolve));}assert.fail('no drain');}
 send('storage');const original=(await drain()).events[0].id;
 send('restore',{id});const failed=await drain();assert.equal(failed.reply.completion.outcome,'failed');assert.deepEqual(failed.events,[]);
 send('storage');assert.equal((await drain()).events[0].id,original);assert.deepEqual(readFileSync(path),before);
 await session.close();
});


test('guarded SQLite projection preserves every ID and never returns invalid-sized or nonblob data to JS',()=>{
 const db=new DatabaseSync(':memory:');
 try {
  db.exec('CREATE TABLE sealed_messages (id INTEGER PRIMARY KEY, data BLOB NOT NULL)');
  const values=[Buffer.alloc(31),Buffer.alloc(32),Buffer.alloc(262144),Buffer.alloc(262145),Buffer.alloc(1048576),'x'.repeat(1048576),42n];
  const insert=db.prepare('INSERT INTO sealed_messages(id,data) VALUES (?,?)');
  values.forEach((value,i)=>insert.run(i+1,value));
  const rows=db.prepare(RESTORE_ROW_QUERY).all(32,262144);
  assert.deepEqual(rows.map(row=>row.id),[1,2,3,4,5,6,7]);
  for(const [i,row] of rows.entries()) {
   if(i===1||i===2)assert.deepEqual(Buffer.from(row.data),values[i]);
   else assert.equal(row.data,null);
  }
  assert.deepEqual(rows.map(row=>row.kind),['blob','blob','blob','blob','blob','text','integer']);
  const arrayQuery=db.prepare(RESTORE_ROW_QUERY);arrayQuery.setReturnArrays(true);
  const arrays=[...arrayQuery.iterate(32,262144)];
  assert.deepEqual(arrays,rows.map(({id,size,kind,data})=>[id,size,kind,data]));
  // Setting this flag must not alter the default shape of a different statement.
  assert.equal(Array.isArray(db.prepare(RESTORE_ROW_QUERY).get(32,262144)),false);
  const plan=db.prepare('EXPLAIN QUERY PLAN '+RESTORE_ROW_QUERY).all(32,262144);
  assert.equal(plan.length,1);assert.match(plan[0].detail,/SCAN sealed_messages/);
  const source=readFileSync(new URL('../desktop/sidecar/retained-session.mjs',import.meta.url),'utf8');
  assert.doesNotMatch(source,/getData|SELECT data FROM sealed_messages WHERE id/);
  assert.ok(source.includes('iterate(32, RESTORE_LIMITS.rowBytes)'));
 } finally {db.close();}
});

test('single scan rejects type and authentication failures at the last row without changing source',async t=>{
 const {root,id,dir,path}=await fixture(t),vault=new LocalVault(dir);
 const db=new DatabaseSync(path),insert=db.prepare('INSERT INTO sealed_messages(id,data) VALUES (?,?)');db.exec('BEGIN');
 for(let row=2;row<=130;row++)insert.run(row,vault.seal({role:'assistant',content:'synthetic tail'},'message/'+row));
 db.exec('COMMIT');db.close();
 for(const value of ['not-a-blob',42,Buffer.alloc(31),Buffer.alloc(262145),vault.seal({role:'assistant',content:'wrong identity'},'message/129'),vault.seal({role:'invalid',content:'synthetic'},'message/130')]) {
  const writer=new DatabaseSync(path);writer.prepare('UPDATE sealed_messages SET data=? WHERE id=130').run(value);writer.close();
  const before=readFileSync(path),key=readFileSync(join(dir,'master.key'));
  await assert.rejects(validateRetainedSession(root,id));
  assert.deepEqual(readFileSync(path),before);assert.deepEqual(readFileSync(join(dir,'master.key')),key);
 }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {DatabaseSync} from 'node:sqlite';
import {ConversationMemory} from '../src/assistant-memory.mjs';
import {LocalVault} from '../src/assistant-vault.mjs';
import {AssistantService} from '../src/assistant-service.mjs';
function root(t){const p=mkdtempSync(join(tmpdir(),'moss-construction-'));t.after(()=>rmSync(p,{recursive:true,force:true}));return p;}
// Prototype hooks are confined to this test worker and restored by t.mock.
for(const stage of ['schema','protect','context']) for(const cleanupFails of [false,true]) {
 test(`constructor owns opened SQLite on ${stage} failure; cleanup failure=${cleanupFails}`,t=>{
  const dir=root(t),primary=stage==='protect'?undefined:Error('synthetic initialization failure'),cleanup=undefined;
  const originalClose=DatabaseSync.prototype.close,originalExec=DatabaseSync.prototype.exec;
  let database,closes=0,observed=false;
  t.mock.method(DatabaseSync.prototype,'close',function(){closes++;database=this;originalClose.call(this);if(cleanupFails)throw cleanup;});
  if(stage==='schema')t.mock.method(DatabaseSync.prototype,'exec',function(sql){if(sql.includes('CREATE TABLE')){database=this;throw primary;}return originalExec.call(this,sql);});
  if(stage==='protect')t.mock.method(LocalVault.prototype,'protectLegacy',function(){throw primary;});
  if(stage==='context')t.mock.method(ConversationMemory.prototype,'context',function(){database=this.db;throw primary;});
  try {
   if(stage==='context')new AssistantService({dir,emit(){},migrateRequests:false});else new ConversationMemory(dir);
  }catch(error){observed=true;if(cleanupFails){assert.ok(error instanceof AggregateError);assert.deepEqual(error.errors,[primary,cleanup]);assert.equal(error.cause,primary);}else assert.equal(error,primary);}
  assert.ok(observed);assert.equal(closes,1);assert.throws(()=>database.prepare('SELECT 1'),/not open/);
 });
}
test('memory constructor failure is cleaned by memory once, not again by the service',t=>{
 const dir=root(t),failure=Error('synthetic memory failure'),close=DatabaseSync.prototype.close;let count=0;
 t.mock.method(LocalVault.prototype,'protectLegacy',()=>{throw failure;});
 t.mock.method(DatabaseSync.prototype,'close',function(){count++;return close.call(this);});
 assert.throws(()=>new AssistantService({dir,emit(){},migrateRequests:false}),e=>e===failure);assert.equal(count,1);
});
test('successful constructor does not prematurely close and retains encrypted context across reopen',t=>{
 const dir=root(t),close=DatabaseSync.prototype.close;let count=0;
 t.mock.method(DatabaseSync.prototype,'close',function(){count++;return close.call(this);});
 const a=new AssistantService({dir,emit(){},migrateRequests:false});assert.equal(count,0);a.memory.append('user','synthetic preserved');a.memory.close();
 const b=new AssistantService({dir,emit(){},migrateRequests:false});assert.deepEqual(b.history,[{role:'user',content:'synthetic preserved'}]);assert.equal(count,1);b.memory.close();assert.equal(count,2);
});

test('real malformed SQLite schema closes failed initialization and preserves the malformed table',async t=>{
 const {readFileSync}=await import('node:fs');const dir=root(t),path=join(dir,'conversations.sqlite');
 new LocalVault(dir);const db=new DatabaseSync(path);db.exec('CREATE TABLE metadata (wrong TEXT);');db.close();const before=readFileSync(path);
 const close=DatabaseSync.prototype.close;let failedDb,count=0;
 t.mock.method(DatabaseSync.prototype,'close',function(){failedDb=this;count++;return close.call(this);});
 // Existing malformed schema fails lookup. Startup may create sealed_messages;
 // this is resource cleanup, not a promise of transactional startup rollback.
 assert.throws(()=>new ConversationMemory(dir),/no such column/);assert.equal(count,1);assert.throws(()=>failedDb.prepare('SELECT 1'),/not open/);
 const reopened=new DatabaseSync(path);assert.equal(reopened.prepare("SELECT name FROM pragma_table_info('metadata')").get().name,'wrong');reopened.close();
 assert.ok(before.length>0);assert.ok(readFileSync(path).length>0);
});

test('adapter startup failure before assignment does not retry constructor cleanup on close',{timeout:3000},async t=>{
 const {realpathSync}=await import('node:fs');const {createServiceAdapter}=await import('../desktop/sidecar/service-adapter.mjs');const dir=realpathSync(root(t));
 const close=DatabaseSync.prototype.close;let count=0;
 t.mock.method(ConversationMemory.prototype,'context',()=>{throw Error('synthetic context failure');});
 t.mock.method(DatabaseSync.prototype,'close',function(){count++;return close.call(this);});
 const a=createServiceAdapter({root:dir,emit(){}});t.after(()=>a.close());await assert.rejects(a.start(),/isolated service start failed/);assert.equal(count,1);await a.close();assert.equal(count,1);
});

test('adapter retains constructor cleanup failure for close without retry or exposing startup details',{timeout:3000},async t=>{
 const {realpathSync}=await import('node:fs');const {createServiceAdapter}=await import('../desktop/sidecar/service-adapter.mjs');const dir=realpathSync(root(t));
 const close=DatabaseSync.prototype.close;let count=0;
 t.mock.method(ConversationMemory.prototype,'context',()=>{throw undefined;});
 t.mock.method(DatabaseSync.prototype,'close',function(){count++;close.call(this);throw undefined;});
 const a=createServiceAdapter({root:dir,emit(){}});await assert.rejects(a.start(),e=>e.message==='isolated service start failed');assert.equal(count,1);
 const closing=a.close();assert.equal(a.close(),closing);await assert.rejects(closing,e=>e instanceof AggregateError&&e.errors.length===2&&e.errors.every(x=>x===undefined));assert.equal(count,1);
});

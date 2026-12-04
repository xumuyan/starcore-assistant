import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {syncBuiltinESMExports} from 'node:module';
import {mkdtempSync,realpathSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync,StatementSync} from 'node:sqlite';
import {createServiceAdapter} from '../desktop/sidecar/service-adapter.mjs';
import {LocalVault} from '../src/assistant-vault.mjs';
import {RESTORE_ROW_QUERY,validateRetainedSession} from '../desktop/sidecar/retained-session.mjs';
async function fixture(t){
 const root=realpathSync(mkdtempSync(join(tmpdir(),'moss-restore-key-')));t.after(()=>rmSync(root,{recursive:true,force:true}));
 const a=createServiceAdapter({root,emit(){}});await a.start();const id=a.retainedSession();await a.close();
 const dir=join(root,id,'assistant'),path=join(dir,'conversations.sqlite'),vault=new LocalVault(dir),db=new DatabaseSync(path);
 db.exec('BEGIN');const insert=db.prepare('INSERT INTO sealed_messages(id,data) VALUES (?,?)');
 for(let n=1;n<=129;n++)insert.run(n,vault.seal({role:n%2?'user':'assistant',content:'synthetic 界🌌 '+n},`message/${n}`));db.exec('COMMIT');db.close();
 return {root,id,path,dir,vault};
}
async function observed(t,work){
 const keys=[],inputs=[],contexts=[],used=[];const create=crypto.createSecretKey,decipher=crypto.createDecipheriv;
 t.mock.method(crypto,'createSecretKey',(...args)=>{const key=create(...args);inputs.push(args[0]);keys.push(key);return key;});
 t.mock.method(crypto,'createDecipheriv',(...args)=>{used.push(args[1]);const ctx=decipher(...args);contexts.push(ctx);return ctx;});syncBuiltinESMExports();
 try{return await work({keys,inputs,contexts,used});}finally{t.mock.restoreAll();syncBuiltinESMExports();}
}
test('one native secret per validation, independent GCM contexts for every row, no source mutation',async t=>{
 const f=await fixture(t),before=readFileSync(f.path),originalKey=readFileSync(join(f.dir,'master.key'));
 await observed(t,async({keys,inputs,contexts,used})=>{
  assert.equal(await validateRetainedSession(f.root,f.id),join(f.root,f.id));
  assert.equal(keys.length,1);assert.equal(keys[0].type,'secret');assert.equal(keys[0].symmetricKeySize,32);
  assert.equal(used.length,129);assert.ok(used.every(k=>k===keys[0]));assert.equal(new Set(contexts).size,129);
  assert.deepEqual(inputs[0],Buffer.alloc(32));
  await validateRetainedSession(f.root,f.id);assert.equal(keys.length,2);assert.notEqual(keys[0],keys[1]);
  assert.ok(used.slice(129).every(k=>k===keys[1]));assert.equal(new Set(contexts).size,258);
 });
 assert.deepEqual(readFileSync(f.path),before);assert.deepEqual(readFileSync(join(f.dir,'master.key')),originalKey);
});
test('last-row wrong AAD and tag still reject after authenticating earlier rows without repairing bytes',async t=>{
 const f=await fixture(t);
 for(const kind of ['aad','tag']){
  const data=f.vault.seal({role:'user',content:'synthetic bad tail'},kind==='aad'?'message/128':'message/129');if(kind==='tag')data[data.length-1]^=1;
  const db=new DatabaseSync(f.path);db.prepare('UPDATE sealed_messages SET data=? WHERE id=129').run(data);db.close();const before=readFileSync(f.path);
  await observed(t,async({keys,inputs,used})=>{
   await assert.rejects(validateRetainedSession(f.root,f.id));assert.equal(keys.length,1);assert.equal(used.length,129);assert.ok(used.every(k=>k===keys[0]));assert.deepEqual(inputs[0],Buffer.alloc(32));
  });assert.deepEqual(readFileSync(f.path),before);
 }
});
test('key conversion failure clears raw bytes and pre-abort never imports a key',async t=>{
 const f=await fixture(t);let raw,calls=0;const error=Error('synthetic key import');
 t.mock.method(crypto,'createSecretKey',input=>{calls++;raw=input;throw error;});syncBuiltinESMExports();
 try{
  await assert.rejects(validateRetainedSession(f.root,f.id),e=>e===error);assert.equal(calls,1);assert.deepEqual(raw,Buffer.alloc(32));
  const controller=new AbortController();controller.abort();await assert.rejects(validateRetainedSession(f.root,f.id,{signal:controller.signal}),{name:'AbortError'});assert.equal(calls,1);
 }finally{t.mock.restoreAll();syncBuiltinESMExports();}
});

for(const padded of [false,true])test(`restore authenticates bounded SQLite byte views without full ciphertext copies (padded=${padded})`,async t=>{
 const f=await fixture(t),before=readFileSync(f.path),keyBefore=readFileSync(join(f.dir,'master.key'));
 const iterate=StatementSync.prototype.iterate,decipher=crypto.createDecipheriv;
 const rows=[];let current,authenticated=0;
 t.mock.method(StatementSync.prototype,'iterate',function(...args){
  const iterator=Reflect.apply(iterate,this,args),next=iterator.next.bind(iterator);
  iterator.next=()=>{
   const result=next();
   if(!result.done&&Array.isArray(result.value)){
    const row=result.value,bytes=row[3];
    // Retain real SQLite ciphertext; exercise a nonzero-offset subview with
    // deliberately invalid prefix/suffix to detect accidental whole-buffer use.
    assert.ok(bytes instanceof Uint8Array);
    if(padded){const backing=new Uint8Array(bytes.length+29).fill(0xa5);backing.set(bytes,11);row[3]=backing.subarray(11,11+bytes.length);}
    current=row[3];rows.push({data:current,copy:Buffer.from(current.buffer)});
   }
   return result;
  };return iterator;
 });
 t.mock.method(crypto,'createDecipheriv',(...args)=>{
  const row=current,base=row.byteOffset;
  assert.equal(args[2].buffer,row.buffer);assert.equal(args[2].byteOffset,base+4);assert.equal(args[2].length,12);
  const cipher=decipher(...args),tag=cipher.setAuthTag.bind(cipher),update=cipher.update.bind(cipher),final=cipher.final.bind(cipher);
  cipher.setAuthTag=data=>{assert.equal(data.buffer,row.buffer);assert.equal(data.byteOffset,base+row.byteLength-16);assert.equal(data.length,16);return tag(data);};
  cipher.update=data=>{assert.equal(data.buffer,row.buffer);assert.equal(data.byteOffset,base+16);assert.equal(data.length,row.byteLength-32);return update(data);};
  cipher.final=()=>{const result=final();authenticated++;return result;};return cipher;
 });syncBuiltinESMExports();
 try{assert.equal(await validateRetainedSession(f.root,f.id),join(f.root,f.id));}
 finally{t.mock.restoreAll();syncBuiltinESMExports();}
 assert.equal(rows.length,129);assert.equal(authenticated,129);
 for(const {data,copy} of rows)assert.deepEqual(Buffer.from(data.buffer),copy);
 assert.deepEqual(readFileSync(f.path),before);assert.deepEqual(readFileSync(join(f.dir,'master.key')),keyBefore);
 // Keep the guarded projection, every-row scan and all original limits.
 const source=readFileSync(new URL('../desktop/sidecar/retained-session.mjs',import.meta.url),'utf8');
 assert.ok(source.includes('Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength)'));
 assert.ok(source.includes('iterate(32, RESTORE_LIMITS.rowBytes)'));assert.ok(source.includes('budget.row(size)'));
 assert.ok(RESTORE_ROW_QUERY.includes('ELSE NULL'));assert.doesNotMatch(RESTORE_ROW_QUERY,/WHERE|LIMIT/);
});

test('array restore rejects reordered or inconsistent projected fields before cryptography',async t=>{
 const f=await fixture(t),before=readFileSync(f.path),key=readFileSync(join(f.dir,'master.key'));
 const iterate=StatementSync.prototype.iterate;let cryptoCalls=0;
 for(const change of [row=>[row[1],row[0],row[2],row[3]],row=>[0,...row.slice(1)],row=>[row[0],row[1]+1,row[2],row[3]],row=>[row[0],row[1],'text',row[3]],row=>[row[0],row[1],row[2],null]]){
  t.mock.method(StatementSync.prototype,'iterate',function(...args){
   const iterator=Reflect.apply(iterate,this,args),next=iterator.next.bind(iterator);let first=true;
   iterator.next=()=>{const result=next();if(!result.done&&first){first=false;assert.equal(Array.isArray(result.value),true);result.value=change(result.value);}return result;};return iterator;
  });
  t.mock.method(crypto,'createDecipheriv',()=>{cryptoCalls++;assert.fail('invalid projection reached crypto');});syncBuiltinESMExports();
  try{await assert.rejects(validateRetainedSession(f.root,f.id));assert.equal(cryptoCalls,0);}
  finally{t.mock.restoreAll();syncBuiltinESMExports();}
  assert.deepEqual(readFileSync(f.path),before);assert.deepEqual(readFileSync(join(f.dir,'master.key')),key);
 }
});

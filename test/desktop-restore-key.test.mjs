import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {syncBuiltinESMExports} from 'node:module';
import {mkdtempSync,realpathSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {createServiceAdapter} from '../desktop/sidecar/service-adapter.mjs';
import {LocalVault} from '../src/assistant-vault.mjs';
import {validateRetainedSession} from '../desktop/sidecar/retained-session.mjs';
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

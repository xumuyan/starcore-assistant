import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {syncBuiltinESMExports} from 'node:module';
import {mkdtempSync,realpathSync,rmSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {DatabaseSync} from 'node:sqlite';
import {createRestoreAAD} from '../desktop/sidecar/restore-aad.mjs';
import {validateRetainedSession} from '../desktop/sidecar/retained-session.mjs';
import {createServiceAdapter} from '../desktop/sidecar/service-adapter.mjs';
import {LocalVault} from '../src/assistant-vault.mjs';
const ids=[1,9,10,99,100,999,1000,9999,10000,49999,50000,999999,1000000,999999999999999,1000000000000000,Number.MAX_SAFE_INTEGER];
test('AAD scratch returns exact original bytes at decimal boundaries and shrinking lengths',()=>{
 const aad=createRestoreAAD(),other=createRestoreAAD(),views=new Map();
 for(const id of [...ids,...ids.toReversed()]){const b=aad(id);assert.deepEqual(b,Buffer.from(`jarvis/v1/message/${id}`));if(views.has(b.length))assert.equal(b,views.get(b.length));else views.set(b.length,b);}
 assert.equal(new Set([...views.values()].map(b=>b.buffer)).size,1);assert.notEqual(aad(1).buffer,other(1).buffer);
 for(const id of [0,-1,1.5,NaN,Infinity,Number.MAX_SAFE_INTEGER+1,'1',1n,null])assert.throws(()=>aad(id),/invalid retained session/);
 for(let id=1;id<=50000;id++)assert.equal(aad(id).toString(),`jarvis/v1/message/${id}`);
});
test('native GCM consumes AAD synchronously before scratch overwrite',()=>{
 const aad=createRestoreAAD(),key=crypto.randomBytes(32),iv=crypto.randomBytes(12),cipher=crypto.createCipheriv('aes-256-gcm',key,iv);
 cipher.setAAD(Buffer.from('jarvis/v1/message/999'));const data=Buffer.concat([cipher.update('synthetic'),cipher.final()]),tag=cipher.getAuthTag();
 const c=crypto.createDecipheriv('aes-256-gcm',key,iv);c.setAAD(aad(999));aad(100);aad(Number.MAX_SAFE_INTEGER);c.setAuthTag(tag);
 assert.equal(Buffer.concat([c.update(data),c.final()]).toString(),'synthetic');
});
async function fixture(t){
 const root=realpathSync(mkdtempSync(join(tmpdir(),'moss-aad-')));t.after(()=>rmSync(root,{recursive:true,force:true}));
 const a=createServiceAdapter({root,emit(){}});await a.start();const id=a.retainedSession();await a.close();const dir=join(root,id,'assistant'),path=join(dir,'conversations.sqlite'),vault=new LocalVault(dir),db=new DatabaseSync(path);const put=db.prepare('INSERT INTO sealed_messages(id,data) VALUES (?,?)');
 for(const row of ids)put.run(row,vault.seal({role:'user',content:'synthetic 界🌌'},`message/${row}`));db.close();return{root,id,dir,path,vault};
}
test('real restore authenticates sparse safe IDs using one local scratch and unchanged sources',async t=>{
 const f=await fixture(t),before=readFileSync(f.path),key=readFileSync(join(f.dir,'master.key')),original=crypto.createDecipheriv;
 const calls=[];let finals=0;
 t.mock.method(crypto,'createDecipheriv',(...args)=>{const c=original(...args),set=c.setAAD.bind(c),final=c.final.bind(c);c.setAAD=b=>{assert.equal(finals,calls.length);assert.deepEqual(b,Buffer.from(`jarvis/v1/message/${ids[calls.length%ids.length]}`));calls.push(b);return set(b);};c.final=()=>{const b=final();finals++;return b;};return c;});syncBuiltinESMExports();
 try{await validateRetainedSession(f.root,f.id);await validateRetainedSession(f.root,f.id);}finally{t.mock.restoreAll();syncBuiltinESMExports();}
 assert.equal(finals,ids.length*2);assert.equal(new Set(calls.slice(0,ids.length).map(b=>b.buffer)).size,1);assert.notEqual(calls[0].buffer,calls[ids.length].buffer);
 assert.deepEqual(readFileSync(f.path),before);assert.deepEqual(readFileSync(join(f.dir,'master.key')),key);
});
test('sparse high ID ciphertext bound to another ID still fails without rewriting bytes',async t=>{
 const f=await fixture(t),db=new DatabaseSync(f.path);db.prepare('UPDATE sealed_messages SET data=? WHERE id=?').run(f.vault.seal({role:'user',content:'synthetic wrong AAD'},'message/1'),Number.MAX_SAFE_INTEGER);db.close();const before=readFileSync(f.path);
 await assert.rejects(validateRetainedSession(f.root,f.id),/authenticate/);assert.deepEqual(readFileSync(f.path),before);
});

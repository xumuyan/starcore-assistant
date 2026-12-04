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
 const root=realpathSync(mkdtempSync(join(tmpdir(),'moss-plaintext-')));t.after(()=>rmSync(root,{recursive:true,force:true}));
 const adapter=createServiceAdapter({root,emit(){}});await adapter.start();const id=adapter.retainedSession();await adapter.close();
 const dir=join(root,id,'assistant'),path=join(dir,'conversations.sqlite'),vault=new LocalVault(dir),db=new DatabaseSync(path);
 const value={role:'user',content:'界🌌 synthetic'};db.prepare('INSERT INTO sealed_messages(id,data) VALUES (?,?)').run(1,vault.seal(value,'message/1'));db.close();return {root,id,dir,path,value};
}
for(const split of [false,true])test(`authenticated plaintext parses original bytes without unnecessary copy; split UTF8=${split}`,async t=>{
 const f=await fixture(t),before=readFileSync(f.path),key=readFileSync(join(f.dir,'master.key'));
 const create=crypto.createDecipheriv,parse=JSON.parse;let output,tail,parsedBytes,authenticated=false,parses=0;
 t.mock.method(crypto,'createDecipheriv',(...args)=>{
  const c=create(...args),update=c.update.bind(c),final=c.final.bind(c);
  c.update=data=>{const full=update(data);const offset=split?full.indexOf(Buffer.from('界'))+1:full.length;output=full.subarray(0,offset);tail=full.subarray(offset);return output;};
  c.final=()=>{const end=final();assert.equal(end.length,0);authenticated=true;return tail;};return c;
 });
 t.mock.method(JSON,'parse',function(input,...args){
  assert.equal(authenticated,true);parses++;parsedBytes=input;
  if(!split)assert.equal(input,output);else assert.deepEqual(input,Buffer.from(JSON.stringify(f.value)));
  const value=Reflect.apply(parse,this,[input,...args]);assert.deepEqual(value,f.value);return value;
 });syncBuiltinESMExports();
 try{assert.equal(await validateRetainedSession(f.root,f.id),join(f.root,f.id));assert.equal(parses,1);}
 finally{t.mock.restoreAll();syncBuiltinESMExports();}
 for(const bytes of [output,tail,parsedBytes])assert.deepEqual(bytes,Buffer.alloc(bytes.length));
 assert.deepEqual(readFileSync(f.path),before);assert.deepEqual(readFileSync(join(f.dir,'master.key')),key);
});
test('GCM final rejection never parses provisional plaintext and preserves source',async t=>{
 const f=await fixture(t),db=new DatabaseSync(f.path);const sealed=Buffer.from(db.prepare('SELECT data FROM sealed_messages').get().data);sealed[sealed.length-1]^=1;db.prepare('UPDATE sealed_messages SET data=? WHERE id=1').run(sealed);db.close();
 const before=readFileSync(f.path),parse=JSON.parse,create=crypto.createDecipheriv;let parses=0,updated=false,finalCalled=false,provisional;
 t.mock.method(JSON,'parse',(...args)=>{parses++;return parse(...args);});
 t.mock.method(crypto,'createDecipheriv',(...args)=>{const c=create(...args),update=c.update.bind(c),final=c.final.bind(c);c.update=data=>{const b=update(data);provisional=b;updated=true;assert.ok(b.length>0);return b;};c.final=()=>{finalCalled=true;return final();};return c;});syncBuiltinESMExports();
 try{await assert.rejects(validateRetainedSession(f.root,f.id),/authenticate/);assert.equal(updated,true);assert.equal(finalCalled,true);assert.equal(parses,0);assert.deepEqual(provisional,Buffer.alloc(provisional.length));}
 finally{t.mock.restoreAll();syncBuiltinESMExports();}assert.deepEqual(readFileSync(f.path),before);
});

for(const mode of ['json','role','content','null','concat'])test(`restore clears owned plaintext after ${mode} failure without clearing source or key`,async t=>{
 const f=await fixture(t),key=readFileSync(join(f.dir,'master.key'));
 const db=new DatabaseSync(f.path),vault=new LocalVault(f.dir);
 const text=mode==='json'?'not JSON':mode==='role'?'{"role":"other","content":"synthetic"}':mode==='content'?'{"role":"user","content":1}':mode==='null'?'null':JSON.stringify(f.value);
 db.prepare('UPDATE sealed_messages SET data=? WHERE id=1').run(vault.seal(Buffer.from(text),'message/1'));db.close();const before=readFileSync(f.path);
 const create=crypto.createDecipheriv,concat=Buffer.concat,parse=JSON.parse;const parts=[];let authenticated=false,parsed=0;
 t.mock.method(crypto,'createDecipheriv',(...args)=>{const c=create(...args),update=c.update.bind(c),final=c.final.bind(c);let remainder;
  c.update=data=>{const full=update(data),offset=Math.max(1,full.length-2);const head=full.subarray(0,offset);remainder=full.subarray(offset);parts.push(head,remainder);return head;};
  c.final=()=>{assert.equal(final().length,0);authenticated=true;return remainder;};return c;
 });
 t.mock.method(Buffer,'concat',function(...args){assert.equal(authenticated,true);if(mode==='concat')throw Error('synthetic concat failure');const b=Reflect.apply(concat,this,args);parts.push(b);return b;});
 t.mock.method(JSON,'parse',function(...args){assert.equal(authenticated,true);parsed++;return Reflect.apply(parse,this,args);});syncBuiltinESMExports();
 try{await assert.rejects(validateRetainedSession(f.root,f.id));assert.equal(parsed,mode==='concat'?0:1);for(const b of parts)assert.deepEqual(b,Buffer.alloc(b.length));}
 finally{t.mock.restoreAll();syncBuiltinESMExports();}
 assert.deepEqual(readFileSync(f.path),before);assert.deepEqual(readFileSync(join(f.dir,'master.key')),key);
});
test('abort raised during authenticated parse still clears bytes before validation rejects',async t=>{
 const f=await fixture(t),before=readFileSync(f.path),controller=new AbortController(),create=crypto.createDecipheriv,parse=JSON.parse;let plaintext,authenticated=false;
 t.mock.method(crypto,'createDecipheriv',(...args)=>{const c=create(...args),update=c.update.bind(c),final=c.final.bind(c);c.update=data=>(plaintext=update(data));c.final=()=>{const tail=final();authenticated=true;return tail;};return c;});
 t.mock.method(JSON,'parse',function(...args){assert.equal(authenticated,true);const value=Reflect.apply(parse,this,args);controller.abort();return value;});syncBuiltinESMExports();
 try{await assert.rejects(validateRetainedSession(f.root,f.id,{signal:controller.signal}),{name:'AbortError'});assert.deepEqual(plaintext,Buffer.alloc(plaintext.length));}
 finally{t.mock.restoreAll();syncBuiltinESMExports();}assert.deepEqual(readFileSync(f.path),before);
});

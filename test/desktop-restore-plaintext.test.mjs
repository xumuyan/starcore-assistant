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
 const create=crypto.createDecipheriv,parse=JSON.parse;let output,tail,authenticated=false,parses=0;
 t.mock.method(crypto,'createDecipheriv',(...args)=>{
  const c=create(...args),update=c.update.bind(c),final=c.final.bind(c);
  c.update=data=>{const full=update(data);const offset=split?full.indexOf(Buffer.from('界'))+1:full.length;output=full.subarray(0,offset);tail=full.subarray(offset);return output;};
  c.final=()=>{const end=final();assert.equal(end.length,0);authenticated=true;return tail;};return c;
 });
 t.mock.method(JSON,'parse',function(input,...args){
  assert.equal(authenticated,true);parses++;
  if(!split)assert.equal(input,output);else assert.deepEqual(input,Buffer.from(JSON.stringify(f.value)));
  const value=Reflect.apply(parse,this,[input,...args]);assert.deepEqual(value,f.value);return value;
 });syncBuiltinESMExports();
 try{assert.equal(await validateRetainedSession(f.root,f.id),join(f.root,f.id));assert.equal(parses,1);}
 finally{t.mock.restoreAll();syncBuiltinESMExports();}
 assert.deepEqual(readFileSync(f.path),before);assert.deepEqual(readFileSync(join(f.dir,'master.key')),key);
});
test('GCM final rejection never parses provisional plaintext and preserves source',async t=>{
 const f=await fixture(t),db=new DatabaseSync(f.path);const sealed=Buffer.from(db.prepare('SELECT data FROM sealed_messages').get().data);sealed[sealed.length-1]^=1;db.prepare('UPDATE sealed_messages SET data=? WHERE id=1').run(sealed);db.close();
 const before=readFileSync(f.path),parse=JSON.parse,create=crypto.createDecipheriv;let parses=0,updated=false,finalCalled=false;
 t.mock.method(JSON,'parse',(...args)=>{parses++;return parse(...args);});
 t.mock.method(crypto,'createDecipheriv',(...args)=>{const c=create(...args),update=c.update.bind(c),final=c.final.bind(c);c.update=data=>{const b=update(data);updated=true;assert.ok(b.length>0);return b;};c.final=()=>{finalCalled=true;return final();};return c;});syncBuiltinESMExports();
 try{await assert.rejects(validateRetainedSession(f.root,f.id),/authenticate/);assert.equal(updated,true);assert.equal(finalCalled,true);assert.equal(parses,0);}
 finally{t.mock.restoreAll();syncBuiltinESMExports();}assert.deepEqual(readFileSync(f.path),before);
});

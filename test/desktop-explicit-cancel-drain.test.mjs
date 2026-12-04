import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,realpathSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {AssistantService} from '../src/assistant-service.mjs';
import {createServiceAdapter} from '../desktop/sidecar/service-adapter.mjs';
import {createRequestSession} from '../desktop/sidecar/request-session.mjs';
const turn=()=>new Promise(r=>setImmediate(r));
async function fixture(t, session=false){
 const root=realpathSync(mkdtempSync(join(tmpdir(),'moss-explicit-cancel-'))),work=Promise.withResolvers(),cancel=Promise.withResolvers();let service,calls=0,closed=0;
 t.mock.method(AssistantService.prototype,'text',function(){service=this;return work.promise;});
 const owner=session?createRequestSession({root}):createServiceAdapter({root,emit(){}});await owner.start();
 let seq=0;const send=(type,extra={})=>{const out=owner.execute({session:owner.session,sequence:seq+1,type,...extra});seq++;return out;};
 const operation=session?send('text',{text:'synthetic'}):owner.text('synthetic');await turn();
 const original=service.memory.close.bind(service.memory);t.mock.method(service.memory,'close',()=>{closed++;original();});
 t.mock.method(service,'cancel',()=>{calls++;return cancel.promise;});
 t.after(async()=>{work.resolve();cancel.resolve();try{await owner.close();}catch{}rmSync(root,{recursive:true,force:true});});
 return{owner,send,work,cancel,operation,service,calls:()=>calls,closed:()=>closed};
}
test('explicit adapter cancellation blocks new work after text settles until cancellation settles',{timeout:3000},async t=>{
 const f=await fixture(t);const cancelled=f.owner.cancel();f.work.resolve();await f.operation;
 assert.throws(()=>f.owner.readHistory(100),/draining/);assert.throws(()=>f.owner.text('overlap'),/draining/);
 await assert.rejects(f.owner.configureChat({enabled:false,key:'',model:'synthetic'}),/draining/);
 f.cancel.resolve();await cancelled;f.owner.readHistory(100);
});
test('close owns explicit cancellation and never calls service cancel twice while it is unsettled',{timeout:3000},async t=>{
 const f=await fixture(t);f.owner.cancel();f.work.resolve();await f.operation;let done=false;
 const closing=f.owner.close();closing.then(()=>done=true);await turn();assert.equal(f.closed(),0);assert.equal(done,false);assert.equal(f.calls(),1);
 f.cancel.resolve();await closing;assert.equal(f.closed(),1);
});
test('request cancellation retains identity and has no terminal completion before cancellation drain',{timeout:3000},async t=>{
 const f=await fixture(t,true);f.send('cancel',{request:1});f.work.resolve();await turn();
 const poll=f.send('poll');assert.equal(poll.activeRequest,1);assert.equal(poll.completion,null);assert.throws(()=>f.send('text',{text:'overlap'}),/draining/);
 f.cancel.resolve();await turn();const done=f.send('poll');assert.equal(done.activeRequest,null);assert.equal(done.completion.outcome,'cancelled');
});
for(const failure of [undefined,new Error('synthetic explicit cancel failure')])test(`explicit cancellation rejection is observed immediately and retained by close; falsy=${failure===undefined}`,{timeout:3000},async t=>{
 const f=await fixture(t);const cancelled=f.owner.cancel(),observed=assert.rejects(cancelled,e=>e===failure);f.cancel.reject(failure);await observed;await turn();
 assert.equal(f.owner.status().phase,'failed');assert.throws(()=>f.owner.readHistory(100),/not ready/);assert.equal(f.closed(),0);
 const closing=f.owner.close(),rejected=assert.rejects(closing,e=>e===failure);await turn();assert.equal(f.closed(),0);f.work.resolve();await f.operation;await rejected;assert.equal(f.closed(),1);assert.equal(f.calls(),1);
});
test('cancel return is reserved before synchronous reentry into cancel and close',{timeout:3000},async t=>{
 const f=await fixture(t);let nested,closing,calls=0;t.mock.method(f.service,'cancel',()=>{calls++;nested=f.owner.cancel();closing=f.owner.close();return f.cancel.promise;});
 const cancelled=f.owner.cancel();assert.equal(nested,cancelled);assert.equal(calls,1);await turn();assert.equal(f.closed(),0);
 f.work.resolve();f.cancel.resolve();await cancelled;await closing;assert.equal(f.closed(),1);
});
for(const kind of ['throw','then-getter','reject'])test(`request reports failed cancellation and close rejects for ${kind}`,{timeout:3000},async t=>{
 const f=await fixture(t,true);t.mock.method(f.service,'cancel',()=>{if(kind==='throw')throw undefined;if(kind==='then-getter')return Object.defineProperty({},'then',{get(){throw undefined;}});return Promise.reject(undefined);});
 assert.doesNotThrow(()=>f.send('cancel',{request:1}));await turn();assert.equal(f.send('poll').activeRequest,1);f.work.resolve();await turn();
 const done=f.send('poll');assert.equal(done.activeRequest,null);assert.equal(done.completion.outcome,'failed');await assert.rejects(f.owner.close(),/session close failed/);assert.equal(f.closed(),1);
});
test('duplicate cancel does not replace the pending cancellation identity',{timeout:3000},async t=>{
 const f=await fixture(t);const one=f.owner.cancel(),two=f.owner.cancel();assert.equal(one,two);assert.equal(f.calls(),1);
 f.cancel.resolve();await one;assert.throws(()=>f.owner.history(),/draining/);f.work.resolve();await f.operation;f.owner.readHistory(100);
});

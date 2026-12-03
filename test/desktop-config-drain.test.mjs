import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,realpathSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServiceAdapter} from '../desktop/sidecar/service-adapter.mjs';
import {AssistantService} from '../src/assistant-service.mjs';
const options={enabled:true,key:'synthetic-config-only',model:'synthetic'};
async function fixture(t){
 const root=realpathSync(mkdtempSync(join(tmpdir(),'moss-config-drain-'))),events=[];
 const adapter=createServiceAdapter({root,emit:event=>events.push(event)});await adapter.start();events.length=0;
 const release=Promise.withResolvers(),entered=Promise.withResolvers();let service,closed=false;
 const original=AssistantService.prototype.configure;
 t.mock.method(AssistantService.prototype,'configure',async function(...args){
  service=this;const close=this.memory.close.bind(this.memory);this.memory.close=()=>{closed=true;return close();};
  entered.resolve();await release.promise;return Reflect.apply(original,this,args);
 });
 t.after(async()=>{release.resolve();await adapter.close();t.mock.restoreAll();rmSync(root,{recursive:true,force:true});});
 return{adapter,events,release,entered:entered.promise,service:()=>service,closed:()=>closed};
}
test('configuration owns drain before dispatch, snapshots options and publishes network only after success',async t=>{
 const f=await fixture(t),input={...options},work=f.adapter.configureChat(input);input.key='changed-after-call';input.enabled=false;
 await f.entered;assert.equal(f.adapter.status().network,false);
 assert.throws(()=>f.adapter.text('overlap'),/draining/);assert.throws(()=>f.adapter.history(),/draining/);
 assert.throws(()=>f.adapter.readHistory(10),/draining/);await assert.rejects(f.adapter.configureChat(options),/draining/);
 f.release.resolve();await work;assert.equal(f.adapter.status().network,true);assert.equal(f.service().keys.yunqiao,options.key);
 assert.equal(f.events.filter(e=>e.name==='network-enabled').length,1);assert.equal(JSON.stringify(f.events).includes(options.key),false);
});
for(const action of ['cancel','close'])test(`configuration ${action} keeps drain until actual completion and clears late credentials`,async t=>{
 const f=await fixture(t),work=f.adapter.configureChat(options);await f.entered;
 const rejected=assert.rejects(work,/retiring or cancelled/);let closing,settled=false;
 if(action==='close'){closing=f.adapter.close();assert.equal(f.adapter.close(),closing);closing.then(()=>settled=true);}
 else f.adapter.cancel();
 assert.equal(f.adapter.status().network,false);await Promise.resolve();assert.equal(f.closed(),false);assert.equal(settled,false);
 if(action==='cancel')await assert.rejects(f.adapter.configureChat(options),/draining/);
 f.release.resolve();await rejected;if(closing)await closing;
 assert.deepEqual(f.service().keys,{});assert.equal(f.adapter.status().network,false);
 assert.equal(f.events.some(e=>e.type==='configured'||e.name==='network-enabled'),false);
 if(action==='cancel'){assert.equal(f.closed(),false);f.adapter.readHistory(10);}
 else assert.equal(f.closed(),true);
});
test('configuration failure preserves error, disables network and clears keys before releasing drain',async t=>{
 const f=await fixture(t),failure=Error('synthetic configure failure');
 const work=f.adapter.configureChat(options),rejected=assert.rejects(work,e=>e===failure);await f.entered;
 f.service().keys={yunqiao:'synthetic partial assignment'};f.release.reject(failure);await rejected;
 assert.deepEqual(f.service().keys,{});assert.equal(f.adapter.status().network,false);f.adapter.readHistory(10);
 assert.equal(f.events.some(e=>e.name==='network-enabled'),false);
});
test('synchronous configured callback cannot reenter commands or close before configuration settles',async t=>{
 const root=realpathSync(mkdtempSync(join(tmpdir(),'moss-config-reentrant-')));let armed=false,closing,reentry,textError;
 const adapter=createServiceAdapter({root,emit:event=>{if(armed&&event.type==='configured'){
  try{adapter.text('reentrant');}catch(error){textError=error;}reentry=assert.rejects(adapter.configureChat(options),/draining/);closing=adapter.close();
 }}});
 t.after(async()=>{await adapter.close();rmSync(root,{recursive:true,force:true});});await adapter.start();armed=true;
 await assert.rejects(adapter.configureChat(options),/retiring or cancelled/);await reentry;await closing;assert.match(textError?.message??'',/draining/);
 assert.equal(adapter.status().phase,'closed');assert.equal(adapter.status().network,false);
});

test('pre-dispatch cancel never calls configure and releases slot only after queued work settles',async t=>{
 const f=await fixture(t);let calls=0;t.mock.method(AssistantService.prototype,'configure',()=>{calls++;});
 const work=f.adapter.configureChat(options);f.adapter.cancel();
 assert.throws(()=>f.adapter.text('overlap'),/draining/);await assert.rejects(work,/retiring or cancelled/);
 assert.equal(calls,0);assert.equal(f.adapter.status().network,false);f.adapter.readHistory(10);
});

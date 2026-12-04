import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {AssistantService} from '../src/assistant-service.mjs';
import {requests,saveRequest} from '../src/remote-store.mjs';
function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'moss-codex-receipt-')),events=[],gate=Promise.withResolvers();let calls=0;
 const service=new AssistantService({dir,asr:{},emit:e=>events.push(e),migrateRequests:false,getLatest:()=>null,getTargets:()=>[],getProjectThread:()=>null,getThread:(_,id)=>({id,cwd:'/synthetic/project'}),submit:()=>{calls++;return gate.promise;},fetchRequest:()=>assert.fail('network disabled')});
 service.config={...service.config,target:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',speak:false};writeFileSync(join(dir,'runtime-settings.json'),JSON.stringify({codex:'/synthetic/codex'}));
 t.after(()=>{service.memory.close();rmSync(dir,{recursive:true,force:true});});return{service,dir,events,gate,calls:()=>calls};
}
for(const status of ['submitted','uncertain','failed'])for(const boundary of ['record','message','state'])test(`saved ${status} receipt survives confirmation ${boundary} fault`,{timeout:3000},async t=>{
 const f=fixture(t),{service,gate,dir,events}=f;const work=service.text('合成交接','codex');
 if(boundary==='record')service.record=()=>{throw undefined;};else{const emit=service.emit;service.emit=e=>{if(boundary==='message'?e.type==='message'&&e.role==='assistant':e.type==='state')throw new Error('synthetic notification failure');emit(e);};}
 gate.resolve({status,detail:'synthetic receipt detail'});await work;const saved=requests(dir)[0];assert.equal(saved.status,status);assert.equal(saved.detail,'synthetic receipt detail');assert.equal(f.calls(),1);assert.equal(service.busy,false);assert.ok(events.some(e=>e.type==='error'&&e.message.includes('回执已记录')));assert.equal(events.some(e=>e.type==='error'&&e.message.includes('投递结果未知')),false);
});
for(const status of ['running','completed','failed'])test(`watcher ${status} survives local confirmation fault`,{timeout:3000},async t=>{
 const f=fixture(t),{service,gate,dir,events}=f;const work=service.text('合成交接','codex');saveRequest({...requests(dir)[0],status,turnId:'synthetic-turn',detail:'watcher receipt'},dir);service.record=()=>{throw undefined;};gate.resolve({status:'submitted'});await work;const saved=requests(dir)[0];assert.equal(saved.status,status);assert.equal(saved.turnId,'synthetic-turn');assert.equal(saved.detail,'watcher receipt');assert.ok(events.some(e=>e.type==='error'&&e.message.includes('回执已记录')));
});
test('local failure notifier throwing retains saved receipt and releases busy',{timeout:3000},async t=>{
 const {service,gate,dir}=fixture(t);const work=service.text('合成交接','codex');service.record=()=>{throw new Error('synthetic write failure');};service.error=()=>{throw undefined;};gate.resolve({status:'submitted'});let caught=false;try{await work;}catch(e){assert.equal(e,undefined);caught=true;}assert.equal(caught,true);assert.equal(service.busy,false);assert.equal(requests(dir)[0].status,'submitted');
});
test('local record cancellation then failure preserves new chat and receipt',{timeout:3000},async t=>{
 const {service,gate,dir,events}=fixture(t),chat=Promise.withResolvers();const work=service.text('合成交接','codex');const record=service.record.bind(service);let next,controller,start;service.record=(role,...args)=>{record(role,...args);if(role==='assistant'){service.record=record;service.cancel();service.keys={yunqiao:'synthetic'};service.fetch=()=>chat.promise;next=service.text('合成新聊天');controller=service.controller;start=events.length;throw undefined;}};gate.resolve({status:'submitted'});await work;try{assert.equal(requests(dir)[0].status,'submitted');assert.equal(service.busy,true);assert.equal(service.controller,controller);assert.deepEqual(events.slice(start),[]);}finally{chat.resolve({ok:true,json:async()=>({output_text:'合成新回复'})});await next;}
});
test('transport rejection still records uncertain and reports unknown once',{timeout:3000},async t=>{
 const f=fixture(t),{service,gate,dir,events}=f;const work=service.text('合成交接','codex');gate.reject(undefined);await work;assert.equal(requests(dir)[0].status,'uncertain');assert.equal(f.calls(),1);assert.ok(events.some(e=>e.type==='error'&&e.message.includes('投递结果未知')));assert.equal(service.busy,false);
});
test('failure while reading receipt before save remains uncertain',{timeout:3000},async t=>{
 const f=fixture(t),{service,gate,dir,events}=f;const work=service.text('合成交接','codex');gate.resolve({get status(){throw undefined;}});await work;assert.equal(requests(dir)[0].status,'uncertain');assert.equal(f.calls(),1);assert.ok(events.some(e=>e.type==='error'&&e.message.includes('投递结果未知')));assert.equal(service.busy,false);
});
test('receipt failure notification reentry preserves newly started chat',{timeout:3000},async t=>{
 const {service,gate,dir}=fixture(t),chat=Promise.withResolvers();const work=service.text('合成交接','codex');const record=service.record.bind(service);service.record=()=>{throw undefined;};let next,controller;service.error=message=>{assert.match(message,/回执已记录/);service.record=record;service.cancel();service.keys={yunqiao:'synthetic'};service.fetch=()=>chat.promise;next=service.text('合成新聊天');controller=service.controller;};gate.resolve({status:'submitted'});await work;try{assert.equal(requests(dir)[0].status,'submitted');assert.equal(service.busy,true);assert.equal(service.controller,controller);}finally{chat.resolve({ok:true,json:async()=>({output_text:'合成新回复'})});await next;}
});

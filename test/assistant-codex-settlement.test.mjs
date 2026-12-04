import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {AssistantService} from '../src/assistant-service.mjs';
import {requests,saveRequest} from '../src/remote-store.mjs';
function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'moss-codex-settlement-')),events=[],gate=Promise.withResolvers();let calls=0;
 const service=new AssistantService({dir,asr:{},emit:e=>events.push(e),migrateRequests:false,getLatest:()=>null,getTargets:()=>[],getProjectThread:()=>null,getThread:(_,id)=>({id,cwd:'/synthetic/project'}),submit:()=>{calls++;return gate.promise;},fetchRequest:()=>assert.fail('network disabled')});
 service.config={...service.config,target:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',speak:false};writeFileSync(join(dir,'runtime-settings.json'),JSON.stringify({codex:'/synthetic/codex'}));
 t.after(()=>{service.memory.close();rmSync(dir,{recursive:true,force:true});});return{service,dir,events,gate,calls:()=>calls};
}
for(const outcome of ['submitted','uncertain','reject'])test(`retired Codex ${outcome} persists receipt without changing newer chat owner`,{timeout:3000},async t=>{
 const f=fixture(t),{service,events,gate,dir}=f,chat=Promise.withResolvers();const old=service.text('合成交接','codex');assert.equal(f.calls(),1);service.cancel();service.keys={yunqiao:'synthetic'};service.fetch=()=>chat.promise;const next=service.text('合成新聊天'),controller=service.controller,start=events.length;
 try{if(outcome==='reject')gate.reject(new Error('synthetic submit failure'));else gate.resolve({status:outcome,detail:'synthetic receipt'});await old;assert.equal(service.busy,true);assert.equal(service.controller,controller);assert.deepEqual(events.slice(start),[]);assert.deepEqual(service.memory.context().map(x=>x.role),['user','user']);assert.equal(requests(dir)[0].status,outcome==='reject'?'uncertain':outcome);assert.equal(f.calls(),1);}
 finally{chat.resolve({ok:true,json:async()=>({output_text:'合成新回复'})});await next;}
});
for(const status of ['running','completed','failed'])test(`late rejected submission preserves watcher ${status}`,{timeout:3000},async t=>{
 const {service,dir,gate}=fixture(t);const work=service.text('合成交接','codex');const request=requests(dir)[0];saveRequest({...request,status,turnId:'synthetic-turn'},dir);service.cancel();gate.reject(new Error('synthetic transport failure'));await work;assert.equal(requests(dir)[0].status,status);assert.equal(requests(dir)[0].turnId,'synthetic-turn');
});
test('clear during submission is not undone by late confirmation',{timeout:3000},async t=>{
 const {service,events,gate,dir}=fixture(t);const work=service.text('合成交接','codex');service.clear();const start=events.length;gate.resolve({status:'submitted'});await work;assert.deepEqual(service.memory.context(),[]);assert.deepEqual(events.slice(start),[]);assert.equal(requests(dir)[0].status,'submitted');
});
for(const boundary of ['record','message'])test(`confirmation ${boundary} callback cancellation suppresses later old effects`,{timeout:3000},async t=>{
 const {service,events,gate}=fixture(t);let start;if(boundary==='record'){const record=service.record.bind(service);service.record=(role,...args)=>{record(role,...args);if(role==='assistant'){service.cancel();start=events.length;}};}else{const emit=service.emit;service.emit=e=>{emit(e);if(e.type==='message'&&e.role==='assistant'){service.cancel();start=events.length;}};}
 const work=service.text('合成交接','codex');gate.resolve({status:'submitted'});await work;assert.deepEqual(events.slice(start),[]);assert.equal(service.busy,false);
});
for(const outcome of ['submitted','reject'])test(`normal Codex ${outcome} keeps receipt and current notifications`,{timeout:3000},async t=>{
 const f=fixture(t),{service,events,gate,dir}=f;const work=service.text('合成交接','codex');if(outcome==='reject')gate.reject(undefined);else gate.resolve({status:outcome});await work;assert.equal(f.calls(),1);assert.equal(service.busy,false);assert.equal(requests(dir)[0].status,outcome==='reject'?'uncertain':'submitted');assert.equal(events.some(e=>outcome==='reject'?e.type==='error':e.type==='message'&&e.role==='assistant'),true);
});
for(const status of ['running','completed','failed'])test(`late successful submission retains watcher ${status} and private queue`,{timeout:3000},async t=>{
 const {service,dir,gate,events}=fixture(t);const work=service.text('合成交接','codex');const request=requests(dir)[0];saveRequest({...request,status,turnId:'synthetic-turn'},dir);service.cancel();const start=events.length;gate.resolve({status:'submitted'});await work;const stored=requests(dir)[0];assert.equal(stored.status,status);assert.equal(stored.turnId,'synthetic-turn');assert.equal('text' in stored,false);assert.equal('userText' in stored,false);assert.deepEqual(events.slice(start),[]);
});
test('retired Codex finally cannot release a newer Codex submission',{timeout:3000},async t=>{
 const {service,gate}=fixture(t),newGate=Promise.withResolvers();const old=service.text('合成旧交接','codex');service.cancel();service.submit=()=>newGate.promise;const next=service.text('合成新交接','codex');gate.resolve({status:'submitted'});await old;try{assert.equal(service.busy,true);}finally{newGate.resolve({status:'submitted'});await next;}assert.equal(service.busy,false);
});

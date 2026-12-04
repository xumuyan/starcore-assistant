import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {AssistantService} from '../src/assistant-service.mjs';
function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'moss-answer-generation-')),events=[];
 const service=new AssistantService({dir,asr:{},emit:e=>events.push(e),migrateRequests:false,getLatest:()=>null,getProjectThread:()=>null,getTargets:()=>[],fetchRequest:async()=>({ok:true,json:async()=>({output_text:'合成回复'})})});
 service.config={...service.config,speak:true,voice:'system'};service.keys={yunqiao:'synthetic-chat'};
 t.after(()=>{service.memory.close();rmSync(dir,{recursive:true,force:true});});return{service,events};
}
for(const mode of ['chat','project','missing-key'])for(const action of ['sleep','clear'])test(`${mode} answer callback ${action} cannot restore history, wake or speech`,{timeout:3000},async t=>{
 const {service,events}=fixture(t);if(mode==='missing-key')service.keys={};
 const emit=service.emit;let boundary=-1;
 service.emit=e=>{emit(e);if(e.type==='message'&&e.role==='assistant'){service[action]();boundary=events.length;}};
 await service.text(mode==='project'?'当前项目是什么':'合成输入');
 assert.ok(boundary>=0);assert.deepEqual(events.slice(boundary),[]);assert.equal(service.wake.until,0);assert.equal(service.busy,false);assert.equal(service.playing,false);assert.equal(service.controller,null);
 assert.deepEqual(service.memory.context().map(x=>x.role),action==='clear'?[]:['user']);
});
test('project answer callback may start a new request without old ownership overwrite',{timeout:3000},async t=>{
 const {service,events}=fixture(t),gate=Promise.withResolvers();service.fetch=()=>gate.promise;
 let newer,controller;const emit=service.emit;
 service.emit=e=>{emit(e);if(e.type==='message'&&e.role==='assistant'&&!newer){service.cancel();newer=service.text('合成后续请求');controller=service.controller;}};
 const old=service.text('当前项目是什么');await old;
 try{assert.equal(service.controller,controller);assert.equal(service.busy,true);assert.equal(events.some(e=>e.type==='speak'),false);assert.deepEqual(service.memory.context().map(x=>x.role),['user','user']);}
 finally{service.emit=emit;gate.resolve({ok:true,json:async()=>({output_text:'合成新回复'})});await newer;}
 assert.equal(events.filter(e=>e.type==='speak').length,1);assert.equal(service.memory.context().at(-1).content,'合成新回复');
});
test('normal project answer retains history and speaks once',{timeout:3000},async t=>{
 const {service,events}=fixture(t);await service.text('当前项目是什么');assert.deepEqual(service.memory.context().map(x=>x.role),['user','assistant']);assert.equal(events.filter(e=>e.type==='speak').length,1);assert.ok(service.wake.until>0);assert.equal(service.busy,false);assert.equal(service.controller,null);
});
test('direct answer with save false preserves normal nonpersistent reply',{timeout:3000},t=>{
 const {service,events}=fixture(t);service.answer('合成临时提示',false);assert.deepEqual(service.memory.context(),[]);assert.equal(events.filter(e=>e.role==='assistant').length,1);assert.ok(service.wake.until>0);
});
test('direct answer callback reentry retains only the newer answer',{timeout:3000},t=>{
 const {service,events}=fixture(t);const emit=service.emit;service.emit=e=>{emit(e);if(e.content==='合成旧回复'){service.cancel();service.answer('合成新回复');}};service.answer('合成旧回复');
 assert.deepEqual(service.memory.context().map(x=>x.content),['合成新回复']);assert.equal(events.filter(e=>e.type==='state'&&e.detail==='回复已就绪').length,1);
});
test('already aborted answer never emits or writes',{timeout:3000},t=>{
 const {service,events}=fixture(t);service.controller=new AbortController();service.controller.abort();service.answer('合成过期回复');assert.deepEqual(events,[]);assert.deepEqual(service.memory.context(),[]);assert.equal(service.wake.until,0);
});
test('record callback cancellation cannot reactivate wake after the write boundary',{timeout:3000},t=>{
 const {service,events}=fixture(t);const record=service.record.bind(service);service.record=(...args)=>{record(...args);service.sleep();};service.answer('合成已写回复');assert.equal(service.wake.until,0);assert.equal(events.some(e=>e.detail==='回复已就绪'),false);assert.deepEqual(service.memory.context().map(x=>x.content),['合成已写回复']);
});
test('project state callback cancellation suppresses speech without undoing prior history',{timeout:3000},async t=>{
 const {service,events}=fixture(t);const emit=service.emit;service.emit=e=>{emit(e);if(e.type==='state'&&e.detail==='回复已就绪')service.sleep();};await service.text('当前项目是什么');assert.equal(service.wake.until,0);assert.equal(events.some(e=>e.type==='speak'),false);assert.deepEqual(service.memory.context().map(x=>x.role),['user','assistant']);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {AssistantService} from '../src/assistant-service.mjs';
function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'moss-text-admission-')),events=[];let fetches=0,codex=0;
 const service=new AssistantService({dir,asr:{},emit:e=>events.push(e),migrateRequests:false,getLatest:()=>null,getTargets:()=>[],getProjectThread:()=>null,fetchRequest:async()=>{fetches++;return {ok:true,json:async()=>({output_text:'合成回复'})};}});
 service.config={...service.config,speak:true,voice:'system'};service.keys={yunqiao:'synthetic-chat'};service.codex=async()=>{codex++;};
 t.after(()=>{service.memory.close();rmSync(dir,{recursive:true,force:true});});return{service,events,fetches:()=>fetches,codex:()=>codex};
}
for(const kind of ['chat','project','missing-key','codex','sleep'])test(`stopAudio callback cancellation prevents ${kind} dispatch`,{timeout:3000},async t=>{
 const f=fixture(t),{service,events}=f;let boundary=-1,once=false;if(kind==='missing-key')service.keys={};
 const emit=service.emit;service.emit=e=>{emit(e);if(e.type==='stopAudio'&&!once){once=true;service.cancel();boundary=events.length;}};
 await service.text(kind==='project'?'当前项目是什么':kind==='codex'?'让 Codex 合成任务':kind==='sleep'?'休眠':'合成输入');
 assert.equal(f.fetches(),0);assert.equal(f.codex(),0);assert.deepEqual(events.slice(boundary),[]);assert.deepEqual(service.memory.context(),[]);assert.equal(service.busy,false);assert.equal(service.playing,false);
});
for(const kind of ['chat','project','missing-key'])for(const action of ['sleep','clear'])test(`user message callback ${action} stops ${kind} before persistence`,{timeout:3000},async t=>{
 const f=fixture(t),{service,events}=f;if(kind==='missing-key')service.keys={};let boundary=-1;const emit=service.emit;
 service.emit=e=>{emit(e);if(e.type==='message'&&e.role==='user'){service[action]();boundary=events.length;}};
 await service.text(kind==='project'?'当前项目是什么':'合成输入');assert.ok(boundary>=0);assert.equal(f.fetches(),0);assert.deepEqual(events.slice(boundary),[]);assert.deepEqual(service.memory.context(),[]);assert.equal(service.wake.until,0);assert.equal(service.busy,false);
});
for(const boundary of ['stopAudio','user'])test(`new request from ${boundary} callback owns controller and history`,{timeout:3000},async t=>{
 const f=fixture(t),{service,events}=f,gate=Promise.withResolvers();let calls=0,newer,controller,once=false;
 service.fetch=()=>{calls++;return gate.promise;};const emit=service.emit;
 service.emit=e=>{emit(e);if(!once&&(boundary==='stopAudio'?e.type==='stopAudio':e.type==='message'&&e.role==='user')){once=true;newer=service.text('合成新请求');controller=service.controller;}};
 const old=service.text('合成旧请求');
 // Resolve after one event-loop turn so buggy code cannot strand the test.
 await new Promise(resolve=>setImmediate(resolve));
 try{assert.equal(calls,1);assert.equal(service.controller,controller);assert.equal(service.busy,true);assert.deepEqual(service.memory.context().map(x=>x.content),['合成新请求']);}
 finally{service.emit=emit;gate.resolve({ok:true,json:async()=>({output_text:'合成新回复'})});await Promise.allSettled([old,newer]);}
 assert.equal(events.filter(e=>e.type==='speak').length,1);
});
test('project metadata callback cancellation stops before user event',{timeout:3000},async t=>{
 const f=fixture(t),{service,events}=f;service.config={...service.config,target:'synthetic-target'};service.getProjectThread=()=>{service.cancel();return null;};await service.text('合成输入');assert.equal(f.fetches(),0);assert.equal(events.some(e=>e.type==='message'),false);assert.deepEqual(service.memory.context(),[]);
});
test('record callback cancellation preserves prior write and stops network',{timeout:3000},async t=>{
 const f=fixture(t),{service}=f,record=service.record.bind(service);service.record=(...args)=>{record(...args);service.sleep();};await service.text('合成已写输入');assert.equal(f.fetches(),0);assert.deepEqual(service.memory.context().map(x=>x.content),['合成已写输入']);assert.equal(service.wake.until,0);
});
test('normal explicit Codex path remains a single dispatch without chat history',{timeout:3000},async t=>{
 const f=fixture(t);await f.service.text('让 Codex 合成任务');assert.equal(f.codex(),1);assert.equal(f.fetches(),0);assert.deepEqual(f.service.memory.context(),[]);
});
for(const input of ['', 'x'.repeat(8001), '合成忙时输入'])test(`rejected ${input.length} character input cannot retire active owner`,{timeout:3000},async t=>{
 const f=fixture(t),gate=Promise.withResolvers();f.service.fetch=()=>gate.promise;const work=f.service.text('合成活动请求'),generation=f.service.generation,controller=f.service.controller;
 try{await f.service.text(input);assert.equal(f.service.generation,generation);assert.equal(f.service.controller,controller);assert.equal(f.service.busy,true);}
 finally{gate.resolve({ok:true,json:async()=>({output_text:'合成活动回复'})});await work;}
 assert.equal(f.service.memory.context().at(-1).content,'合成活动回复');
});

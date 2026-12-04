import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {AssistantService} from '../src/assistant-service.mjs';
import {requests} from '../src/remote-store.mjs';
function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'moss-codex-admission-')),events=[];let calls=0;
 const service=new AssistantService({dir,asr:{},emit:e=>events.push(e),migrateRequests:false,getLatest:()=>null,getTargets:()=>[],getProjectThread:()=>null,getThread:(_,id)=>({id,cwd:'/synthetic/project'}),submit:async()=>{calls++;return{status:'submitted'};},fetchRequest:()=>assert.fail('network disabled')});
 service.config={...service.config,target:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',speak:false};writeFileSync(join(dir,'runtime-settings.json'),JSON.stringify({codex:'/synthetic/codex'}));
 t.after(()=>{service.memory.close();rmSync(dir,{recursive:true,force:true});});return{service,dir,events,calls:()=>calls};
}
for(const boundary of ['metadata','context','record','message','state'])test(`Codex ${boundary} cancellation prevents dispatch`,{timeout:3000},async t=>{
 const f=fixture(t),{service,events,dir}=f;let start;
 const cancel=()=>{service.cancel();start=events.length;};
 if(boundary==='metadata'){const original=service.getThread;service.getThread=(...args)=>{const value=original(...args);cancel();return value;};}
 if(boundary==='context'){const original=service.memory.context.bind(service.memory);let once=false;service.memory.context=(...args)=>{const value=original(...args);if(!once){once=true;cancel();}return value;};}
 if(boundary==='record'){const original=service.record.bind(service);service.record=(...args)=>{original(...args);cancel();};}
 if(boundary==='message'||boundary==='state'){const emit=service.emit;service.emit=e=>{emit(e);if(boundary==='message'?e.type==='message'&&e.role==='user':e.type==='state'&&e.name==='executing')cancel();};}
 await service.text('合成任务','codex');assert.equal(f.calls(),0);assert.deepEqual(events.slice(start),[]);assert.equal(service.busy,false);const queue=requests(dir);if(['metadata','context'].includes(boundary))assert.deepEqual(queue,[]);else{assert.equal(queue.length,1);assert.equal(queue[0].status,'failed');assert.match(queue[0].detail,/未投递/);}
});
for(const boundary of ['record','message','state'])for(const fault of [undefined,new Error('synthetic callback failure')])test(`Codex ${boundary} fault ${fault===undefined?'undefined':'Error'} retires unsent task`,{timeout:3000},async t=>{
 const f=fixture(t),{service,dir}=f;if(boundary==='record')service.record=()=>{throw fault;};else{const emit=service.emit;service.emit=e=>{emit(e);if(boundary==='message'?e.type==='message'&&e.role==='user':e.type==='state'&&e.name==='executing')throw fault;};}
 await service.text('合成任务','codex');assert.equal(f.calls(),0);assert.equal(service.busy,false);const queue=requests(dir);assert.equal(queue[0].status,'failed');assert.match(queue[0].detail,/未投递/);
});
test('executing callback starts new chat without old dispatch or busy release',{timeout:3000},async t=>{
 const f=fixture(t),{service,events,dir}=f,gate=Promise.withResolvers();service.keys={yunqiao:'synthetic'};service.fetch=()=>gate.promise;let next,controller,start;const emit=service.emit;service.emit=e=>{emit(e);if(e.type==='state'&&e.name==='executing'){service.cancel();next=service.text('合成新聊天');controller=service.controller;start=events.length;}};
 await service.text('合成任务','codex');try{assert.equal(f.calls(),0);assert.equal(service.busy,true);assert.equal(service.controller,controller);assert.deepEqual(events.slice(start),[]);assert.equal(requests(dir)[0].status,'failed');}finally{gate.resolve({ok:true,json:async()=>({output_text:'合成新回复'})});await next;}
});
test('normal admission persists before one dispatch and retains confirmation',{timeout:3000},async t=>{
 const {service,dir,events}=fixture(t);let calls=0;service.submit=async()=>{calls++;assert.equal(requests(dir)[0].status,'submitting');return{status:'submitted'};};await service.text('合成任务','codex');assert.equal(calls,1);assert.equal(requests(dir)[0].status,'submitted');assert.equal(service.busy,false);assert.equal(events.filter(e=>e.type==='message').length,2);
});
test('clear during user message leaves history empty and task explicitly unsent',{timeout:3000},async t=>{
 const f=fixture(t),{service,dir}=f;const emit=service.emit;service.emit=e=>{emit(e);if(e.type==='message'&&e.role==='user')service.clear();};await service.text('合成任务','codex');assert.equal(f.calls(),0);assert.deepEqual(service.memory.context(),[]);assert.equal(requests(dir)[0].status,'failed');
});
test('synchronous submit failure remains uncertain because dispatch was invoked',{timeout:3000},async t=>{
 const {service,dir}=fixture(t);let calls=0;service.submit=()=>{calls++;throw undefined;};await service.text('合成任务','codex');assert.equal(calls,1);assert.equal(requests(dir)[0].status,'uncertain');assert.equal(service.busy,false);
});
test('failure notifier throwing still retires unsent task and releases owner',{timeout:3000},async t=>{
 const f=fixture(t),{service,dir}=f;service.record=()=>{throw new Error('synthetic record failure');};const emit=service.emit;service.emit=e=>{if(e.type==='error')throw undefined;emit(e);};let failed=false,caught;try{await service.text('合成任务','codex');}catch(error){failed=true;caught=error;}assert.equal(failed,true);assert.equal(caught,undefined);assert.equal(f.calls(),0);assert.equal(service.busy,false);assert.equal(requests(dir)[0].status,'failed');
});

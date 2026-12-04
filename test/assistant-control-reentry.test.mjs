import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {AssistantService} from '../src/assistant-service.mjs';
function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'moss-control-reentry-')),events=[];let targets=0;
 const service=new AssistantService({dir,asr:{},emit:e=>events.push(e),migrateRequests:false,getLatest:()=>null,getTargets:()=>{targets++;return [];},getProjectThread:()=>null});
 service.config={...service.config,speak:false};service.keys={yunqiao:'synthetic-existing'};
 t.after(()=>{service.memory.close();rmSync(dir,{recursive:true,force:true});});return{service,events,targets:()=>targets};
}
for(const method of ['configure','sleep','clear'])for(const boundary of ['abort','stopAudio'])test(`${method} stops when ${boundary} callback starts newer text`,{timeout:3000},async t=>{
 const {service,events}=fixture(t),gate=Promise.withResolvers(),config=service.config,keys=service.keys;
 service.fetch=()=>gate.promise;let work,owner,start,wake;const next=()=>{work=service.text('合成新输入');owner=service.controller;service.wake.activate();wake=service.wake.until;start=events.length;};
 if(boundary==='abort'){const c=new AbortController();c.signal.addEventListener('abort',next,{once:true});service.controller=c;service.busy=true;}
 else{const emit=service.emit;let once=false;service.emit=e=>{emit(e);if(e.type==='stopAudio'&&!once){once=true;next();}};}
 await service[method]({...config,name:'合成旧配置'},{yunqiao:'synthetic-old'});
 try{assert.equal(service.controller,owner);assert.ok(owner);assert.equal(service.busy,true);assert.equal(service.config,config);assert.equal(service.keys,keys);assert.equal(service.wake.until,wake);assert.deepEqual(service.memory.context().map(x=>x.content),['合成新输入']);assert.deepEqual(events.slice(start),[]);}
 finally{gate.resolve({ok:true,json:async()=>({output_text:'合成新回复'})});await work;}
});
for(const boundary of ['stopAudio','configured','history'])test(`new configuration at ${boundary} retires old publication`,{timeout:3000},async t=>{
 const f=fixture(t),{service,events}=f;let once=false,newer,start;const emit=service.emit;
 service.emit=e=>{emit(e);if(e.type===boundary&&!once){once=true;newer=service.configure({...service.config,name:'合成新配置',modelPath:'/synthetic/new.gguf'},{yunqiao:'synthetic-new'});start=events.length;}};
 await service.configure({...service.config,name:'合成旧配置',modelPath:'/synthetic/old.gguf'},{yunqiao:'synthetic-old'});await newer;
 assert.equal(service.config.name,'合成新配置');assert.equal(service.keys.yunqiao,'synthetic-new');assert.deepEqual(events.slice(start),[]);assert.equal(f.targets(),1);assert.equal(service.asrReady,false);
});
test('cancel from configured callback suppresses later history and target reads',{timeout:3000},async t=>{
 const f=fixture(t),{service,events}=f;let start;const emit=service.emit;service.emit=e=>{emit(e);if(e.type==='configured'){service.cancel();start=events.length;}};
 await service.configure({...service.config,name:'合成已应用配置'},{});assert.equal(service.config.name,'合成已应用配置');assert.deepEqual(events.slice(start),[]);assert.equal(f.targets(),0);
});
test('normal configure preserves history and applies model readiness and key flags',{timeout:3000},async t=>{
 const f=fixture(t),{service,events}=f;service.record('user','合成历史');service.asrReady=true;service.wake.activate();await service.configure({...service.config,modelPath:'/synthetic/new.gguf'},{fish:'synthetic-fish'});
 assert.equal(service.asrReady,false);assert.equal(service.wake.until,0);assert.deepEqual(events.map(e=>e.type),['stopAudio','state','configured','history','targets']);assert.equal(events[2].hasFish,true);assert.equal(events[3].messages[0].content,'合成历史');assert.equal(f.targets(),1);
});
for(const method of ['sleep','clear'])test(`normal ${method} retains expected history behavior`,{timeout:3000},t=>{
 const {service,events}=fixture(t);service.record('user','合成历史');service.wake.activate();service[method]();assert.equal(service.wake.until,0);assert.equal(service.memory.context().length,method==='clear'?0:1);assert.equal(events.at(-1).type,method==='clear'?'history':'state');
});
test('invalid configuration does not cancel active owner',{timeout:3000},async t=>{
 const {service}=fixture(t),c=new AbortController(),config=service.config;service.controller=c;service.busy=true;const generation=service.generation;await assert.rejects(service.configure({...config,chatModel:'invalid model'},{}));assert.equal(service.controller,c);assert.equal(service.generation,generation);assert.equal(c.signal.aborted,false);assert.equal(service.config,config);
});
for(const method of ['configure','sleep','clear'])test(`${method} propagates cancellation failure without later mutation`,{timeout:3000},async t=>{
 const {service,events}=fixture(t),config=service.config,keys=service.keys;service.record('user','合成保留历史');service.wake.activate();const wake=service.wake.until;service.controller={abort(){throw undefined;}};
 let threw=false,caught;try{await service[method]({...config,name:'合成未应用'},{});}catch(e){threw=true;caught=e;}
 assert.equal(threw,true);assert.equal(caught,undefined);assert.equal(service.config,config);assert.equal(service.keys,keys);assert.equal(service.wake.until,wake);assert.equal(service.memory.context()[0].content,'合成保留历史');assert.deepEqual(events.map(e=>e.type),['stopAudio','state']);
});

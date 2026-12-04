import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {AssistantService} from '../src/assistant-service.mjs';
function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'moss-asr-reentry-')),model=join(dir,'synthetic.gguf'),events=[];writeFileSync(model,'synthetic invalid GGUF\n',{mode:0o600});
 let loads=0,transcriptions=0;const service=new AssistantService({dir,emit:e=>events.push(e),migrateRequests:false,getTargets:()=>[],getLatest:()=>null,getProjectThread:()=>null,fetchRequest:()=>assert.fail('network disabled'),asr:{load:async()=>{loads++;return 'synthetic';},transcribe:async()=>{transcriptions++;return '沐言。';}}});
 service.config={...service.config,modelPath:model,speak:false};service.listening=true;
 t.after(()=>{service.memory.close();rmSync(dir,{recursive:true,force:true});});return{service,events,loads:()=>loads,transcriptions:()=>transcriptions};
}
for(const transition of ['cancel','configure'])test(`loading callback ${transition} prevents retired model dispatch`,{timeout:3000},async t=>{
 const f=fixture(t),{service}=f;let changed;const emit=service.emit;service.emit=e=>{emit(e);if(e.type==='state'&&e.name==='loading'){if(transition==='cancel')service.cancel();else changed=service.configure({...service.config,modelPath:'/synthetic/new.gguf'},{});}};
 assert.equal(await service.prepareASR(),false);await changed;assert.equal(f.loads(),0);assert.equal(service.asrReady,false);
});
for(const transition of ['cancel','configure'])test(`ASR ready callback ${transition} cannot return current readiness`,{timeout:3000},async t=>{
 const f=fixture(t),{service}=f;let changed;const emit=service.emit;service.emit=e=>{emit(e);if(e.type==='asr'){if(transition==='cancel')service.cancel();else changed=service.configure({...service.config,modelPath:'/synthetic/new.gguf'},{});}};
 assert.equal(await service.prepareASR(),false);await changed;assert.equal(f.loads(),1);if(transition==='configure')assert.equal(service.asrReady,false);
});
for(const transition of ['cancel','configure','stop-listening'])test(`transcribing callback ${transition} prevents inference`,{timeout:3000},async t=>{
 const f=fixture(t),{service,events}=f;service.asrReady=true;let changed,start;const emit=service.emit;service.emit=e=>{emit(e);if(e.type==='state'&&e.name==='transcribing'){if(transition==='cancel')service.cancel();else if(transition==='configure')changed=service.configure({...service.config,wakeWord:'合成新词'},{});else service.listening=false;start=events.length;}};
 await service.audio('synthetic');await changed;assert.equal(f.transcriptions(),0);assert.equal(service.asrBusy,false);assert.deepEqual(events.slice(start),[]);
});
test('wake cue callback cancellation suppresses retired earcon',{timeout:3000},async t=>{
 const {service,events}=fixture(t);service.asrReady=true;const emit=service.emit;service.emit=e=>{emit(e);if(e.type==='state'&&e.name==='listening')service.sleep();};await service.audio('synthetic');assert.equal(events.some(e=>e.type==='earcon'),false);assert.equal(service.wake.until,0);assert.equal(service.asrBusy,false);
});
test('error callback cancellation suppresses stale error state',{timeout:3000},async t=>{
 const {service,events}=fixture(t);service.asrReady=true;service.asr.transcribe=async()=>{throw new Error('synthetic ASR failure');};let start;const emit=service.emit;service.emit=e=>{emit(e);if(e.type==='error'){service.cancel();start=events.length;}};await service.audio('synthetic');assert.deepEqual(events.slice(start),[]);assert.equal(service.asrBusy,false);
});
test('normal load and wake cue preserve one inference and readiness',{timeout:3000},async t=>{
 const f=fixture(t);await f.service.audio('synthetic');assert.equal(f.loads(),1);assert.equal(f.transcriptions(),1);assert.equal(f.service.asrReady,true);assert.equal(f.service.asrBusy,false);assert.equal(f.events.filter(e=>e.type==='earcon').length,1);assert.equal(await f.service.prepareASR(),true);assert.equal(f.loads(),1);
});
test('normal current inference failure still emits error state',{timeout:3000},async t=>{
 const {service,events}=fixture(t);service.asrReady=true;service.asr.transcribe=async()=>{throw new Error('synthetic ASR failure');};await service.audio('synthetic');assert.equal(events.filter(e=>e.type==='error').length,1);assert.equal(events.at(-1).name,'error');assert.equal(service.asrBusy,false);
});
for(const outcome of ['resolve','reject'])test(`cancelled inference retains admission until actual ${outcome}`,{timeout:3000},async t=>{
 const {service,events}=fixture(t),gate=Promise.withResolvers(),entered=Promise.withResolvers();service.asrReady=true;let calls=0;service.asr.transcribe=()=>{calls++;entered.resolve();return gate.promise;};
 const work=service.audio('synthetic');await entered.promise;service.cancel();const start=events.length;
 try{assert.equal(service.asrBusy,true);await service.audio('synthetic newer');assert.equal(calls,1);}
 finally{if(outcome==='resolve')gate.resolve('沐言。');else gate.reject(new Error('synthetic retired failure'));await work;}
 assert.equal(service.asrBusy,false);assert.deepEqual(events.slice(start),[]);
});

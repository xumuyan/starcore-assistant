import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {AssistantService} from '../src/assistant-service.mjs';
function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'moss-cancel-reentry-')),events=[];
 const service=new AssistantService({dir,asr:{},emit:e=>events.push(e),migrateRequests:false,getLatest:()=>null,getTargets:()=>[],getProjectThread:()=>null});
 service.config={...service.config,speak:false};service.keys={yunqiao:'synthetic-chat'};
 t.after(()=>{service.memory.close();rmSync(dir,{recursive:true,force:true});});return{service,events};
}
const reply=()=>({ok:true,json:async()=>({output_text:'合成新答复'})});
for(const boundary of ['abort','stopAudio'])test(`new request in ${boundary} callback survives old cancellation`,{timeout:3000},async t=>{
 const {service,events}=fixture(t),gate=Promise.withResolvers();service.fetch=()=>gate.promise;
 let fresh,owner,start=-1;const next=()=>{fresh=service.text('合成新输入');owner=service.controller;start=events.length;};
 if(boundary==='abort'){const controller=new AbortController();controller.signal.addEventListener('abort',next,{once:true});service.controller=controller;service.busy=true;service.playing=true;}
 else{const emit=service.emit;let once=false;service.emit=e=>{emit(e);if(e.type==='stopAudio'&&!once){once=true;next();}};}
 service.cancel();
 try{assert.ok(owner);assert.equal(service.controller,owner);assert.equal(service.busy,true);assert.equal(owner.signal.aborted,false);assert.deepEqual(events.slice(start),[]);}
 finally{gate.resolve(reply());await fresh;}
 assert.equal(service.memory.context().at(-1).content,'合成新答复');
});
for(const first of [undefined,new Error('synthetic abort failure')])test(`abort failure still retires state and emits stop/state; undefined=${first===undefined}`,{timeout:3000},t=>{
 const {service,events}=fixture(t);service.controller={abort(){throw first;}};service.busy=true;service.playing=true;
 let threw=false,caught;try{service.cancel();}catch(e){threw=true;caught=e;}
 assert.equal(threw,true);assert.equal(caught,first);assert.equal(service.controller,null);assert.equal(service.busy,false);assert.equal(service.playing,false);assert.deepEqual(events.map(e=>e.type),['stopAudio','state']);
});
for(const first of [undefined,new Error('synthetic stop failure')])test(`stop callback failure still emits state and preserves first error; undefined=${first===undefined}`,{timeout:3000},t=>{
 const {service,events}=fixture(t);const emit=service.emit;service.emit=e=>{emit(e);if(e.type==='stopAudio')throw first;if(e.type==='state')throw new Error('synthetic state failure');};
 let threw=false,caught;try{service.cancel();}catch(e){threw=true;caught=e;}assert.equal(threw,true);assert.equal(caught,first);assert.deepEqual(events.map(e=>e.type),['stopAudio','state']);
});
test('all synchronous cancellation faults preserve first undefined',{timeout:3000},t=>{
 const {service,events}=fixture(t);service.controller={abort(){throw undefined;}};service.emit=e=>{events.push(e);throw new Error('synthetic output failure');};let threw=false,caught;try{service.cancel();}catch(e){threw=true;caught=e;}assert.equal(threw,true);assert.equal(caught,undefined);assert.deepEqual(events.map(e=>e.type),['stopAudio','state']);
});
for(const boundary of ['abort','stopAudio'])test(`nested cancel at ${boundary} has only one current stop/state pair`,{timeout:3000},t=>{
 const {service,events}=fixture(t);if(boundary==='abort'){const c=new AbortController();c.signal.addEventListener('abort',()=>service.cancel(),{once:true});service.controller=c;}
 else{const emit=service.emit;let once=false;service.emit=e=>{if(e.type==='stopAudio'&&!once){once=true;service.cancel();return;}emit(e);};}
 service.cancel();assert.deepEqual(events.map(e=>e.type),['stopAudio','state']);assert.equal(service.controller,null);assert.equal(service.busy,false);
});
test('normal cancel aborts once and retains armed state',{timeout:3000},t=>{
 const {service,events}=fixture(t),controller=new AbortController();let aborts=0;controller.signal.addEventListener('abort',()=>aborts++);service.controller=controller;service.busy=true;service.playing=true;service.listening=true;const generation=service.generation;service.cancel();assert.equal(aborts,1);assert.equal(service.generation,generation+1);assert.equal(service.controller,null);assert.equal(service.busy,false);assert.equal(service.playing,false);assert.deepEqual(events.map(e=>e.type),['stopAudio','state']);assert.equal(events[1].name,'armed');
});
test('abort reentry then synchronous failure preserves new owner and first failure',{timeout:3000},async t=>{
 const {service,events}=fixture(t),gate=Promise.withResolvers();service.fetch=()=>gate.promise;let work,owner,start;
 service.controller={abort(){work=service.text('合成新输入');owner=service.controller;start=events.length;throw undefined;}};service.busy=true;
 let threw=false,caught;try{service.cancel();}catch(e){threw=true;caught=e;}
 try{assert.equal(threw,true);assert.equal(caught,undefined);assert.equal(service.controller,owner);assert.ok(owner);assert.equal(service.busy,true);assert.deepEqual(events.slice(start),[]);}
 finally{gate.resolve(reply());await work;}
});
test('state-only failure propagates after retirement and stop',{timeout:3000},t=>{
 const {service,events}=fixture(t);const failure=new Error('synthetic state failure'),emit=service.emit;service.emit=e=>{emit(e);if(e.type==='state')throw failure;};assert.throws(()=>service.cancel(),e=>e===failure);assert.deepEqual(events.map(e=>e.type),['stopAudio','state']);assert.equal(service.controller,null);assert.equal(service.busy,false);
});

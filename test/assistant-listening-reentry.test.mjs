import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {AssistantService} from '../src/assistant-service.mjs';
import {setAssistantListening} from '../src/assistant-listening.mjs';
function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'moss-listen-reentry-')),events=[];
 const service=new AssistantService({dir,emit:e=>events.push(e),asr:{},migrateRequests:false,getLatest:()=>null,getTargets:()=>[],getProjectThread:()=>null,fetchRequest:()=>assert.fail('network disabled')});
 service.asrReady=true;t.after(()=>{service.memory.close();rmSync(dir,{recursive:true,force:true});});
 const emit=e=>service.emit(e),listen=enabled=>setAssistantListening(service,enabled,emit);return{service,events,listen};
}
for(const transition of ['disable','cancel','configure'])test(`armed callback ${transition} suppresses stale capture enable`,{timeout:3000},async t=>{
 const {service,events,listen}=fixture(t);let next,once=false;const emit=service.emit;
 service.emit=e=>{emit(e);if(e.type==='state'&&e.name==='armed'&&!once){once=true;if(transition==='disable')next=listen(false);else if(transition==='cancel')service.cancel();else next=service.configure({...service.config},{});}};
 await listen(true);await next;assert.equal(events.some(e=>e.type==='capture'&&e.enabled),false);
});
for(const boundary of ['abort','stopAudio'])test(`disable ${boundary} reentry preserves new listener and wake`,{timeout:3000},async t=>{
 const {service,events,listen}=fixture(t);service.listening=true;let next,wake;
 const start=()=>{next=listen(true);service.wake.activate();wake=service.wake.until;};
 if(boundary==='abort'){const c=new AbortController();c.signal.addEventListener('abort',start,{once:true});service.controller=c;}
 else{const emit=service.emit;let once=false;service.emit=e=>{emit(e);if(e.type==='stopAudio'&&!once){once=true;start();}};}
 await listen(false);await next;assert.equal(service.listening,true);assert.equal(service.wake.until,wake);assert.deepEqual(events.filter(e=>e.type==='capture'),[{type:'capture',enabled:true}]);
});
for(const boundary of ['capture','error-state'])test(`failure ${boundary} reentry cannot publish old error over new listener`,{timeout:3000},async t=>{
 const {service,events,listen}=fixture(t);let calls=0,next,start;service.prepareASR=async()=>{if(++calls===1)throw new Error('synthetic load failure');return true;};const emit=service.emit;
 service.emit=e=>{emit(e);if((boundary==='capture'&&e.type==='capture'&&!e.enabled)||(boundary==='error-state'&&e.type==='state'&&e.name==='error')){next=listen(true);start=events.length;}};
 await listen(true);await next;assert.equal(service.listening,true);assert.deepEqual(events.slice(start).map(e=>e.type),['state','capture']);assert.equal(events.some(e=>e.type==='error'),false);
});
test('normal enable and disable keep capture order and wake reset',{timeout:3000},async t=>{
 const {service,events,listen}=fixture(t);await listen(true);service.wake.activate();await listen(false);assert.equal(service.listening,false);assert.equal(service.wake.until,0);assert.deepEqual(events.filter(e=>e.type==='capture'),[{type:'capture',enabled:true},{type:'capture',enabled:false}]);
});
test('normal preparation error still stops capture and reports model error',{timeout:3000},async t=>{
 const {service,events,listen}=fixture(t);service.prepareASR=async()=>{throw new Error('synthetic load failure');};await listen(true);assert.equal(service.listening,false);assert.deepEqual(events.map(e=>e.type),['capture','state','error']);assert.equal(events[1].name,'error');assert.equal(events[2].message,'synthetic load failure');
});
for(const boundary of ['capture','error-state'])test(`failure ${boundary} cancellation suppresses remaining stale notices`,{timeout:3000},async t=>{
 const {service,events,listen}=fixture(t);service.prepareASR=async()=>{throw new Error('synthetic load failure');};let start;const emit=service.emit;
 service.emit=e=>{emit(e);if((boundary==='capture'&&e.type==='capture')||(boundary==='error-state'&&e.type==='state'&&e.name==='error')){service.cancel();start=events.length;}};await listen(true);assert.deepEqual(events.slice(start),[]);assert.equal(service.listening,false);
});
test('disable cancellation failure is propagated without claiming capture stopped',{timeout:3000},async t=>{
 const {service,events,listen}=fixture(t);service.listening=true;service.wake.activate();const wake=service.wake.until;service.controller={abort(){throw undefined;}};let failed=false,caught;try{await listen(false);}catch(e){failed=true;caught=e;}assert.equal(failed,true);assert.equal(caught,undefined);assert.equal(service.wake.until,wake);assert.equal(events.some(e=>e.type==='capture'),false);
});

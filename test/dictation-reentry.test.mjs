import test from 'node:test';
import assert from 'node:assert/strict';
import {DictationService} from '../src/assistant-dictation.mjs';
import {assistantDefaults} from '../src/assistant-core.mjs';
const A='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',B='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const pcm=Buffer.alloc(3200);for(let i=0;i<pcm.length;i+=4)pcm.writeFloatLE(.1,i);
function fixture(onEvent,options={}){
 const events=[],calls={prepare:0,transcribe:0,fetch:0};let service;
 service=new DictationService({emit:event=>{events.push(event);onEvent?.(event,service);},
  prepareASR:async()=>{calls.prepare++;},asr:{transcribe:async()=>{calls.transcribe++;return '合成本地文字';}},
  getSettings:()=>({...assistantDefaults,dictationEnabled:true,dictationPolish:true}),getKeys:()=>({deepseek:'synthetic'}),isBlocked:()=>false,
  fetchRequest:async()=>{calls.fetch++;return {ok:true,json:async()=>({choices:[{message:{content:'合成润色文字'}}]})};},...options});
 return {service,events,calls};
}
const chunk=(service,id=A)=>service.append({id,index:0,audio:pcm.toString('base64')});
for(const phase of ['loading','recording','transcribing','polishing'])for(const next of [false,true])test(`dictation ${phase} cancellation suppresses old effects next=${next}`,{timeout:3000},async()=>{
 let entered=false,newBegin;
 const h=fixture((event,service)=>{if(!entered&&event.type==='dictationState'&&event.name===phase&&event.id===A){entered=true;service.cancel(A);if(next)newBegin=service.begin(B);}});
 const first=await h.service.begin(A);
 if(['transcribing','polishing'].includes(phase)){assert.equal(first,true);await chunk(h.service);await h.service.finish({id:A,count:1});}
 else assert.equal(first,false);
 assert.equal(entered,true);if(newBegin)assert.equal(await newBegin,true);
 assert.equal(h.events.some(e=>e.id===A&&['dictationResult','dictationError','dictationNotice'].includes(e.type)),false);
 if(['loading','recording'].includes(phase))assert.equal(h.events.some(e=>e.id===A&&e.type==='dictationReady'),false);
 assert.equal(h.calls.transcribe,phase==='polishing'?1:0);assert.equal(h.calls.fetch,0);
 assert.equal(h.service.session?.id,next?B:undefined);
 h.service.cancel();await h.service.drain();
});
for(const phase of ['loading','recording','transcribing','polishing'])test(`dictation ${phase} callback failure retires or falls back without stuck ownership`,{timeout:3000},async()=>{
 let entered=false;
 const h=fixture(event=>{if(!entered&&event.type==='dictationState'&&event.name===phase){entered=true;throw undefined;}});
 const ready=await h.service.begin(A);
 if(['transcribing','polishing'].includes(phase)){assert.equal(ready,true);await chunk(h.service);await h.service.finish({id:A,count:1});}
 else assert.equal(ready,false);
 assert.equal(entered,true);assert.equal(h.service.active,false);assert.equal(h.calls.fetch,0);
 assert.equal(h.events.filter(e=>e.type==='dictationError').length,phase==='polishing'?0:1);
 assert.equal(h.events.filter(e=>e.type==='dictationResult').length,phase==='polishing'?1:0);
 if(phase==='polishing')assert.equal(h.events.find(e=>e.type==='dictationResult').text,'合成本地文字');
 await h.service.drain();
});
test('ready callback cancellation returns false and preserves replacement session',{timeout:3000},async()=>{
 let next;
 const h=fixture((event,service)=>{if(event.type==='dictationReady'&&event.id===A){service.cancel();next=service.begin(B);}});
 assert.equal(await h.service.begin(A),false);assert.equal(await next,true);assert.equal(h.service.session.id,B);h.service.cancel();await h.service.drain();
});
test('loading reentry reserves the serial preparation tail before a callback starts another session',{timeout:3000},async()=>{
 const gate=Promise.withResolvers(),entered=Promise.withResolvers();let next,started=0;
 const h=fixture((event,service)=>{if(event.type==='dictationState'&&event.name==='loading'&&event.id===A){service.cancel();next=service.begin(B);}},
  {prepareASR:async()=>{started++;entered.resolve();await gate.promise;}});
 const first=h.service.begin(A);await entered.promise;await first;
 let drained=false;const drain=h.service.drain().then(()=>{drained=true;});
 try{await tick();assert.equal(started,1);assert.equal(drained,false,'drain must retain the replacement preparation');}
 finally{gate.resolve();await next;await drain;h.service.cancel();}
});
test('transcribing notification failure cannot swallow errors while leaving a live session',{timeout:3000},async()=>{
 const gate=Promise.withResolvers();let second,calls=0;
 const h=fixture((e,s)=>{if(e.type==='dictationState'&&e.name==='transcribing'&&e.id===A){s.cancel();second=s.begin(B);throw undefined;}},
  {asr:{transcribe:async()=>{calls++;await gate.promise;return '合成文字';}}});
 await h.service.begin(A);await chunk(h.service);await second;
 assert.equal(calls,0);assert.equal(h.service.session.id,B);assert.equal(h.events.some(e=>e.type==='dictationError'),false);
 gate.resolve();h.service.cancel();await h.service.drain();
});
for(const phase of ['loading','recording','polishing'])test(`retired ${phase} callback throws without cancelling replacement`,{timeout:3000},async()=>{
 let next;
 const h=fixture((event,service)=>{if(event.type==='dictationState'&&event.name===phase&&event.id===A){service.cancel();next=service.begin(B);throw undefined;}});
 const first=await h.service.begin(A);
 if(phase==='polishing'){assert.equal(first,true);await chunk(h.service);await h.service.finish({id:A,count:1});}
 else assert.equal(first,false);
 assert.equal(await next,true);assert.equal(h.service.session.id,B);
 assert.equal(h.events.some(e=>e.id===A&&['dictationError','dictationResult','dictationNotice'].includes(e.type)),false);
 h.service.cancel();await h.service.drain();
});

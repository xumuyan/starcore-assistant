import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {AssistantService} from '../src/assistant-service.mjs';
const streamed = arrayBuffer => ({ok:true,body:new ReadableStream({async start(controller){try{controller.enqueue(new Uint8Array(await arrayBuffer()));controller.close();}catch(error){controller.error(error);}}})});
function fixture(t,voice='system',fetchRequest=()=>assert.fail('unexpected network')){
 const root=mkdtempSync(join(tmpdir(),'moss-speech-generation-')),events=[];
 const service=new AssistantService({dir:root,emit:e=>events.push(e),fetchRequest,asr:{},migrateRequests:false,getLatest:()=>null,getTargets:()=>[],getProjectThread:()=>null});
 service.config={...service.config,speak:true,voice};service.keys={fish:'synthetic-fish'};
 t.after(()=>{service.memory.close();rmSync(root,{recursive:true,force:true});});
 return{service,events};
}
for(const voice of ['system','fish'])test(`stale speech entry cannot play or dispatch ${voice}`,{timeout:3000},async t=>{
 let calls=0;const f=fixture(t,voice,async()=>{calls++;returnstreamed(async()=>new Uint8Array([1]).buffer);});
 const generation=f.service.generation;f.service.cancel();await f.service.speak('合成过期播报',generation);
 assert.equal(calls,0);assert.equal(f.events.some(e=>['speak','play'].includes(e.type)),false);assert.equal(f.service.playing,false);
});
for(const cause of ['missing-key','http-error'])test(`cancelling during ${cause} error callback suppresses fallback speech`,{timeout:3000},async t=>{
 let calls=0;const f=fixture(t,'fish',async()=>{calls++;return{ok:false,status:429};});if(cause==='missing-key')f.service.keys={};
 const emit=f.service.emit;f.service.emit=e=>{emit(e);if(e.type==='error')f.service.cancel();};
 await f.service.previewVoice();assert.equal(calls,cause==='missing-key'?0:1);assert.equal(f.events.some(e=>['speak','play'].includes(e.type)),false);assert.equal(f.service.playing,false);
});
test('cancel and replacement controller during synthesizing cannot send old paid request',{timeout:3000},async t=>{
 let calls=0,replacement;const f=fixture(t,'fish',async()=>{calls++;returnstreamed(async()=>new Uint8Array([1]).buffer);});
 const emit=f.service.emit;f.service.emit=e=>{emit(e);if(e.name==='synthesizing'){f.service.cancel();replacement=f.service.controller=new AbortController();f.service.busy=true;}};
 await f.service.previewVoice();assert.equal(calls,0);assert.equal(f.service.controller,replacement);assert.equal(replacement.signal.aborted,false);assert.equal(f.service.busy,true);assert.equal(f.service.playing,false);
});
for(const voice of ['system','fish'])test(`cancelled reminder event cannot start ${voice} playback`,{timeout:3000},async t=>{
 let calls=0;const f=fixture(t,voice,async()=>{calls++;returnstreamed(async()=>new Uint8Array([1]).buffer);});
 const emit=f.service.emit;f.service.emit=e=>{emit(e);if(e.type==='codexReminder')f.service.cancel();};
 await f.service.announceReminder({id:'synthetic',project:'合成项目'});assert.equal(calls,0);assert.equal(f.events.some(e=>['speak','play'].includes(e.type)),false);
});
test('cancelled answer callback cannot restart system speech',{timeout:3000},async t=>{
 const f=fixture(t,'system',async()=>({ok:true,json:async()=>({output_text:'合成答复'})}));f.service.keys={yunqiao:'synthetic-chat'};
 const emit=f.service.emit;f.service.emit=e=>{emit(e);if(e.type==='message'&&e.role==='assistant')f.service.cancel();};
 await f.service.text('合成输入');assert.equal(f.events.some(e=>e.type==='speak'),false);assert.equal(f.service.playing,false);
});
test('aborted speech controller cannot publish a successful ignored-abort body',{timeout:3000},async t=>{
 const gate=Promise.withResolvers();const f=fixture(t,'fish',async()=>(streamed(()=>gate.promise)));
 const work=f.service.previewVoice();await Promise.resolve();const controller=f.service.controller;controller.abort();gate.resolve(new Uint8Array([1]).buffer);await work;
 assert.equal(f.events.some(e=>['speak','play'].includes(e.type)),false);assert.equal(f.service.playing,false);
});
for(const outcome of ['system','success','failure'])test(`current speech preserves ${outcome} output without retry`,{timeout:3000},async t=>{
 let calls=0;const f=fixture(t,outcome==='system'?'system':'fish',async()=>{calls++;return outcome==='failure'?{ok:false,status:429}:streamed(async()=>new Uint8Array([1,2]).buffer);});
 await f.service.previewVoice();assert.equal(calls,outcome==='system'?0:1);assert.equal(f.events.filter(e=>e.type==='play').length,outcome==='success'?1:0);assert.equal(f.events.filter(e=>e.type==='speak').length,outcome==='success'?0:1);assert.equal(f.service.playing,true);
});
test('Fish timeout signal suppresses ignored-abort success without fallback',{timeout:3000},async t=>{
 const deadline=new AbortController(),gate=Promise.withResolvers();t.mock.method(AbortSignal,'timeout',ms=>{assert.equal(ms,45000);return deadline.signal;});
 const f=fixture(t,'fish',async()=>(streamed(()=>gate.promise)));const work=f.service.previewVoice();await Promise.resolve();deadline.abort();gate.resolve(new Uint8Array([1]).buffer);await work;
 assert.equal(f.events.some(e=>['play','speak','error'].includes(e.type)),false);assert.equal(f.service.playing,false);
});
test('error callback starting newer system playback cannot be followed by stale fallback',{timeout:3000},async t=>{
 let fresh;const f=fixture(t,'fish',async()=>({ok:false,status:429}));const emit=f.service.emit;
 f.service.emit=e=>{emit(e);if(e.type==='error'){f.service.config={...f.service.config,voice:'system'};fresh=f.service.previewVoice();}};
 await f.service.previewVoice();await fresh;assert.equal(f.events.filter(e=>e.type==='speak').length,1);assert.equal(f.service.playing,true);
});

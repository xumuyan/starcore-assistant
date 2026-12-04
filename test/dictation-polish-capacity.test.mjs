import test from 'node:test';
import assert from 'node:assert/strict';
import {DictationService} from '../src/assistant-dictation.mjs';
import {assistantDefaults} from '../src/assistant-core.mjs';
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const response=()=>({ok:true,json:async()=>({choices:[{message:{content:'合成润色文字'}}]})});
for(const phase of ['fetch','body'])for(const mode of ['cancel','timeout'])test(`unsettled ${phase} after ${mode} blocks new polish only until settlement`,{timeout:3000},async t=>{
 const gate=Promise.withResolvers(),entered=Promise.withResolvers(),timeout=new AbortController(),events=[];
 let calls=0,signal;
 t.mock.method(AbortSignal,'timeout',ms=>{assert.equal(ms,10000);return timeout.signal;});
 const service=new DictationService({emit:e=>events.push(e),asr:{transcribe:async()=> '合成本地文字'},prepareASR:async()=>{},
  getSettings:()=>({...assistantDefaults,dictationEnabled:true,dictationPolish:true}),getKeys:()=>({deepseek:'synthetic'}),isBlocked:()=>false,
  fetchRequest:(_,options)=>{
   signal=options.signal;calls++;
   if(calls>1)return response();
   if(phase==='fetch'){entered.resolve();return gate.promise;}
   return {ok:true,json:()=>{entered.resolve();return gate.promise;}};
  },
 });
 const pcm=Buffer.alloc(3200);for(let i=0;i<pcm.length;i+=4)pcm.writeFloatLE(.1,i);
 const id=n=>`${String(n).padStart(8,'0')}-aaaa-4aaa-8aaa-aaaaaaaaaaaa`;
 async function start(n){await service.begin(id(n));await service.append({id:id(n),index:0,audio:pcm.toString('base64')});}
 try{
  await start(1);const first=service.finish({id:id(1),count:1});await entered.promise;
  if(mode==='cancel')service.cancel();else timeout.abort(new DOMException('Timeout','TimeoutError'));
  await first;assert.equal(signal.aborted,true);assert.equal(service.active,false);
  // Fresh timeout signals for later sessions; the old operation remains unsettled.
  t.mock.method(AbortSignal,'timeout',()=>new AbortController().signal);
  for(let n=2;n<=5;n++){
   await start(n);await service.finish({id:id(n),count:1});
   assert.equal(calls,1,'must not start another transport while old work is unsettled');
   assert.equal(service.background.size,1);
   assert.deepEqual(events.filter(e=>e.id===id(n)&&e.type==='dictationResult'),[{type:'dictationResult',id:id(n),text:'合成本地文字'}]);
   assert.equal(events.filter(e=>e.id===id(n)&&e.type==='dictationNotice').length,1);
  }
  const before=events.length;
  gate.reject(new Error('synthetic late failure'));await service.drain();await tick();
  assert.equal(service.background.size,0);assert.equal(events.length,before);
  await start(6);await service.finish({id:id(6),count:1});await service.drain();
  assert.equal(calls,2);assert.equal(service.background.size,0);
  assert.deepEqual(events.filter(e=>e.id===id(6)&&e.type==='dictationResult'),[{type:'dictationResult',id:id(6),text:'合成润色文字'}]);
  assert.equal(events.some(e=>e.type==='dictationError'),false);
 }finally{gate.resolve(phase==='fetch'?response():{});service.cancel();await service.drain();}
});

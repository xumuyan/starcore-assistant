import test from 'node:test';
import assert from 'node:assert/strict';
import {DictationService} from '../src/assistant-dictation.mjs';
import {assistantDefaults} from '../src/assistant-core.mjs';
const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
for(const phase of ['fetch','body'])for(const reject of [false,true])test(`dictation drain waits cancelled ${phase} actual settlement reject=${reject}`,async()=>{
 const gate=Promise.withResolvers(),entered=Promise.withResolvers(),events=[];
 const response={ok:true,json:()=>{entered.resolve();return gate.promise;}};
 const service=new DictationService({emit:e=>events.push(e),asr:{transcribe:async()=> '合成听写文字'},prepareASR:async()=>{},
  getSettings:()=>({...assistantDefaults,dictationEnabled:true,dictationPolish:true}),getKeys:()=>({deepseek:'synthetic'}),isBlocked:()=>false,
  fetchRequest:()=>{if(phase==='fetch'){entered.resolve();return gate.promise;}return response;},
 });
 const pcm=Buffer.alloc(3200);for(let i=0;i<pcm.length;i+=4)pcm.writeFloatLE(.1,i);
 await service.begin(id);await service.append({id,index:0,audio:pcm.toString('base64')});
 const finish=service.finish({id,count:1});await entered.promise;service.cancel();await finish;
 assert.equal(service.active,false);let drained=false;
 try{
  const drain=service.drain().then(()=>{drained=true;});
  await new Promise(resolve=>setImmediate(resolve));assert.equal(drained,false);
  if(reject)gate.reject(new Error('synthetic late rejection'));
  else gate.resolve(phase==='fetch'?{ok:true,json:async()=>({choices:[{message:{content:'迟到文字'}}]})}:{choices:[{message:{content:'迟到文字'}}]});
  await drain;assert.equal(drained,true);await service.drain();
  assert.equal(events.some(e=>['dictationResult','dictationNotice','dictationError'].includes(e.type)),false);
 }finally{gate.resolve({});}
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {AssistantService} from '../src/assistant-service.mjs';
const reply=text=>({ok:true,json:async()=>({output_text:text,usage:{input_tokens:1,output_tokens:2}})});
function fixture(t,fetchRequest){
 const root=mkdtempSync(join(tmpdir(),'moss-chat-generation-')),events=[];
 const service=new AssistantService({dir:root,emit:e=>events.push(e),fetchRequest,asr:{},migrateRequests:false,getLatest:()=>null,getTargets:()=>[],getProjectThread:()=>null});
 service.config={...service.config,speak:false,polishEnabled:true};service.keys={yunqiao:'synthetic-chat',deepseek:'synthetic-polish'};
 t.after(()=>{service.memory.close();rmSync(root,{recursive:true,force:true});});
 return{service,events};
}
for(const newer of [false,true])test(`cancelled polish rejection never relays old input or emits stale events; newer=${newer}`,{timeout:3000},async t=>{
 const polish=Promise.withResolvers(),next=Promise.withResolvers(),calls=[];
 const f=fixture(t,(url,options)=>{calls.push({url,signal:options.signal});return url.includes('deepseek')?polish.promise:calls.length===2?next.promise:Promise.resolve(reply('合成不应发送'));});
 const old=f.service.text('合成旧语音请求内容','chat',{voice:true});f.service.cancel();
 const fresh=newer?f.service.text('合成新请求'):null,controller=f.service.controller;
 const before=f.events.length;
 try{
  polish.reject(new Error('synthetic polish abort'));await old;
  assert.equal(calls.length,newer?2:1,'cancelled polish must not start chat');
  assert.deepEqual(f.events.slice(before),[],'no late notice/thinking/usage');
  assert.equal(f.service.controller,controller);assert.equal(f.service.busy,newer);
 }finally{next.resolve(reply('合成新答复'));await Promise.allSettled([old,fresh]);}
 assert.equal(f.events.some(e=>e.type==='notice'),false);
});
test('old chat timeout cannot abort newer request after cancellation',{timeout:3000},async t=>{
 const oldReply=Promise.withResolvers(),newReply=Promise.withResolvers(),signals=[],timers=[];
 t.mock.method(globalThis,'setTimeout',(callback,ms)=>{assert.equal(ms,60000);const timer={callback,cleared:false};timers.push(timer);return timer;});
 t.mock.method(globalThis,'clearTimeout',timer=>{timer.cleared=true;});
 const f=fixture(t,(_url,options)=>{signals.push(options.signal);return signals.length===1?oldReply.promise:newReply.promise;});
 const old=f.service.text('合成旧请求');f.service.cancel();const fresh=f.service.text('合成新请求');
 try{timers[0].callback();assert.equal(signals[0].aborted,true);assert.equal(signals[1].aborted,false);assert.equal(timers[0].cleared,false);}
 finally{oldReply.resolve(reply('合成旧答复'));newReply.resolve(reply('合成新答复'));await Promise.allSettled([old,fresh]);}
 assert.equal(timers.every(timer=>timer.cleared),true);
});
test('late successful chat response cannot publish usage after cancellation',{timeout:3000},async t=>{
 const gate=Promise.withResolvers();const f=fixture(t,()=>gate.promise);
 const work=f.service.text('合成取消请求');f.service.cancel();const before=f.events.length;
 gate.resolve(reply('合成过期答复'));await work;assert.deepEqual(f.events.slice(before),[]);
 assert.deepEqual(f.service.memory.context().map(r=>r.role),['user']);
});
test('noncancelled polish failure keeps local fallback and sends exactly one chat',{timeout:3000},async t=>{
 const calls=[];const f=fixture(t,async(url,options)=>{calls.push({url,options});if(url.includes('deepseek'))throw new Error('synthetic polish failure');return reply('合成正常答复');});
 await f.service.text('合成语音识别原文','chat',{voice:true});assert.equal(calls.length,2);
 assert.equal(JSON.parse(calls[1].options.body).input.at(-1).content,'合成语音识别原文');
 assert.equal(f.events.filter(e=>e.type==='notice').length,1);assert.equal(f.events.filter(e=>e.type==='usage').length,1);
 assert.equal(f.service.memory.context().at(-1).content,'合成正常答复');
});
for(const boundary of ['正在组织回复','可选的 DeepSeek 语音校对','云桥聊天正在回复'])test(`synchronous cancellation at ${boundary} never dispatches network`,{timeout:3000},async t=>{
 let calls=0;const f=fixture(t,async()=>{calls++;return reply('合成不应出现');});
 const emit=f.service.emit;f.service.emit=event=>{emit(event);if(event.type==='state'&&event.detail===boundary)f.service.cancel();};
 await f.service.text('合成边界取消输入','chat',{voice:boundary==='可选的 DeepSeek 语音校对'});
 assert.equal(calls,0);assert.equal(f.service.busy,false);assert.deepEqual(f.service.memory.context().map(r=>r.role),['user']);
});
test('cancellation from usage callback cannot publish answer or speech',{timeout:3000},async t=>{
 const f=fixture(t,async()=>reply('合成回调取消答复'));const emit=f.service.emit;
 f.service.emit=e=>{emit(e);if(e.type==='usage')f.service.cancel();};
 await f.service.text('合成用量回调取消');assert.equal(f.events.filter(e=>e.type==='usage').length,1);
 assert.equal(f.events.some(e=>e.role==='assistant'||e.type==='speak'),false);assert.deepEqual(f.service.memory.context().map(r=>r.role),['user']);
});

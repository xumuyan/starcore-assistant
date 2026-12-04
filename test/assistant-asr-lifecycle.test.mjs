import test from 'node:test';
import assert from 'node:assert/strict';
import {LocalASR} from '../src/assistant-asr.mjs';

for(const outcome of ['success','failure'])test(`ASR disposal waits for actual ${outcome} settlement and releases once`,async()=>{
 const asr=new LocalASR(),entered=Promise.withResolvers(),gate=Promise.withResolvers(),events=[];
 const failure=new Error('synthetic inference failure');
 asr.path='synthetic';asr.model={dispose(){events.push('model');}};
 asr.session={async run(pcm){assert.equal(pcm.length,800);entered.resolve();await gate.promise;events.push('settled');if(outcome==='failure')throw failure;return {text:' synthetic '};},dispose(){events.push('session');}};
 const running=asr.transcribe(Buffer.alloc(3200).toString('base64'),'synthetic');
 const observed=running.then(value=>({value}),error=>({error}));await entered.promise;
 const closing=asr.dispose();let closed=false;Promise.resolve(closing).then(()=>{closed=true;});
 try{await Promise.resolve();assert.deepEqual(events,[]);assert.equal(closed,false);}
 finally{gate.resolve();await observed;await closing;}
 assert.deepEqual(events,['settled','session','model']);
 assert.deepEqual(await observed,outcome==='success'?{value:'synthetic'}:{error:failure});
 assert.equal(asr.session,null);assert.equal(asr.model,null);assert.equal(asr.path,null);
 await asr.dispose();assert.deepEqual(events,['settled','session','model']);
});

test('ASR disposal queues behind model publication rather than leaking a late-loaded session',async()=>{
 const asr=new LocalASR(),gate=Promise.withResolvers(),entered=Promise.withResolvers(),events=[];
 const loading=asr.exclusive(async()=>{entered.resolve();await gate.promise;asr.model={dispose(){events.push('model');}};asr.session={dispose(){events.push('session');}};asr.path='synthetic';events.push('loaded');});
 await entered.promise;const closing=asr.dispose();gate.resolve();await loading;await closing;
 assert.deepEqual(events,['loaded','session','model']);assert.equal(asr.path,null);
});

test('ASR cached model lookup remains serialized and reusable after disposal',async()=>{
 const asr=new LocalASR(),events=[];
 asr.model={backend:'synthetic',dispose(){events.push('model');}};asr.session={dispose(){events.push('session');}};asr.path='synthetic';
 assert.equal(await asr.load('synthetic'),'synthetic');assert.deepEqual(events,[]);
 await asr.dispose();assert.deepEqual(events,['session','model']);
 assert.equal(await asr.exclusive(()=>42),42);
});

test('actual ASR load keeps cleanup inside its queue and external disposal follows model creation',{timeout:3000},async()=>{
 const {registerHooks}=await import('node:module');
 const gate=Promise.withResolvers(),entered=Promise.withResolvers(),events=[],asr=new LocalASR();
 const symbol=Symbol.for('moss.synthetic.asr.lifecycle');
 globalThis[symbol]={async load(){entered.resolve();await gate.promise;events.push('loaded');return {backend:'synthetic',createSession(){events.push('created');return {dispose(){events.push('new-session');}};},dispose(){events.push('new-model');}};}};
 const url='data:text/javascript,'+encodeURIComponent('export const TranscribeModel=globalThis[Symbol.for("moss.synthetic.asr.lifecycle")];');
 const hooks=registerHooks({resolve(specifier,context,next){return specifier==='transcribe-cpp'?{url,shortCircuit:true}:next(specifier,context);}});
 asr.model={dispose(){events.push('old-model');}};asr.session={dispose(){events.push('old-session');}};asr.path='old';
 let loading,closing;
 try{
  loading=asr.load('synthetic-new');await entered.promise;
  assert.deepEqual(events,['old-session','old-model']);closing=asr.dispose();
  gate.resolve();assert.equal(await loading,'synthetic');await closing;
  assert.deepEqual(events,['old-session','old-model','loaded','created','new-session','new-model']);
  assert.equal(asr.path,null);
 }finally{gate.resolve();await loading?.catch(()=>{});await closing?.catch(()=>{});hooks.deregister();delete globalThis[symbol];}
});

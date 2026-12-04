import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {LocalASR} from '../src/assistant-asr.mjs';

for(const mode of ['session','model','both','falsy'])test(`published ASR ${mode} disposal failure attempts both resources once and clears cache`,async()=>{
 const asr=new LocalASR(),events=[],first=mode==='falsy'?undefined:new Error('synthetic first cleanup failure');
 asr.path='synthetic';
 const empty=()=>{assert.equal(asr.path,null);assert.equal(asr.session,null);assert.equal(asr.model,null);};
 asr.session={dispose(){events.push('session');if(mode!=='model')throw first;}};
 asr.model={dispose(){events.push('model');if(mode==='model')throw first;if(mode==='both')throw new Error('synthetic secondary cleanup failure');}};
 let rejected=false;
 await asr.dispose().then(()=>assert.fail('must preserve disposal rejection'),error=>{rejected=true;assert.equal(error,first);});
 assert.equal(rejected,true);assert.deepEqual(events,['session','model']);empty();
 await asr.dispose();assert.deepEqual(events,['session','model']);
 assert.equal(await asr.exclusive(()=>42),42);
});

test('failed old ASR cleanup prevents replacement in that load but does not leave stale cached state',{timeout:3000},async()=>{
 const asr=new LocalASR(),events=[],failure=new Error('synthetic old cleanup');let loads=0;
 const symbol=Symbol.for('moss.synthetic.asr.dispose-failure');
 globalThis[symbol]={async load(){loads++;return {backend:'synthetic-new',createSession(){return {dispose(){events.push('new-session');}};},dispose(){events.push('new-model');}};}};
 const url='data:text/javascript,'+encodeURIComponent('export const TranscribeModel=globalThis[Symbol.for("moss.synthetic.asr.dispose-failure")];');
 const hooks=registerHooks({resolve(specifier,context,next){return specifier==='transcribe-cpp'?{url,shortCircuit:true}:next(specifier,context);}});
 asr.path='old';asr.session={dispose(){events.push('old-session');throw failure;}};asr.model={dispose(){events.push('old-model');}};
 try{
  await assert.rejects(asr.load('new'),error=>error===failure);
  assert.deepEqual(events,['old-session','old-model']);assert.equal(loads,0);
  assert.equal(asr.path,null);assert.equal(asr.model,null);assert.equal(asr.session,null);
  assert.equal(await asr.load('new'),'synthetic-new');assert.equal(loads,1);
  await asr.dispose();assert.deepEqual(events,['old-session','old-model','new-session','new-model']);
 }finally{await asr.dispose().catch(()=>{});hooks.deregister();delete globalThis[symbol];}
});

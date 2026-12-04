import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {LocalASR} from '../src/assistant-asr.mjs';

for(const mode of ['load','session','backend','cleanup','falsy'])test(`ASR ${mode} load failure releases unpublished resources and preserves original rejection`,{timeout:3000},async()=>{
 const asr=new LocalASR(),events=[],failure=mode==='falsy'?undefined:new Error('synthetic '+mode);
 let attempts=0;
 const symbol=Symbol.for('moss.synthetic.asr.load-failure.'+mode);
 globalThis[symbol]={async load(path,options){
  assert.equal(path,'synthetic-model');assert.deepEqual(options,{backend:'auto'});attempts++;
  const broken=attempts===1;events.push('load');
  if(broken&&mode==='load')throw failure;
  return {
   createSession(options){assert.deepEqual(options,{nThreads:4});events.push('create');
    if(broken&&['session','falsy'].includes(mode))throw failure;
    return {async run(){return {text:' synthetic recovery '};},dispose(){events.push('session-dispose');if(broken&&mode==='cleanup')throw new Error('synthetic session cleanup');}};
   },
   get backend(){events.push('backend');if(broken&&['backend','cleanup'].includes(mode))throw failure;return 'synthetic';},
   dispose(){events.push('model-dispose');if(broken&&mode==='cleanup')throw new Error('synthetic model cleanup');},
  };
 }};
 const url='data:text/javascript,'+encodeURIComponent(`export const TranscribeModel=globalThis[Symbol.for(${JSON.stringify(Symbol.keyFor(symbol))})];`);
 const hooks=registerHooks({resolve(specifier,context,next){return specifier==='transcribe-cpp'?{url,shortCircuit:true}:next(specifier,context);}});
 try{
  let rejected=false;
  await asr.load('synthetic-model').then(()=>assert.fail('load must reject'),error=>{rejected=true;assert.equal(error,failure);});
  assert.equal(rejected,true);
  assert.equal(asr.path,null);assert.equal(asr.model,null);assert.equal(asr.session,null);
  assert.deepEqual(events,mode==='load'?['load']:['session','falsy'].includes(mode)?['load','create','model-dispose']:['load','create','backend','session-dispose','model-dispose']);
  const afterFailure=events.length;await asr.dispose();assert.equal(events.length,afterFailure);
  // A failed partial load cannot become a cached success. Retry must load anew.
  assert.equal(await asr.load('synthetic-model'),'synthetic');assert.equal(attempts,2);
  assert.equal(await asr.transcribe(Buffer.alloc(3200).toString('base64'),'synthetic'),'synthetic recovery');
  await asr.dispose();assert.deepEqual(events.slice(-2),['session-dispose','model-dispose']);
 }finally{
  await asr.dispose().catch(()=>{});hooks.deregister();delete globalThis[symbol];
 }
});

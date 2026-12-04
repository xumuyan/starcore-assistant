import test from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate as turn} from 'node:timers/promises';
import {readSpeechBody} from '../src/assistant-speech-body.mjs';

function burst(bytes, count=4096, cancel=async()=>{}) {
 const stats={reads:0,cancels:0,releases:0};
 const value=new Uint8Array(bytes).fill(7);
 const response={ok:true,body:{getReader:()=>({
  read:async()=>++stats.reads<=count?{value}:{done:true},
  cancel:async()=>{stats.cancels++;await cancel();},
  releaseLock:()=>{stats.releases++;}
 })}};
 return{response,stats};
}
for(const bytes of [0,1])test(`immediate cancellation runs before exhausted ${bytes}-byte burst`,{timeout:3000},async()=>{
 const controller=new AbortController(),f=burst(bytes);const scheduled=turn().then(()=>controller.abort());
 let error;try{await readSpeechBody(f.response,controller.signal);}catch(e){error=e;}await scheduled;
 assert.equal(error?.name,'AbortError');assert.ok(f.stats.reads<=64,`read ${f.stats.reads} chunks before cancellation`);assert.equal(f.stats.cancels,1);assert.equal(f.stats.releases,1);
});
for(const bytes of [0,1])test(`timer cancellation is serviced during ${bytes}-byte burst`,{timeout:3000},async()=>{
 const controller=new AbortController(),f=burst(bytes,100000);const timer=setTimeout(()=>controller.abort(),0);
 try{await assert.rejects(readSpeechBody(f.response,controller.signal),{name:'AbortError'});assert.ok(f.stats.reads<100000);assert.equal(f.stats.cancels,1);assert.equal(f.stats.releases,1);}finally{clearTimeout(timer);}
});
test('scheduled abort still waits actual cancellation settlement before releasing',{timeout:3000},async()=>{
 const entered=Promise.withResolvers(),gate=Promise.withResolvers(),controller=new AbortController();
 const f=burst(1,4096,()=>{entered.resolve();return gate.promise;});let settled=false;
 const scheduled=turn().then(()=>controller.abort());const work=readSpeechBody(f.response,controller.signal);const observed=work.then(()=>{settled=true;},()=>{settled=true;});
 try{await Promise.race([entered.promise,observed]);assert.equal(settled,false);assert.equal(f.stats.cancels,1);assert.equal(f.stats.releases,0);}finally{gate.resolve();await observed;await scheduled;}
 await assert.rejects(work,{name:'AbortError'});assert.equal(f.stats.releases,1);
});
test('legitimate fragmented response preserves bytes while other work progresses',{timeout:3000},async()=>{
 const f=burst(1,4096);let progressed=false;const scheduled=turn().then(()=>{progressed=true;});const result=await readSpeechBody(f.response);
 assert.equal(progressed,true);await scheduled;assert.deepEqual(result,Buffer.alloc(4096,7));assert.equal(f.stats.cancels,0);assert.equal(f.stats.releases,1);
});

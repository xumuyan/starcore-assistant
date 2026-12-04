import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {AssistantService} from '../src/assistant-service.mjs';
const LIMIT=20*1024*1024;
function fixture(t,response){
 const root=mkdtempSync(join(tmpdir(),'moss-speech-stream-')),events=[];let calls=0;
 const service=new AssistantService({dir:root,asr:{},emit:e=>events.push(e),migrateRequests:false,fetchRequest:async()=>{calls++;return response;}});
 service.config={...service.config,voice:'fish',speak:true};service.keys={fish:'synthetic-fish'};
 t.after(()=>{service.memory.close();rmSync(root,{recursive:true,force:true});});return{service,events,calls:()=>calls};
}
function response(chunks,{ok=true,status=200,cancel=async()=>{},release=()=>{}}={}){
 const counts={read:0,cancel:0,release:0,array:0};let offset=0;
 return{counts,ok,status,arrayBuffer:async()=>{counts.array++;throw new Error('unbounded read forbidden');},body:{getReader:()=>({read:async()=>{counts.read++;return offset<chunks.length?{done:false,value:chunks[offset++]}:{done:true};},cancel:async()=>{counts.cancel++;await cancel();},releaseLock:()=>{counts.release++;release();}})}};
}
test('Fish reads ordered byte slices without arrayBuffer and releases once',{timeout:3000},async t=>{
 const bytes=new Uint8Array([9,1,2,9]),r=response([bytes.subarray(1,3),new Uint8Array([3])]);const f=fixture(t,r);await f.service.previewVoice();
 assert.deepEqual(f.events.filter(e=>e.type==='play'),[{type:'play',audio:'AQID'}]);assert.deepEqual(r.counts,{read:3,cancel:0,release:1,array:0});assert.equal(f.calls(),1);
});
test('Fish stops at first byte beyond 20MiB and awaits cancel before fallback',{timeout:3000},async t=>{
 const entered=Promise.withResolvers(),gate=Promise.withResolvers();const r=response([new Uint8Array(LIMIT),new Uint8Array([1]),new Uint8Array([2])],{cancel:()=>{entered.resolve();return gate.promise;}});const f=fixture(t,r);let settled=false;const work=f.service.previewVoice().finally(()=>{settled=true;});
 try{await Promise.race([entered.promise,work]);assert.equal(r.counts.cancel,1);assert.equal(r.counts.read,2);assert.equal(settled,false);assert.equal(f.events.some(e=>['play','speak'].includes(e.type)),false);}finally{gate.resolve();await work;}
 assert.deepEqual(r.counts,{read:2,cancel:1,release:1,array:0});assert.equal(f.events.filter(e=>e.type==='speak').length,1);assert.equal(f.calls(),1);
});
test('HTTP failure cancels unread Fish body before single fallback',{timeout:3000},async t=>{
 const r=response([new Uint8Array([1])],{ok:false,status:429});const f=fixture(t,r);await f.service.previewVoice();assert.deepEqual(r.counts,{read:0,cancel:1,release:1,array:0});assert.equal(f.events.filter(e=>e.type==='speak').length,1);assert.equal(f.calls(),1);
});

const {readSpeechBody}=await import('../src/assistant-speech-body.mjs');
test('exact 20MiB boundary succeeds without an extra whole-body read',{timeout:3000},async()=>{
 const chunk=new Uint8Array(1024*1024).fill(7),r=response(Array(20).fill(chunk));const result=await readSpeechBody(r);
 assert.equal(result.length,LIMIT);assert.equal(result[0],7);assert.equal(result.at(-1),7);assert.deepEqual(r.counts,{read:21,cancel:0,release:1,array:0});
});
test('single oversized chunk is rejected before retention and next read',{timeout:3000},async()=>{
 const r=response([new Uint8Array(LIMIT+1),new Uint8Array([1])]);await assert.rejects(readSpeechBody(r),/语音响应大小异常/);assert.deepEqual(r.counts,{read:1,cancel:1,release:1,array:0});
});
for(const chunks of [[],[new Uint8Array(0)],[undefined],['invalid']])test(`empty or non-byte speech body fails closed: ${JSON.stringify(chunks)}`,{timeout:3000},async()=>{
 const r=response(chunks);await assert.rejects(readSpeechBody(r),/语音响应(大小|格式)异常/);assert.equal(r.counts.array,0);assert.equal(r.counts.release,1);assert.equal(r.counts.cancel,chunks.length&&!(chunks[0] instanceof Uint8Array)?1:0);
});
test('source byte buffers are copied before reuse, empty chunks do not alter data',{timeout:3000},async()=>{
 const chunk=new Uint8Array([1,2]);let reads=0;const r=response([]);r.body.getReader=()=>({read:async()=>{reads++;if(reads===1)return{value:chunk};if(reads===2){chunk.fill(3);return{value:new Uint8Array(0)};}if(reads===3)return{value:chunk};return{done:true};},releaseLock(){}});
 assert.deepEqual(await readSpeechBody(r),Buffer.from([1,2,3,3]));
});
for(const primary of [undefined,new Error('synthetic read failure')])test(`read failure preserved through cancel/release faults: ${primary===undefined?'undefined':'Error'}`,{timeout:3000},async()=>{
 const order=[];const r={ok:true,body:{getReader:()=>({read:async()=>{throw primary;},cancel:async()=>{order.push('cancel');throw new Error('cleanup');},releaseLock:()=>{order.push('release');throw new Error('release');}})}};
 let caught=false;try{await readSpeechBody(r);}catch(error){caught=true;assert.equal(error,primary);}assert.equal(caught,true);assert.deepEqual(order,['cancel','release']);
});
test('release failure after EOF prevents playback and falls back once',{timeout:3000},async t=>{
 const r=response([new Uint8Array([1])],{release:()=>{throw new Error('synthetic release');}}),f=fixture(t,r);await f.service.previewVoice();assert.equal(f.events.some(e=>e.type==='play'),false);assert.equal(f.events.filter(e=>e.type==='speak').length,1);assert.deepEqual(r.counts,{read:2,cancel:0,release:1,array:0});
});
test('pre-aborted signal cancels unread body and releases once',{timeout:3000},async()=>{
 const c=new AbortController();c.abort();const r=response([new Uint8Array([1])]);await assert.rejects(readSpeechBody(r,c.signal),{name:'AbortError'});assert.deepEqual(r.counts,{read:0,cancel:1,release:1,array:0});
});
test('abort during pending read waits read and cancellation settlement',{timeout:3000},async()=>{
 const c=new AbortController(),gate=Promise.withResolvers(),cancelGate=Promise.withResolvers(),entered=Promise.withResolvers();let released=false,settled=false;
 const r={ok:true,body:{getReader:()=>({read:()=>gate.promise,cancel:()=>{entered.resolve();return cancelGate.promise;},releaseLock:()=>{released=true;}})}};
 const work=readSpeechBody(r,c.signal);const observed=work.then(()=>{settled=true;},()=>{settled=true;});c.abort();await Promise.resolve();assert.equal(settled,false);
 gate.resolve({value:new Uint8Array([1])});await entered.promise;assert.equal(released,false);assert.equal(settled,false);cancelGate.resolve();await assert.rejects(work,{name:'AbortError'});await observed;assert.equal(released,true);
});
test('missing stream refuses unbounded arrayBuffer fallback',{timeout:3000},async()=>{
 await assert.rejects(readSpeechBody({ok:true,arrayBuffer:()=>assert.fail('unbounded fallback')}),/语音响应流不可用/);
});

const {createServer}=await import('node:http');
for(const mode of ['success','oversize','http-error'])test(`real loopback streaming Fish ${mode} closes before fixture removal`,{timeout:5000},async t=>{
 const closed=Promise.withResolvers(),sockets=new Set();let requests=0;
 const server=createServer((req,res)=>{requests++;req.resume();res.once('close',closed.resolve);if(mode==='http-error'){res.writeHead(429);res.write('synthetic failure');return;}res.writeHead(200,{'Content-Type':'audio/mpeg'});res.end(mode==='success'?Buffer.from([1,2,3]):Buffer.alloc(LIMIT+1,1));});
 server.on('connection',s=>{sockets.add(s);s.once('close',()=>sockets.delete(s));});
 t.after(async()=>{for(const s of sockets)s.destroy();await new Promise(resolve=>server.close(resolve));});
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 const f=fixture(t,undefined);f.service.fetch=async(url,options)=>{assert.equal(url,'https://api.fish.audio/v1/tts');assert.equal(options.headers.Authorization,'Bearer synthetic-fish');return fetch(`http://127.0.0.1:${server.address().port}/tts`,options);};
 await f.service.previewVoice();await closed.promise;assert.equal(requests,1);
 assert.equal(f.events.filter(e=>e.type==='play').length,mode==='success'?1:0);assert.equal(f.events.filter(e=>e.type==='speak').length,mode==='success'?0:1);
 if(mode==='success')assert.equal(f.events.find(e=>e.type==='play').audio,'AQID');
 if(mode==='oversize')assert.match(f.events.find(e=>e.type==='error').message,/语音响应大小异常/);
 if(mode==='http-error')assert.match(f.events.find(e=>e.type==='error').message,/HTTP 429/);
});

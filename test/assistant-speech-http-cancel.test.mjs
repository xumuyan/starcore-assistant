import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {AssistantService} from '../src/assistant-service.mjs';
for(const phase of ['headers','body'])test(`real Fish-shaped HTTP ${phase} cancellation leaves newer playback owned`,{timeout:5000},async t=>{
 const root=mkdtempSync(join(tmpdir(),'moss-speech-http-')),sockets=new Set(),events=[];
 const arrived=Promise.withResolvers(),aborted=Promise.withResolvers(),release=Promise.withResolvers(),closed=Promise.withResolvers(),next=Promise.withResolvers();
 let service,old,fresh,calls=0,requests=0;
 const server=createServer((req,res)=>{requests++;req.resume();res.once('close',closed.resolve);if(phase==='body'){res.writeHead(200,{'Content-Type':'audio/mpeg'});res.write(Buffer.from([1,2]));}arrived.resolve();});
 server.on('connection',s=>{sockets.add(s);s.once('close',()=>sockets.delete(s));});
 t.after(async()=>{release.resolve();next.resolve(new Uint8Array([3,4]).buffer);service?.cancel();for(const s of sockets)s.destroy();await Promise.allSettled([old,fresh]);await new Promise(r=>server.close(r));service?.memory.close();rmSync(root,{recursive:true,force:true});});
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 const endpoint=`http://127.0.0.1:${server.address().port}/tts`;
 async function hold(error){assert.equal(error.name,'AbortError');aborted.resolve();await release.promise;throw error;}
 service=new AssistantService({dir:root,emit:e=>events.push(e),asr:{},migrateRequests:false,getLatest:()=>null,getTargets:()=>[],getProjectThread:()=>null,fetchRequest:async(url,options)=>{
  assert.equal(url,'https://api.fish.audio/v1/tts');assert.equal(options.headers.Authorization,'Bearer synthetic-fish');assert.equal(options.method,'POST');calls++;
  if(calls>1)return{ok:true,body:new ReadableStream({async start(c){c.enqueue(new Uint8Array(await next.promise));c.close();}})};
  let response;try{response=await fetch(endpoint,options);}catch(error){return hold(error);}
  const reader=response.body.getReader();
  return{ok:response.ok,body:{getReader:()=>({read:async()=>{try{return await reader.read();}catch(error){return hold(error);}},cancel:()=>reader.cancel(),releaseLock:()=>reader.releaseLock()})}};
 }});
 service.config={...service.config,voice:'fish',speak:true};service.keys={fish:'synthetic-fish'};
 old=service.previewVoice();await arrived.promise;service.cancel();await aborted.promise;await closed.promise;
 fresh=service.previewVoice();const controller=service.controller,before=events.length;release.resolve();await old;
 assert.equal(calls,2);assert.equal(requests,1);assert.deepEqual(events.slice(before),[]);assert.equal(service.controller,controller);assert.equal(controller.signal.aborted,false);assert.equal(service.busy,true);assert.equal(service.playing,false);
 next.resolve(new Uint8Array([3,4]).buffer);await fresh;assert.deepEqual(events.slice(before),[{type:'play',audio:Buffer.from([3,4]).toString('base64')}]);assert.equal(service.playing,true);
});

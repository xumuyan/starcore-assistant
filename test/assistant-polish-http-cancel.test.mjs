import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {AssistantService} from '../src/assistant-service.mjs';
for(const phase of ['headers','body'])test(`real HTTP polish ${phase} cancellation cannot resume chat using newer controller`,{timeout:5000},async t=>{
 const root=mkdtempSync(join(tmpdir(),'moss-polish-http-')),sockets=new Set(),events=[];
 const arrived=Promise.withResolvers(),aborted=Promise.withResolvers(),release=Promise.withResolvers(),responseClosed=Promise.withResolvers(),newReply=Promise.withResolvers();
 let requests=0,chats=0,service,old,fresh;
 const server=createServer((req,res)=>{requests++;req.resume();res.once('close',responseClosed.resolve);if(phase==='body'){res.writeHead(200,{'Content-Type':'application/json'});res.write('{"choices":[');}arrived.resolve();});
 server.on('connection',s=>{sockets.add(s);s.once('close',()=>sockets.delete(s));});
 t.after(async()=>{release.resolve();newReply.resolve({ok:true,json:async()=>({output_text:'合成新答复'})});service?.cancel();for(const s of sockets)s.destroy();await Promise.allSettled([old,fresh]);await new Promise(r=>server.close(r));service?.memory.close();rmSync(root,{recursive:true,force:true});});
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 const endpoint=`http://127.0.0.1:${server.address().port}/polish`;
 async function hold(error){assert.equal(error.name,'AbortError');aborted.resolve();await release.promise;throw error;}
 service=new AssistantService({dir:root,asr:{},emit:e=>events.push(e),migrateRequests:false,getLatest:()=>null,getProjectThread:()=>null,getTargets:()=>[],fetchRequest:async(url,options)=>{
  if(url==='https://api.deepseek.com/chat/completions'){
   assert.equal(options.headers.Authorization,'Bearer synthetic-polish');
   let response;try{response=await fetch(endpoint,options);}catch(e){return hold(e);}
   return{ok:response.ok,json:async()=>{try{return await response.json();}catch(e){return hold(e);}}};
  }
  assert.equal(url,'https://api.yunqiao.me/v1/responses');chats++;
  return chats===1?newReply.promise:{ok:true,json:async()=>({output_text:'合成不应发送'})};
 }});
 service.config={...service.config,speak:false,polishEnabled:true};service.keys={deepseek:'synthetic-polish',yunqiao:'synthetic-chat'};
 old=service.text('合成旧语音输入内容','chat',{voice:true});await arrived.promise;service.cancel();await aborted.promise;await responseClosed.promise;
 fresh=service.text('合成新聊天输入');const controller=service.controller,before=events.length;
 release.resolve();await old;assert.equal(requests,1);assert.equal(chats,1);assert.equal(controller.signal.aborted,false);assert.equal(service.controller,controller);assert.equal(service.busy,true);assert.deepEqual(events.slice(before),[]);
 newReply.resolve({ok:true,json:async()=>({output_text:'合成新答复'})});await fresh;assert.equal(service.memory.context().at(-1).content,'合成新答复');
});

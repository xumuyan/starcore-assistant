import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {mkdtempSync,realpathSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServiceAdapter} from '../desktop/sidecar/service-adapter.mjs';
import {AssistantService} from '../src/assistant-service.mjs';

async function fixture(t) {
 const root=realpathSync(mkdtempSync(join(tmpdir(),'moss-chat-drain-')));
 const events=[],sockets=new Set(),responses=[];
 const closed=Promise.withResolvers(),headers=Promise.withResolvers();let requests=0,signal,bodyRead=false,memoryClosed=false;
 const server=createServer((req,res)=>{
  requests++;assert.equal(req.method,'POST');assert.equal(req.url,'/responses');
  req.resume();res.writeHead(200,{'Content-Type':'application/json'});
  res.write('{"output_text":"');responses.push(res);
  // Do not finish the response: the real fetch reader must be aborted.
  res.once('close',()=>closed.resolve());
 });
 server.on('connection',socket=>{sockets.add(socket);socket.once('close',()=>sockets.delete(socket));});
 server.listen(0,'127.0.0.1');await once(server,'listening');
 const endpoint=`http://127.0.0.1:${server.address().port}/responses`,realFetch=globalThis.fetch;
 // Test process only. Product still validates its fixed HTTPS endpoint before
 // this dispatcher. No DNS/provider traffic and no real credentials.
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  assert.equal(url,'https://api.yunqiao.me/v1/responses');assert.equal(options.redirect,'error');
  assert.equal(options.headers.Authorization,'Bearer synthetic-loopback-only');signal=options.signal;
  const response=await realFetch(endpoint,options),getReader=response.body.getReader.bind(response.body);
  response.body.getReader=()=>{
   const reader=getReader(),read=reader.read.bind(reader);
   reader.read=()=>{bodyRead=true;headers.resolve();return read();};return reader;
  };return response;
 });
 const configure=AssistantService.prototype.configure;
 t.mock.method(AssistantService.prototype,'configure',async function(...args){
  if(!this.memory.__drainObserved){
   const close=this.memory.close.bind(this.memory);this.memory.__drainObserved=true;
   this.memory.close=()=>{memoryClosed=true;return close();};
  }
  return Reflect.apply(configure,this,args);
 });
 const adapter=createServiceAdapter({root,emit:e=>events.push(e)});
 t.after(async()=>{
  // Close our server sockets first on test failure so even a failed abort check
  // cannot strand the operation. Then await adapter drain before deleting root.
  for(const socket of sockets)socket.destroy();
  const stopped=new Promise(resolve=>server.close(resolve));
  try{await adapter.close();await stopped;}finally{t.mock.restoreAll();rmSync(root,{recursive:true,force:true});}
 });
 await adapter.start();assert.equal(adapter.status().network,false);
 await adapter.configureChat({enabled:true,key:'synthetic-loopback-only',model:'synthetic'});
 return {adapter,events,headers:headers.promise,closed:closed.promise,responses,
  snapshot:()=>({requests,signal,bodyRead,memoryClosed}),
  db:join(root,adapter.retainedSession(),'assistant','conversations.sqlite')};
}
for(const action of ['cancel','close'])test(`real partial HTTP response ${action} aborts reader and suppresses late answer before database retirement`,{timeout:5000},async t=>{
 const f=await fixture(t),pending=f.adapter.text('synthetic in-flight request');
 await f.headers;assert.equal(f.snapshot().bodyRead,true);assert.equal(f.snapshot().requests,1);
 assert.equal(f.snapshot().signal.aborted,false);assert.equal(f.snapshot().memoryClosed,false);
 let closing;
 if(action==='cancel'){
  f.adapter.cancel();assert.equal(f.adapter.status().phase,'ready');
  assert.throws(()=>f.adapter.text('overlap'),/draining/);
  await assert.rejects(f.adapter.configureChat({enabled:false,key:'',model:'synthetic'}),/draining/);
 }else{
  closing=f.adapter.close();assert.equal(f.adapter.close(),closing);
  assert.equal(f.adapter.status().phase,'draining');assert.equal(f.adapter.status().network,false);
  assert.throws(()=>f.adapter.text('overlap'),/not ready/);
 }
 assert.equal(f.snapshot().signal.aborted,true);
 assert.equal(f.snapshot().memoryClosed,false); // abort intent cannot close DB inline
 await pending;await f.closed;
 assert.equal(f.events.some(e=>e.type==='message'&&e.role==='assistant'),false);
 if(action==='cancel'){
  assert.equal(f.snapshot().memoryClosed,false);
  await f.adapter.configureChat({enabled:false,key:'',model:'synthetic'});
  f.adapter.readHistory(Number.MAX_SAFE_INTEGER);
  assert.deepEqual(f.events.at(-1).messages.map(m=>m.role),['user']);
  closing=f.adapter.close();
 }
 await closing;assert.equal(f.snapshot().memoryClosed,true);assert.equal(f.adapter.status().phase,'closed');
 assert.equal(f.responses[0].destroyed,true);assert.equal(f.snapshot().requests,1);
 assert.equal(readFileSync(f.db).includes(Buffer.from('synthetic in-flight request')),false);
});

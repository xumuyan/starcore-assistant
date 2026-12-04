import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,realpathSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createRequestSession} from '../desktop/sidecar/request-session.mjs';
import {AssistantService} from '../src/assistant-service.mjs';
const turn=()=>new Promise(setImmediate);
async function fixture(t){
 const root=realpathSync(mkdtempSync(join(tmpdir(),'moss-chat-outcome-'))),session=createRequestSession({root});
 t.after(async()=>{await session.close();rmSync(root,{recursive:true,force:true});});
 await session.start();let sequence=0;
 const send=(type,extra={})=>session.execute({session:session.session,sequence:++sequence,type,...extra});
 async function drain(){
  const events=[],deadline=performance.now()+3000;
  for(;;){
   assert.ok(performance.now()<deadline,'original 3s drain deadline');
   const r=send('poll');
   if(r.event){assert.equal(r.event.session,session.session);events.push(r.event);send('ack',{request:r.event.request,revision:r.event.revision});}
   else if(r.activeRequest===null&&r.completion)return {...r,events};
   await turn();
  }
 }
 return {session,send,drain};
}
for(const mode of ['http','json','utf8','size','api','empty','success'])test(`real encrypted adapter reports ${mode} chat outcome without exposing provider details`,{timeout:5000},async t=>{
 let requests=0;
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  requests++;assert.equal(url,'https://api.yunqiao.me/v1/responses');assert.equal(options.redirect,'error');
  assert.equal(options.headers.Authorization,'Bearer synthetic-only');
  const bodies={http:'synthetic private error',json:'not JSON',utf8:Uint8Array.of(255),size:'x'.repeat(262145),api:'{"error":"synthetic private error"}',empty:'{}',success:'{"output_text":"synthetic reply"}'};
  return new Response(bodies[mode],{status:mode==='http'?401:200});
 });
 const f=await fixture(t);
 f.send('configure',{enabled:true,key:'synthetic-only',model:'synthetic'});assert.equal((await f.drain()).completion.outcome,'completed');
 f.send('text',{text:'synthetic network request'});const r=await f.drain();
 assert.equal(r.completion.outcome,mode==='success'?'completed':'failed');assert.equal(requests,1);
 const errors=r.events.filter(e=>e.type==='error');assert.equal(errors.length,mode==='success'?0:1);
 for(const e of errors)assert.deepEqual(Object.keys(e).sort(),['code','request','revision','session','type']);
 assert.equal(JSON.stringify(r).includes('synthetic private error'),false);
 assert.equal(r.events.some(e=>e.type==='message'&&e.role==='assistant'),mode==='success');
 f.send('configure',{enabled:false,key:'',model:'synthetic'});assert.equal((await f.drain()).completion.outcome,'completed');
 f.send('history',{before:Number.MAX_SAFE_INTEGER});const h=await f.drain();
 assert.deepEqual(h.events.find(e=>e.type==='history').messages.map(m=>m.role),mode==='success'?['user','assistant']:['user']);
 f.send('text',{text:'synthetic offline follow-up'});assert.equal((await f.drain()).completion.outcome,'completed');assert.equal(requests,1);
});
for(const action of ['settle','cancel','close'])test(`error state ${action} waits actual service settlement and preserves cancellation priority`,{timeout:5000},async t=>{
 const entered=Promise.withResolvers(),gate=Promise.withResolvers();
 t.mock.method(AssistantService.prototype,'text',async function(){this.error('synthetic private error');this.state('error','synthetic failure');entered.resolve();await gate.promise;});
 const f=await fixture(t);f.send('text',{text:'synthetic pending failure'});
 try{
  await entered.promise;const r=f.send('poll');assert.equal(r.activeRequest,1);assert.equal(r.completion,null);
  if(action==='cancel')f.send('cancel',{request:1});
  if(action==='close'){
   let done=false;const closing=f.session.close().then(r=>{done=true;return r;});await turn();assert.equal(done,false);
   gate.resolve();assert.equal((await closing).completion.outcome,'cancelled');return;
  }
  gate.resolve();const result=await f.drain();assert.equal(result.completion.outcome,action==='cancel'?'cancelled':'failed');
 }finally{gate.resolve();}
});

test('nonfatal error notice without error state does not fail a successful operation',async t=>{
 t.mock.method(AssistantService.prototype,'text',async function(){this.error('synthetic fallback notice');this.state('idle','synthetic success');});
 const f=await fixture(t);f.send('text',{text:'synthetic fallback'});assert.equal((await f.drain()).completion.outcome,'completed');
});

for(const mode of ['http','json','reset','short-length','unicode'])test(`loopback HTTP ${mode} settles through actual reader, request ACK and encrypted history`,{timeout:5000},async t=>{
 const {createServer}=await import('node:http');
 const {once}=await import('node:events');
 const sockets=new Set(),served=Promise.withResolvers();let requests=0,readCalls=0,bodySettled=false;
 const server=createServer((req,res)=>{
  requests++;assert.equal(req.method,'POST');assert.equal(req.url,'/responses');req.resume();
  if(mode==='http'){res.writeHead(401);res.end('synthetic private provider detail');served.resolve();return;}
  if(mode==='json'){res.end('not JSON');served.resolve();return;}
  res.writeHead(200,{'Content-Type':'application/json',...(mode==='short-length'?{'Content-Length':'1000'}:{})});
  if(mode==='reset'||mode==='short-length'){
   res.write('{"output_text":"synthetic',()=>served.resolve());return;
  }
  const bytes=Buffer.from('{"output_text":"合成🙂回复"}');
  // Server writes intentionally split a UTF8 codepoint. TCP may coalesce them;
  // correctness is asserted at the real fetch/reader boundary, not OS segmentation.
  const split=bytes.indexOf(Buffer.from('合'))+1;
  res.write(bytes.subarray(0,split),()=>{res.end(bytes.subarray(split));served.resolve();});
 });
 server.on('connection',s=>{sockets.add(s);s.once('close',()=>sockets.delete(s));});
 server.listen(0,'127.0.0.1');await once(server,'listening');
 const realFetch=globalThis.fetch,endpoint=`http://127.0.0.1:${server.address().port}/responses`;
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  assert.equal(url,'https://api.yunqiao.me/v1/responses');assert.equal(options.redirect,'error');
  assert.equal(options.headers.Authorization,'Bearer synthetic-loopback-only');
  const response=await realFetch(endpoint,options);
  if(mode==='reset'||mode==='short-length'){
   const getReader=response.body.getReader.bind(response.body);
   response.body.getReader=()=>{
    const reader=getReader(),read=reader.read.bind(reader);
    reader.read=async()=>{
     readCalls++;
     if(readCalls===2){await served.promise;for(const s of sockets)mode==='reset'?s.destroy():s.end();}
     try{return await read();}catch(error){bodySettled=true;throw error;}
    };return reader;
   };
  }
  return response;
 });
 // Register network cleanup before session cleanup: failure must not strand a
 // pending reader and its private DB. Only this test's sockets are destroyed.
 t.after(async()=>{for(const s of sockets)s.destroy();await new Promise(resolve=>server.close(resolve));});
 const f=await fixture(t);
 f.send('configure',{enabled:true,key:'synthetic-loopback-only',model:'synthetic'});await f.drain();
 f.send('text',{text:'synthetic loopback request'});const result=await f.drain();
 assert.equal(result.completion.outcome,mode==='unicode'?'completed':'failed');assert.equal(requests,1);
 assert.equal(result.queued,0);assert.equal(result.activeRequest,null);
 if(mode==='reset'||mode==='short-length'){assert.ok(readCalls>=2);assert.equal(bodySettled,true);}
 const errors=result.events.filter(e=>e.type==='error');assert.equal(errors.length,mode==='unicode'?0:1);
 for(const e of errors)assert.deepEqual(Object.keys(e).sort(),['code','request','revision','session','type']);
 assert.equal(JSON.stringify(result).includes('synthetic private provider detail'),false);
 f.send('configure',{enabled:false,key:'',model:'synthetic'});await f.drain();
 f.send('history',{before:Number.MAX_SAFE_INTEGER});const history=(await f.drain()).events.find(e=>e.type==='history');
 assert.deepEqual(history.messages.map(m=>m.role),mode==='unicode'?['user','assistant']:['user']);
 if(mode==='unicode')assert.equal(history.messages.at(-1).content,'合成🙂回复');
 assert.equal(requests,1);assert.equal((await f.session.close()).phase,'closed');
});

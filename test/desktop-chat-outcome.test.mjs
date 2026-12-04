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

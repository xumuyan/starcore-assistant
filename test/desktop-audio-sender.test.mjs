import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequestController } from '../desktop/frontend/request-controller.mjs';
const gate=()=>Promise.withResolvers();
function fixture(hook=()=>{},publish=()=>{}) {
 const calls=[]; let concurrent=0,max=0,active=null;
 const controller=createRequestController(async(name,args)=>{
  if(name==='sidecar_session_open')return 'synthetic-session';
  concurrent++;max=Math.max(max,concurrent);const command=args.command;calls.push(command);
  try {await hook(command);if(command.type==='audiobegin')active=1;
   if(command.type==='cancel')active=null;
   return {session:'synthetic-session',phase:'ready',activeRequest:active,queued:0,completion:null,event:null};
  }finally{concurrent--;}
 },publish,{schedule:()=>0,unschedule:()=>{}});
 return {controller,calls,max:()=>max};
}
test('sender snapshots maximum PCM and sends 47 sequential bounded slices then one commit',async()=>{
 const begin=gate(), f=fixture(c=>c.type==='audiobegin'?begin.promise:undefined);
 await f.controller.open();const samples=new Float32Array(384000).fill(.25);
 const work=f.controller.audio(samples);samples.fill(1);
 assert.equal(await f.controller.text('overlap'),false);assert.equal(await f.controller.audio(samples),false);
 begin.resolve();assert.equal(await work,true);
 const chunks=f.calls.filter(c=>c.type==='audiochunk');assert.equal(chunks.length,47);
 const bytes=Buffer.concat(chunks.map(c=>Buffer.from(c.data,'base64')));assert.equal(bytes.length,1536000);
 for(let i=0;i<bytes.length;i+=4)assert.equal(bytes.readFloatLE(i),.25);
 chunks.forEach((c,i)=>{assert.equal(c.offset,i*32768);assert.equal(c.request,1);assert.ok(JSON.stringify(c).length+100<65536);});
 assert.equal(f.calls.at(-1).type,'audiocommit');assert.equal(f.max(),1);f.controller.dispose();
});
test('cancel during begin waits for accepted identity and never sends PCM or commit',async()=>{
 const begin=gate(),f=fixture(c=>c.type==='audiobegin'?begin.promise:undefined);await f.controller.open();
 const work=f.controller.audio(new Float32Array(800));assert.equal(await f.controller.cancel(),true);
 begin.resolve();assert.equal(await work,false);assert.deepEqual(f.calls.map(c=>c.type),['audiobegin','cancel']);assert.equal(f.max(),1);f.controller.dispose();
});
test('cancel pending chunk chains one cancel and suppresses remaining slices and commit',async()=>{
 const held=gate(),entered=gate(),f=fixture(c=>{if(c.type==='audiochunk'){entered.resolve();return held.promise;}});await f.controller.open();
 const work=f.controller.audio(new Float32Array(20000));await entered.promise;assert.equal(await f.controller.cancel(),true);held.resolve();assert.equal(await work,false);
 await new Promise(r=>setImmediate(r));assert.deepEqual(f.calls.map(c=>c.type),['audiobegin','audiochunk','cancel']);assert.equal(f.max(),1);f.controller.dispose();
});
test('dispose during begin suppresses all followup IPC without pretending to cancel native work',async()=>{
 const begin=gate(),f=fixture(c=>c.type==='audiobegin'?begin.promise:undefined);await f.controller.open();const work=f.controller.audio(new Float32Array(800));f.controller.dispose();begin.resolve();assert.equal(await work,false);assert.equal(f.calls.length,1);
});
test('invalid PCM is refused before any IPC and transport failure never retries or commits',async()=>{
 const f=fixture();await f.controller.open();
 for(const samples of [[],new Float32Array(799),new Float32Array(384001),new Float32Array(800).fill(NaN),new Float32Array(800).fill(3)])assert.equal(await f.controller.audio(samples),false);
 assert.equal(f.calls.length,0);f.controller.dispose();
 const bad=fixture(c=>{if(c.type==='audiochunk')throw Error('synthetic');});await bad.controller.open();assert.equal(await bad.controller.audio(new Float32Array(800)),false);assert.deepEqual(bad.calls.map(c=>c.type),['audiobegin','audiochunk']);bad.controller.dispose();
});
test('publish reentry cannot admit text while audio owns upload slot',async()=>{
 let controller,attempt;const f=fixture(()=>{},s=>{if(s.activeRequest && !attempt)attempt=controller.text('reentry');});controller=f.controller;await controller.open();assert.equal(await controller.audio(new Float32Array(800)),true);assert.equal(await attempt,false);assert.equal(f.max(),1);controller.dispose();
});
test('cancel from begin publish sends exactly one cancellation and no upload',async()=>{
 let controller,did=false;const f=fixture(()=>{},s=>{if(s.activeRequest && !did){did=true;void controller.cancel();}});controller=f.controller;await controller.open();assert.equal(await controller.audio(new Float32Array(800)),false);await new Promise(r=>setImmediate(r));assert.deepEqual(f.calls.map(c=>c.type),['audiobegin','cancel']);assert.equal(f.max(),1);controller.dispose();
});
test('sender uses actual request session validation and event ACK after synthetic ASR settlement',{timeout:3000},async t=>{
 const {createRequestSession}=await import('../desktop/sidecar/request-session.mjs');
 const calls=[],work=gate();let captured;
 const session=createRequestSession({root:'/synthetic-unused',makeAdapter:({emit})=>({
  start:async()=>{},status:()=>({audio:true}),cancel:()=>{},close:async()=>{},
  audio:async value=>{captured=Buffer.from(value,'base64');await work.promise;emit({type:'message',role:'assistant',content:'synthetic result'});},
 })});await session.start();t.after(()=>session.close());let sequence=0,controller,finished=gate();
 controller=createRequestController(async(name,args)=>{
  if(name==='sidecar_session_open')return session.session;
  calls.push(args.command.type);return session.execute({session:args.session,sequence:++sequence,...args.command});
 },state=>{if(state.event)void controller.commit(state.event);if(state.completion && !state.queued)finished.resolve(state);});
 t.after(()=>controller.dispose());await controller.open();assert.equal(await controller.audio(new Float32Array(10000).fill(-.5)),true);
 assert.equal(captured.length,40000);assert.equal(captured.readFloatLE(39996),-.5);work.resolve();const final=await finished.promise;
 assert.equal(final.completion.outcome,'completed');assert.equal(calls.filter(x=>x==='audiochunk').length,2);assert.equal(calls.filter(x=>x==='audiocommit').length,1);assert.equal(calls.filter(x=>x==='ack').length,1);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequestController} from '../desktop/frontend/request-controller.mjs';
const id='11111111-1111-4111-8111-111111111111';
function fixture(hook=async()=>{}){
 let active=null,concurrent=0,max=0;const calls=[];
 const c=createRequestController(async(name,args)=>{
 if(name==='sidecar_session_open')return 's';concurrent++;max=Math.max(max,concurrent);calls.push(args.command);
 try{await hook(args.command);if(args.command.type==='dictationbegin')active=1;if(args.command.type==='cancel')active=null;return{session:'s',phase:'ready',activeRequest:active,queued:0,completion:null,event:null};}finally{concurrent--;}
 },()=>{},{schedule:()=>0,unschedule:()=>{}});return{c,calls,max:()=>max};
}
test('dictation controller sends explicit configuration prepare finish and idle stop with closed identity',async()=>{
 const {c,calls}=fixture();await c.open();assert.equal(await c.configureDictation(true),true);await c.prepareDictation(id);await c.finishDictation(id,1);await c.stopDictation();
 assert.deepEqual(calls,[{type:'configuredictation',enabled:true},{type:'dictationprepare',id},{type:'dictationfinish',id,count:1},{type:'dictationstop'}]);
 for(const action of [()=>c.configureDictation(1),()=>c.prepareDictation('bad'),()=>c.finishDictation(id,0),()=>c.dictationAudio(id,8,new Float32Array(800))])assert.equal(await action(),false);assert.equal(calls.length,4);c.dispose();
});
test('dictation maximum PCM reuses sequential upload lane and snapshot without wake audiobegin',async()=>{
 const gate=Promise.withResolvers();const f=fixture(e=>e.type==='dictationbegin'?gate.promise:undefined);await f.c.open();const samples=new Float32Array(384000).fill(.25);const pending=f.c.dictationAudio(id,7,samples);samples.fill(1);assert.equal(await f.c.prepareDictation(id),false);gate.resolve();assert.equal(await pending,true);
 assert.deepEqual(f.calls[0],{type:'dictationbegin',id,index:7,bytes:1536000});assert.equal(f.calls.filter(e=>e.type==='audiochunk').length,47);assert.equal(f.calls.at(-1).type,'audiocommit');assert.equal(f.max(),1);
 const bytes=Buffer.concat(f.calls.filter(e=>e.type==='audiochunk').map(e=>Buffer.from(e.data,'base64')));for(let i=0;i<bytes.length;i+=4)assert.equal(bytes.readFloatLE(i),.25);f.c.dispose();
});
test('dictation stop during pending begin cancels known identity without sending PCM or finish',async()=>{
 const gate=Promise.withResolvers();const f=fixture(e=>e.type==='dictationbegin'?gate.promise:undefined);await f.c.open();const pending=f.c.dictationAudio(id,0,new Float32Array(800));await f.c.stopDictation();gate.resolve();assert.equal(await pending,false);assert.deepEqual(f.calls.map(e=>e.type),['dictationbegin','cancel']);assert.equal(f.max(),1);f.c.dispose();
});
test('controller traverses real request session and old dictation adapter with committed result',{timeout:3000},async t=>{
 const {mkdtempSync,realpathSync,writeFileSync,rmSync}=await import('node:fs');const {tmpdir}=await import('node:os');const {join}=await import('node:path');const {createRequestSession}=await import('../desktop/sidecar/request-session.mjs');const {createServiceAdapter}=await import('../desktop/sidecar/service-adapter.mjs');
 const root=realpathSync(mkdtempSync(join(tmpdir(),'moss-dictation-controller-'))),modelPath=join(root,'synthetic.gguf');writeFileSync(modelPath,'synthetic invalid model');let disposed=0;
 const s=createRequestSession({root,makeAdapter:o=>createServiceAdapter({...o,createASR:()=>({load:async()=> 'synthetic',transcribe:async()=> '合成听写',dispose:async()=>{disposed++;}})})});await s.start();let sequence=0,state,c;const events=[];
 c=createRequestController(async(name,args)=>name==='sidecar_session_open'?s.session:s.execute({session:s.session,sequence:++sequence,...args.command}),v=>{state=v;if(v.event&&!events.some(e=>e.revision===v.event.revision)){events.push(v.event);queueMicrotask(()=>c.commit(v.event));}});
 t.after(async()=>{c.dispose();await s.close();rmSync(root,{recursive:true,force:true});});
 async function idle(){const deadline=Date.now()+2000;while(state.activeRequest||state.queued||state.transportPending){assert.ok(Date.now()<deadline,'controller drain');await new Promise(r=>setTimeout(r,5));}}
 await c.open();assert.equal(await c.configureAudio({enabled:true,modelPath}),true);await idle();assert.equal(await c.configureDictation(true),true);await idle();assert.equal(await c.prepareDictation(id),true);await idle();assert.ok(events.some(e=>e.type==='dictationReady'));
 assert.equal(await c.dictationAudio(id,0,new Float32Array(800).fill(.1)),true);await idle();assert.equal(await c.finishDictation(id,1),true);await idle();assert.equal(events.find(e=>e.type==='dictationResult').text,'合成听写');assert.equal(events.some(e=>e.type==='message'),false);await s.close();assert.equal(disposed,1);
});

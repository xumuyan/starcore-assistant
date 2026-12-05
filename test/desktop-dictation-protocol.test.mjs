import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,realpathSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServiceAdapter} from '../desktop/sidecar/service-adapter.mjs';
import {createRequestSession} from '../desktop/sidecar/request-session.mjs';
import {dispatchRequest} from '../desktop/sidecar/request-wire.mjs';
import {drainRequest} from '../test-helpers/drain-request.mjs';
const id='11111111-1111-4111-8111-111111111111';
const turn=()=>new Promise(r=>setImmediate(r));
async function fixture(t,transcribe=async()=> '合成听写',load=async()=> 'synthetic'){
 const root=realpathSync(mkdtempSync(join(tmpdir(),'moss-dictation-wire-'))),modelPath=join(root,'synthetic.gguf');writeFileSync(modelPath,'invalid synthetic model');let disposed=0;
 const s=createRequestSession({root,makeAdapter:o=>createServiceAdapter({...o,createASR:()=>({load,transcribe,dispose:async()=>{disposed++;}})})});
 t.after(async()=>{await s.close();rmSync(root,{recursive:true,force:true});});await s.start();let sequence=0;
 const send=(type,extra={})=>{let reply;dispatchRequest(Buffer.from(JSON.stringify({session:s.session,sequence:sequence+1,type,...extra})),s,{write:line=>{reply=JSON.parse(line);return true;}});sequence++;return reply;};
 return{s,send,disposed:()=>disposed,enable:async()=>{await drainRequest(send,send('configureaudio',{enabled:true,modelPath}));await drainRequest(send,send('configuredictation',{enabled:true}));}};
}
function upload(send,bytes=3200){const r=send('dictationbegin',{id,index:0,bytes});const data=Buffer.alloc(bytes);for(let i=0;i<bytes;i+=4)data.writeFloatLE(.1,i);for(let offset=0;offset<bytes;offset+=32768)send('audiochunk',{request:r.activeRequest,offset,data:data.subarray(offset,offset+32768).toString('base64')});send('audiocommit',{request:r.activeRequest});return r;}
test('closed wire reaches old dictation through encrypted adapter with exact event and ACK identity',async t=>{
 const f=await fixture(t);await f.enable();const ready=await drainRequest(f.send,f.send('dictationprepare',{id}));assert.ok(ready.some(e=>e.type==='dictationReady'&&e.id===id));
 await drainRequest(f.send,upload(f.send));const result=await drainRequest(f.send,f.send('dictationfinish',{id,count:1}));
 assert.deepEqual(result.filter(e=>e.type==='dictationResult').map(e=>({id:e.id,text:e.text})),[{id,text:'合成听写'}]);assert.equal(result.some(e=>e.type==='message'),false);
 const history=await drainRequest(f.send,f.send('history',{before:Number.MAX_SAFE_INTEGER}));assert.deepEqual(history.find(e=>e.type==='history').messages,[]);await f.s.close();assert.equal(f.disposed(),1);
});
test('wire validation rejects extra fields, invalid identity and counts before request reservation',async t=>{
 const {send}=await fixture(t);for(const [type,extra] of [['configuredictation',{enabled:1}],['configuredictation',{enabled:true,path:'/secret'}],['dictationprepare',{id:'bad'}],['dictationprepare',{id,extra:1}],['dictationfinish',{id,count:0}],['dictationfinish',{id,count:9}],['dictationbegin',{id,index:8,bytes:3200}],['dictationbegin',{id,index:0,bytes:3196}],['dictationstop',{id}]])assert.throws(()=>send(type,extra));assert.equal(send('poll').activeRequest,null);
});
test('idle recording can be stopped by separate managed request and audio is not silently re-enabled',async t=>{
 const f=await fixture(t);await f.enable();await drainRequest(f.send,f.send('dictationprepare',{id}));await drainRequest(f.send,f.send('dictationstop'));const a=f.send('dictationprepare',{id});await turn();assert.equal(f.send('poll').completion.outcome,'failed');assert.equal(a.event,null);
});
test('cancel during committed dictation inference holds request until actual settlement and suppresses result', {timeout:3000},async t=>{
 const gate=Promise.withResolvers();const f=await fixture(t,()=>gate.promise);t.after(()=>gate.resolve('late'));await f.enable();await drainRequest(f.send,f.send('dictationprepare',{id}));const r=upload(f.send);await turn();f.send('cancel',{request:r.activeRequest});await turn();assert.equal(f.send('poll').activeRequest,r.activeRequest);assert.throws(()=>f.send('dictationstop'),/draining/);gate.resolve('late');await turn();const reply=f.send('poll');assert.equal(reply.completion.outcome,'cancelled');assert.equal(reply.event,null);
});
test('projected dictation errors retain opaque ID but never raw path or exception',async t=>{
 const f=await fixture(t,async()=>{throw Error('/synthetic/private-path');});await f.enable();await drainRequest(f.send,f.send('dictationprepare',{id}));const events=await drainRequest(f.send,upload(f.send));const error=events.find(e=>e.type==='dictationError');assert.equal(error.id,id);assert.equal(error.code,'dictation-error');assert.equal(JSON.stringify(events).includes('private-path'),false);assert.equal(Object.hasOwn(error,'message'),false);
});
test('projection drops foreign identities, fixes errors and fails closed on oversized result',async t=>{
 let emit;const s=createRequestSession({makeAdapter:o=>{emit=o.emit;return{start:async()=>{},status:()=>({audio:true}),dictation:async()=>{},cancel(){},close:async()=>{}};}});t.after(()=>s.close());await s.start();let seq=0;const send=(type,extra={})=>s.execute({session:s.session,sequence:++seq,type,...extra});send('dictationprepare',{id});
 emit({type:'dictationResult',id:'22222222-2222-4222-8222-222222222222',text:'foreign'});assert.equal(send('poll').queued,0);
 emit({type:'dictationReady',id,path:'/private'});const first=send('poll');assert.equal(first.event.id,id);assert.equal(Object.hasOwn(first.event,'path'),false);assert.deepEqual(send('poll').event,first.event);assert.throws(()=>s.execute({session:s.session,sequence:seq+1,type:'ack',request:1,revision:first.event.revision+1}));send('ack',{request:1,revision:first.event.revision});
 emit({type:'dictationResult',id,text:'x'.repeat(8001)});assert.throws(()=>send('poll'),/unavailable/);
});
test('dictation command snapshots before asynchronous adapter invocation',async t=>{
 const seen=[];const s=createRequestSession({makeAdapter:()=>({start:async()=>{},status:()=>({audio:true}),dictation:async e=>seen.push(e),cancel(){},close:async()=>{}})});await s.start();t.after(()=>s.close());const command={session:s.session,sequence:1,type:'dictationprepare',id};s.execute(command);command.id='22222222-2222-4222-8222-222222222222';await turn();assert.equal(seen[0].id,id);
});

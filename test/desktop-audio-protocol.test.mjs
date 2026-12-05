import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequestSession,REQUEST_LINE_LIMIT} from '../desktop/sidecar/request-session.mjs';
import {dispatchRequest} from '../desktop/sidecar/request-wire.mjs';
const turn=()=>new Promise(resolve=>setImmediate(resolve));
async function fixture(t, overrides={}, closeFailure=false) {
 const calls=[];let emit;
 const s=createRequestSession({root:'/synthetic',makeAdapter:options=>{emit=options.emit;return {start:async()=>{},status:()=>({audio:true}),audio:async value=>{calls.push(Buffer.from(value,'base64'));},configureAudio:async options=>{calls.push(options);},cancel(){},close:async()=>{},...overrides};}});
 await s.start();t.after(()=>closeFailure ? assert.rejects(s.close(),/session close failed/) : s.close());let sequence=0;
 const send=(type,extra={})=>{const result=s.execute({session:s.session,sequence:sequence+1,type,...extra});sequence++;return result;};
 return {s,send,calls,emit:event=>emit(event)};
}
function upload(send, data) {const accepted=send('audiobegin',{bytes:data.length});for(let offset=0;offset<data.length;offset+=32768)send('audiochunk',{request:accepted.activeRequest,offset,data:data.subarray(offset,offset+32768).toString('base64')});return accepted;}
test('audio upload reserves one request, delivers exact maximum PCM only after explicit commit', {timeout:3000},async t=>{
 const {send,calls}=await fixture(t);const data=Buffer.alloc(1536000);for(let i=0;i<data.length;i+=4)data.writeFloatLE(.25,i);
 const accepted=upload(send,data);await turn();assert.equal(calls.length,0);assert.equal(send('poll').activeRequest,accepted.activeRequest);
 assert.throws(()=>send('text',{text:'overlap'}),/draining/);send('audiocommit',{request:accepted.activeRequest});await turn();assert.deepEqual(calls,[data]);assert.equal(send('poll').completion.outcome,'completed');assert.throws(()=>send('audiocommit',{request:accepted.activeRequest}));
});
test('audio total length is bounded and default disabled capability refuses before allocation',async t=>{
 const {send}=await fixture(t);for(const bytes of [0,3196,3201,1536004,NaN,'3200'])assert.throws(()=>send('audiobegin',{bytes}));assert.equal(send('poll').activeRequest,null);
 const disabled=await fixture(t,{status:()=>({audio:false})});assert.throws(()=>disabled.send('audiobegin',{bytes:3200}),/audio unavailable/);
});
test('chunks require exact request, offset, size and canonical finite PCM without consuming invalid sequence',async t=>{
 const {send,calls}=await fixture(t);const id=send('audiobegin',{bytes:36000}).activeRequest;const data=Buffer.alloc(32768).toString('base64');
 for(const extra of [{request:id+1,offset:0,data},{request:id,offset:4,data},{request:id,offset:0,data:'AAAA'},{request:id,offset:0,data:data+'='},{request:id,offset:0,data,path:'/private'}])assert.throws(()=>send('audiochunk',extra));
 const invalid=Buffer.alloc(32768);invalid.writeFloatLE(NaN);assert.throws(()=>send('audiochunk',{request:id,offset:0,data:invalid.toString('base64')}));
 invalid.writeFloatLE(3);assert.throws(()=>send('audiochunk',{request:id,offset:0,data:invalid.toString('base64')}));
 send('audiochunk',{request:id,offset:0,data});assert.throws(()=>send('audiochunk',{request:id,offset:0,data}));assert.throws(()=>send('audiocommit',{request:id}));
 send('audiochunk',{request:id,offset:32768,data:Buffer.alloc(3232).toString('base64')});send('audiocommit',{request:id});await turn();assert.equal(calls[0].length,36000);
});
test('cancel incomplete upload drops data, prevents inference, and waits cancellation settlement',async t=>{
 let release;const cancelled=new Promise(resolve=>{release=resolve;});const {send,calls}=await fixture(t,{cancel:()=>cancelled});t.after(release);
 const id=send('audiobegin',{bytes:36000}).activeRequest;send('audiochunk',{request:id,offset:0,data:Buffer.alloc(32768).toString('base64')});send('cancel',{request:id});await turn();assert.equal(send('poll').activeRequest,id);assert.equal(calls.length,0);assert.throws(()=>send('audiocommit',{request:id}));release();await turn();assert.equal(send('poll').completion.outcome,'cancelled');
});
test('committed inference cancellation retains slot until actual settlement and suppresses late events',async t=>{
 let release;const work=new Promise(resolve=>{release=resolve;});const {send,emit}=await fixture(t,{audio:()=>work});t.after(release);
 const id=upload(send,Buffer.alloc(3200)).activeRequest;send('audiocommit',{request:id});await turn();send('cancel',{request:id});emit({type:'state',name:'late'});await turn();assert.equal(send('poll').activeRequest,id);assert.equal(send('poll').event,null);assert.throws(()=>send('audiobegin',{bytes:3200}));release();await turn();assert.equal(send('poll').completion.outcome,'cancelled');
});
test('close releases incomplete upload without waiting for a missing final chunk', {timeout:3000},async t=>{
 const {send,s,calls}=await fixture(t);send('audiobegin',{bytes:1536000});const close=s.close();assert.equal(close,s.close());const result=await close;assert.equal(result.phase,'closed');assert.equal(calls.length,0);
});
test('audio events retain normal terminal and ACK ownership and inference errors fail request',async t=>{
 const {send,emit}=await fixture(t,{audio:async()=>{emit({type:'state',name:'transcribing'});throw undefined;}});const id=upload(send,Buffer.alloc(3200)).activeRequest;send('audiocommit',{request:id});await turn();const result=send('poll');assert.equal(result.completion.outcome,'failed');assert.equal(result.event.request,id);assert.throws(()=>send('audiobegin',{bytes:3200}),/unacknowledged/);send('ack',{request:id,revision:result.event.revision});send('audiobegin',{bytes:3200});
});
test('audio configuration is closed-schema and follows request completion',async t=>{
 const {send,calls}=await fixture(t);for(const options of [{enabled:1,modelPath:'/model'},{enabled:true,modelPath:'relative'},{enabled:false,modelPath:'/model'},{enabled:true,modelPath:'/model',extra:true}])assert.throws(()=>send('configureaudio',options));send('configureaudio',{enabled:true,modelPath:'/synthetic/model.gguf'});await turn();assert.deepEqual(calls,[{enabled:true,modelPath:'/synthetic/model.gguf'}]);assert.equal(send('poll').completion.outcome,'completed');
});
test('maximum chunk fits actual strict JSON wire under existing 64KiB limit',async t=>{
 const {s,send}=await fixture(t);send('audiobegin',{bytes:32768});const command=Buffer.from(JSON.stringify({session:s.session,sequence:2,type:'audiochunk',request:1,offset:0,data:Buffer.alloc(32768).toString('base64')}));assert.ok(command.length<REQUEST_LINE_LIMIT);let reply;dispatchRequest(command,s,{write:value=>{reply=JSON.parse(value);return true;}});assert.equal(reply.activeRequest,1);assert.equal(reply.event,null);
});

test('actual child pipe transfers maximum PCM in bounded JSON commands and preserves exact digest', {timeout:5000},async t=>{
 const {spawn}=await import('node:child_process');const {createHash}=await import('node:crypto');
 const {createProtocolOutput}=await import('../test-helpers/protocol-output.mjs');
 const source=`import {createRequestSession} from ${JSON.stringify(new URL('../desktop/sidecar/request-session.mjs',import.meta.url).href)};
 import {dispatchRequest} from ${JSON.stringify(new URL('../desktop/sidecar/request-wire.mjs',import.meta.url).href)};
 import {createHash} from 'node:crypto';import {createInterface} from 'node:readline';
 const s=createRequestSession({root:'/synthetic',makeAdapter:({emit})=>({start:async()=>{},status:()=>({audio:true}),audio:async value=>emit({type:'message',role:'assistant',content:createHash('sha256').update(Buffer.from(value,'base64')).digest('hex')}),cancel(){},close:async()=>{}})});
 await s.start();process.stdout.write(s.session+'\\n');const lines=createInterface({input:process.stdin});lines.on('line',line=>dispatchRequest(Buffer.from(line),s,process.stdout));lines.on('close',()=>s.close().then(()=>process.exit(0),()=>process.exit(1)));`;
 const child=spawn(process.execPath,['--input-type=module','--eval',source],{env:{},stdio:['pipe','pipe','pipe']});
 const closed=new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',(code,signal)=>resolve({code,signal}));});
 const output=createProtocolOutput();child.stdout.on('data',chunk=>output.append(chunk));let stderr='';child.stderr.on('data',chunk=>{stderr+=chunk;if(stderr.length>65536)child.kill('SIGKILL');});child.stdin.on('error',()=>{});
 const watchdog=setTimeout(()=>child.kill('SIGKILL'),4000);t.after(async()=>{if(child.exitCode===null&&child.signalCode===null)child.kill('SIGKILL');await closed;clearTimeout(watchdog);});
 async function wait(predicate){const deadline=Date.now()+3000;for(;;){const result=predicate();if(result)return result;if(Date.now()>=deadline||child.exitCode!==null||child.signalCode)throw Error('audio child response missing');await new Promise(resolve=>setTimeout(resolve,5));}}
 const session=await wait(()=>output.lines()[0]);let sequence=0;
 async function send(type,extra={}){const id=++sequence;const line=JSON.stringify({session,sequence:id,type,...extra})+'\n';assert.ok(Buffer.byteLength(line)<=REQUEST_LINE_LIMIT);child.stdin.write(line);return wait(()=>output.lines().slice(1).map(line=>JSON.parse(line)).find(reply=>reply.sequence===id));}
 const data=Buffer.alloc(1536000);for(let i=0;i<data.length;i+=4)data.writeFloatLE((i%128)/128,i);
 const accepted=await send('audiobegin',{bytes:data.length});let count=0;
 for(let offset=0;offset<data.length;offset+=32768){await send('audiochunk',{request:accepted.activeRequest,offset,data:data.subarray(offset,offset+32768).toString('base64')});count++;}assert.equal(count,47);
 await send('audiocommit',{request:accepted.activeRequest});const {drainRequest}=await import('../test-helpers/drain-request.mjs');const events=await drainRequest(send,accepted);assert.deepEqual(events.map(event=>event.content),[createHash('sha256').update(data).digest('hex')]);
 child.stdin.end();assert.deepEqual(await closed,{code:0,signal:null});assert.equal(stderr,'');
});

test('framed protocol reaches real encrypted adapter with explicit synthetic ASR and closes once', {timeout:3000},async t=>{
 const {mkdtempSync,realpathSync,writeFileSync,rmSync}=await import('node:fs');const {tmpdir}=await import('node:os');const {join}=await import('node:path');const {createServiceAdapter}=await import('../desktop/sidecar/service-adapter.mjs');const {drainRequest}=await import('../test-helpers/drain-request.mjs');
 const root=realpathSync(mkdtempSync(join(tmpdir(),'moss-audio-wire-'))),modelPath=join(root,'synthetic.gguf');writeFileSync(modelPath,'synthetic invalid GGUF\n');let transcribed=0,disposed=0;
 const s=createRequestSession({root,makeAdapter:options=>createServiceAdapter({...options,createASR:()=>({load:async()=> 'synthetic',transcribe:async()=>{transcribed++;return '沐言';},dispose:async()=>{disposed++;}})})});
 t.after(async()=>{await s.close();rmSync(root,{recursive:true,force:true});});await s.start();let sequence=0;const send=(type,extra={})=>{const r=s.execute({session:s.session,sequence:sequence+1,type,...extra});sequence++;return r;};
 await drainRequest(send,send('configureaudio',{enabled:true,modelPath}));const id=upload(send,Buffer.alloc(3200));send('audiocommit',{request:id.activeRequest});await drainRequest(send,id);assert.equal(transcribed,1);await s.close();assert.equal(disposed,1);
});

test('commit immediately followed by cancel never enters ASR',async t=>{
 const {send,calls}=await fixture(t);const id=upload(send,Buffer.alloc(3200)).activeRequest;send('audiocommit',{request:id});send('cancel',{request:id});await turn();assert.equal(calls.length,0);assert.equal(send('poll').completion.outcome,'cancelled');
});

test('upload cancellation failure is terminal failed and remains visible on close',async t=>{
 const {send,s}=await fixture(t,{cancel:()=>Promise.reject(undefined)},true);const id=send('audiobegin',{bytes:3200}).activeRequest;send('cancel',{request:id});await turn();assert.equal(send('poll').completion.outcome,'failed');await assert.rejects(s.close(),/session close failed/);
 // Teardown observes the already rejected close through the fixture's hook.
});

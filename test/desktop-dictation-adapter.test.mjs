import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,realpathSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createServiceAdapter} from '../desktop/sidecar/service-adapter.mjs';
const id='11111111-1111-4111-8111-111111111111';
const turn=()=>new Promise(r=>setImmediate(r));
const bytes=Buffer.alloc(3200);for(let n=0;n<3200;n+=4)bytes.writeFloatLE(.1,n);const audio=bytes.toString('base64');
async function fixture(t,transcribe=async()=> '合成听写') {
 const root=realpathSync(mkdtempSync(join(tmpdir(),'moss-dictation-adapter-'))),modelPath=join(root,'synthetic.gguf'),events=[],calls=[];
 writeFileSync(modelPath,'invalid synthetic model');
 const a=createServiceAdapter({root,emit:e=>events.push(e),createASR:()=>({load:async()=> 'synthetic',transcribe,dispose:async()=>calls.push('dispose')})});
 t.after(()=>rmSync(root,{recursive:true,force:true}));t.after(()=>a.close());
 await a.start();return{a,events,calls,enable:async()=>{await a.configureAudio({enabled:true,modelPath});await a.configureDictation(true);}};
}
test('old dictation is opt-in and delivers text without chat, cloud, or history',async t=>{
 const f=await fixture(t);assert.throws(()=>f.a.dictation({type:'dictationPrepare',id}),/disabled/);
 await f.enable();await f.a.dictation({type:'dictationPrepare',id});assert.ok(f.events.some(e=>e.type==='dictationReady'&&e.id===id));
 assert.throws(()=>f.a.audio(audio),/draining/);assert.throws(()=>f.a.text('overlap'),/draining/);
 await f.a.dictation({type:'dictationChunk',id,index:0,audio});await f.a.dictation({type:'dictationFinish',id,count:1});
 assert.deepEqual(f.events.filter(e=>e.type==='dictationResult'),[{type:'dictationResult',id,text:'合成听写'}]);
 assert.equal(f.events.some(e=>e.type==='message'||e.type==='speak'||e.type==='play'),false);
 f.a.readHistory(Number.MAX_SAFE_INTEGER);assert.deepEqual(f.events.at(-1).messages,[]);
 await f.a.configureDictation(false);assert.throws(()=>f.a.dictation({type:'dictationPrepare',id}),/disabled/);
});
test('closed dictation input rejects malformed data before ASR',async t=>{
 let count=0;const f=await fixture(t,async()=>{count++;return 'text';});await f.enable();
 for(const event of [null,{}, {type:'dictationPrepare',id,extra:1},{type:'dictationPrepare',id:'bad'}, {type:'dictationChunk',id,index:0,audio:'bad'},{type:'dictationFinish',id,count:0},{type:'dictationCancel',id}])assert.throws(()=>f.a.dictation(event),/invalid/);
 await assert.rejects(f.a.configureDictation('true'),/invalid/);assert.equal(count,0);
});
test('cancelled inference keeps admission and close waits actual settlement before disposal',{timeout:3000},async t=>{
 const gate=Promise.withResolvers();const f=await fixture(t,()=>gate.promise);await f.enable();await f.a.dictation({type:'dictationPrepare',id});
 const pending=f.a.dictation({type:'dictationChunk',id,index:0,audio});await turn();await f.a.cancel();
 assert.throws(()=>f.a.audio(audio),/draining/);let done=false;const closing=f.a.close().then(()=>done=true);await turn();
 assert.equal(done,false);assert.deepEqual(f.calls,[]);const count=f.events.length;gate.resolve('late text');await pending;await closing;
 assert.equal(f.events.length,count);assert.deepEqual(f.calls,['dispose']);assert.equal(f.events.some(e=>e.type==='dictationResult'),false);
});
test('prepare reserves before callbacks and active dictation prevents reconfiguration',async t=>{
 const f=await fixture(t);await f.enable();const preparing=f.a.dictation({type:'dictationPrepare',id});
 assert.throws(()=>f.a.dictation({type:'dictationPrepare',id}),/draining/);await preparing;
 await assert.rejects(f.a.configureAudio({enabled:false,modelPath:''}),/draining/);await assert.rejects(f.a.configureChat({enabled:false,key:'',model:'gpt-6-astra'}),/draining/);
 await f.a.cancel();await f.a.configureAudio({enabled:false,modelPath:''});
});
test('close during recording cancels old session before disposal',async t=>{
 const f=await fixture(t);await f.enable();await f.a.dictation({type:'dictationPrepare',id});await f.a.close();
 assert.deepEqual(f.calls,['dispose']);assert.throws(()=>f.a.dictation({type:'dictationPrepare',id}),/not ready/);
 assert.equal(f.events.some(e=>e.type==='dictationResult'),false);
});
test('wrong ID never delivers or cancels current dictation and legacy sequence failure is explicit',async t=>{
 const f=await fixture(t);await f.enable();await f.a.dictation({type:'dictationPrepare',id});
 await f.a.dictation({type:'dictationFinish',id:'22222222-2222-4222-8222-222222222222',count:1});
 assert.throws(()=>f.a.audio(audio),/draining/);
 await f.a.dictation({type:'dictationChunk',id,index:1,audio});
 assert.ok(f.events.some(e=>e.type==='dictationError'&&e.id===id));assert.equal(f.events.some(e=>e.type==='dictationResult'),false);
 await f.a.configureDictation(false);
});
test('configuration default never enables external targets or dictation polish',async t=>{
 const f=await fixture(t);await f.enable();
 assert.equal(f.a.status().codex,false);assert.equal(f.a.status().network,false);
 assert.deepEqual(f.events.filter(e=>e.type==='targets').at(-1)?.targets,[]);
});
test('dictation enable acknowledgement is emitted only after successful configuration',async t=>{
 const f=await fixture(t);
 await assert.rejects(f.a.configureDictation(true),/audio disabled/);assert.equal(f.events.some(e=>e.name==='dictation-enabled'),false);
 await f.enable();assert.equal(f.events.filter(e=>e.name==='dictation-enabled').length,1);
 await f.a.configureDictation(false);assert.equal(f.events.at(-1).name,'dictation-disabled');
});

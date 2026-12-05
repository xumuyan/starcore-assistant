import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,realpathSync,writeFileSync,rmSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createServiceAdapter} from '../desktop/sidecar/service-adapter.mjs';
import {AssistantService} from '../src/assistant-service.mjs';
const turn=()=>new Promise(r=>setImmediate(r));
const pcm=Buffer.alloc(3200).toString('base64');
function fixture(t, overrides={}) {
 const root=realpathSync(mkdtempSync(join(tmpdir(),'moss-audio-adapter-'))),modelPath=join(root,'synthetic.gguf'),events=[],calls=[];
 writeFileSync(modelPath,'synthetic invalid GGUF\n');
 const asr={load:async path=>{calls.push(['load',path]);return 'synthetic';},transcribe:async()=>{calls.push(['transcribe']);return '沐言';},dispose:async()=>{calls.push(['dispose']);},...overrides};
 let factories=0;const adapter=createServiceAdapter({root,emit:e=>events.push(e),createASR:()=>{factories++;return asr;}});
 t.after(()=>rmSync(root,{recursive:true,force:true}));t.after(async()=>{try{await adapter.close();}catch{}});
 return{root,modelPath,events,calls,asr,adapter,factories:()=>factories};
}
test('audio capability construction is inert, opt-in loads only explicit synthetic path',async t=>{
 const f=fixture(t);assert.equal(f.factories(),0);assert.equal(readdirSync(f.root).length,1);
 await f.adapter.start();assert.equal(f.factories(),1);assert.equal(f.adapter.status().audio,false);assert.deepEqual(f.calls,[]);
 await f.adapter.configureAudio({enabled:true,modelPath:f.modelPath});assert.equal(f.adapter.status().audio,true);
 assert.deepEqual(f.calls,[['load',f.modelPath]]);assert.equal(f.events.some(e=>e.type==='capture'),false);
 await f.adapter.audio(pcm);assert.ok(f.events.some(e=>e.type==='earcon'));
 await f.adapter.configureAudio({enabled:false,modelPath:''});assert.equal(f.adapter.status().audio,false);assert.throws(()=>f.adapter.audio(pcm),/audio disabled/);
 await f.adapter.close();assert.equal(f.calls.filter(c=>c[0]==='dispose').length,1);
});
test('default adapter never acquires an audio capability',async t=>{
 const f=fixture(t);const a=createServiceAdapter({root:f.root,emit(){}});t.after(()=>a.close());await a.start();
 await assert.rejects(a.configureAudio({enabled:true,modelPath:f.modelPath}),/audio unavailable/);assert.equal(a.status().audio,false);assert.throws(()=>a.audio(pcm));
});
test('invalid audio settings refuse before loading or mutating active session',async t=>{
 const f=fixture(t);await f.adapter.start();
 for(const options of [null,{}, {enabled:1,modelPath:f.modelPath},{enabled:true,modelPath:'relative'}, {enabled:true,modelPath:'/a\0b'}, {enabled:true,modelPath:'/x',extra:true},{enabled:false,modelPath:f.modelPath}])await assert.rejects(f.adapter.configureAudio(options));
 assert.deepEqual(f.calls,[]);await f.adapter.configureAudio({enabled:true,modelPath:f.modelPath});
 await assert.rejects(f.adapter.configureAudio({enabled:'false',modelPath:''}));assert.equal(f.adapter.status().audio,true);
});
test('strict bounded PCM rejects invalid base64 and samples before ASR',async t=>{
 const f=fixture(t);await f.adapter.start();await f.adapter.configureAudio({enabled:true,modelPath:f.modelPath});
 const nan=Buffer.alloc(3200);nan.writeFloatLE(NaN);const large=Buffer.alloc(3200);large.writeFloatLE(2.1);
 for(const value of [null,'',pcm+'\n',pcm.slice(0,-1),Buffer.alloc(3196).toString('base64'),Buffer.alloc(3201).toString('base64'),nan.toString('base64'),large.toString('base64'),'A'.repeat(2048004)])assert.throws(()=>f.adapter.audio(value),/invalid audio/);
 assert.equal(f.calls.some(c=>c[0]==='transcribe'),false);
});
test('cancel during load preserves pending ownership and prevents ready publication',{timeout:3000},async t=>{
 const gate=Promise.withResolvers(),f=fixture(t,{load:()=>gate.promise});await f.adapter.start();
 const p=f.adapter.configureAudio({enabled:true,modelPath:f.modelPath});const rejected=assert.rejects(p,/cancelled/);await turn();await f.adapter.cancel();
 assert.equal(f.adapter.status().audio,false);assert.throws(()=>f.adapter.text('overlap'),/draining/);
 gate.resolve('synthetic');await rejected;assert.equal(f.adapter.status().audio,false);
});
test('close waits load and asynchronous ASR disposal before database close',{timeout:3000},async t=>{
 const load=Promise.withResolvers(),dispose=Promise.withResolvers(),order=[];
 const f=fixture(t,{load:()=>load.promise,dispose:()=>{order.push('dispose');return dispose.promise;}});let service;
 const configure=AssistantService.prototype.configure;t.mock.method(AssistantService.prototype,'configure',function(...a){service=this;return configure.apply(this,a);});
 await f.adapter.start();const original=service.memory.close.bind(service.memory);t.mock.method(service.memory,'close',()=>{order.push('database');original();});
 const p=f.adapter.configureAudio({enabled:true,modelPath:f.modelPath});const rejected=assert.rejects(p);await turn();const closing=f.adapter.close();assert.equal(f.adapter.close(),closing);
 await turn();assert.deepEqual(order,[]);load.resolve('synthetic');await rejected;await turn();assert.deepEqual(order,['dispose']);assert.equal(f.adapter.status().phase,'draining');
 dispose.resolve();await closing;assert.deepEqual(order,['dispose','database']);
});
test('cancelled transcription retains slot until actual inference settles',{timeout:3000},async t=>{
 const gate=Promise.withResolvers(),f=fixture(t,{transcribe:()=>gate.promise});await f.adapter.start();await f.adapter.configureAudio({enabled:true,modelPath:f.modelPath});
 const p=f.adapter.audio(pcm);await turn();await f.adapter.cancel();const count=f.events.length;
 assert.throws(()=>f.adapter.text('overlap'),/draining/);gate.resolve('沐言，synthetic');await p;
 assert.equal(f.events.length,count);assert.equal(f.adapter.status().audio,false);assert.equal(f.events.some(e=>e.type==='message'),false);
});
for(const failure of [undefined,new Error('synthetic dispose')])test(`ASR disposal failure ${failure===undefined?'undefined':'Error'} still closes database once`,async t=>{
 const f=fixture(t,{dispose:()=>{throw failure;}});let service,closes=0;
 const configure=AssistantService.prototype.configure;t.mock.method(AssistantService.prototype,'configure',function(...a){service=this;return configure.apply(this,a);});await f.adapter.start();
 const original=service.memory.close.bind(service.memory);t.mock.method(service.memory,'close',()=>{closes++;original();});
 const closing=f.adapter.close();await assert.rejects(closing,e=>e===failure);assert.equal(closes,1);assert.equal(f.adapter.close(),closing);assert.equal(f.adapter.status().phase,'closed');
});
test('model and inference failures reject without reporting ready or success',async t=>{
 const f=fixture(t,{load:async()=>{throw new Error('synthetic model failure');}});await f.adapter.start();
 await assert.rejects(f.adapter.configureAudio({enabled:true,modelPath:f.modelPath}));assert.equal(f.adapter.status().audio,false);
 f.asr.load=async()=> 'synthetic';await f.adapter.configureAudio({enabled:true,modelPath:f.modelPath});f.asr.transcribe=async()=>{throw new Error('synthetic inference failure');};
 await assert.rejects(f.adapter.audio(pcm),/isolated audio failed/);
});
test('close during audio callback cannot reopen admission or publish late events',async t=>{
 const f=fixture(t);await f.adapter.start();await f.adapter.configureAudio({enabled:true,modelPath:f.modelPath});
 let close;f.asr.transcribe=async()=>{close=f.adapter.close();return '沐言';};await f.adapter.audio(pcm);await close;
 assert.equal(f.adapter.status().audio,false);assert.equal(f.events.some(e=>e.type==='earcon'),false);assert.equal(f.calls.filter(c=>c[0]==='dispose').length,1);
});

test('audio admission reserves before synchronous preparation callbacks',async t=>{
 const f=fixture(t);await f.adapter.start();let nested;
 t.mock.method(AssistantService.prototype,'prepareASR',function(){nested=assert.rejects(f.adapter.configureAudio({enabled:false,modelPath:''}),/draining/);assert.throws(()=>f.adapter.text('reentrant'),/draining/);return true;});
 await f.adapter.configureAudio({enabled:true,modelPath:f.modelPath});await nested;assert.equal(f.adapter.status().audio,true);
});
test('cancel reentered from ready notification cannot publish audio enabled',async t=>{
 const f=fixture(t);await f.adapter.start();const original=AssistantService.prototype.prepareASR;
 t.mock.method(AssistantService.prototype,'prepareASR',async function(){const ready=await original.call(this);await f.adapter.cancel();return ready;});
 await assert.rejects(f.adapter.configureAudio({enabled:true,modelPath:f.modelPath}),/cancelled/);assert.equal(f.adapter.status().audio,false);
});
test('factory failure closes startup without enabling audio and invalid factory is inert',async t=>{
 const f=fixture(t);assert.throws(()=>createServiceAdapter({root:f.root,emit(){},createASR:1}));
 let calls=0;const a=createServiceAdapter({root:f.root,emit(){},createASR:()=>{calls++;throw undefined;}});
 await assert.rejects(a.start(),/isolated service start failed/);await a.close();assert.equal(calls,1);assert.equal(a.status().audio,false);
});
test('first cancellation failure survives asynchronous disposal failure and database cleanup',async t=>{
 const f=fixture(t,{dispose:async()=>{throw new Error('secondary');}});let service;
 const original=AssistantService.prototype.configure;t.mock.method(AssistantService.prototype,'configure',function(...a){service=this;return original.apply(this,a);});await f.adapter.start();
 t.mock.method(service,'cancel',()=>{throw undefined;});let closes=0;const closeDB=service.memory.close.bind(service.memory);t.mock.method(service.memory,'close',()=>{closes++;closeDB();});
 await assert.rejects(f.adapter.close(),error=>error===undefined);assert.equal(closes,1);assert.equal(f.adapter.status().audio,false);
});

test('actual LocalASR queue can be injected and missing model fails without capture',async t=>{
 const {LocalASR}=await import('../src/assistant-asr.mjs');const f=fixture(t),asr=new LocalASR();
 const events=[],a=createServiceAdapter({root:f.root,emit:e=>events.push(e),createASR:()=>asr});t.after(()=>a.close());
 await a.start();await assert.rejects(a.configureAudio({enabled:true,modelPath:join(f.root,'missing.gguf')}));
 assert.equal(a.status().audio,false);assert.equal(asr.model,null);assert.equal(events.some(e=>e.type==='capture'),false);
 await a.close();assert.equal(asr.session,null);assert.equal(asr.path,null);
});

test('failed startup drains acquired ASR before releasing database',{timeout:3000},async t=>{
 const gate=Promise.withResolvers(),f=fixture(t,{dispose:()=>gate.promise});let service,closes=0;
 t.mock.method(AssistantService.prototype,'configure',function(){service=this;const original=this.memory.close.bind(this.memory);t.mock.method(this.memory,'close',()=>{closes++;original();});throw new Error('synthetic startup');});
 const starting=f.adapter.start();const rejected=assert.rejects(starting,/isolated service start failed/);await turn();assert.equal(closes,0);
 const closing=f.adapter.close();await turn();assert.equal(closes,0);gate.resolve();await rejected;await closing;assert.equal(closes,1);assert.equal(f.adapter.status().audio,false);
});

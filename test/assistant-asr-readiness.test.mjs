import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {AssistantService} from '../src/assistant-service.mjs';

function fixture(t){
 const root=mkdtempSync(join(tmpdir(),'moss-asr-ready-')),events=[],loads=[];
 const a=join(root,'a.gguf'),b=join(root,'b.gguf');
 for(const file of [a,b])writeFileSync(file,'synthetic',{mode:0o600});
 const service=new AssistantService({dir:root,emit:e=>events.push(e),migrateRequests:false,
  getTargets:()=>[],getLatest:()=>null,getThread:()=>null,getProjectThread:()=>null,
  fetchRequest:()=>assert.fail('network disabled'),
  asr:{load(path){const gate=Promise.withResolvers();loads.push({path,...gate});return gate.promise;},transcribe:()=>assert.fail('no inference')},
 });
 service.config={...service.config,modelPath:a};
 t.after(async()=>{for(const gate of loads)gate.resolve('cleanup');await Promise.resolve();service.memory.close();rmSync(root,{recursive:true,force:true});});
 return {service,events,loads,a,b};
}
for(const transition of ['model','cancel','same-model-config'])test(`stale ASR readiness is not published after ${transition}`,async t=>{
 const h=fixture(t),{service,events,loads}=h;
 const pending=service.prepareASR();assert.equal(loads.length,1);
 if(transition==='cancel')service.cancel();
 else await service.configure({...service.config,modelPath:transition==='model'?h.b:h.a},{});
 const before=events.length;loads[0].resolve('old');
 assert.equal(await pending,false);assert.equal(service.asrReady,false);
 assert.equal(events.slice(before).some(e=>e.type==='asr'),false);
 const next=service.prepareASR();assert.equal(loads.length,2);
 assert.equal(loads[1].path,transition==='model'?h.b:h.a);loads[1].resolve('current');
 assert.equal(await next,true);assert.equal(service.asrReady,true);
 assert.deepEqual(events.filter(e=>e.type==='asr'),[{type:'asr',ready:true,backend:'current'}]);
 assert.equal(await service.prepareASR(),true);assert.equal(loads.length,2);
});

import {setAssistantListening} from '../src/assistant-listening.mjs';
for(const outcome of ['success','failure'])test(`late listen ${outcome} cannot arm or stop a newer listen request`,async t=>{
 const {service,events,loads}=fixture(t);
 const old=setAssistantListening(service,true,e=>events.push(e));
 await setAssistantListening(service,false,e=>events.push(e));
 const next=setAssistantListening(service,true,e=>events.push(e));
 assert.equal(loads.length,2);const before=events.length;
 if(outcome==='success')loads[0].resolve('old');else loads[0].reject(new Error('synthetic stale failure'));
 await old;assert.deepEqual(events.slice(before),[]);assert.equal(service.listening,true);
 loads[1].resolve('current');await next;
 assert.deepEqual(events.filter(e=>e.type==='capture'),[{type:'capture',enabled:false},{type:'capture',enabled:true}]);
 assert.deepEqual(events.filter(e=>e.type==='asr'),[{type:'asr',ready:true,backend:'current'}]);
});
for(const outcome of ['success','failure'])test(`configure during listen ${outcome} does not publish capture or stale error`,async t=>{
 const {service,events,loads,b}=fixture(t);
 const old=setAssistantListening(service,true,e=>events.push(e));
 await service.configure({...service.config,modelPath:b},{});const before=events.length;
 if(outcome==='success')loads[0].resolve('old');else loads[0].reject(new Error('synthetic stale failure'));
 await old;assert.deepEqual(events.slice(before),[]);assert.equal(service.asrReady,false);
});
test('current listen failure still reports failure and disables capture',async t=>{
 const {service,events,loads}=fixture(t);
 const pending=setAssistantListening(service,true,e=>events.push(e));loads[0].reject(new Error('synthetic current failure'));await pending;
 assert.equal(service.listening,false);assert.equal(service.asrReady,false);
 assert.deepEqual(events.filter(e=>e.type==='capture'),[{type:'capture',enabled:false}]);
 assert.equal(events.filter(e=>e.type==='error').length,1);
});
test('host delegates listening while preserving independent audio/cancel dispatch',async()=>{
 const {readFileSync}=await import('node:fs');
 const source=readFileSync(new URL('../src/assistant-host.mjs',import.meta.url),'utf8');
 assert.ok(source.includes("case 'listen': await setAssistantListening(assistant, event.enabled, emit); break;"));
 assert.ok(source.includes("case 'audio': await assistant.audio(event.audio); break;"));
 assert.ok(source.includes("case 'cancel': assistant.cancel();"));
});

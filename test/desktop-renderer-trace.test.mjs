import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRendererTrace } from '../desktop/frontend/request-renderer-trace.mjs';
import { createRequestController } from '../desktop/frontend/request-controller.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const turn=()=>new Promise(resolve=>setImmediate(resolve));
test('renderer diagnostic defaults inert, accepts closed facts and bounds in-flight and recent queue',async()=>{
 const calls=[],pending=[];const invoke=(...args)=>{calls.push(args);return new Promise(resolve=>pending.push(resolve));};
 createRendererTrace(invoke,false)('received','history');assert.equal(calls.length,0);
 const trace=createRendererTrace(invoke,true);trace('private','history');trace('received','private');assert.equal(calls.length,0);
 trace('received','history');for(let i=0;i<495;i++)trace('publishing','none');
 for(let i=0;i<16;i++)trace('layout','storage');for(let i=0;i<88;i++)trace('fault','error');
 assert.equal(calls.length,1);assert.deepEqual(calls[0],['sidecar_check_renderer',{fact:{stage:'received',kind:'history'}}]);
 for(let i=0;i<17;i++){assert.equal(pending.length,1);pending.shift()();await turn();}
 assert.equal(calls.length,17);assert.equal(pending.length,0);
 assert.deepEqual(calls.slice(1).map(c=>c[1].fact),Array.from({length:16},()=>({stage:'layout',kind:'storage'})));
 trace('fault');await turn();assert.equal(calls.length,17);
});
test('diagnostic rejection or synchronous throw retires queued facts without retry or raw errors',async()=>{
 for(const mode of ['throw','reject']){
  let calls=0,reject;const trace=createRendererTrace(()=>{calls++;if(mode==='throw')throw Error('private');return new Promise((_,r)=>reject=r);},true);
  trace('received');for(let i=0;i<20;i++)trace('layout','history');if(reject)reject(Error('private'));
  await turn();trace('fault');await turn();assert.equal(calls,1);
 }
});
test('responsive diagnostic preserves order and never exceeds one unresolved call',async()=>{
 let live=0,max=0;const facts=[];
 const trace=createRendererTrace(async(_,args)=>{live++;max=Math.max(max,live);facts.push(args.fact.stage);await Promise.resolve();live--;},true);
 for(const stage of ['received','publishing','layout','commit','published'])trace(stage,'history');
 await turn();assert.deepEqual(facts,['received','publishing','layout','commit','published']);assert.equal(max,1);
});
test('actual controller reports receipt before publication and requires original commit to ACK',async()=>{
 const facts=[],commands=[],pending=[];const trace=createRendererTrace((name,args)=>{facts.push(args.fact);return Promise.resolve();},true);
 const event={session:'synthetic',request:1,revision:1,type:'history',messages:[]};let controller;
 controller=createRequestController(async(name,args)=>{commands.push([name,args]); if(name==='sidecar_session_open')return 'synthetic';if(args.command.type==='history')return {session:'synthetic',phase:'ready',activeRequest:null,queued:1,event,completion:{request:1,outcome:'completed'}};return new Promise(resolve=>pending.push(resolve));},state=>{if(state.event){trace('layout',state.event.type);void controller.commit(state.event);}}, {trace});
 await controller.open();await controller.history();await turn();
 assert.deepEqual(facts.slice(0,5).map(f=>f.stage),['received','publishing','layout','commit','published']);
 assert.equal(commands.at(-1)[1].command.type,'ack');assert.equal(await controller.commit({...event}),false);
 controller.dispose();pending.shift()({});await new Promise(resolve=>setImmediate(resolve));
});
test('renderer check authority remains settings-only and explicit native-owned debug check',()=>{
 const native=read('desktop/src-tauri/src/sidecar_check.rs');const command=native.slice(native.indexOf('pub fn sidecar_check_renderer'),native.indexOf('#[cfg(test)]\nmod renderer_tests'));
 assert.ok(command.includes('caller.label() != "settings"'));assert.ok(command.includes('check.base.is_none()'));assert.ok(command.includes('renderer.try_lock()'));assert.doesNotMatch(command,/println!|Bridge|shutdown|exit\(/);
 const controls=read('desktop/frontend/request-controls.jsx');assert.ok(controls.includes("get('sidecarCheck') === '1'"));assert.ok(controls.includes("trace.current('layout', event.type)"));
 const controller=read('desktop/frontend/request-controller.mjs');assert.ok(controller.indexOf("trace('commit', event.type)")>controller.indexOf('waiting !== event'));
});

test('stalled diagnostic cannot block actual controller commit ACK poll and drain',async()=>{
 let diagnostics=0,state,controller;const commands=[];
 const trace=createRendererTrace(()=>{diagnostics++;return new Promise(()=>{});},true);
 const event={session:'synthetic',request:1,revision:1,type:'history',messages:[]};
 const base={session:'synthetic',phase:'ready',activeRequest:null,completion:{request:1,outcome:'completed'}};
 controller=createRequestController(async(name,args)=>{
  if(name==='sidecar_session_open')return 'synthetic';
  const type=args.command.type;commands.push(type);
  if(type==='history')return {...base,queued:1,event};
  if(type==='ack'){assert.equal(args.command.request,1);assert.equal(args.command.revision,1);return {...base,queued:1,event:null};}
  assert.equal(type,'poll');return {...base,queued:0,event:null};
 },next=>{state=next;if(next.event){trace('layout','history');void controller.commit(next.event);}}, {trace});
 await controller.open();await controller.history();await turn();
 assert.deepEqual(commands,['history','ack','poll']);assert.equal(diagnostics,1);
 assert.equal(state.queued,0);assert.equal(state.transportPending,false);assert.equal(state.completion.outcome,'completed');controller.dispose();
});

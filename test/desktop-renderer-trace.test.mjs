import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRendererTrace } from '../desktop/frontend/request-renderer-trace.mjs';
import { createRequestController } from '../desktop/frontend/request-controller.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('renderer diagnostic defaults inert, accepts only closed facts and caps sends',()=>{
 const calls=[]; const invoke=(...args)=>{calls.push(args);return new Promise(()=>{});};
 createRendererTrace(invoke,false)('received','history');assert.equal(calls.length,0);
 const trace=createRendererTrace(invoke,true);trace('private','history');trace('received','private');assert.equal(calls.length,0);
 for(let i=0;i<600;i++)trace('received','history');assert.equal(calls.length,512);
 assert.deepEqual(calls[0],['sidecar_check_renderer',{fact:{stage:'received',kind:'history'}}]);
});
test('diagnostic synchronous throw and rejected IPC never gate business work',async()=>{
 createRendererTrace(()=>{throw Error('private');},true)('fault');
 createRendererTrace(()=>Promise.reject(Error('private')),true)('fault');
 await new Promise(resolve=>setImmediate(resolve));
});
test('actual controller reports receipt before publication and requires original commit to ACK',async()=>{
 const facts=[],commands=[],pending=[];const trace=createRendererTrace((name,args)=>{facts.push(args.fact);return new Promise(()=>{});},true);
 const event={session:'synthetic',request:1,revision:1,type:'history',messages:[]};let controller;
 controller=createRequestController(async(name,args)=>{commands.push([name,args]); if(name==='sidecar_session_open')return 'synthetic';if(args.command.type==='history')return {session:'synthetic',phase:'ready',activeRequest:null,queued:1,event,completion:{request:1,outcome:'completed'}};return new Promise(resolve=>pending.push(resolve));},state=>{if(state.event){trace('layout',state.event.type);void controller.commit(state.event);}}, {trace});
 await controller.open();await controller.history();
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

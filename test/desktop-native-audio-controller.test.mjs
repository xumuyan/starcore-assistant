import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequestController} from '../desktop/frontend/request-controller.mjs';
const id='aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
function fixture(pause){
 const calls=[],updates=[];let revision=0;
 const frame={session:id,request:7,revision:1,type:'dictationResult',id,text:'synthetic result'};
 const controller=createRequestController(async(name,args)=>{
  calls.push({name,args});if(name==='sidecar_session_open')return id;
  if(name==='voice_transfer'){await pause?.();return {session:id,phase:'ready',activeRequest:7,queued:1,event:frame,completion:{request:7,outcome:'completed'}};}
  revision++;return {session:id,phase:'ready',activeRequest:null,queued:0,event:null,completion:{request:7,outcome:args.command.type==='cancel'?'cancelled':'completed'}};
 },state=>updates.push(state),{schedule:()=>0,unschedule:()=>{}});
 return {controller,calls,updates,frame};
}
test('native transfer joins existing DOM-before-ACK contract without transporting PCM in renderer',async()=>{
 const f=fixture();await f.controller.open();assert.equal(await f.controller.nativeAudio(id,true),true);
 assert.deepEqual(f.calls[1],{name:'voice_transfer',args:{session:id,id,dictation:true}});
 assert.equal(f.calls.length,2);assert.equal(f.updates.at(-1).event,f.frame);
 assert.equal(await f.controller.text('overlap'),false);
 assert.equal(await f.controller.commit({...f.frame}),false);assert.equal(await f.controller.commit(f.frame),true);
 assert.equal(f.calls.at(-1).args.command.type,'ack');f.controller.dispose();
});
test('cancel before native admission waits for actual request then suppresses result and cancels once',async()=>{
 const gate=Promise.withResolvers(),f=fixture(()=>gate.promise);await f.controller.open();
 const work=f.controller.nativeAudio(id,true);assert.equal(await f.controller.nativeAudio(id,true),false);assert.equal(await f.controller.cancel(),true);
 gate.resolve();assert.equal(await work,false);assert.equal(f.calls.at(-1).args.command.type,'cancel');assert.equal(f.calls.at(-1).args.command.request,7);
 assert.equal(f.updates.some(state=>state.event!==null&&state.event!==undefined),false);f.controller.dispose();
});
test('native controller rejects malformed requests and ignores late unmount receipts',async()=>{
 const gate=Promise.withResolvers(),f=fixture(()=>gate.promise);await f.controller.open();
 assert.equal(await f.controller.nativeAudio('invalid',true),false);assert.equal(await f.controller.nativeAudio(id,'true'),false);
 const work=f.controller.nativeAudio(id,false);f.controller.dispose();const count=f.updates.length;gate.resolve();assert.equal(await work,false);assert.equal(f.updates.length,count);
});
test('isolated native dictation UI requires explicit actions and does not automatically request capture or hotkeys',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');const source=read('desktop/frontend/native-dictation-controls.jsx');
 for(const term of ['voice_send','voice_next','transfer(view.id)','finish(view.id,count)','accepted!==true','audioPending'])assert.ok(source.includes(term),term);
 assert.doesNotMatch(source,/setInterval|setTimeout|requestAccess|enabled:true|type:'speak'/);
 assert.ok(read('desktop/frontend/request-controls.jsx').includes('nativeAudio(id,true)'));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequestController} from '../desktop/frontend/request-controller.mjs';
import {createDictationPump} from '../desktop/frontend/dictation-pump.mjs';
import {createDictationActions} from '../desktop/frontend/dictation-actions.mjs';
import {initialDictationView,reduceDictationView,beginDictationPrepare,settleDictationStop} from '../desktop/frontend/dictation-view.mjs';
const ids=['11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222'];
const turn=()=>new Promise(r=>setImmediate(r));
function chain(){
 let view=initialDictationView(),state,revision=0,request=0,current=null,controller;
 const calls=[],events=[],commits=[],phases=[];let transferGate=null,nodeGate=null,closeOK=true;
 const frame=extra=>({session:'synthetic',phase:'ready',activeRequest:null,queued:0,event:null,completion:null,...extra});
 const business=event=>frame({queued:1,event:{...event,session:'synthetic',request:++request,revision:++revision}});
 async function invoke(name,args){
  calls.push({name,args});
  if(name==='sidecar_session_open')return 'synthetic';
  if(name==='voice_next'){assert.ok(events.length,'finite synthetic native script exhausted');return events.shift();}
  if(name==='voice_close'){if(!closeOK)throw Error('synthetic close failure');return {open:false};}
  if(name==='voice_transfer'){await transferGate?.promise;const reply=business({type:'dictationState',id:args.id,name:'transcribing'});return {...reply,activeRequest:reply.event.request};}
  const c=args.command;
  if(c.type==='cancel')return frame({completion:{request:c.request,outcome:'cancelled'}});
  if(c.type==='ack'){commits.push(c);return frame();}
  if(c.type==='configuredictation')return business({type:'state',name:c.enabled?'dictation-enabled':'dictation-disabled'});
  if(c.type==='dictationprepare'){current=c.id;return business({type:'dictationReady',id:c.id});}
  if(c.type==='dictationfinish')return business({type:'dictationResult',id:c.id,text:`synthetic ${c.count}`});
  if(c.type==='dictationstop'){await nodeGate?.promise;return frame({completion:{request:++request,outcome:'completed'}});}
  throw Error(`unexpected synthetic command ${c.type}`);
 }
 controller=createRequestController(invoke,s=>{state=s;if(s.event)view=reduceDictationView(view,s.event);},{schedule:()=>0,unschedule:()=>{}});
 async function ack(){if(state.event){const exact=state.event;assert.equal(await controller.commit({...exact}),false);assert.equal(await controller.commit(exact),true);}}
 async function prepare(id){await controller.configureDictation(true);await ack();view=beginDictationPrepare(view,id);assert.equal(await controller.prepareDictation(id),true);await ack();assert.equal(view.phase,'ready');}
 function pump(){return createDictationPump({invoke,transfer:id=>controller.nativeAudio(id,true),finish:(id,n)=>controller.finishDictation(id,n),isIdle:()=>state.phase==='ready'&&!state.transportPending&&!state.activeRequest&&!state.queued,delay:ack,publish:s=>phases.push(s)});}
 function cancel(p){const id=current;view={...view,phase:'stopping'};return createDictationActions({invoke,retire:()=>{p.dispose();return p.settled();},stopNode:()=>controller.stopDictationAndDrain(),publish:()=>{}}).run('cancel').then(ok=>{view=settleDictationStop(view,id,ok);return ok;});}
 return {controller,calls,events,phases,commits,prepare,pump,cancel,ack,view:()=>view,state:()=>state,setCloseOK:v=>{closeOK=v;},setTransferGate:g=>{transferGate=g;},setNodeGate:g=>{nodeGate=g;}};
}
for(const count of [1,2,8])test(`synthetic chain ${count} segments waits exact presentation ACKs then permits fresh session`,{timeout:3000},async()=>{
 const h=chain();try{await h.controller.open();await h.prepare(ids[0]);
 h.events.push(...Array.from({length:count},()=>({event:{type:'segment',id:ids[0]},audioPending:true})),{event:{type:'recordingEnded',id:ids[0],count},audioPending:false},{event:null,audioPending:false});
 const p=h.pump();assert.equal(await p.run(ids[0]),true);assert.equal(h.view().text,`synthetic ${count}`);
 assert.equal(h.calls.filter(c=>c.name==='voice_transfer').length,count);
 assert.equal(h.commits.length,2+count,'result has not been committed yet');
 await h.ack();assert.equal(h.commits.length,3+count);
 assert.equal(await h.cancel(p),true);assert.equal(h.view().phase,'stopped');
 await h.prepare(ids[1]);assert.equal(h.view().id,ids[1]);assert.equal(h.view().text,`synthetic ${count}`);
 assert.equal(await p.run(ids[0]),false);assert.equal(h.view().id,ids[1]);
 }finally{h.controller.dispose();}
});
for(const scenario of ['silence','foreign','mismatch','upload-failure'])test(`synthetic chain ${scenario} never finalizes empty or uncertain input`,{timeout:3000},async()=>{
 const h=chain();try{await h.controller.open();await h.prepare(ids[0]);
 if(scenario==='silence')h.events.push({event:{type:'silence',id:ids[0]},audioPending:false});
 if(scenario==='foreign')h.events.push({event:{type:'segment',id:ids[1]},audioPending:true});
 if(scenario==='mismatch')h.events.push({event:{type:'segment',id:ids[0]},audioPending:true},{event:{type:'recordingEnded',id:ids[0],count:2},audioPending:false},{event:null,audioPending:false});
 if(scenario==='upload-failure'){const gate=Promise.withResolvers();gate.promise.catch(()=>{});gate.reject(Error('synthetic transport failure'));h.setTransferGate(gate);h.events.push({event:{type:'segment',id:ids[0]},audioPending:true});}
 const p=h.pump();assert.equal(await p.run(ids[0]),false);assert.equal(h.phases.at(-1).phase,scenario==='silence'?'silent':'uncertain');
 assert.equal(await p.run(ids[0]),false);assert.equal(h.calls.some(c=>c.args?.command?.type==='dictationfinish'),false);assert.equal(h.view().text,'');
 }finally{h.controller.dispose();}
});
test('synthetic cancel during upload waits retired consumer and Node stop before new preparation',{timeout:3000},async()=>{
 const h=chain(),upload=Promise.withResolvers(),stop=Promise.withResolvers();try{
 await h.controller.open();await h.prepare(ids[0]);h.setTransferGate(upload);h.setNodeGate(stop);
 h.events.push({event:{type:'segment',id:ids[0]},audioPending:true});const p=h.pump(),run=p.run(ids[0]);
 await turn();assert.equal(h.calls.at(-1).name,'voice_transfer');let settled=false;const cancelling=h.cancel(p).then(ok=>{settled=true;return ok;});await turn();
 assert.equal(settled,false);assert.equal(h.view().phase,'stopping');assert.equal(await h.controller.prepareDictation(ids[1]),false);
 upload.resolve();await run;await turn();assert.equal(settled,false);assert.equal(h.view().phase,'stopping');
 stop.resolve();assert.equal(await cancelling,true);assert.equal(h.view().phase,'stopped');
 await h.prepare(ids[1]);assert.equal(h.view().id,ids[1]);assert.equal(h.phases.some(s=>s.phase==='submitted'),false);
 }finally{upload.resolve();stop.resolve();h.controller.dispose();}
});

for(const failure of ['native-close','node-stop'])test(`synthetic cleanup ${failure} preserves identity and prevents fresh preparation`,{timeout:3000},async()=>{
 const h=chain();try{
 await h.controller.open();await h.prepare(ids[0]);
 if(failure==='native-close')h.setCloseOK(false);
 else {const gate=Promise.withResolvers();gate.promise.catch(()=>{});gate.reject(Error('synthetic stop failure'));h.setNodeGate(gate);}
 const p=h.pump();assert.equal(await h.cancel(p),false);assert.equal(h.view().phase,'uncertain');assert.equal(h.view().id,ids[0]);
 assert.equal(beginDictationPrepare(h.view(),ids[1]),h.view());
 assert.equal(h.calls.filter(c=>c.args?.command?.type==='dictationstop').length,1,'native failure must not skip Node stop');
 }finally{h.controller.dispose();}
});

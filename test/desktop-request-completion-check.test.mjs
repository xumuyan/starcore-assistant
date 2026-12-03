import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {checkTextCompletion} from '../desktop/frontend/request-completion-check.mjs';
function fixture(){
 const state={dataset:{requestPhase:'ready',requestCompletionId:'8',requestComplete:'completed',requestActive:'',requestQueued:'0'}};
 let clicks=0,cancels=0,predicate,resolve;
 const send={disabled:false,click(){clicks++;}},cancel={disabled:true,click(){cancels++;}};
 const document={querySelector:s=>s==='[data-request-phase]'?state:s==='[data-request-send]'?send:cancel};
 const wait=fn=>new Promise(done=>{predicate=fn;resolve=done;if(fn())done();});
 return {state,send,cancel,document,wait,clicks:()=>clicks,cancels:()=>cancels,check(){const ready=predicate();if(ready)resolve();return ready;},complete(id='9',outcome='completed'){Object.assign(state.dataset,{requestCompletionId:id,requestComplete:outcome,requestActive:'',requestQueued:'0'});cancel.disabled=true;send.disabled=false;}};
}
test('coalesced active-to-completed commits do not require a vanished enabled cancel button',async()=>{
 const h=fixture();h.send.click=()=>{h.state.dataset.requestActive='9';h.cancel.disabled=false;h.complete();};
 // Old self-check waits forever on this predicate after the same legal commits.
 const oldPredicate=()=>!h.cancel.disabled;
 const result=await checkTextCompletion(h.document,h.wait,{cancel:true});assert.equal(oldPredicate(),false);
 assert.deepEqual(result,{request:9,attemptedCancel:false});assert.equal(h.cancels(),0);
});
test('stale completion cannot finish a new send, and matching completion must fully drain',async()=>{
 const h=fixture();let done=false;const work=checkTextCompletion(h.document,h.wait).then(v=>{done=true;return v;});
 assert.equal(h.clicks(),1);assert.equal(h.check(),false);await Promise.resolve();assert.equal(done,false);
 h.complete();h.state.dataset.requestQueued='1';assert.equal(h.check(),false);h.state.dataset.requestQueued='0';h.send.disabled=true;assert.equal(h.check(),false);
 h.send.disabled=false;assert.equal(h.check(),true);assert.deepEqual(await work,{request:9,attemptedCancel:false});
});
test('observable active request attempts cancel once and waits actual same-request drain',async()=>{
 const h=fixture();h.send.click=()=>{h.state.dataset.requestActive='9';h.state.dataset.requestCompletionId='';h.cancel.disabled=false;h.send.disabled=true;};
 const work=checkTextCompletion(h.document,h.wait,{cancel:true});await Promise.resolve();assert.equal(h.cancels(),1);assert.equal(h.check(),false);
 h.complete('9','cancelled');assert.equal(h.check(),true);assert.deepEqual(await work,{request:9,attemptedCancel:true});
});
test('failed, unrelated, disabled and timeout cases cannot masquerade as completed text',async()=>{
 for(const outcome of ['failed','cancelled']){const h=fixture();h.send.click=()=>h.complete('9',outcome);await assert.rejects(checkTextCompletion(h.document,h.wait),/unexpected/);}
 const h=fixture();h.send.disabled=true;await assert.rejects(checkTextCompletion(h.document,h.wait),/unavailable/);assert.equal(h.clicks(),0);
 h.send.disabled=false;await assert.rejects(checkTextCompletion(h.document,async()=>{throw Error('deadline');}),/deadline/);
 const changed=fixture();changed.send.click=()=>{changed.state.dataset.requestActive='9';changed.state.dataset.requestCompletionId='10';};await assert.rejects(checkTextCompletion(changed.document,changed.wait),/identity changed/);
});
test('actual self-check uses durable identity for both resends without weakening layout ACK or deadlines',()=>{
 const read=p=>readFileSync(new URL('../desktop/frontend/'+p,import.meta.url),'utf8');
 const ui=read('request-controls.jsx');assert.ok(ui.includes("data-request-active={state.activeRequest ?? ''}"));assert.ok(ui.includes("data-request-completion-id={state.completion?.request ?? ''}"));assert.ok(ui.includes('controller.current?.commit(event)'));
 const source=read('request-self-check.mjs');assert.ok(source.includes("requestCheckStage('cancel-text', () => checkTextCompletion(document, wait, { cancel: true }))"));assert.ok(source.includes("requestCheckStage('resend', () => checkTextCompletion(document, wait))"));assert.ok(source.includes('waitForRequestCommit(document, predicate)'));
 assert.equal(source.includes("await wait(() => !document.querySelector('[data-request-cancel]').disabled)"),false);
});

test('request observer catches asynchronous predicate exceptions, keeps 4s deadline and cleans subscriptions',async()=>{
 const {waitForRequestCommit}=await import('../desktop/frontend/request-commit-wait.mjs');
 for(const mode of ['throw','deadline','success']){
  let notify,deadline,disconnected=0,cancelled=0,current=false;
  const work=waitForRequestCommit({documentElement:{}},()=>{if(current&&mode==='throw')throw Error('unexpected identity');return current;},{Observer:class{constructor(fn){notify=fn;}observe(){}disconnect(){disconnected++;}},schedule(fn,ms){assert.equal(ms,4000);deadline=fn;return 7;},cancel(id){assert.equal(id,7);cancelled++;}});
  if(mode==='deadline'){const failed=assert.rejects(work,/timeout/);deadline();await failed;}
  else if(mode==='throw'){const failed=assert.rejects(work,/unexpected identity/);current=true;notify();await failed;}
  else{current=true;notify();await work;}
  notify();deadline();assert.equal(disconnected,1);assert.equal(cancelled,1);
 }
});

test('real controller coalesced publications finish the new request without requiring an intermediate observer delivery',async()=>{
 const {createRequestController}=await import('../desktop/frontend/request-controller.mjs');
 const h=fixture();let current,tick;const frames=[],pending=[];
 const controller=createRequestController((name,args)=>{
  if(name==='sidecar_session_open')return Promise.resolve('synthetic-session');
  frames.push(args.command);return new Promise(resolve=>pending.push(resolve));
 },state=>{
  current=state;Object.assign(h.state.dataset,{requestPhase:state.phase,requestActive:String(state.activeRequest??''),requestCompletionId:String(state.completion?.request??''),requestComplete:state.completion?.outcome??'',requestQueued:String(state.queued??0)});
  h.cancel.disabled=!state.activeRequest;h.send.disabled=state.phase!=='ready'||!!state.activeRequest||!!state.queued;
 },{schedule:fn=>{tick=fn;return 1;},unschedule(){}});
 await controller.open();h.send.click=()=>{void controller.text('synthetic');};
 const work=checkTextCompletion(h.document,h.wait,{cancel:true});
 const reply=extra=>({session:'synthetic-session',phase:'ready',activeRequest:null,completion:null,queued:0,event:null,...extra});
 pending.shift()(reply({activeRequest:1}));await Promise.resolve();
 // Do not deliver the observer yet: render both real controller states first.
 tick();pending.shift()(reply({completion:{request:1,outcome:'completed'}}));await Promise.resolve();
 assert.equal(current.activeRequest,null);assert.equal(h.check(),true);
 assert.deepEqual(await work,{request:1,attemptedCancel:false});assert.deepEqual(frames,[{type:'text',text:'synthetic'},{type:'poll'}]);controller.dispose();
});

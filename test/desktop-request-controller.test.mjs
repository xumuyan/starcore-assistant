import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequestController } from '../desktop/frontend/request-controller.mjs';
import { readFileSync } from 'node:fs';
function fixture() {
  const calls = [], states = [], pending = []; let tick;
  const controller = createRequestController((name, args) => { calls.push([name,args]); return new Promise(resolve => pending.push(resolve)); }, state => states.push(state), { schedule: fn => { tick = fn; }, unschedule: () => { tick = null; } });
  return { controller, calls, states, pending, tick: () => tick?.() };
}
const turn = () => new Promise(resolve => setImmediate(resolve));
const frame = extra => ({ session:'s', phase:'ready', activeRequest:null, queued:0, completion:null, event:null, ...extra });
test('controller is inert and one-inflight; exact committed event required before ACK', async () => {
  const h=fixture(); assert.equal(h.calls.length,0);
  const opening=h.controller.open(); h.pending.shift()('s'); await opening;
  const text=h.controller.text('synthetic'); assert.equal(await h.controller.text('overlap'), false);
  h.pending.shift()(frame({ activeRequest:1 })); await text; h.tick();
  const event={ session:'s',request:1,revision:1,type:'message',content:'synthetic',role:'user' };
  h.pending.shift()(frame({queued:1,event})); await turn();
  assert.equal(h.calls.length,3); h.tick(); assert.equal(h.calls.length,3);
  assert.equal(await h.controller.commit({...event}),false);
  const ack=h.controller.commit(event); assert.deepEqual(h.calls.at(-1)[1].command,{type:'ack',request:1,revision:1});
  assert.equal(await h.controller.commit(event),false); h.pending.shift()(frame()); await ack; h.controller.dispose();
});
test('disposed or foreign responses cannot publish or schedule ACK; invalid text stays local', async () => {
  for(const disposed of [true,false]) {
    const h=fixture(); const open=h.controller.open();h.pending.shift()('s');await open;
    assert.equal(await h.controller.text(' '),false); assert.equal(await h.controller.text('x'.repeat(8001)),false);
    const text=h.controller.text('synthetic');const before=h.states.length;
    if(disposed)h.controller.dispose();h.pending.shift()(frame({session:'foreign'}));await text;
    assert.equal(h.states.length,disposed?before:before+1);if(!disposed)assert.equal(h.states.at(-1).phase,'error');
    h.tick();assert.equal(h.calls.length,2);
  }
});
test('cancel suppresses old event ACK and retains active slot until actual drain', async () => {
  const h=fixture();const open=h.controller.open();h.pending.shift()('s');await open;
  const text=h.controller.text('synthetic');h.pending.shift()(frame({activeRequest:1}));await text;
  const cancel=h.controller.cancel();assert.deepEqual(h.calls.at(-1)[1].command,{type:'cancel',request:1});
  h.pending.shift()(frame({activeRequest:1}));await cancel;
  assert.equal(await h.controller.text('overlap'),false);assert.equal(await h.controller.cancel(),false);
  h.tick();h.pending.shift()(frame({completion:{request:1,outcome:'cancelled'}}));await turn();h.controller.dispose();
});
test('React ACK is layout-effect bound to committed revision; real self-check verifies both messages and empty queue', () => {
  const read=p=>readFileSync(new URL('../desktop/frontend/'+p,import.meta.url),'utf8');
  const ui=read('request-controls.jsx');assert.match(ui,/useLayoutEffect/);assert.match(ui,/shown.current\?\.dataset.revision === String\(event.revision\)/);assert.match(ui,/commit\(event\)/);assert.match(ui,/current.dispose\(\)/);assert.match(ui,/slice\(-32\)/);
  const check=read('request-self-check.mjs');for(const term of ['requestComplete', 'requestQueued', 'data-request-role="user"', 'data-request-role="assistant"']) assert.ok(check.includes(term));
});

test('one cancellation intent waits current poll, suppresses late event and preserves completed outcome', async () => {
  const h=fixture();const opening=h.controller.open();h.pending.shift()('s');await opening;
  const text=h.controller.text('synthetic');h.pending.shift()(frame({activeRequest:1}));await text;
  h.tick(); assert.equal(h.calls.at(-1)[1].command.type,'poll');
  assert.equal(await h.controller.cancel(),true);assert.equal(await h.controller.cancel(),false);
  assert.equal(h.calls.length,3);
  h.pending.shift()(frame({queued:1,completion:{request:1,outcome:'completed'},event:{session:'s',request:1,revision:1,type:'message',content:'late',role:'assistant'}}));await turn();
  assert.equal(h.states.at(-1).event,null);assert.deepEqual(h.calls.at(-1)[1].command,{type:'cancel',request:1});
  h.pending.shift()(frame({completion:{request:1,outcome:'completed'}}));await turn();
  assert.equal(h.states.at(-1).completion.outcome,'completed');h.controller.dispose();
});

test('dispose while cancellation intent waits suppresses both late presentation and queued command', async () => {
  const h=fixture();const opening=h.controller.open();h.pending.shift()('s');await opening;
  const text=h.controller.text('synthetic');h.pending.shift()(frame({activeRequest:1}));await text;
  h.tick();await h.controller.cancel();h.controller.dispose();const count=h.states.length;
  h.pending.shift()(frame({activeRequest:1}));await turn();
  assert.equal(h.calls.length,3);assert.equal(h.states.length,count);
});

test('history is explicit, single-flight and cannot be ACKed with a copied page', async () => {
  const h=fixture();const open=h.controller.open();h.pending.shift()('s');await open;
  assert.equal(await h.controller.history(0),false);
  const read=h.controller.history();assert.deepEqual(h.calls.at(-1)[1].command,{type:'history',before:Number.MAX_SAFE_INTEGER});
  assert.equal(await h.controller.text('busy'),false);h.pending.shift()(frame({activeRequest:1}));await read;
  assert.equal(await h.controller.history(),false);h.tick();
  const event={type:'history',request:1,revision:1,before:Number.MAX_SAFE_INTEGER,next:null,messages:[]};
  h.pending.shift()(frame({queued:1,event}));await turn();
  assert.equal(await h.controller.commit({...event}),false);const ack=h.controller.commit(event);h.pending.shift()(frame());await ack;h.controller.dispose();
});

function reentrantFixture(action) {
  const calls=[],pending=[],states=[];let tick,controller;
  controller=createRequestController((name,args)=>{calls.push([name,args]);return new Promise(resolve=>pending.push(resolve));},state=>{states.push(state);if(state.event)action(controller,state.event,calls);},{schedule:fn=>{tick=fn;},unschedule:()=>{tick=null;}});
  return {controller,calls,pending,states,tick:()=>tick?.()};
}
test('synchronous presentation commit inside publish must not strand a delivered event',async()=>{
  let accepted,duplicate,copied;
  const h=reentrantFixture((controller,event,calls)=>{
    const before=calls.length;
    copied=controller.commit({...event});accepted=controller.commit(event);duplicate=controller.commit(event);
    assert.equal(calls.length,before,'ACK cannot overlap the publishing IPC');
  });
  const opening=h.controller.open();h.pending.shift()('s');await opening;
  const text=h.controller.text('synthetic');h.pending.shift()(frame({activeRequest:1}));await text;h.tick();
  const event={session:'s',type:'history',request:1,revision:1,before:9,next:null,messages:[]};
  h.pending.shift()(frame({queued:1,event}));await turn();
  assert.equal(await copied,false);assert.equal(await duplicate,false);assert.equal(await accepted,true);
  assert.deepEqual(h.calls.at(-1)[1].command,{type:'ack',request:1,revision:1});
  h.pending.shift()(frame({completion:{request:1,outcome:'completed'}}));await turn();h.tick();
  assert.equal(h.calls.length,4);h.controller.dispose();
});

test('queued original ACK is invalidated by reentrant cancel, dispose or failed publish',async()=>{
  for(const action of ['cancel','dispose','throw']) {
    const h=reentrantFixture((controller,event)=>{
      void controller.commit(event);
      if(action==='throw')throw new Error('synthetic publish failure');
      void controller[action]();
    });
    const opening=h.controller.open();h.pending.shift()('s');await opening;
    const text=h.controller.text('synthetic');h.pending.shift()(frame({activeRequest:1}));await text;h.tick();
    h.pending.shift()(frame({activeRequest:1,queued:1,event:{session:'s',request:1,revision:1,type:'state',name:'idle'}}));await turn();
    assert.equal(h.calls.filter(([,args])=>args?.command.type==='ack').length,0);
    if(action==='cancel'){
      assert.deepEqual(h.calls.at(-1)[1].command,{type:'cancel',request:1});
      h.pending.shift()(frame({completion:{request:1,outcome:'cancelled'}}));await turn();
    } else assert.equal(h.calls.length,3);
    if(action==='throw')assert.equal(h.states.at(-1).phase,'error');
    h.controller.dispose();
  }
});
test('a synchronous commit during ACK response drains next original event without overlap',async()=>{
  const h=reentrantFixture((controller,event)=>{void controller.commit(event);});
  const opening=h.controller.open();h.pending.shift()('s');await opening;
  const text=h.controller.text('synthetic');h.pending.shift()(frame({activeRequest:1}));await text;h.tick();
  const event=revision=>({session:'s',request:1,revision,type:'state',name:'idle'});
  h.pending.shift()(frame({queued:2,event:event(1)}));await turn();
  assert.deepEqual(h.calls.at(-1)[1].command,{type:'ack',request:1,revision:1});
  h.pending.shift()(frame({queued:1,event:event(2)}));await turn();
  assert.deepEqual(h.calls.at(-1)[1].command,{type:'ack',request:1,revision:2});
  h.pending.shift()(frame({completion:{request:1,outcome:'completed'}}));await turn();h.tick();
  assert.equal(h.calls.length,5);h.controller.dispose();
});

test('storage and explicit restore use original event ACK and retain single flight and stale guards',async()=>{
 const h=fixture();const opening=h.controller.open();h.pending.shift()('s');await opening;
 for(const id of ['latest','../service-AbC123','service-AbC12\n'])assert.equal(await h.controller.restore(id),false);
 const query=h.controller.storage();assert.equal(await h.controller.restore('service-AbC123'),false);
 h.pending.shift()(frame({activeRequest:1}));await query;h.tick();
 const event={session:'s',request:1,revision:1,type:'storage',id:'service-AbC123'};
 h.pending.shift()(frame({queued:1,event}));await turn();
 assert.equal(await h.controller.restore(event.id),false);assert.equal(await h.controller.commit({...event}),false);
 const ack=h.controller.commit(event);h.pending.shift()(frame());await ack;
 const restoring=h.controller.restore(event.id);assert.deepEqual(h.calls.at(-1)[1].command,{type:'restore',id:event.id});
 h.pending.shift()(frame({activeRequest:2}));await restoring;h.controller.dispose();assert.equal(await h.controller.storage(),false);
});

test('restore UI requires network off and discloses restored context and cancellation boundary',()=>{
 const source=readFileSync(new URL('../desktop/frontend/request-controls.jsx',import.meta.url),'utf8');
 for(const value of ["network !== '关闭'",'data-storage-id','data-storage-restore','setHistory(null)','setMessages([])','恢复的上下文','不保证回滚'])assert.ok(source.includes(value));
 const check=readFileSync(new URL('../desktop/frontend/request-self-check.mjs',import.meta.url),'utf8');
 assert.ok(check.includes('retainedCheck'));assert.ok(check.includes("await readHistory('synthetic WebView request')"));
});

test('recovery controller uses only explicit IDs and existing single-flight/ACK guards',async()=>{
 const h=fixture();const opening=h.controller.open();h.pending.shift()('s');await opening;
 assert.equal(await h.controller.recover('../escape'),false);
 const recovery=h.controller.recover('service-AbC123');assert.deepEqual(h.calls.at(-1)[1].command,{type:'recover',id:'service-AbC123'});
 assert.equal(await h.controller.recover('service-AbC123'),false);h.pending.shift()(frame({activeRequest:1}));await recovery;
 assert.equal(await h.controller.storage(),false);h.controller.dispose();assert.equal(await h.controller.recover('service-AbC123'),false);
 const source=readFileSync(new URL('../desktop/frontend/request-controls.jsx',import.meta.url),'utf8');
 for(const text of ['data-storage-recover','resume === retained','回滚日志/WAL恢复副本','SHM仅在副本重建','不自动扫描或删除'])assert.ok(source.includes(text));
});

test('completion during queued cancel does not advertise transport readiness before cancel IPC drains',async()=>{
 const h=fixture();const open=h.controller.open();h.pending.shift()('s');await open;
 const text=h.controller.text('synthetic');h.pending.shift()(frame({activeRequest:1}));await text;
 h.tick();assert.equal(await h.controller.cancel(),true);
 h.pending.shift()(frame({completion:{request:1,outcome:'completed'}}));await turn();
 assert.deepEqual(h.calls.at(-1)[1].command,{type:'cancel',request:1});
 assert.equal(h.states.at(-1).transportPending,true);
 assert.equal(await h.controller.text('resend'),false);
 h.pending.shift()(frame({completion:{request:1,outcome:'completed'}}));await turn();
 assert.equal(h.states.at(-1).transportPending,false);
 const resend=h.controller.text('resend');assert.deepEqual(h.calls.at(-1)[1].command,{type:'text',text:'resend'});
 h.pending.shift()(frame({completion:{request:2,outcome:'completed'}}));assert.equal(await resend,true);h.controller.dispose();
});

test('transport readiness stays closed across reentrant ACK chains and returns only after last reply',async()=>{
 const calls=[],states=[],pending=[];let controller;
 controller=createRequestController((name,args)=>{calls.push([name,args]);return new Promise(resolve=>pending.push(resolve));},state=>{states.push(state);if(state.event)void controller.commit(state.event);},{schedule:()=>{},unschedule(){}});
 const open=controller.open();assert.equal(states.at(-1).transportPending,true);pending.shift()('s');await open;assert.equal(states.at(-1).transportPending,false);
 const text=controller.text('synthetic');assert.equal(states.at(-1).transportPending,true);
 const event={session:'s',request:1,revision:1,type:'state',name:'synthetic'};
 pending.shift()(frame({queued:1,event}));await text;
 assert.equal(states.at(-1).transportPending,true);assert.equal(calls.at(-1)[1].command.type,'ack');
 const start=states.length;pending.shift()(frame({completion:{request:1,outcome:'completed'}}));await turn();
 assert.deepEqual(states.slice(start).map(s=>s.transportPending),[true,false]);controller.dispose();
});
test('all idle-only business buttons include transport readiness but cancellation remains available during active IPC',()=>{
 const source=readFileSync(new URL('../desktop/frontend/request-controls.jsx',import.meta.url),'utf8');
 for(const name of ['storage-query','storage-restore','storage-recover','request-enable','request-disable','request-send','history-load','history-older']){
  const tag=source.match(new RegExp('data-'+name+'[^>]*'))?.[0];assert.ok(tag?.includes('state.transportPending'),name);
 }
 assert.match(source,/data-request-cancel disabled=\{!state.activeRequest\}/);
});

test('inventory keeps single-flight and exact DOM event ACK with no automatic selection',async()=>{
 const h=fixture();assert.equal(await h.controller.inventory(),false);const open=h.controller.open();h.pending.shift()('s');await open;
 const p=h.controller.inventory();assert.deepEqual(h.calls.at(-1)[1].command,{type:'inventory'});assert.equal(await h.controller.storage(),false);
 h.pending.shift()(frame({activeRequest:1}));await p;h.tick();const event={session:'s',request:1,revision:1,type:'inventory',authenticated:false,candidates:[]};h.pending.shift()(frame({queued:1,event}));await turn();
 assert.equal(await h.controller.inventory(),false);assert.equal(await h.controller.commit({...event}),false);const ack=h.controller.commit(event);h.pending.shift()(frame());await ack;h.controller.dispose();assert.equal(await h.controller.inventory(),false);
 const ui=readFileSync(new URL('../desktop/frontend/request-controls.jsx',import.meta.url),'utf8');for(const s of ['data-inventory-query','data-inventory-select','inventoryShown.current?.dataset.inventoryRevision === String(event.revision)','选择编号（不会自动恢复）','失败不是空清单'])assert.ok(ui.includes(s));
});

test('dictation coordinated stop waits actual cancel drain then explicit host stop completion',async()=>{
 const h=fixture();const open=h.controller.open();h.pending.shift()('s');await open;
 const text=h.controller.text('synthetic');h.pending.shift()(frame({activeRequest:1}));await text;
 let done=false;const stop=h.controller.stopDictationAndDrain();assert.equal(h.controller.stopDictationAndDrain(),stop);stop.then(()=>done=true);
 assert.equal(h.calls.at(-1)[1].command.type,'cancel');h.pending.shift()(frame({activeRequest:1}));await turn();assert.equal(done,false);
 assert.equal(await h.controller.prepareDictation('aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'),false);
 h.tick();h.pending.shift()(frame({completion:{request:1,outcome:'cancelled'}}));await turn();
 assert.equal(h.calls.at(-1)[1].command.type,'dictationstop');assert.equal(done,false);
 h.pending.shift()(frame({activeRequest:2}));await turn();h.tick();h.pending.shift()(frame({completion:{request:2,outcome:'completed'}}));await turn();
 assert.equal(await stop,true);h.controller.dispose();
});
test('dispose resolves coordinated drain as unconfirmed, not successfully stopped',async()=>{
 const h=fixture();const open=h.controller.open();h.pending.shift()('s');await open;
 const text=h.controller.text('synthetic');h.pending.shift()(frame({activeRequest:1}));await text;
 const stop=h.controller.stopDictationAndDrain();h.pending.shift()(frame({activeRequest:1}));await turn();h.controller.dispose();assert.equal(await stop,false);
});

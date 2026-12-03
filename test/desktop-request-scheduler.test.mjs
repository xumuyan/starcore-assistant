import test from 'node:test';
import assert from 'node:assert/strict';
import { scheduleRequest, unscheduleRequest } from '../desktop/frontend/request-scheduler.mjs';
import { createRequestController } from '../desktop/frontend/request-controller.mjs';
const turn=()=>new Promise(resolve=>setImmediate(resolve));
test('poll scheduling needs no timer tick and cancelled microtasks cannot run',async()=>{
  const seen=[];
  const first=scheduleRequest(()=>seen.push('cancelled'));unscheduleRequest(first);unscheduleRequest(first);unscheduleRequest(undefined);
  scheduleRequest(()=>seen.push('live'));
  assert.deepEqual(seen,[]);await Promise.resolve();assert.deepEqual(seen,['live']);
});
test('default scheduler advances real controller to one pending IPC without a renderer timer',async()=>{
  const calls=[],pending=[],states=[];
  const controller=createRequestController((name,args)=>{calls.push([name,args]);return new Promise(resolve=>pending.push(resolve));},state=>states.push(state));
  const opening=controller.open();pending.shift()('synthetic-session');await opening;
  const text=controller.text('synthetic');pending.shift()({session:'synthetic-session',phase:'ready',activeRequest:1,queued:0,event:null});await text;await turn();
  assert.equal(calls.length,3);assert.equal(calls.at(-1)[1].command.type,'poll');
  await turn();assert.equal(calls.length,3,'cannot start another poll while IPC pending');
  controller.dispose();const count=states.length;
  pending.shift()({session:'synthetic-session',phase:'ready',activeRequest:1,queued:0,event:null});await turn();
  assert.equal(calls.length,3);assert.equal(states.length,count);
});

test('renderer publication is one synchronous snapshot and ACK stays in DOM layout effect',async()=>{
  const {readFileSync}=await import('node:fs');
  const ui=readFileSync(new URL('../desktop/frontend/request-controls.jsx',import.meta.url),'utf8');
  assert.ok(ui.includes("import { flushSync } from 'react-dom'"));
  const begin=ui.indexOf('flushSync(() => {'),end=ui.indexOf('}); controller.current = current;');
  for(const setter of ['setState(next)','setHistory(next.event)','setNetwork(', 'setMessages('])assert.ok(ui.slice(begin,end).includes(setter));
  assert.ok(ui.indexOf('void controller.current?.commit(event)')>end);
  assert.ok(ui.includes('historyShown.current?.dataset.historyRevision === String(event.revision)'));
});

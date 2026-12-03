import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, realpathSync, rmSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequestSession } from '../desktop/sidecar/request-session.mjs';
import { dispatchRequest } from '../desktop/sidecar/request-wire.mjs';

async function fixture(t, makeAdapter) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'moss-request-')));
  const session = createRequestSession({ root, makeAdapter });
  t.after(async () => { await session.close(); rmSync(root, { recursive: true, force: true }); });
  assert.equal(readdirSync(root).length, 0);
  await session.start();
  let sequence = 0;
  const send = (type, extra = {}) => {
    const result = session.execute({ session: session.session, sequence: sequence + 1, type, ...extra });
    sequence++; return result;
  };
  return { root, session, send };
}
const turn = () => new Promise(resolve => setImmediate(resolve));
test('real encrypted service text has unique request identity, explicit delivery and exact one-shot ACK', async t => {
  const { root, session, send } = await fixture(t);
  const accepted = send('text', { text: 'synthetic request identity' });
  assert.equal(accepted.activeRequest, 1); assert.equal(accepted.event, null);
  assert.throws(() => send('text', { text: 'overlap' }), /draining/);
  await turn();
  const first = send('poll'); assert.equal(first.completion.outcome, 'completed');
  assert.equal(first.event.session, session.session); assert.equal(first.event.request, 1);
  assert.equal(first.event.content, 'synthetic request identity');
  assert.deepEqual(send('poll').event, first.event);
  assert.throws(() => send('ack', { request: 2, revision: first.event.revision }), /acknowledgement/);
  send('ack', { request: 1, revision: first.event.revision });
  assert.throws(() => send('ack', { request: 1, revision: first.event.revision }), /acknowledgement/);
  for (let i = 0; i < 32; i++) {
    const event = send('poll').event;
    if (!event) break;
    send('ack', { request: event.request, revision: event.revision });
  }
  assert.equal(send('text', { text: 'second synthetic request' }).activeRequest, 2);
  await turn(); await session.close();
  const dir = readdirSync(root)[0];
  assert.equal(readFileSync(join(root, dir, 'assistant/conversations.sqlite')).includes(Buffer.from('synthetic request identity')), false);
});
test('cross-session, replay, extra keys, premature ACK and invalid text cannot execute', async t => {
  const { session, send } = await fixture(t);
  for (const text of ['', ' ', 42, 'x'.repeat(8001)]) assert.throws(() => send('text', { text }));
  assert.throws(() => session.execute({ session: 'wrong', sequence: 1, type: 'poll' }), /identity/);
  assert.throws(() => send('poll', { path: '/private' }), /command/);
  send('text', { text: 'synthetic' }); await turn();
  assert.throws(() => send('ack', { request: 1, revision: 1 }), /acknowledgement/);
  assert.throws(() => session.execute({ session: session.session, sequence: 1, type: 'poll' }), /identity/);
});
test('cancel keeps real pending slot; stale events suppressed; close waits actual completion', async t => {
  let emit, release, closed = false, cancelled = 0;
  const { session, send } = await fixture(t, options => {
    emit = options.emit;
    return {
      start: async () => {},
      text: () => new Promise(resolve => { release = resolve; }),
      cancel: () => { cancelled++; },
      close: async () => { closed = true; },
    };
  });
  send('text', { text: 'controlled' }); await turn();
  emit({ type: 'message', role: 'assistant', content: 'before cancel' });
  const old = send('poll').event;
  assert.throws(() => send('cancel', { request: 2 }));
  assert.equal(send('cancel', { request: 1 }).activeRequest, 1); assert.equal(cancelled, 1);
  emit({ type: 'message', role: 'assistant', content: 'late' });
  assert.equal(send('poll').event, null);
  assert.throws(() => send('ack', { request: 1, revision: old.revision }));
  assert.throws(() => send('text', { text: 'must wait' }));
  let drained = false;
  const closing = session.close(); assert.equal(session.close(), closing);
  closing.then(() => { drained = true; }); await turn();
  assert.equal(closed, true); assert.equal(drained, false);
  assert.throws(() => send('poll'));
  release(); const result = await closing;
  assert.equal(result.phase, 'closed'); assert.equal(result.completion.outcome, 'cancelled');
});
test('cancel before work begins prevents service execution and cannot cancel future request', async t => {
  let calls = 0;
  const { send } = await fixture(t, () => ({ start: async () => {}, text: async () => { calls++; }, cancel() {}, close: async () => {} }));
  send('text', { text: 'queued' }); send('cancel', { request: 1 }); await turn();
  assert.equal(calls, 0); assert.equal(send('poll').completion.outcome, 'cancelled');
  send('text', { text: 'new' }); assert.throws(() => send('cancel', { request: 1 }));
  await turn(); assert.equal(calls, 1);
});
test('overflow fails closed instead of dropping silently or growing an event backlog', async t => {
  let emit, cancelled = 0;
  const { send } = await fixture(t, options => {
    emit = options.emit;
    return { start: async () => {}, text: async () => {
      for (let i = 0; i < 40; i++) emit({ type: 'state', name: 'thinking' });
    }, cancel: () => { cancelled++; }, close: async () => {} };
  });
  send('text', { text: 'overflow' }); await turn();
  assert.equal(cancelled, 1); assert.throws(() => send('poll'), /unavailable/);
});
test('only explicit event fields pass; malformed UTF-8 and blocked output fail closed', async t => {
  const { session, send } = await fixture(t, ({ emit }) => ({ start: async () => {}, text: async () => {
    emit({ type: 'configured', keys: 'synthetic-secret' });
    emit({ type: 'error', message: 'synthetic-secret' });
  }, cancel() {}, close: async () => {} }));
  send('text', { text: 'projection' }); await turn();
  const event = send('poll').event;
  assert.equal(event.code, 'service-error'); assert.equal(event.message, undefined);
  assert.throws(() => dispatchRequest(Buffer.from([0xff]), session, { write() { assert.fail(); } }));
  assert.throws(() => dispatchRequest(Buffer.alloc(65_537), session, { write() { assert.fail(); } }));
  const command = Buffer.from(JSON.stringify({ session: session.session, sequence: 3, type: 'poll' }));
  assert.throws(() => dispatchRequest(command, session, { write: () => false }), /backpressure/);
});

test('adapter close failure still waits pending operation and reports failure', async t => {
  let release;
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'moss-request-close-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const session = createRequestSession({ root, makeAdapter: () => ({ start: async () => {},
    text: () => new Promise(resolve => { release = resolve; }), cancel() {},
    close: async () => { throw new Error('synthetic close failure'); } }) });
  await session.start(); session.execute({ session: session.session, sequence: 1, type: 'text', text: 'pending' }); await turn();
  let settled = false;
  const closing = session.close(); const rejected = assert.rejects(closing, /close failed/).then(() => { settled = true; });
  await turn(); assert.equal(settled, false); release(); await rejected;
});

test('completion winning cancel race preserves actual outcome and retires only current presentation', async t => {
  const { send } = await fixture(t);
  send('text', { text: 'synthetic completion race' }); await turn();
  const first = send('poll'); assert.equal(first.completion.outcome, 'completed'); assert.ok(first.event);
  const cancelled = send('cancel', { request: 1 }); assert.equal(cancelled.completion.outcome, 'completed'); assert.equal(cancelled.queued, 0);
  assert.equal(send('cancel', { request: 1 }).completion.outcome, 'completed');
  send('text', { text: 'next request' });
  assert.throws(() => send('cancel', { request: 1 }), /invalid cancellation/);
});

test('history uses request identities and ACK/drain; failed reads do not produce an empty page', async t => {
  let emit,broken=false;
  const {send}=await fixture(t,options=>{emit=options.emit;return {start:async()=>{},readHistory:before=>{if(broken)throw Error('private error');emit({type:'history',before,next:null,messages:[{id:1,role:'user',content:'synthetic',truncated:false,secret:'omit'}],path:'omit'});},cancel(){},close:async()=>{}};});
  for(const before of [0,-1,'1',Number.MAX_SAFE_INTEGER+1])assert.throws(()=>send('history',{before}));
  send('history',{before:10});assert.throws(()=>send('history',{before:10}),/draining/);await turn();
  const event=send('poll').event;assert.equal(event.type,'history');assert.equal(event.before,10);assert.equal(event.request,1);
  assert.equal('secret' in event.messages[0],false);assert.equal('path' in event,false);
  assert.throws(()=>send('text',{text:'overlap'}),/unacknowledged/);
  send('ack',{request:event.request,revision:event.revision});broken=true;
  send('history',{before:10});await turn();const reply=send('poll');assert.equal(reply.completion.outcome,'failed');assert.equal(reply.event,null);
});

test('worst-case history escaping stays under single event and wire budgets', async t => {
  const {send}=await fixture(t,({emit})=>({start:async()=>{},readHistory:before=>emit({type:'history',before,next:1,messages:Array.from({length:4},(_,i)=>({id:i+1,role:'user',content:'\u0000'.repeat(1000),truncated:false}))}),cancel(){},close:async()=>{}}));
  send('history',{before:10});await turn();const reply=send('poll');assert.equal(reply.event.messages.length,4);assert.ok(Buffer.byteLength(JSON.stringify(reply.event))<32768);
});

test('explicit restoration switches only validated isolated history, remains offline and survives failed selection', { timeout: 3000 }, async t => {
  const { createServiceAdapter } = await import('../desktop/sidecar/service-adapter.mjs');
  let startup = Promise.resolve();
  const { root, send } = await fixture(t, options => {
    const adapter = createServiceAdapter(options);
    return { ...adapter, start() { const actual = adapter.start(); startup = actual.catch(() => {}); return actual; } };
  });
  const old = createServiceAdapter({ root, emit() {} }); await old.start();
  await old.text('synthetic retained context'); const id = old.retainedSession(); await old.close();
  async function drain() {
    await turn(); await startup; // Observe real worker completion, not a count of main-thread turns.
    for (let i = 0; i < 100; i++) {
      const reply = send('poll');
      if (reply.event) send('ack', { request: reply.event.request, revision: reply.event.revision });
      if (!reply.activeRequest && !reply.queued) return reply;
      await turn();
    }
    assert.fail('did not drain');
  }
  send('storage'); await turn(); const fresh = send('poll').event; assert.match(fresh.id, /^service-[A-Za-z0-9]{6}$/); assert.notEqual(fresh.id, id); await drain();
  assert.throws(() => send('restore', { id: '../escape' }));
  send('restore', { id }); assert.throws(() => send('text', { text: 'overlap' }), /draining/);
  await turn(); await startup;
  let restored;
  for (let i = 0; i < 100 && !restored; i++) { await turn(); restored = send('poll').event; }
  assert.equal(restored.id, id); await drain();
  send('history', { before: Number.MAX_SAFE_INTEGER }); await turn();
  assert.equal(send('poll').event.messages[0].content, 'synthetic retained context'); await drain();
  send('restore', { id: 'service-AbC123' }); assert.equal((await drain()).completion.outcome, 'failed');
  send('storage'); await turn(); assert.equal(send('poll').event.id, id); await drain();
  send('configure', { enabled: true, key: 'synthetic-no-request', model: 'model' }); await drain();
  send('restore', { id: fresh.id }); assert.equal((await drain()).completion.outcome, 'failed');
  send('configure', { enabled: false, key: '', model: 'model' }); await drain();
  send('restore', { id: fresh.id }); assert.equal((await drain()).completion.outcome, 'completed');
  send('history', { before: Number.MAX_SAFE_INTEGER }); await turn(); assert.deepEqual(send('poll').event.messages, []); await drain();
});

test('cancel and close retain restoration slot until candidate startup and cleanup actually finish', async t => {
  let release, candidateClosed = false, activeClosed = false;
  const { session, send } = await fixture(t, ({ resume }) => resume ? {
    start: () => new Promise(resolve => release = resolve),
    close: async () => { await new Promise(resolve => setImmediate(resolve)); candidateClosed = true; },
  } : {
    start: async () => {}, status: () => ({ network: false }), retainedSession: () => 'service-Fresh1',
    cancel() {}, close: async () => { activeClosed = true; },
  });
  const accepted = send('restore', { id: 'service-Old123' }); await turn();
  send('cancel', { request: accepted.activeRequest });
  assert.throws(() => send('storage'), /draining/);
  let closed = false; const closing = session.close().then(() => closed = true);
  await turn(); assert.equal(closed, false); assert.equal(candidateClosed, true); assert.equal(activeClosed, true);
  release(); await closing; assert.equal(closed, true);
});

test('cancel after restoration authority switch does not close the promoted adapter or pretend rollback',async t=>{
 let release, closes=0, initial;
 const {send}=await fixture(t,({resume,emit})=>{
  if(!resume){initial={start:async()=>{},status:()=>({network:false}),retainedSession:()=> 'service-Fresh1',cancel(){},close:()=>new Promise(resolve=>release=resolve)};return initial;}
  return {start:async()=>{},retainedSession:()=>resume,cancel(){},readHistory:()=>emit({type:'history',before:Number.MAX_SAFE_INTEGER,next:null,messages:[]}),close:async()=>{closes++;}};
 });
 const accepted=send('restore',{id:'service-Old123'});await turn();assert.equal(typeof release,'function');
 send('cancel',{request:accepted.activeRequest});await turn();assert.equal(closes,0);
 release();await turn();let reply=send('poll');assert.equal(reply.completion.outcome,'cancelled');assert.equal(reply.queued,0);
 send('storage');await turn();reply=send('poll');assert.equal(reply.event.id,'service-Old123');
 send('ack',{request:reply.event.request,revision:reply.event.revision});
 send('history',{before:Number.MAX_SAFE_INTEGER});await turn();assert.equal(send('poll').event.type,'history');
});

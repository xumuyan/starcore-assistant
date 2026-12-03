import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, realpathSync, readdirSync, readFileSync, rmSync, symlinkSync, chmodSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServiceAdapter } from '../desktop/sidecar/service-adapter.mjs';
import { AssistantService } from '../src/assistant-service.mjs';

function fixture(t, emit) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'moss-service-adapter-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const events = [];
  const adapter = createServiceAdapter({ root, emit: emit ?? (event => events.push(event)) });
  t.after(() => adapter.close());
  return { root, events, adapter };
}
test('construction is inert; explicit start uses real encrypted memory in a fresh session', async t => {
  const { root, events, adapter } = fixture(t);
  assert.deepEqual(readdirSync(root), []); assert.equal(adapter.status().phase, 'disabled');
  assert.throws(() => adapter.text('before start'));
  assert.equal((await adapter.start()).phase, 'ready');
  assert.deepEqual(events.find(e => e.type === 'targets').targets, []);
  const settings = events.find(e => e.type === 'configured').settings;
  assert.equal(settings.speak, false); assert.equal(settings.autoListen, false); assert.equal(settings.target, '');
  const text = '仅用于隔离验证的合成文字';
  await adapter.text(text); adapter.history();
  assert.ok(events.find(e => e.type === 'historyPage').messages.some(m => m.content === text));
  const session = readdirSync(root)[0]; assert.match(session, /^service-/);
  const db = join(root, session, 'assistant/conversations.sqlite');
  assert.equal(readFileSync(db).includes(Buffer.from(text)), false);
  assert.equal(events.some(e => ['speak', 'play', 'capture'].includes(e.type)), false);
  assert.equal((await adapter.close()).phase, 'closed');
  await assert.rejects(adapter.start()); assert.throws(() => adapter.history());
});
test('cancel invalidates queued work without freeing its drain slot; close is terminal', async t => {
  const { adapter, events } = fixture(t); await adapter.start();
  const pending = adapter.text('cancelled synthetic request'); adapter.cancel();
  assert.throws(() => adapter.text('overlap'), /draining/);
  await assert.rejects(pending, /cancelled/);
  assert.equal(events.some(e => e.content === 'cancelled synthetic request'), false);
  const second = adapter.text('closed synthetic request');
  const close = adapter.close(); assert.equal(adapter.close(), close);
  assert.equal(adapter.status().phase, 'draining');
  await assert.rejects(second); await close;
  assert.equal(adapter.status().phase, 'closed'); assert.throws(() => adapter.cancel());
});
test('close during event dispatch drains operation and suppresses remaining events', async t => {
  let adapter, closing; const events = [];
  ({ adapter } = fixture(t, event => {
    events.push(event);
    if (event.type === 'message' && event.role === 'user') closing = adapter.close();
  }));
  await adapter.start(); await adapter.text('synthetic reentrant shutdown'); await closing;
  assert.equal(adapter.status().phase, 'closed');
  assert.equal(events.filter(e => e.type === 'message').length, 1);
});
test('invalid root rejects without repairs and fresh sessions do not import existing files', async t => {
  const { root, adapter } = fixture(t);
  writeFileSync(join(root, 'history.json'), 'sentinel');
  chmodSync(root, 0o755); await assert.rejects(adapter.start());
  assert.equal(readFileSync(join(root, 'history.json'), 'utf8'), 'sentinel');
  chmodSync(root, 0o700);
  const link = join(root, 'alias'); symlinkSync(root, link);
  await assert.rejects(createServiceAdapter({ root: link, emit() {} }).start());
  const fresh = createServiceAdapter({ root, emit() { throw new Error('sink failed'); } });
  await fresh.start(); await fresh.text('synthetic text'); await fresh.close();
  assert.equal(readFileSync(join(root, 'history.json'), 'utf8'), 'sentinel');
});
test('service dependency injection avoids target discovery and request migration', async t => {
  const { root } = fixture(t);
  const database = join(root, 'explicit.sqlite'); let observed;
  const service = new AssistantService({ dir: root, emit() {}, migrateRequests: false,
    codexDatabase: database, getTargets: path => { observed = path; return []; }, getLatest: () => null });
  t.after(() => service.memory.close());
  await service.configure({ speak: false }, {}); assert.equal(observed, database);
  assert.equal(readdirSync(root).includes('remote-requests'), false);
});

test('cancellation during synchronous service events suppresses later presentation', async t => {
  let adapter; const events = [];
  ({ adapter } = fixture(t, event => {
    events.push(event);
    if (event.type === 'message' && event.role === 'user') adapter.cancel();
  }));
  await adapter.start(); await adapter.text('synthetic cancel on receipt');
  assert.equal(events.filter(e => e.type === 'message').length, 1);
  await adapter.close();
});
test('close during startup cannot resurrect ready state or reopen the service', async t => {
  let adapter, closing;
  ({ adapter } = fixture(t, event => { if (event.type === 'configured') closing = adapter.close(); }));
  await adapter.start(); await closing;
  assert.equal(adapter.status().phase, 'closed');
  await assert.rejects(adapter.start());
});
test('close waits for actual asynchronous completion, not just cancel acknowledgement', async t => {
  const { adapter } = fixture(t); await adapter.start();
  let release;
  t.mock.method(AssistantService.prototype, 'text', () => new Promise(resolve => { release = resolve; }));
  const pending = adapter.text('synthetic drain'); await Promise.resolve();
  const closing = adapter.close();
  await Promise.resolve(); assert.equal(adapter.status().phase, 'draining');
  assert.throws(() => adapter.text('new request'));
  release(); await pending; await closing;
  assert.equal(adapter.status().phase, 'closed');
});

test('session network opt-in uses existing service, fixed gateway and no credential persistence', async t => {
  const calls=[];let release;
  t.mock.method(globalThis,'fetch',async(url,options)=>{calls.push({url,options});return new Response(JSON.stringify({output_text:'synthetic online reply'}));});
  const {root,adapter,events}=fixture(t);await adapter.start();await adapter.text('synthetic offline');assert.equal(calls.length,0);
  await adapter.configureChat({enabled:true,key:'synthetic-key-only',model:'synthetic-model'});
  assert.equal(calls.length,0);assert.equal(adapter.status().network,true);
  assert.ok(events.some(e=>e.name==='network-enabled'));
  await adapter.text('synthetic online');assert.equal(calls.length,1);
  assert.equal(calls[0].url,'https://api.yunqiao.me/v1/responses');assert.equal(calls[0].options.headers.Authorization,'Bearer synthetic-key-only');assert.equal(calls[0].options.redirect,'error');
  assert.equal(JSON.parse(calls[0].options.body).model,'synthetic-model');assert.ok(events.some(e=>e.content==='synthetic online reply'));
  adapter.readHistory(Number.MAX_SAFE_INTEGER);assert.ok(events.at(-1).messages.some(row=>row.role==='assistant'&&row.content==='synthetic online reply'));
  assert.equal(JSON.stringify(events).includes('synthetic-key-only'),false);
  await adapter.configureChat({enabled:false,key:'',model:'synthetic-model'});await adapter.text('synthetic offline again');assert.equal(calls.length,1);
  t.mock.method(AssistantService.prototype,'text',()=>new Promise(resolve=>{release=resolve;}));const pending=adapter.text('controlled');await Promise.resolve();
  await assert.rejects(adapter.configureChat({enabled:true,key:'synthetic',model:'synthetic'}),/draining/);release();await pending;await adapter.close();
  function scan(path){for(const file of readdirSync(path,{withFileTypes:true})){const full=join(path,file.name);if(file.isDirectory())scan(full);else assert.equal(readFileSync(full).includes(Buffer.from('synthetic-key-only')),false);}}scan(root);
});

test('network cancellation aborts actual fetch signal and close waits response body drain', async t => {
  let signal,release;
  t.mock.method(globalThis,'fetch',async(url,options)=>{signal=options.signal;return {ok:true,body:new ReadableStream({start(controller){release=()=>controller.close();}})};});
  const {adapter,events}=fixture(t);await adapter.start();await adapter.configureChat({enabled:true,key:'synthetic',model:'synthetic'});
  const pending=adapter.text('synthetic pending network');await new Promise(resolve=>setImmediate(resolve));
  const closing=adapter.close();assert.equal(signal.aborted,true);let done=false;closing.then(()=>{done=true;});await new Promise(resolve=>setImmediate(resolve));assert.equal(done,false);
  release();await pending;await closing;assert.equal(done,true);assert.equal(events.some(e=>e.type==='message'&&e.role==='assistant'),false);
});

test('history reads real encrypted rows with descending page cursors, bounded preview and no data mutation', async t => {
  const {adapter,events}=fixture(t);await adapter.start();
  adapter.readHistory(Number.MAX_SAFE_INTEGER);assert.deepEqual(events.at(-1).messages,[]);
  t.mock.method(AssistantService.prototype,'text',function(text){this.memory.append('user',text);});
  for(let i=0;i<7;i++)await adapter.text(i===0?'😀'.repeat(1001):`synthetic row ${i}`);
  adapter.readHistory(Number.MAX_SAFE_INTEGER);let page=events.at(-1);
  assert.deepEqual(page.messages.map(r=>r.id),[4,5,6,7]);assert.equal(page.next,4);
  adapter.readHistory(page.next);page=events.at(-1);
  assert.deepEqual(page.messages.map(r=>r.id),[1,2,3]);assert.equal(page.next,null);
  assert.equal(Array.from(page.messages[0].content).length,1000);assert.equal(page.messages[0].truncated,true);
  adapter.history();assert.equal(Array.from(events.at(-1).messages[0].content).length,1001);
  for(const cursor of [0,-1,1.5,Number.MAX_SAFE_INTEGER+1,'1'])assert.throws(()=>adapter.readHistory(cursor));
  const pending=adapter.text('pending');assert.throws(()=>adapter.readHistory(10),/draining/);await pending;
});

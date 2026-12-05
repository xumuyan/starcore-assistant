import {observeProtocolLifecycle} from '../test-helpers/protocol-lifecycle.mjs';
import { createProtocolOutput } from '../test-helpers/protocol-output.mjs';
import { drainRequest } from '../test-helpers/drain-request.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, realpathSync, readdirSync, rmSync, chmodSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bundleSidecar } from '../desktop/build-sidecar.mjs';
const script = await bundleSidecar();
async function harness(t, { bytewise = false } = {}) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'moss-service-protocol-')));
  const child = spawn(process.execPath, ['--eval', script], { cwd: root, env: { HOME: root, TMPDIR: root }, stdio: ['pipe', 'pipe', 'pipe'] });
  const lifecycle=observeProtocolLifecycle(child);
  const exited = once(child, 'exit');
  const output = createProtocolOutput();
  let stderr = '';
  child.stdout.on('data', chunk => {
    if (bytewise) for (const byte of chunk) output.append(Buffer.from([byte]));
    else output.append(chunk);
  });
  child.stderr.on('data', chunk => { stderr += chunk; });
  child.stdin.on('error', () => {});
  const timer = setTimeout(() => child.kill('SIGKILL'), 5000);
  t.after(async () => { child.kill('SIGKILL'); await exited; clearTimeout(timer); lifecycle.dispose(); rmSync(root, { recursive: true, force: true }); });
  async function waitFor(line) {
    const end = Date.now() + 3000;
    while (!(typeof line === 'string' ? output.lines().includes(line.replace(/\n$/, '')) : output.lines().some(line))) {
      if (Date.now() >= end || child.exitCode !== null || child.signalCode) throw new Error(`protocol response missing: ${JSON.stringify(lifecycle.snapshot())}`);
      await new Promise(resolve => setTimeout(resolve, 5));
    }
  }
  await waitFor('MOSS_SIDECAR/1 READY\n');
  lifecycle.ready();
  return { child, root, exited, waitFor, output: () => output.text(), lines: () => output.lines(), stderr: () => stderr };
}
test('bundled real service is dormant until fixed command and acknowledges only closed empty facts', async t => {
  const h = await harness(t); assert.deepEqual(readdirSync(h.root), []);
  h.child.stdin.write('SERVICE_CHECK 1\n'); await h.waitFor('SERVICE_OK 1 CLOSED EMPTY OFF\n');
  assert.equal(readdirSync(h.root).length, 1);
  h.child.stdin.write('PING 2\n'); await h.waitFor('PONG 2\n');
  h.child.stdin.end(); const [code, signal] = await h.exited;
  assert.equal(code, 0); assert.equal(signal, null);
  assert.equal(h.output(), 'MOSS_SIDECAR/1 READY\nSERVICE_OK 1 CLOSED EMPTY OFF\nPONG 2\n');
});
test('EOF during fixed service work drains then exits rather than claiming completion', async t => {
  const h = await harness(t); h.child.stdin.end('SERVICE_CHECK 1\n');
  const [code, signal] = await h.exited; assert.equal(code, 0); assert.equal(signal, null);
  assert.equal(readdirSync(h.root).length, 1);
  assert.match(h.output(), /^MOSS_SIDECAR\/1 READY\n(?:SERVICE_OK 1 CLOSED EMPTY OFF\n)?$/);
});
test('bundled protocol fails closed on replay, overlap, payload and oversized input', async t => {
  for (const input of ['SERVICE_CHECK 0\n', 'SERVICE_CHECK 1\nSERVICE_CHECK 2\n', 'TEXT 1 private\n', 'x'.repeat(129), 'PING 1']) {
    const h = await harness(t); h.child.stdin.end(input);
    const [code, signal] = await h.exited; assert.equal(code, 2); assert.equal(signal, null);
    assert.doesNotMatch(h.output(), /private|service-|sqlite|configured/);
  }
});

test('private directory validation failure returns no success receipt and exits', async t => {
  const h = await harness(t); chmodSync(h.root, 0o755);
  h.child.stdin.write('SERVICE_CHECK 1\n');
  const [code, signal] = await h.exited; assert.equal(code, 2); assert.equal(signal, null);
  assert.equal(h.output(), 'MOSS_SIDECAR/1 READY\n'); assert.deepEqual(readdirSync(h.root), []);
});
test('fixed service bundle is deterministic and stays within eval budget', async () => {
  assert.equal(await bundleSidecar(), script);
  assert.ok(Buffer.byteLength(script) < 100_000);
});

async function openSession(h) {
  h.child.stdin.write('SESSION_OPEN 1\n');
  await h.waitFor(line => /^SESSION_READY 1 [a-f0-9-]{36}$/.test(line));
  const session = h.output().match(/SESSION_READY 1 ([a-f0-9-]{36})\n/)[1];
  let sequence = 0;
  return async (type, extra = {}) => {
    sequence++;
    h.child.stdin.write(JSON.stringify({ session, sequence, type, ...extra }) + '\n');
    await h.waitFor(line => line.startsWith('{') && JSON.parse(line).sequence === sequence);
    return h.lines().filter(line => line.startsWith('{')).map(line => JSON.parse(line)).find(frame => frame.sequence === sequence);
  };
}
test('real bundled session accepts text, polls exact events and ACKs before another request', async t => {
  const h = await harness(t), send = await openSession(h);
  assert.equal((await send('text', { text: 'synthetic session protocol' })).activeRequest, 1);
  let completed = false, messages = 0;
  for (let i = 0; i < 32; i++) {
    const result = await send('poll');
    if (result.event) {
      if (result.event.type === 'message') messages++;
      const repeat = await send('poll'); assert.deepEqual(repeat.event, result.event);
      await send('ack', { request: result.event.request, revision: result.event.revision });
    } else if (result.completion) { completed = true; break; }
  }
  assert.equal(completed, true); assert.equal(messages, 2);
  assert.equal((await send('text', { text: 'another synthetic request' })).activeRequest, 2);
  h.child.stdin.end(); const [code, signal] = await h.exited;
  assert.equal(code, 0); assert.equal(signal, null);
});
test('session rejects replay, foreign identity, bad UTF8, unsolicited ACK and oversized frame', async t => {
  for (const invalid of ['foreign', 'replay', 'utf8', 'ack', 'oversize']) {
    const h = await harness(t); const send = await openSession(h);
    const poll = await send('poll');
    const frame = { session: poll.session, sequence: 2, type: 'poll' };
    if (invalid === 'foreign') frame.session = '00000000-0000-0000-0000-000000000000';
    if (invalid === 'replay') frame.sequence = 1;
    if (invalid === 'ack') Object.assign(frame, { type: 'ack', request: 1, revision: 1 });
    h.child.stdin.write(invalid === 'utf8' ? Buffer.from([0xff, 10]) : invalid === 'oversize' ? 'x'.repeat(65_537) : JSON.stringify(frame) + '\n');
    const [code, signal] = await h.exited;
    assert.equal(code, 2); assert.equal(signal, null);
  }
});
test('session IDs change across processes and legacy commands cannot bypass upgraded identity', async t => {
  const first = await harness(t), second = await harness(t);
  const sendFirst = await openSession(first), sendSecond = await openSession(second);
  const a = await sendFirst('poll'), b = await sendSecond('poll'); assert.notEqual(a.session, b.session);
  first.child.stdin.write('PING 2\n'); const [code] = await first.exited; assert.equal(code, 2);
  second.child.stdin.end(); assert.equal((await second.exited)[0], 0);
});

test('real process late cancel preserves completion and permits next request without stale ACK', async t => {
  const h = await harness(t), send = await openSession(h);
  await send('text', { text: 'synthetic cancel race' });
  const completed = await send('poll'); assert.equal(completed.completion.outcome, 'completed'); assert.ok(completed.event);
  const cancelled = await send('cancel', { request: 1 }); assert.equal(cancelled.completion.outcome, 'completed'); assert.equal(cancelled.queued, 0);
  assert.equal((await send('text', { text: 'synthetic after cancel' })).activeRequest, 2);
  h.child.stdin.end(); assert.equal((await h.exited)[0], 0);
});

test('bundled configuration accepts explicit opt-in without network, secret echo or legacy bypass', async t => {
  const h=await harness(t),send=await openSession(h);
  assert.equal((await send('configure',{enabled:true,key:'synthetic-key-only',model:'synthetic'})).activeRequest,1);
  let enabled=false;
  for(let i=0;i<32;i++){const reply=await send('poll');if(!reply.event)break;if(reply.event.name==='network-enabled')enabled=true;await send('ack',{request:reply.event.request,revision:reply.event.revision});}
  assert.equal(enabled,true);assert.equal(h.output().includes('synthetic-key-only'),false);
  await send('configure',{enabled:false,key:'',model:'synthetic'});
  h.child.stdin.end();assert.equal((await h.exited)[0],0);
});

test('real bundled history reads encrypted service records and retires every page by exact ACK', async t => {
  const h=await harness(t),send=await openSession(h);
  async function drain(){const events=[];for(let i=0;i<32;i++){const reply=await send('poll');if(reply.event){events.push(reply.event);await send('ack',{request:reply.event.request,revision:reply.event.revision});}else if(reply.completion)return events;}assert.fail('did not drain');}
  await send('history',{before:Number.MAX_SAFE_INTEGER});assert.deepEqual((await drain())[0].messages,[]);
  await send('text',{text:'synthetic stored history'});await drain();
  await send('history',{before:Number.MAX_SAFE_INTEGER});const page=(await drain())[0];
  assert.equal(page.type,'history');assert.equal(page.messages[0].content,'synthetic stored history');assert.equal(page.messages.length,1); // Existing offline setup notice is deliberately not persisted.
  h.child.stdin.end();assert.equal((await h.exited)[0],0);
});

test('bundled child restores an explicit closed encrypted database via async poll and exact ACK',async t=>{
 const {createServiceAdapter}=await import('../desktop/sidecar/service-adapter.mjs');
 const h=await harness(t), old=createServiceAdapter({root:h.root,emit(){}});
 await old.start();await old.text('synthetic bundled restoration');const id=old.retainedSession();await old.close();
 const send=await openSession(h);const accepted=await send('restore',{id});
 const restored=await drainRequest(send,accepted);assert.equal(restored.length,1);assert.equal(restored[0].type,'storage');assert.equal(restored[0].id,id);
 await send('history',{before:Number.MAX_SAFE_INTEGER});const history=await send('poll');
 assert.equal(history.event.messages[0].content,'synthetic bundled restoration');
 await send('ack',{request:history.event.request,revision:history.event.revision});
 h.child.stdin.end();assert.deepEqual(await h.exited,[0,null]);
});

for (const mode of ['DELETE','WAL']) test(`bundled child recovers a real ${mode} crash without changing the source and closes cleanly`,async t=>{
 const {createServiceAdapter}=await import('../desktop/sidecar/service-adapter.mjs');
 const {spawnSync}=await import('node:child_process');const {readFileSync}=await import('node:fs');
 const h=await harness(t),old=createServiceAdapter({root:h.root,emit(){}});await old.start();await old.text('synthetic bundled crash');const id=old.retainedSession();await old.close();
 const dir=join(h.root,id,'assistant'),path=join(dir,'conversations.sqlite');
 const crashed=spawnSync(process.execPath,['--input-type=module','-e',`import{DatabaseSync}from'node:sqlite';const d=new DatabaseSync(process.argv[1]);d.exec('PRAGMA journal_mode=${mode};PRAGMA wal_autocheckpoint=0;');if('${mode}'==='WAL')d.exec("INSERT INTO metadata(key,value) VALUES('wal-proof','committed')");d.exec('PRAGMA cache_size=1;BEGIN IMMEDIATE');const s=d.prepare('INSERT INTO sealed_messages(id,data) VALUES(?,?)');for(let i=2;i<64;i++)s.run(i,Buffer.alloc(16384));process.kill(process.pid,'SIGKILL');`,path],{timeout:3000});
 assert.equal(crashed.error,undefined);assert.equal(crashed.signal,'SIGKILL');
 const snapshot=()=>Object.fromEntries(readdirSync(dir).sort().map(n=>[n,readFileSync(join(dir,n))]));const original=snapshot();assert.ok(original[mode==='WAL'?'conversations.sqlite-wal':'conversations.sqlite-journal']);
 const send=await openSession(h);const accepted=await send('recover',{id});
 const events=await drainRequest(send,accepted);assert.equal(events.length,1);assert.equal(events[0].type,'storage');const recovered=events[0].id;
 assert.match(recovered,/^service-[A-Za-z0-9]{6}$/);assert.notEqual(recovered,id);
 await send('history',{before:Number.MAX_SAFE_INTEGER});const r=await send('poll');assert.equal(r.event.messages[0].content,'synthetic bundled crash');assert.equal(r.event.messages.length,1);
 await send('ack',{request:r.event.request,revision:r.event.revision});h.child.stdin.end();assert.deepEqual(await h.exited,[0,null]);assert.deepEqual(snapshot(),original);
});

test('real bundled inventory is explicit metadata-only and keeps wire identity and ACK',async t=>{
 const h=await harness(t),send=await openSession(h);const before=readdirSync(h.root).sort();await send('inventory');let reply;
 const deadline=Date.now()+3000;
 do {reply=await send('poll');if(!reply.activeRequest)break;if(Date.now()>=deadline)assert.fail('inventory deadline');await new Promise(r=>setTimeout(r,5));}while(true);
 assert.equal(reply.completion.outcome,'completed');assert.equal(reply.event.type,'inventory');assert.equal(reply.event.authenticated,false);assert.deepEqual(reply.event.candidates.map(x=>x.id),before);for(const row of reply.event.candidates){assert.equal(row.authenticated,false);assert.equal(row.layout,'database');}
 assert.deepEqual((await send('poll')).event,reply.event);await send('ack',{request:reply.event.request,revision:reply.event.revision});assert.equal((await send('poll')).queued,0);assert.deepEqual(readdirSync(h.root).sort(),before);h.child.stdin.end();const [code,signal]=await h.exited;assert.equal(code,0);assert.equal(signal,null);
});

test('bundled inventory rejects delimiter aliases and inherited names without losing other candidates',async t=>{
 const h=await harness(t),send=await openSession(h);
 for(const [id,name] of [['service-Alias1','conversations.sqlite,master.key'],['service-Proto1','constructor']]){
  const dir=join(h.root,id,'assistant');mkdirSync(dir,{recursive:true,mode:0o700});writeFileSync(join(dir,name),'synthetic',{mode:0o600});
 }
 const events=await drainRequest(send,await send('inventory'));assert.equal(events.length,1);assert.equal(events[0].type,'inventory');
 for(const id of ['service-Alias1','service-Proto1'])assert.deepEqual(events[0].candidates.find(row=>row.id===id),{id,layout:'unsupported',authenticated:false});
 assert.equal(events[0].candidates.filter(row=>row.layout==='database').length,1);
 assert.equal(readFileSync(join(h.root,'service-Alias1','assistant','conversations.sqlite,master.key'),'utf8'),'synthetic');
 h.child.stdin.end();assert.deepEqual(await h.exited,[0,null]);
});

test('real bundled Unicode history survives bytewise stdout observation with unchanged ACK and exit',async t=>{
 const h=await harness(t,{bytewise:true}),send=await openSession(h);
 await drainRequest(send,await send('text',{text:'合成🙂字幕'}));
 const events=await drainRequest(send,await send('history',{before:Number.MAX_SAFE_INTEGER}));
 assert.equal(events.length,1);assert.equal(events[0].type,'history');
 assert.equal(events[0].messages.length,1);assert.equal(events[0].messages[0].content,'合成🙂字幕');
 assert.equal((await send('poll')).queued,0);
 h.child.stdin.end();assert.deepEqual(await h.exited,[0,null]);
});

test('bundled default service refuses audio preparation and upload without acquiring microphone capability',async t=>{
 const h=await harness(t);const send=await openSession(h);
 const accepted=await send('configureaudio',{enabled:true,modelPath:'/synthetic/missing.gguf'});
 assert.ok(accepted.activeRequest);let result;
 const deadline=Date.now()+3000;
 do {result=await send('poll');assert.ok(Date.now()<deadline);} while(result.activeRequest);
 assert.equal(result.completion.outcome,'failed');assert.equal(result.event,null);
 h.child.stdin.end();const [code,signal]=await h.exited;assert.equal(code,0);assert.equal(signal,null);
 assert.doesNotMatch(h.output(),/missing\.gguf|capture|audio-enabled/);
});

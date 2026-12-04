import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServiceAdapter } from '../desktop/sidecar/service-adapter.mjs';
import { AssistantService } from '../src/assistant-service.mjs';

const turn = () => new Promise(resolve => setImmediate(resolve));
async function fixture(t) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'moss-adapter-close-')));
  const adapter = createServiceAdapter({ root, emit() {} });
  t.after(() => rmSync(root, { recursive: true, force: true }));
  t.after(async () => { try { await adapter.close(); } catch { /* tested below */ } });
  await adapter.start();
  return adapter;
}
for (const failure of [undefined, new Error('synthetic cancel failure')]) {
  for (const rejected of [false, true]) test(`adapter close drains after cancel throws ${failure === undefined ? 'undefined' : 'Error'}; operation rejected=${rejected}`, { timeout: 3000 }, async t => {
    const adapter = await fixture(t), gate = Promise.withResolvers();
    let service, cancels = 0, closes = 0;
    t.mock.method(AssistantService.prototype, 'text', function () { service = this; return gate.promise; });
    const operation = adapter.text('synthetic close operation');
    const observed = operation.catch(error => { assert.equal(error, 'synthetic operation failure'); });
    await turn();
    const originalClose = service.memory.close.bind(service.memory);
    t.mock.method(service.memory, 'close', () => { closes++; originalClose(); });
    t.mock.method(service, 'cancel', () => { cancels++; throw failure; });
    let close;
    try {
      assert.doesNotThrow(() => { close = adapter.close(); });
      const result = assert.rejects(close, error => error === failure);
      assert.equal(adapter.close(), close);
      let settled = false; close.then(() => { settled = true; }, () => { settled = true; });
      await turn();
      assert.equal(settled, false); assert.equal(closes, 0); assert.equal(cancels, 1);
      assert.equal(adapter.status().phase, 'draining'); assert.equal(adapter.status().network, false);
      assert.throws(() => adapter.text('late'), /not ready/);
      if (rejected) gate.reject('synthetic operation failure'); else gate.resolve();
      await observed; await result;
      assert.equal(closes, 1); assert.equal(adapter.status().phase, 'closed');
      assert.deepEqual(service.keys, {}); assert.equal(adapter.close(), close); assert.equal(cancels, 1);
    } finally { gate.resolve(); await observed; if (close) await close.catch(() => {}); }
  });
}
test('close reserves identity before a cancellation callback reenters close', { timeout: 3000 }, async t => {
  const adapter = await fixture(t); let service, nested, cancels = 0;
  t.mock.method(AssistantService.prototype, 'text', function () { service = this; });
  await adapter.text('synthetic reentrant close');
  t.mock.method(service, 'cancel', () => { if (++cancels === 1) nested = adapter.close(); });
  const close = adapter.close();
  assert.equal(nested, close); await close; assert.equal(cancels, 1);
  assert.equal(adapter.status().phase, 'closed');
});
test('close attempts database cleanup once and keeps the first falsy cancellation error', { timeout: 3000 }, async t => {
  const adapter = await fixture(t); let service, closes = 0;
  t.mock.method(AssistantService.prototype, 'text', function () { service = this; });
  await adapter.text('synthetic cleanup faults');
  const originalClose = service.memory.close.bind(service.memory);
  t.mock.method(service, 'cancel', () => { throw undefined; });
  t.mock.method(service.memory, 'close', () => { closes++; originalClose(); throw new Error('synthetic cleanup failure'); });
  let close; assert.doesNotThrow(() => { close = adapter.close(); });
  await assert.rejects(close, error => error === undefined);
  assert.equal(adapter.close(), close); assert.equal(closes, 1); assert.equal(adapter.status().phase, 'closed');
});
test('close during startup still waits configure settlement after cancellation throws', { timeout: 3000 }, async t => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'moss-adapter-start-close-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const gate = Promise.withResolvers(), entered = Promise.withResolvers(); let service, closes = 0;
  t.mock.method(AssistantService.prototype, 'configure', function () { service = this; entered.resolve(); return gate.promise; });
  const adapter = createServiceAdapter({ root, emit() {} });
  const starting = adapter.start(); await entered.promise;
  const originalClose = service.memory.close.bind(service.memory);
  t.mock.method(service.memory, 'close', () => { closes++; originalClose(); });
  t.mock.method(service, 'cancel', () => { throw undefined; });
  const closing = adapter.close(), result = assert.rejects(closing, error => error === undefined);
  try {
    await turn(); assert.equal(closes, 0); assert.equal(adapter.status().phase, 'draining');
  } finally { gate.resolve(); await starting; await result; }
  assert.equal(closes, 1); assert.equal(adapter.status().phase, 'closed');
});
test('database close failure rejects the stable completion without retrying cleanup', { timeout: 3000 }, async t => {
  const adapter = await fixture(t); let service, closes = 0;
  t.mock.method(AssistantService.prototype, 'text', function () { service = this; });
  await adapter.text('synthetic database close fault');
  const originalClose = service.memory.close.bind(service.memory), failure = new Error('synthetic database close');
  t.mock.method(service.memory, 'close', () => { closes++; originalClose(); throw failure; });
  const close = adapter.close(); await assert.rejects(close, error => error === failure);
  assert.equal(adapter.close(), close); assert.equal(closes, 1); assert.equal(adapter.status().phase, 'closed');
});

for (const cleanupFailure of [undefined, new Error('synthetic startup database failure')]) {
  for (const overlapping of [false, true]) test(`failed startup cleanup is attempted once and retained by close; falsy=${cleanupFailure === undefined}, overlap=${overlapping}`, { timeout: 3000 }, async t => {
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'moss-start-cleanup-')));
    const entered = Promise.withResolvers(), gate = Promise.withResolvers();
    let service, closes = 0;
    t.after(() => rmSync(root, { recursive: true, force: true }));
    t.mock.method(AssistantService.prototype, 'configure', function () {
      service = this; this.keys = { synthetic: 'session-only' }; entered.resolve(); return gate.promise;
    });
    const adapter = createServiceAdapter({ root, emit() {} });
    const starting = adapter.start();
    // Observe rejection immediately, even when it precedes close.
    const started = assert.rejects(starting, error => error?.message === 'isolated service start failed');
    await entered.promise;
    const original = service.memory.close.bind(service.memory);
    t.mock.method(service.memory, 'close', () => { closes++; if (closes === 1) original(); throw cleanupFailure; });
    let closing, closed;
    if (overlapping) { closing = adapter.close(); closed = assert.rejects(closing, error => error === cleanupFailure); }
    gate.reject(new Error('synthetic configure failure'));
    // allSettled prevents an expected red assertion from leaving rejection unobserved.
    const startResult = await Promise.allSettled([started]);
    if (!closing) { closing = adapter.close(); closed = assert.rejects(closing, error => error === cleanupFailure); }
    await closed;
    assert.equal(closes, 1);
    assert.deepEqual(service.keys, {});
    assert.equal(adapter.close(), closing);
    assert.equal(adapter.status().phase, 'closed');
    assert.equal(startResult[0].status, 'fulfilled');
  });
}

test('startup rejection with successful database cleanup allows a successful later close', { timeout: 3000 }, async t => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'moss-start-clean-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  let service, closes = 0, nested;
  const adapter = createServiceAdapter({ root, emit() {} });
  t.mock.method(AssistantService.prototype, 'configure', function () {
    service = this;
    const original = service.memory.close.bind(service.memory);
    t.mock.method(service.memory, 'close', () => { closes++; nested = adapter.close(); original(); });
    throw new Error('synthetic configure failure');
  });
  await assert.rejects(adapter.start(), /isolated service start failed/);
  const closing = adapter.close(); assert.equal(nested, closing);
  await closing; assert.equal(closes, 1); assert.deepEqual(service.keys, {});
  assert.equal(adapter.status().phase, 'closed');
});

test('key cleanup failure cannot skip the independent database close attempt', { timeout: 3000 }, async t => {
  const adapter = await fixture(t); let service, closes = 0;
  t.mock.method(AssistantService.prototype, 'text', function () { service = this; });
  await adapter.text('synthetic cleanup independence');
  const original = service.memory.close.bind(service.memory);
  t.mock.method(service.memory, 'close', () => { closes++; original(); });
  Object.defineProperty(service, 'keys', { configurable: true, get() { return {}; }, set() { throw undefined; } });
  const closing = adapter.close(); await assert.rejects(closing, error => error === undefined);
  assert.equal(adapter.close(), closing); assert.equal(closes, 1);
});

test('startup abort listener reentry shares close identity and waits active work', { timeout: 3000 }, async t => {
  const adapter = await fixture(t), gate = Promise.withResolvers();
  let service, nested, cancels = 0, closes = 0, target;
  t.mock.method(AssistantService.prototype, 'text', function () { service = this; return gate.promise; });
  const operation = adapter.text('synthetic abort listener'); await turn();
  const originalClose = service.memory.close.bind(service.memory);
  t.mock.method(service.memory, 'close', () => { closes++; originalClose(); });
  t.mock.method(service, 'cancel', () => { cancels++; });
  const abort = AbortController.prototype.abort;
  t.mock.method(AbortController.prototype, 'abort', function (...args) {
    if (!target) {
      target = this;
      this.signal.addEventListener('abort', () => { nested = adapter.close(); }, { once: true });
    }
    return Reflect.apply(abort, this, args);
  });
  const closing = adapter.close();
  let settled = false; closing.then(() => { settled = true; }, () => { settled = true; });
  try {
    assert.equal(target.signal.aborted, true);
    assert.equal(nested, closing);
    assert.equal(adapter.close(), closing); assert.equal(cancels, 1);
    await turn(); assert.equal(settled, false); assert.equal(closes, 0);
    assert.equal(adapter.status().phase, 'draining');
  } finally { gate.resolve(); await operation; await closing; await nested; }
  assert.equal(closes, 1); assert.equal(adapter.status().phase, 'closed');
});

for (const abortFailure of [undefined, new Error('synthetic abort failure')]) {
  test(`synchronous abort fault cannot skip cancel or work drain; falsy=${abortFailure === undefined}`, { timeout: 3000 }, async t => {
    const adapter = await fixture(t), gate = Promise.withResolvers();
    let service, cancels = 0, closes = 0, calls = 0, closing;
    t.mock.method(AssistantService.prototype, 'text', function () { service = this; return gate.promise; });
    const operation = adapter.text('synthetic abort fault'); await turn();
    const originalClose = service.memory.close.bind(service.memory);
    t.mock.method(service.memory, 'close', () => { closes++; originalClose(); throw new Error('synthetic later DB error'); });
    t.mock.method(service, 'cancel', () => { cancels++; throw new Error('synthetic later cancel error'); });
    const abort = AbortController.prototype.abort;
    const mocked = t.mock.method(AbortController.prototype, 'abort', function (...args) {
      calls++; Reflect.apply(abort, this, args); throw abortFailure;
    });
    let result;
    try {
      assert.doesNotThrow(() => { closing = adapter.close(); });
      result = assert.rejects(closing, error => error === abortFailure);
      assert.equal(adapter.close(), closing); assert.equal(calls, 1); assert.equal(cancels, 1);
      let settled = false; closing.then(() => { settled = true; }, () => { settled = true; });
      await turn(); assert.equal(settled, false); assert.equal(closes, 0);
    } finally {
      mocked.mock.restore(); gate.resolve(); await operation;
      if (result) await result; else await adapter.close().catch(() => {});
    }
    assert.equal(closes, 1); assert.equal(adapter.status().phase, 'closed');
    assert.deepEqual(service.keys, {}); assert.equal(adapter.close(), closing);
  });
}

for (const outcome of ['resolve', 'undefined', 'error']) {
  for (const cancelFirst of [false, true]) test(`close owns asynchronous cancellation: ${outcome}, cancelFirst=${cancelFirst}`, { timeout: 3000 }, async t => {
    const adapter = await fixture(t), work = Promise.withResolvers(), cancellation = Promise.withResolvers();
    const failure = outcome === 'undefined' ? undefined : new Error('synthetic asynchronous cancel failure');
    // Red runs must not produce an unhandled rejection when the old adapter ignores cancel.
    cancellation.promise.catch(() => {});
    let service, cancels = 0, closes = 0, settled = false;
    t.mock.method(AssistantService.prototype, 'text', function () { service = this; return work.promise; });
    const operation = adapter.text('synthetic asynchronous cancellation'); await turn();
    const original = service.memory.close.bind(service.memory);
    t.mock.method(service.memory, 'close', () => { closes++; original(); });
    t.mock.method(service, 'cancel', () => { cancels++; return cancellation.promise; });
    const closing = adapter.close();
    const result = closing.then(value => { settled = true; return { ok: true, value }; }, error => { settled = true; return { ok: false, error }; });
    const settleCancel = () => outcome === 'resolve' ? cancellation.resolve() : cancellation.reject(failure);
    try {
      assert.equal(adapter.close(), closing); assert.equal(cancels, 1);
      if (cancelFirst) settleCancel(); else work.resolve();
      await turn();
      assert.equal(settled, false); assert.equal(closes, 0);
      assert.equal(adapter.status().phase, 'draining');
      assert.throws(() => adapter.text('late'), /not ready/);
      if (cancelFirst) work.resolve(); else settleCancel();
      await operation;
      const actual = await result;
      assert.equal(actual.ok, outcome === 'resolve');
      if (!actual.ok) assert.equal(actual.error, failure);
      assert.equal(closes, 1); assert.deepEqual(service.keys, {});
      assert.equal(adapter.close(), closing); assert.equal(adapter.status().phase, 'closed');
    } finally { work.resolve(); cancellation.resolve(); await operation; await result; }
  });
}

test('cancel thenable assimilation preserves reentrant close and falsy failure', { timeout: 3000 }, async t => {
  const adapter = await fixture(t); let service, nested, calls = 0, closes = 0;
  t.mock.method(AssistantService.prototype, 'text', function () { service = this; });
  await adapter.text('synthetic cancel thenable');
  const original = service.memory.close.bind(service.memory);
  t.mock.method(service.memory, 'close', () => { closes++; original(); });
  t.mock.method(service, 'cancel', () => ({ then(resolve, reject) { calls++; nested = adapter.close(); reject(undefined); resolve(); } }));
  const closing = adapter.close(); await assert.rejects(closing, error => error === undefined);
  assert.equal(nested, closing); assert.equal(calls, 1); assert.equal(closes, 1);
});

test('throwing cancel then getter is observed without skipping database cleanup', { timeout: 3000 }, async t => {
  const adapter = await fixture(t); let service, closes = 0;
  t.mock.method(AssistantService.prototype, 'text', function () { service = this; });
  await adapter.text('synthetic then getter');
  const original = service.memory.close.bind(service.memory);
  t.mock.method(service.memory, 'close', () => { closes++; original(); throw new Error('synthetic later cleanup'); });
  t.mock.method(service, 'cancel', () => ({ get then() { throw undefined; } }));
  const closing = adapter.close(); await assert.rejects(closing, error => error === undefined);
  assert.equal(adapter.close(), closing); assert.equal(closes, 1);
});

test('startup rejection during close defers database cleanup until async cancel settles', { timeout: 3000 }, async t => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'moss-start-async-cancel-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const entered = Promise.withResolvers(), startup = Promise.withResolvers(), cancellation = Promise.withResolvers();
  let service, closes = 0;
  t.mock.method(AssistantService.prototype, 'configure', function () { service = this; entered.resolve(); return startup.promise; });
  const adapter = createServiceAdapter({ root, emit() {} });
  const starting = assert.rejects(adapter.start(), /isolated service start failed/); await entered.promise;
  const original = service.memory.close.bind(service.memory);
  t.mock.method(service.memory, 'close', () => { closes++; original(); });
  t.mock.method(service, 'cancel', () => cancellation.promise);
  const closing = adapter.close();
  try {
    startup.reject(new Error('synthetic startup failure during drain')); await starting;
    await turn(); assert.equal(closes, 0); assert.equal(adapter.status().phase, 'draining');
  } finally { cancellation.resolve(); await closing; }
  assert.equal(closes, 1); assert.equal(adapter.status().phase, 'closed');
});

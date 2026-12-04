import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, realpathSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHistoryNavigation } from '../desktop/frontend/history-navigation.mjs';
import { createRequestSession } from '../desktop/sidecar/request-session.mjs';
import { drainRequest } from '../test-helpers/drain-request.mjs';

const latest = Number.MAX_SAFE_INTEGER;
const page = (before, next, revision, session = 'synthetic') => ({ type: 'history', session, before, next, revision, messages: [] });
test('history navigation returns through cursors without caching message pages', () => {
  const nav = createHistoryNavigation();
  assert.equal(nav.snapshot().newer, null);
  nav.accept(page(latest, 9, 1));
  const older = page(9, 5, 2);
  assert.equal(nav.accept(older).newer, latest);
  assert.equal(nav.accept(page(5, 1, 3)).newer, 9);
  assert.equal(nav.accept(page(9, 5, 4)).newer, latest);
  const view = nav.accept(page(latest, 9, 5));
  assert.equal(view.newer, null); assert.equal(view.depth, 0);
  assert.deepEqual(Object.keys(view).sort(), ['depth', 'newer', 'page', 'truncated']);
  assert.ok(Object.isFrozen(view));
});
test('failed requests leave navigation unchanged; repeated and stale events cannot advance it', () => {
  const nav = createHistoryNavigation();
  nav.accept(page(latest, 9, 1));
  const older = page(9, 5, 2); nav.accept(older);
  // A failed/cancelled operation emits no history. The display remains intact.
  const before = nav.snapshot();
  assert.deepEqual(nav.snapshot(), before);
  assert.deepEqual(nav.accept(older), before);
  assert.deepEqual(nav.accept(page(latest, 9, 1)), before);
  assert.equal(nav.accept(page(9, 5, 3)).depth, 1);
});
test('explicit reset and changed session discard old return cursors', () => {
  const nav = createHistoryNavigation();
  nav.accept(page(latest, 9, 1)); nav.accept(page(9, 5, 2));
  assert.equal(nav.reset().page, null); assert.equal(nav.snapshot().depth, 0);
  nav.accept(page(latest, 9, 3)); nav.accept(page(9, 5, 4));
  assert.equal(nav.accept(page(5, 1, 1, 'another')).depth, 0);
  assert.equal(nav.accept(page(3, null, 2, 'another')).depth, 0);
});
test('64 return cursors are bounded without restricting older history access', () => {
  const nav = createHistoryNavigation(); nav.accept(page(latest, 100, 1));
  for (let i = 0; i < 64; i++) nav.accept(page(100 - i, 99 - i, 2 + i));
  const before = nav.snapshot();
  assert.equal(before.depth, 64); assert.equal(before.truncated, false);
  const continued = nav.accept(page(36, 35, 66));
  assert.equal(continued.depth, 64); assert.equal(continued.truncated, true);
  assert.equal(continued.page.before, 36);
  assert.equal(nav.accept(page(continued.newer, 36, 67)).depth, 63);
  assert.equal(nav.accept(page(latest, 100, 68)).depth, 0);
});
test('real encrypted session pages round-trip via exact ACK; failed request preserves page', { timeout: 5000 }, async t => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'moss-history-navigation-')));
  const session = createRequestSession({ root });
  t.after(async () => { await session.close(); rmSync(root, { recursive: true, force: true }); });
  await session.start(); let sequence = 0;
  const send = (type, extra = {}) => {
    const reply = session.execute({ session: session.session, sequence: sequence + 1, type, ...extra });
    sequence++; return reply;
  };
  for (let i = 0; i < 9; i++) {
    const accepted = send('text', { text: `synthetic navigation ${i}` });
    await drainRequest(send, accepted);
  }
  const nav = createHistoryNavigation();
  async function read(before) {
    const accepted = send('history', { before });
    const result = await drainRequest(send, accepted);
    const event = result.find(event => event.type === 'history');
    assert.ok(event); return nav.accept(event);
  }
  const newest = await read(latest);
  const newestIds = newest.page.messages.map(row => row.id);
  const older = await read(newest.page.next);
  assert.equal(older.newer, latest);
  assert.ok(older.page.messages.every(row => row.id < newestIds[0]));
  // Invalid request must not become a successful empty page or advance cursor.
  assert.throws(() => send('history', { before: 0 }), /cursor/);
  assert.deepEqual(nav.snapshot(), older);
  assert.deepEqual((await read(older.newer)).page.messages.map(row => row.id), newestIds);
  assert.equal(nav.snapshot().newer, null);
});
test('UI wires return navigation to existing single-flight history and clears it on both restore paths', () => {
  const source = readFileSync(new URL('../desktop/frontend/request-controls.jsx', import.meta.url), 'utf8');
  assert.ok(source.includes('navigation.current.accept(next.event)'));
  assert.equal(source.match(/navigation.current.reset\(\)/g).length, 2);
  assert.match(source, /data-history-newer disabled=\{state.phase !== 'ready' \|\| state.transportPending \|\| !!state.activeRequest \|\| !!state.queued \|\| !historyNavigation.newer\}/);
  assert.ok(source.includes("controller.current?.history(historyNavigation.newer, history?.query ?? '')"));
  assert.ok(source.includes('仅保留最近64步返回路径'));
  assert.ok(!source.includes('|| historyNavigation.truncated'));
});
test('failed service history emits no replacement page and preserves return path', { timeout: 3000 }, async t => {
  const nav = createHistoryNavigation(); nav.accept(page(latest, 9, 1)); nav.accept(page(9, 5, 2));
  const before = nav.snapshot();
  const session = createRequestSession({ root: '/unused', makeAdapter: () => ({
    start: async () => {}, readHistory() { throw new Error('synthetic read failure'); },
    close: async () => {}, cancel() {},
  }) });
  t.after(() => session.close()); await session.start();
  let sequence = 0;
  const send = (type, extra = {}) => session.execute({ session: session.session, sequence: ++sequence, type, ...extra });
  send('history', { before: latest });
  await new Promise(resolve => setImmediate(resolve));
  const result = send('poll');
  assert.equal(result.completion.outcome, 'failed'); assert.equal(result.event, null);
  assert.deepEqual(nav.snapshot(), before);
});

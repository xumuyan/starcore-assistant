import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { steps, verifySidecarWebview } from '../desktop/check-sidecar-webview.mjs';
import { waitForControlCommit } from '../desktop/frontend/committed-control.mjs';
import { runSidecarSelfCheck } from '../desktop/frontend/sidecar-self-check.mjs';
const wait = (...args) => waitForControlCommit(...args, { Observer: class { observe() {} disconnect() {} }, schedule: callback => setTimeout(callback, 0), cancel: clearTimeout });
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
function dom({ stuck = false, wrong = false, disabled = false } = {}) {
  const calls = [];
  const status = { dataset: { revision: '0', phase: 'disabled', outcome: '' }, textContent: 'synthetic status' };
  const commands = { sidecar_start: 'ready', sidecar_service_check: 'service-checked', sidecar_ping: 'ready', sidecar_stop: 'stopped' };
  const buttons = Object.fromEntries(Object.entries(commands).map(([name, phase]) => [name, { disabled, click() {
    calls.push(name);
    if (!stuck) status.dataset = { revision: String(Number(status.dataset.revision) + 1), phase: wrong ? 'error' : phase, outcome: name === 'sidecar_stop' ? 'graceful' : '' };
  } }]));
  return { calls, document: { querySelector(selector) { return selector === '[data-sidecar-status]' ? status : buttons[selector.match(/"(.*?)"/)?.[1]]; } } };
}
test('WebView rehearsal clicks actual control selectors twice and requires committed results', async () => {
  const h = dom(); const finish = [];
  await runSidecarSelfCheck(h.document, async (...args) => finish.push(args), wait, false, async () => {});
  assert.deepEqual(h.calls, ['sidecar_start', 'sidecar_service_check', 'sidecar_ping', 'sidecar_stop', 'sidecar_start', 'sidecar_service_check', 'sidecar_ping', 'sidecar_stop']);
  assert.deepEqual(finish, [['sidecar_check_finish', { passed: true }]]);
});
test('missing disabled stale or failed controls cannot acknowledge success', async () => {
  for (const options of [{ stuck: true }, { wrong: true }, { disabled: true }]) {
    let finished = false;
    await assert.rejects(runSidecarSelfCheck(dom(options).document, async () => { finished = true; }, wait));
    assert.equal(finished, false);
  }
  await assert.rejects(runSidecarSelfCheck({ querySelector: () => null }, async () => {}, wait));
});
test('native runner rejects partial repeated failed signalled and timed out reports', () => {
  const stdout = [...steps.map(step => `T1_WEBVIEW_STEP ${step}`), 'T1_RECOVERY_SOURCE_UNCHANGED', 'T1_WEBVIEW_CHECK PASS'].join('\n');
  assert.equal(verifySidecarWebview({ status: 0, stdout }).length, 10);
  for (const result of [
    { status: 1, stdout }, { status: 0, stdout, signal: 'SIGKILL' }, { status: 0, stdout, error: new Error('timeout') },
    { status: 0, stdout: 'T1_WEBVIEW_CHECK PASS' }, { status: 0, stdout: stdout + '\nT1_WEBVIEW_CHECK PASS' },
    { status: 0, stdout: stdout.replace('T1_WEBVIEW_STEP service\n', '') },
    { status: 0, stdout: stdout.replace('T1_RECOVERY_SOURCE_UNCHANGED\n', '') },
  ]) assert.throws(() => verifySidecarWebview(result));
});
test('self-check is explicit settings-only and uses native private temp data rather than a renderer path', () => {
  const main = read('desktop/src-tauri/src/main.rs'), native = read('desktop/src-tauri/src/sidecar_check.rs');
  assert.match(main, /arg == "--sidecar-self-check"/);
  assert.match(main, /base\.is_some\(\) && label == "settings"/);
  for (const text of ['debug_assertions', 'std::env::temp_dir()', 'builder.create(&base)', 'builder.mode(0o700)', 'self.base.is_some()', 'caller.label() != "settings"', 'Lease::acquire(base)', 'StopOutcome::Graceful']) assert.ok(native.includes(text));
  assert.deepEqual([...native.matchAll(/var_os\("([^"]+)"\)/g)].map(m=>m[1]), []);
  assert.ok(native.includes("crate::runtime::development_runtime()?"));
  assert.doesNotMatch(native, /MOSS_T1.*DIR|CGEvent|AXUI|Command::new/);
  const controls = read('desktop/frontend/sidecar-controls.jsx');
  for (const text of ['pending.current', 'data-sidecar-command', 'data-revision', "state.stopOutcome === 'forced'", "state.stopOutcome === 'exited'"]) assert.ok(controls.includes(text));
  assert.match(read('desktop/frontend/probe.jsx'), /view === 'settings' && params.get\('sidecarCheck'\) === '1'/);
  for (const path of ['desktop/src-tauri/build.rs', 'desktop/src-tauri/permissions/sidecar.toml', 'desktop/src-tauri/src/main.rs']) assert.ok(read(path).includes('sidecar_check_finish'));
});

test('active exit clicks quit without calling stop or replacing the production quit path', async () => {
  const h = dom(); const calls = [];
  const select = h.document.querySelector;
  h.document.querySelector = selector => selector === '[data-probe-quit]' ? { disabled: false, click: () => calls.push('quit') } : select(selector);
  await runSidecarSelfCheck(h.document, async (name, args) => calls.push([name, args]), wait, true);
  assert.deepEqual(h.calls, ['sidecar_start', 'sidecar_service_check', 'sidecar_ping']);
  assert.deepEqual(calls, [['sidecar_check_finish', { passed: true }], 'quit']);
  assert.match(read('desktop/frontend/probe.jsx'), /data-probe-quit[^\n]*command\('probe_quit'\)/);
  assert.match(read('desktop/src-tauri/src/main.rs'), /RunEvent::Exit\)[\s\S]*Bridge>\(\)\.shutdown\(\);[\s\S]*observe_exit\(&result\)/);
});
test('active exit runner requires native shutdown PASS not merely arming or normal WebView success', () => {
  const stdout = ['T1_WEBVIEW_STEP start', 'T1_WEBVIEW_STEP service', 'T1_WEBVIEW_STEP ping', 'T1_ACTIVE_EXIT ARMED', 'T1_ACTIVE_EXIT PASS'].join('\n');
  assert.equal(verifySidecarWebview({ status: 0, stdout }, true).length, 5);
  for (const text of [stdout.replace('\nT1_ACTIVE_EXIT PASS', ''), stdout.replace('PASS', 'FAIL'), stdout + '\nT1_ACTIVE_EXIT PASS']) assert.throws(() => verifySidecarWebview({ status: 0, stdout: text }, true));
  assert.throws(() => verifySidecarWebview({ status: 0, stdout, signal: 'SIGKILL' }, true));
});
test('parent kill test observes real kernel exit and separate lock contender without killing grandchild by PID', () => {
  const rust = read('desktop/src-tauri/src/sidecar.rs');
  for (const term of ['owner_process_helper', 'owner.0.kill()', 'libc::SIGKILL', 'libc::EVFILT_PROC', 'libc::NOTE_EXIT', 'contender(&area.0, false)', 'contender(&area.0, true)', 'fresh.service_check()']) assert.ok(rust.includes(term));
  assert.doesNotMatch(rust, /libc::kill\(child_pid/);
});

test('DOM commit observer progresses without a timer tick and removes both subscriptions', async () => {
  let notify, deadline, disconnected = 0, cancelled = 0;
  const observed = [];
  const options = { Observer: class { constructor(callback) { notify = callback; } observe(node) { observed.push(node); } disconnect() { disconnected++; } },
    schedule(callback, ms) { assert.equal(ms, 4000); deadline = callback; return 7; }, cancel(id) { assert.equal(id, 7); cancelled++; } };
  const button = { disabled: true }, status = { dataset: { revision: '0' }, textContent: 'committed' };
  let done = false;
  const pending = waitForControlCommit(button, status, '0', 'ready', '', options).then(() => { done = true; });
  assert.deepEqual(observed, [status, button]);
  status.dataset = { revision: '1', phase: 'ready', outcome: '' }; notify(); await Promise.resolve(); assert.equal(done, false);
  button.disabled = false; notify(); await pending;
  assert.equal(done, true); assert.equal(disconnected, 1); assert.equal(cancelled, 1);
  deadline(); assert.equal(disconnected, 1);
});
test('DOM observer rejects committed error and unchanged deadline; no timeout inflation', async () => {
  for (const changed of [false, true]) {
    let notify, deadline, disconnected = false;
    const status = { dataset: { revision: '0' }, textContent: 'status' };
    const promise = waitForControlCommit({ disabled: false }, status, '0', 'ready', '', {
      Observer: class { constructor(fn) { notify = fn; } observe() {} disconnect() { disconnected = true; } },
      schedule(fn, ms) { assert.equal(ms, 4000); deadline = fn; }, cancel() {},
    });
    if (changed) { status.dataset = { revision: '1', phase: 'error', outcome: '' }; notify(); } else deadline();
    await assert.rejects(promise, changed ? /unexpected committed/ : /timeout/); assert.equal(disconnected, true);
  }
});

test('two-round rehearsal requires both business checks and never finishes after business failure', async () => {
  const h = dom(); let count = 0, finished = false;
  await runSidecarSelfCheck(h.document, async () => { finished = true; }, wait, false, async () => { count++; });
  assert.equal(count, 2); assert.equal(finished, true);
  finished = false;
  await assert.rejects(runSidecarSelfCheck(dom().document, async () => { finished = true; }, wait, false, async () => { throw new Error('business commit failed'); }), /business commit failed/);
  assert.equal(finished, false);
});

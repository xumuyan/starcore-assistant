import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, realpathSync, readdirSync, rmSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bundleSidecar } from '../desktop/build-sidecar.mjs';
const script = await bundleSidecar();
async function harness(t) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'moss-service-protocol-')));
  const child = spawn(process.execPath, ['--eval', script], { cwd: root, env: { HOME: root, TMPDIR: root }, stdio: ['pipe', 'pipe', 'pipe'] });
  const exited = once(child, 'exit');
  let output = '', stderr = '';
  child.stdout.on('data', chunk => { output += chunk; });
  child.stderr.on('data', chunk => { stderr += chunk; });
  child.stdin.on('error', () => {});
  const timer = setTimeout(() => child.kill('SIGKILL'), 5000);
  t.after(async () => { child.kill('SIGKILL'); await exited; clearTimeout(timer); rmSync(root, { recursive: true, force: true }); });
  async function waitFor(line) {
    const end = Date.now() + 3000;
    while (!output.includes(line)) {
      if (Date.now() >= end || child.exitCode !== null || child.signalCode) throw new Error('protocol response missing');
      await new Promise(resolve => setTimeout(resolve, 5));
    }
  }
  await waitFor('MOSS_SIDECAR/1 READY\n');
  return { child, root, exited, waitFor, output: () => output, stderr: () => stderr };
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

// Fixed transport entry. No user text, paths, credentials or general commands.
import { createServiceAdapter } from './service-adapter.mjs';
let pending = '', next = 1, busy = false, retiring = false, failed = false, adapter;
let operation = Promise.resolve();
function fail() { failed = true; retire(); }
async function retire() {
  if (retiring) return;
  retiring = true;
  process.stdin.pause();
  try { await operation; await adapter?.close(); }
  catch { failed = true; }
  process.exit(failed ? 2 : 0);
}
async function check(sequence) {
  // Only project fixed-size facts, never forward events/settings/history bodies.
  let configured = false, history = false, targets = false, invalid = false;
  adapter = createServiceAdapter({ root: process.cwd(), emit(event) {
    if (event.type === 'configured') configured = event.hasGateway === false && event.hasDeepSeek === false && event.hasFish === false && event.settings.speak === false && event.settings.autoListen === false;
    else if (event.type === 'historyPage') history = Array.isArray(event.messages) && event.messages.length === 0;
    else if (event.type === 'targets') targets = Array.isArray(event.targets) && event.targets.length === 0;
    else if (!['history', 'stopAudio', 'state'].includes(event.type)) invalid = true;
  } });
  try {
    await adapter.start(); adapter.history();
    const status = await adapter.close();
    if (!configured || !history || !targets || invalid || status.phase !== 'closed') throw new Error('invalid service result');
    // Completion receipt means Node observed close; Rust still requires process reap.
    if (!retiring) process.stdout.write(`SERVICE_OK ${sequence} CLOSED EMPTY OFF\n`);
  } finally { await adapter.close(); adapter = undefined; }
}
process.stdout.write('MOSS_SIDECAR/1 READY\n');
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => {
  if (retiring) return;
  pending += chunk;
  if (Buffer.byteLength(pending) > 128) { fail(); return; }
  let end;
  while (!retiring && (end = pending.indexOf('\n')) !== -1) {
    const line = pending.slice(0, end); pending = pending.slice(end + 1);
    if (busy || !Number.isSafeInteger(next)) { fail(); return; }
    const sequence = next++;
    if (line === `PING ${sequence}`) process.stdout.write(`PONG ${sequence}\n`);
    else if (line === `SERVICE_CHECK ${sequence}`) {
      busy = true;
      operation = check(sequence).catch(() => { failed = true; }).finally(() => { busy = false; if (failed) retire(); });
    } else { fail(); return; }
  }
});
process.stdin.on('end', () => { if (pending) failed = true; retire(); });
process.stdin.on('error', fail);
process.stdout.on('error', fail);

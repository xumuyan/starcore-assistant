import {createBundledASR} from './bundled-asr.mjs';
// Fixed private entry; explicit upgrade enables isolated text, never paths/keys.
import { createRequestSession, REQUEST_LINE_LIMIT } from './request-session.mjs';
import { dispatchRequest } from './request-wire.mjs';
import { createServiceAdapter } from './service-adapter.mjs';
let pending = Buffer.alloc(0), requests, next = 1, busy = false, retiring = false, failed = false, adapter;
let operation = Promise.resolve();
function fail() { failed = true; retire(); }
async function retire() {
  if (retiring) return;
  retiring = true;
  process.stdin.pause();
  try { await operation; await requests?.close(); await adapter?.close(); }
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
process.stdin.on('data', chunk => {
  if (retiring) return;
  // Legacy transport keeps its original 128-byte bound. Upgraded protocol uses
  // a separate explicit bound and strict UTF-8; no stdout payload until opt-in.
  const limit = requests && !busy ? REQUEST_LINE_LIMIT : 128;
  if (pending.length + chunk.length > limit) { fail(); return; }
  pending = Buffer.concat([pending, chunk]);
  let end;
  while (!retiring && (end = pending.indexOf(10)) !== -1) {
    const bytes = pending.subarray(0, end); pending = pending.subarray(end + 1);
    if (busy) { fail(); return; }
    if (requests) {
      try { dispatchRequest(bytes, requests, process.stdout); } catch { fail(); }
      continue;
    }
    if (!Number.isSafeInteger(next)) { fail(); return; }
    const sequence = next++, line = bytes.toString('utf8');
    if (line === `PING ${sequence}`) process.stdout.write(`PONG ${sequence}\n`);
    else if (line === `SERVICE_CHECK ${sequence}`) {
      busy = true;
      operation = check(sequence).catch(() => { failed = true; }).finally(() => { busy = false; if (failed) retire(); });
    } else if (line === `SESSION_OPEN ${sequence}`) {
      busy = true;
      requests = createRequestSession({ root: process.cwd(), makeAdapter: options=>createServiceAdapter({...options,createASR:process.env.MOSS_ASR_ENTRY ? createBundledASR : undefined}) });
      operation = requests.start().then(() => {
        if (!retiring) process.stdout.write(`SESSION_READY ${sequence} ${requests.session}\n`);
      }).catch(() => { failed = true; }).finally(() => { busy = false; if (failed) retire(); });
    } else { fail(); return; }
  }
});
process.stdin.on('end', () => { if (pending.length) failed = true; retire(); });
process.stdin.on('error', fail);
process.stdout.on('error', fail);

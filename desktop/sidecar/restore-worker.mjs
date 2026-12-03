// A receipt is not drain. Resolve/reject only after actual worker exit, keeping
// adapter startup and the caller's native lease alive through termination.
import { Worker } from 'node:worker_threads';
import { join } from 'node:path';
import { RESTORE_LIMITS } from './restore-budget.mjs';
import { validRetainedSession } from './retained-session.mjs';
export function launchRestoreWorker(data) {
  // Bundles embed a fixed source string. Source tests use this fixed module URL.
  const options = { workerData: data, execArgv: [], env: {}, stdout: true, stderr: true,
    resourceLimits: { maxOldGenerationSizeMb: 32, maxYoungGenerationSizeMb: 8, stackSizeMb: 2 } };
  if (typeof MOSS_RESTORE_WORKER_SOURCE !== 'undefined') return new Worker(MOSS_RESTORE_WORKER_SOURCE, { ...options, eval: true });
  else return new Worker(new URL('./restore-worker-entry.mjs', import.meta.url), options);
}
export function validateInWorker(root, id, { signal } = {}) {
  return superviseRestore(root, id, { signal });
}
// Injection is module-test only, never reachable through the request protocol.
export function superviseRestore(root, id, { signal, launch = launchRestoreWorker,
  stage, schedule = setTimeout, unschedule = clearTimeout } = {}) {
  signal?.throwIfAborted();
  if (!validRetainedSession(id)) return Promise.reject(new Error('invalid retained session'));
  return new Promise((resolve, reject) => {
    let worker, timer, receipt, failure, stopping = false, exited = false;
    function stop(error) {
      failure ??= error;
      if (stopping || exited) return;
      stopping = true;
      // A termination rejection does not establish exit; still retain ownership.
      try { worker.terminate().catch(() => {}); } catch { /* wait for exit */ }
    }
    const abort = () => stop(signal.reason ?? new DOMException('Aborted', 'AbortError'));
    try { worker = launch(stage === undefined ? { root, id } : { root, id, stage }); } catch { reject(new Error('restore worker unavailable')); return; }
    worker.stdout?.resume(); worker.stderr?.resume();
    worker.on('message', message => {
      if (stopping) return;
      const keys = message && typeof message === 'object' ? Object.keys(message).sort().join(',') : '';
      const valid = keys === 'ok' && message.ok === true || keys === 'code,ok' && message.ok === false
        && ['invalid retained session', 'unsupported retained session', 'restore limits exceeded', 'restore validation deadline exceeded'].includes(message.code);
      if (receipt || !valid) { stop(new Error('invalid restore worker receipt')); return; }
      receipt = message;
    });
    worker.on('error', () => stop(new Error('restore worker failed')));
    worker.once('exit', code => {
      exited = true; unschedule(timer); signal?.removeEventListener('abort', abort);
      if (failure) reject(failure);
      else if (code !== 0 || !receipt) reject(new Error('restore worker failed'));
      else if (!receipt.ok) reject(new Error(receipt.code));
      else resolve(join(root, id));
    });
    timer = schedule(() => stop(new Error('restore validation deadline exceeded')), RESTORE_LIMITS.milliseconds);
    signal?.addEventListener('abort', abort, { once: true });
    if (signal?.aborted) abort();
  });
}

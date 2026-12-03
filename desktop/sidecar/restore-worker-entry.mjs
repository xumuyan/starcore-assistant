// Fixed worker entry: no provider, credentials, service constructors or mutation.
import { parentPort, workerData } from 'node:worker_threads';
import { validateRetainedSession } from './retained-session.mjs';
const safeErrors = new Set(['invalid retained session', 'unsupported retained session',
  'restore limits exceeded', 'restore validation deadline exceeded']);
void (async () => {
try {
  await validateRetainedSession(workerData.root, workerData.id);
  parentPort.postMessage({ ok: true });
} catch (error) {
  parentPort.postMessage({ ok: false, code: safeErrors.has(error.message) ? error.message : 'invalid retained session' });
} finally { parentPort.close(); }
})();

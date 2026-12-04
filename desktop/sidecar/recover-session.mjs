import { mkdtempSync, renameSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { join, basename } from 'node:path';
import { privateNode, validRetainedSession } from './retained-session.mjs';
import { superviseRestore } from './restore-worker.mjs';
import { syncRecoveryNode } from './recovery-sync.mjs';

// No source deletion. Only our own staging and empty destination are cleaned.
// This operation must remain inside the caller's slot/lease through worker exit.
// remove/sync injection is module-test only; no request/wire field can select it.
export async function recoverSession(root, id, { signal, remove = rm, sync = syncRecoveryNode } = {}) {
  signal?.throwIfAborted();
  if (!validRetainedSession(id)) throw new Error('invalid retained session');
  privateNode(root, true);
  const stage = mkdtempSync(join(root, 'recovery-'));
  let destination;
  try {
    await superviseRestore(root, id, { signal, stage });
    const copied = join(stage, id, 'assistant');
    // Worker has exited and SQLite is closed. Flush only the authenticated copy.
    for (const name of ['conversations.sqlite', 'master.key']) {
      signal?.throwIfAborted(); await sync(join(copied, name));
    }
    signal?.throwIfAborted();
    await sync(copied);
    signal?.throwIfAborted();
    destination = mkdtempSync(join(root, 'service-'));
    renameSync(join(stage, id, 'assistant'), join(destination, 'assistant'));
    // Rename publishes the copy. Never delete it even if a subsequent sync
    // fails: failure is not rollback, and another explicit inventory can find it.
    const published = destination, result = basename(destination);
    destination = undefined;
    await sync(published);
    await sync(join(stage, id));
    await sync(root);
    // A late cancel is not rollback. Cleanup residuals are not durable promises.
    return result;
  } finally {
    // Cleanup is not publication or rollback. A filesystem cleanup failure must
    // not hide the published ID, nor replace the original failure/cancellation.
    // Attempt both owned paths independently, once, only after real worker exit.
    // Keep the operation/lease until actual removal settles, even after cancel.
    // Never include a published destination; residuals are retained, not scanned.
    for (const path of [stage, destination]) {
      if (!path) continue;
      try { await remove(path, { recursive: true, force: true }); } catch { /* retained residual; no retry */ }
    }
  }
}

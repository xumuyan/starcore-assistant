import { mkdtempSync, renameSync, rmSync } from 'node:fs';
import { join, basename } from 'node:path';
import { privateNode, validRetainedSession } from './retained-session.mjs';
import { superviseRestore } from './restore-worker.mjs';

// No source deletion. Only our own staging and empty destination are cleaned.
// This operation must remain inside the caller's slot/lease through worker exit.
// remove injection is module-test only; no request/wire field can select it.
export async function recoverSession(root, id, { signal, remove = rmSync } = {}) {
  signal?.throwIfAborted();
  if (!validRetainedSession(id)) throw new Error('invalid retained session');
  privateNode(root, true);
  const stage = mkdtempSync(join(root, 'recovery-'));
  let destination;
  try {
    await superviseRestore(root, id, { signal, stage });
    signal?.throwIfAborted();
    destination = mkdtempSync(join(root, 'service-'));
    renameSync(join(stage, id, 'assistant'), join(destination, 'assistant'));
    // Publication is not rolled back by a later cancel. The original is intact.
    const result = basename(destination); destination = undefined;
    return result;
  } finally {
    // Cleanup is not publication or rollback. A filesystem cleanup failure must
    // not hide the published ID, nor replace the original failure/cancellation.
    // Attempt both owned paths independently, once, only after real worker exit.
    // Never include a published destination; residuals are retained, not scanned.
    for (const path of [stage, destination]) {
      if (!path) continue;
      try { remove(path, { recursive: true, force: true }); } catch { /* retained residual; no retry */ }
    }
  }
}

import { mkdtempSync, renameSync, rmSync } from 'node:fs';
import { join, basename } from 'node:path';
import { privateNode, validRetainedSession } from './retained-session.mjs';
import { superviseRestore } from './restore-worker.mjs';

// No source deletion. Only our own staging and empty destination are cleaned.
// This operation must remain inside the caller's slot/lease through worker exit.
export async function recoverSession(root, id, { signal } = {}) {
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
    try { rmSync(stage, { recursive: true, force: true }); }
    finally { if (destination) rmSync(destination, { recursive: true, force: true }); }
  }
}

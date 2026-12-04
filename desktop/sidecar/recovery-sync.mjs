import { open as openFile } from 'node:fs/promises';
import { constants } from 'node:fs';

// POSIX fsync only, not macOS F_FULLFSYNC or a power-loss guarantee.
// Await actual I/O settlement; cancellation cannot preempt the OS operation.
// Caller owns the private recovery tree/lease. Injection is module-test only.
export async function syncRecoveryNode(path, { open = openFile } = {}) {
  const handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW);
  let failed = false;
  try { await handle.sync(); }
  catch (error) { failed = true; throw error; }
  finally {
    try { await handle.close(); }
    catch (error) { if (!failed) throw error; }
  }
}

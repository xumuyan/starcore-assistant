import { openSync, fsyncSync, closeSync, constants } from 'node:fs';

// POSIX fsync only, not macOS F_FULLFSYNC or a power-loss guarantee.
// Caller owns the private recovery tree/lease. Injection is module-test only.
export function syncRecoveryNode(path, { open = openSync, sync = fsyncSync, close = closeSync } = {}) {
  const fd = open(path, constants.O_RDONLY | constants.O_NOFOLLOW);
  let failed = false;
  try { sync(fd); }
  catch (error) { failed = true; throw error; }
  finally {
    try { close(fd); }
    catch (error) { if (!failed) throw error; }
  }
}

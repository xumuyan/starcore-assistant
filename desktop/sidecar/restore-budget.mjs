// Fixed support envelope for explicit restoration; never truncates originals.
export const RESTORE_LIMITS = Object.freeze({ databaseBytes: 64 * 1024 * 1024,
  rowBytes: 256 * 1024, rows: 50_000, ciphertextBytes: 64 * 1024 * 1024,
  milliseconds: 10_000, batchRows: 64, sliceMilliseconds: 8 });
export function createRestoreBudget(now = () => performance.now()) {
  const start = now(); let slice = start, rows = 0, bytes = 0, batch = 0;
  function check() {
    if (now() - start >= RESTORE_LIMITS.milliseconds) throw new Error('restore validation deadline exceeded');
  }
  function row(size) {
    check();
    if (!Number.isSafeInteger(size) || size < 32 || size > RESTORE_LIMITS.rowBytes
      || ++rows > RESTORE_LIMITS.rows || (bytes += size) > RESTORE_LIMITS.ciphertextBytes) throw new Error('restore limits exceeded');
    return ++batch >= RESTORE_LIMITS.batchRows || now() - slice >= RESTORE_LIMITS.sliceMilliseconds;
  }
  function yielded() { check(); batch = 0; slice = now(); }
  return Object.freeze({ check, row, yielded });
}

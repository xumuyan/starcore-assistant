// Bound accepted protocol bytes awaiting write callbacks, not total heap or
// parent receipt. No additional queue: exhaustion retires this connection.
export function createAssistantOutputBudget(output, {limit = 32 * 1024 * 1024, onFailure} = {}) {
  if (!Number.isSafeInteger(limit) || limit < 1) throw new RangeError('invalid output limit');
  let pending = 0, stopped = false;
  function fail() {
    if (stopped) return;
    stopped = true;
    onFailure();
  }
  function emit(event) {
    if (stopped) return false;
    try {
      const used = () => Math.max(pending, output.writableLength || 0);
      if (used() >= limit) { fail(); return false; }
      const line = JSON.stringify(event) + '\n';
      const bytes = Buffer.byteLength(line);
      if (stopped) return false;
      if (bytes > limit - used()) { fail(); return false; }
      pending += bytes;
      let released = false;
      const release = error => {
        if (released) return;
        released = true;
        pending -= bytes;
        if (error) fail();
      };
      try { output.write(line, release); }
      catch { release(); fail(); return false; }
      return !stopped;
    } catch { fail(); return false; }
  }
  return {emit, get pendingBytes() { return pending; }};
}

// Reserve before invoking the callback: callbacks may synchronously re-enter
// admission. Cancellation does not release a slot; actual settlement does.
export function createAssistantPending({limit = 64, onError, onOverflow}) {
  if (!Number.isSafeInteger(limit) || limit < 1) throw new RangeError('invalid pending limit');
  const pending = new Set();
  let stopped = false;
  function stop() { stopped = true; }
  function run(operation) {
    if (stopped) return false;
    if (pending.size >= limit) { stop(); onOverflow(); return false; }
    let release;
    const done = new Promise(resolve => { release = resolve; });
    pending.add(done);
    const finish = () => { pending.delete(done); release(); };
    const failed = error => { try { onError(error); } finally { finish(); } };
    try {
      // Observe both rejection and error-reporting failure without an unhandled
      // rejection. Reporting failure is not a reason to retain a settled slot.
      void Promise.resolve(operation()).then(finish, failed).catch(() => {});
    } catch (error) { failed(error); }
    return true;
  }
  return {run, stop, get size() { return pending.size; }, async drain() {
    if (!stopped) throw new Error('stop admission before drain');
    await Promise.all([...pending]);
  }};
}

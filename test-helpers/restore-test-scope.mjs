// Test ownership only. Never delete a fixture while its supervised work is live.
// Each operation must settle only after actual worker exit (superviseRestore).
export function createRestoreTestScope(signal, cleanup) {
  const controller = new AbortController(), pending = new Set();
  let closing;
  const abort = () => controller.abort(signal.reason);
  signal.addEventListener('abort', abort, { once: true });
  if (signal.aborted) abort();
  function run(operation) {
    controller.signal.throwIfAborted();
    // Reserve before launch, including synchronous failure/reentrant close.
    const result = Promise.resolve().then(() => {
      controller.signal.throwIfAborted();
      return operation(controller.signal);
    });
    pending.add(result);
    // Handle rejection without replacing the promise seen by the assertions.
    void result.then(() => pending.delete(result), () => pending.delete(result));
    return result;
  }
  function close() {
    if (closing) return closing;
    controller.abort();
    closing = Promise.resolve().then(async () => {
      await Promise.allSettled([...pending]);
      signal.removeEventListener('abort', abort);
      await cleanup();
    });
    return closing;
  }
  return Object.freeze({ run, close });
}

// Test-only process ownership. An error/exit is not stdio closure. Register all
// observers immediately after spawn, before awaiting readiness or doing I/O.
export function ownTestChild(child) {
  let failure, failed = false, closed = false, closing;
  const ready = new Promise((resolve, reject) => {
    child.once('spawn', resolve);
    child.on('error', error => { if (!failed) { failed = true; failure = error; } reject(error); });
  });
  // A caller may fail before it reaches the readiness await.
  void ready.catch(() => {});
  const done = new Promise(resolve => child.once('close', (code, signal) => {
    closed = true; resolve({code, signal});
  }));
  child.stdin?.on('error', error => { if (!failed) { failed = true; failure = error; } });
  function check() { if (failed) throw failure; }
  function close() {
    if (closing) return closing;
    closing = Promise.resolve().then(async () => {
      // No kill for a failed spawn (no PID), or a process already exited.
      if (!closed && child.pid && child.exitCode === null && child.signalCode === null) child.kill();
      return await done;
    });
    return closing;
  }
  return {ready, close, check};
}

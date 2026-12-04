// Explicit isolated self-check only. Fixed facts, never reply/DOM/error serialization.
const stages = new Set(['received', 'publishing', 'published', 'layout', 'commit', 'fault']);
const kinds = new Set(['none', 'message', 'state', 'history', 'historydetail', 'storage', 'inventory', 'error']);
export function createRendererTrace(invoke, enabled) {
  let accepted = 0, pending = false, failed = false;
  const queue = [];
  function stop() { failed = true; pending = false; queue.length = 0; }
  function pump() {
    if (pending || failed || !queue.length) return;
    const fact = queue.shift(); pending = true;
    // One diagnostic IPC in flight, independent of business IPC. A stalled
    // diagnostic never starts a timer/retry or holds an event ACK hostage.
    try {
      void Promise.resolve(invoke('sidecar_check_renderer', { fact })).then(() => {
        pending = false; pump();
      }, stop);
    } catch { stop(); }
  }
  return (stage, kind = 'none') => {
    if (!enabled || failed || accepted >= 512 || !stages.has(stage) || !kinds.has(kind)) return;
    accepted++;
    // Retain recent evidence, not an unbounded backlog of native callbacks.
    // Dropped/queued facts are NOT proof of native receipt or absent JS work.
    if (queue.length === 16) queue.shift();
    queue.push({ stage, kind });
    pump();
  };
}

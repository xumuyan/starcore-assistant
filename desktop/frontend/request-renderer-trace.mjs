// Explicit isolated self-check only. Fixed facts, never reply/DOM/error serialization.
const stages = new Set(['received', 'publishing', 'published', 'layout', 'commit', 'fault']);
const kinds = new Set(['none', 'message', 'state', 'history', 'storage', 'error']);
export function createRendererTrace(invoke, enabled) {
  let sent = 0;
  return (stage, kind = 'none') => {
    if (!enabled || sent >= 512 || !stages.has(stage) || !kinds.has(kind)) return;
    sent++;
    // Observational: do not await, retry, gate business IPC, or ACK on receipt.
    try { void Promise.resolve(invoke('sidecar_check_renderer', { fact: { stage, kind } })).catch(() => {}); } catch {}
  };
}

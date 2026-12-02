// One IPC in flight and one committed event awaiting ACK. No unbounded queue.
export function createRequestController(invoke, publish, {
  schedule = setTimeout, unschedule = clearTimeout,
} = {}) {
  let alive = true, busy = false, timer, waiting = null, cancelled = false;
  let state = { phase: 'disabled', session: null, activeRequest: null, queued: 0, completion: null, event: null };
  function update(extra) { state = { ...state, ...extra }; if (alive) publish(Object.freeze({ ...state })); }
  function fail() { waiting = null; update({ phase: 'error', event: null, activeRequest: null }); }
  function later() {
    unschedule(timer);
    if (alive && state.phase === 'ready' && !waiting && (state.activeRequest || state.queued)) {
      timer = schedule(() => { void command({ type: 'poll' }); }, 50);
    }
  }
  async function command(command) {
    if (!alive || busy || state.phase !== 'ready') return false;
    busy = true; unschedule(timer);
    const session = state.session;
    try {
      const reply = await invoke('sidecar_request', { session, command });
      if (!alive || state.session !== session) return false;
      if (reply.session !== session) throw new Error('stale response');
      waiting = reply.event;
      update({ ...reply, event: reply.event });
      return true;
    } catch { if (alive) fail(); return false; }
    finally { busy = false; later(); }
  }
  async function open() {
    if (!alive || busy || state.phase !== 'disabled') return false;
    busy = true; update({ phase: 'opening' });
    try {
      const session = await invoke('sidecar_session_open');
      if (!alive) return false;
      update({ phase: 'ready', session }); return true;
    } catch { if (alive) fail(); return false; }
    finally { busy = false; }
  }
  function text(text) {
    if (waiting || state.activeRequest || state.queued || typeof text !== 'string' || !text.trim() || text.length > 8000 || new TextEncoder().encode(text).length > 24000) return Promise.resolve(false);
    cancelled = false;
    return command({ type: 'text', text });
  }
  function commit(event) {
    // Exact object from this controller, not a copied/stale frame or display flag.
    if (!alive || !waiting || waiting !== event || busy || cancelled) return Promise.resolve(false);
    waiting = null;
    return command({ type: 'ack', request: event.request, revision: event.revision });
  }
  function cancel() {
    if (!alive || busy || !state.activeRequest || cancelled) return Promise.resolve(false);
    cancelled = true; waiting = null; update({ event: null });
    return command({ type: 'cancel', request: state.activeRequest });
  }
  function dispose() { alive = false; waiting = null; unschedule(timer); }
  return { open, text, commit, cancel, dispose };
}

import { validDetailRequest } from '../history-detail.mjs';
import { validHistoryQuery } from '../history-query.mjs';
import { validChatOptions } from '../chat-configuration.mjs';
import { scheduleRequest, unscheduleRequest } from './request-scheduler.mjs';
// One IPC in flight and one committed event awaiting ACK. No unbounded queue.
export function createRequestController(invoke, publish, {
  schedule = scheduleRequest, unschedule = unscheduleRequest, trace = () => {},
} = {}) {
  let alive = true, busy = false, timer, waiting = null, cancelled = false, cancelIntent = null, ackIntent = null;
  let state = { phase: 'disabled', session: null, activeRequest: null, queued: 0, completion: null, event: null, transportPending: false };
  function update(extra) { state = { ...state, ...extra }; if (alive) publish(Object.freeze({ ...state })); }
  function fail() { waiting = null; ackIntent = null; update({ phase: 'error', event: null, activeRequest: null, transportPending: false }); }
  function later() {
    unschedule(timer);
    if (alive && state.phase === 'ready' && !waiting && (state.activeRequest || state.queued)) {
      timer = schedule(() => { void command({ type: 'poll' }); }, 50);
    }
  }
  async function command(payload) {
    if (!alive || busy || state.phase !== 'ready') return false;
    busy = true; unschedule(timer);
    if (!state.transportPending) update({ transportPending: true });
    const session = state.session;
    try {
      const reply = await invoke('sidecar_request', { session, command: payload });
      trace('received', reply.event?.type ?? 'none');
      if (!alive || state.session !== session) return false;
      if (reply.session !== session) throw new Error('stale response');
      waiting = cancelled ? null : reply.event;
      trace('publishing', waiting?.type ?? 'none');
      update({ ...reply, event: waiting });
      trace('published', waiting?.type ?? 'none');
      return true;
    } catch { trace('fault'); if (alive) fail(); return false; }
    finally {
      busy = false;
      if (alive && state.phase === 'ready' && cancelIntent !== null) {
        const request = cancelIntent; cancelIntent = null;
        void command({ type: 'cancel', request });
      } else if (alive && state.phase === 'ready' && ackIntent !== null) {
        const event = ackIntent; ackIntent = null;
        if (!cancelled && waiting === event) {
          waiting = null;
          void command({ type: 'ack', request: event.request, revision: event.revision });
        } else later();
      } else later();
      // Cancel/ACK may have synchronously reserved the next IPC. Do not expose
      // idle between chained commands or while a completed reply is published.
      if (alive && !busy && state.transportPending) update({ transportPending: false });
    }
  }
  async function open() {
    if (!alive || busy || state.phase !== 'disabled') return false;
    busy = true; update({ phase: 'opening', transportPending: true });
    try {
      const session = await invoke('sidecar_session_open');
      if (!alive) return false;
      update({ phase: 'ready', session }); return true;
    } catch { if (alive) fail(); return false; }
    finally { busy = false; if (alive) update({ transportPending: false }); }
  }
  function text(text) {
    if (busy || waiting || state.activeRequest || state.queued || typeof text !== 'string' || !text.trim() || text.length > 8000 || new TextEncoder().encode(text).length > 24000) return Promise.resolve(false);
    cancelled = false;
    return command({ type: 'text', text });
  }
  function history(before = Number.MAX_SAFE_INTEGER, query = '') {
    if (!validHistoryQuery(query) || busy || waiting || state.activeRequest || state.queued || !Number.isSafeInteger(before) || before < 1) return Promise.resolve(false);
    cancelled = false;
    return command({ type: 'history', before, ...(query ? { query } : {}) });
  }
  function historyDetail(row, offset = 0) {
    if (!validDetailRequest(row, offset) || busy || waiting || state.activeRequest || state.queued) return Promise.resolve(false);
    cancelled = false; return command({ type: 'historydetail', row, offset });
  }
  function clearHistory(id, confirmed) {
    if (confirmed !== true || typeof id !== 'string' || !/^service-[A-Za-z0-9]{6}$/.test(id) || busy || waiting || state.activeRequest || state.queued) return Promise.resolve(false);
    cancelled = false; return command({ type: 'clearhistory', id, confirmed });
  }
  function inventory() {
    if (busy || waiting || state.activeRequest || state.queued) return Promise.resolve(false);
    cancelled = false; return command({ type: 'inventory' });
  }
  function storage() {
    if (busy || waiting || state.activeRequest || state.queued) return Promise.resolve(false);
    cancelled = false; return command({ type: 'storage' });
  }
  function restore(id, recover = false) {
    if (busy || waiting || state.activeRequest || state.queued || typeof id !== 'string' || !/^service-[A-Za-z0-9]{6}$/.test(id)) return Promise.resolve(false);
    cancelled = false; return command({ type: recover ? 'recover' : 'restore', id });
  }
  function configure(options) {
    if (!validChatOptions(options) || busy || waiting || state.activeRequest || state.queued) return Promise.resolve(false);
    cancelled = false;
    return command({ type: 'configure', ...options });
  }
  function commit(event) {
    // Exact object from this controller, not a copied/stale frame or display flag.
    if (!alive || !waiting || waiting !== event || ackIntent || cancelled) return Promise.resolve(false);
    trace('commit', event.type);
    // A layout-effect may synchronously reenter publish before its IPC finally.
    // Keep exactly one original event until that IPC releases; never overlap it.
    if (busy) { ackIntent = event; return Promise.resolve(true); }
    waiting = null;
    return command({ type: 'ack', request: event.request, revision: event.revision });
  }
  function cancel() {
    if (!alive || !state.activeRequest || cancelled) return Promise.resolve(false);
    const request = state.activeRequest;
    cancelled = true; waiting = null; ackIntent = null; update({ event: null });
    if (busy) { cancelIntent = request; return Promise.resolve(true); }
    return command({ type: 'cancel', request });
  }
  function dispose() { alive = false; waiting = null; cancelIntent = null; ackIntent = null; unschedule(timer); }
  return { open, text, configure, history, historyDetail, clearHistory, inventory, storage, restore, recover: id => restore(id, true), commit, cancel, dispose };
}

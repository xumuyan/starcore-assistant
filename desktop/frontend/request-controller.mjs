import { validAudioConfiguration } from '../audio-configuration.mjs';
import { validDetailRequest } from '../history-detail.mjs';
import { validHistoryQuery } from '../history-query.mjs';
import { validChatOptions } from '../chat-configuration.mjs';
import { scheduleRequest, unscheduleRequest } from './request-scheduler.mjs';
// One IPC in flight and one committed event awaiting ACK. No unbounded queue.
export function createRequestController(invoke, publish, {
  schedule = scheduleRequest, unschedule = unscheduleRequest, trace = () => {},
} = {}) {
  let uploading = null;
  const drainWaiters=new Set();
  const isDrained=()=>alive&&state.phase==='ready'&&!busy&&!uploading&&!waiting&&!state.transportPending&&!state.activeRequest&&!state.queued;
  function checkDrained(){for(const resolve of drainWaiters){if(!alive||state.phase==='error'||isDrained()){drainWaiters.delete(resolve);resolve(isDrained());}}}
  function waitDrained(){if(!alive||state.phase==='error')return Promise.resolve(false);if(isDrained())return Promise.resolve(true);return new Promise(resolve=>drainWaiters.add(resolve));}

  let alive = true, busy = false, timer, waiting = null, cancelled = false, cancelIntent = null, ackIntent = null;
  let state = { phase: 'disabled', session: null, activeRequest: null, queued: 0, completion: null, event: null, transportPending: false };
  function update(extra) { state = { ...state, ...extra }; if (alive) publish(Object.freeze({ ...state })); checkDrained(); }
  function fail() { waiting = null; ackIntent = null; update({ phase: 'error', event: null, activeRequest: null, transportPending: false }); }
  function later() {
    unschedule(timer);
    if (alive && !uploading && state.phase === 'ready' && !waiting && (state.activeRequest || state.queued)) {
      timer = schedule(() => { void command({ type: 'poll' }); }, 50);
    }
  }
  async function command(payload, native = null) {
    if (!alive || busy || state.phase !== 'ready') return false;
    busy = true; unschedule(timer);
    if (!state.transportPending) update({ transportPending: true });
    const session = state.session;
    try {
      const reply = native ? await invoke('voice_transfer', {session,...native}) : await invoke('sidecar_request', { session, command: payload });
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
    if (uploading || busy || waiting || state.activeRequest || state.queued || typeof text !== 'string' || !text.trim() || text.length > 8000 || new TextEncoder().encode(text).length > 24000) return Promise.resolve(false);
    cancelled = false;
    return command({ type: 'text', text });
  }
  function history(before = Number.MAX_SAFE_INTEGER, query = '') {
    if (!validHistoryQuery(query) || uploading || busy || waiting || state.activeRequest || state.queued || !Number.isSafeInteger(before) || before < 1) return Promise.resolve(false);
    cancelled = false;
    return command({ type: 'history', before, ...(query ? { query } : {}) });
  }
  function historyDetail(row, offset = 0) {
    if (!validDetailRequest(row, offset) || uploading || busy || waiting || state.activeRequest || state.queued) return Promise.resolve(false);
    cancelled = false; return command({ type: 'historydetail', row, offset });
  }
  function clearHistory(id, confirmed) {
    if (confirmed !== true || typeof id !== 'string' || !/^service-[A-Za-z0-9]{6}$/.test(id) || uploading || busy || waiting || state.activeRequest || state.queued) return Promise.resolve(false);
    cancelled = false; return command({ type: 'clearhistory', id, confirmed });
  }
  function inventory() {
    if (uploading || busy || waiting || state.activeRequest || state.queued) return Promise.resolve(false);
    cancelled = false; return command({ type: 'inventory' });
  }
  function storage() {
    if (uploading || busy || waiting || state.activeRequest || state.queued) return Promise.resolve(false);
    cancelled = false; return command({ type: 'storage' });
  }
  function restore(id, recover = false) {
    if (uploading || busy || waiting || state.activeRequest || state.queued || typeof id !== 'string' || !/^service-[A-Za-z0-9]{6}$/.test(id)) return Promise.resolve(false);
    cancelled = false; return command({ type: recover ? 'recover' : 'restore', id });
  }
  function configure(options) {
    if (!validChatOptions(options) || uploading || busy || waiting || state.activeRequest || state.queued) return Promise.resolve(false);
    cancelled = false;
    return command({ type: 'configure', ...options });
  }
  function configureAudio(options) {
    if (!validAudioConfiguration(options) || uploading || busy || waiting || state.activeRequest || state.queued) return Promise.resolve(false);
    cancelled = false;
    return command({ type: 'configureaudio', ...options });
  }
  const dictationID = id => typeof id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id);
  function dictationCommand(payload) {
    if (uploading || busy || waiting || state.activeRequest || state.queued) return Promise.resolve(false);
    cancelled = false; return command(payload);
  }
  function configureDictation(enabled) { return typeof enabled === 'boolean' ? dictationCommand({type:'configuredictation', enabled}) : Promise.resolve(false); }
  function prepareDictation(id) { return !stopping && dictationID(id) ? dictationCommand({type:'dictationprepare', id}) : Promise.resolve(false); }
  function finishDictation(id, count) { return dictationID(id) && Number.isInteger(count) && count >= 1 && count <= 8 ? dictationCommand({type:'dictationfinish', id, count}) : Promise.resolve(false); }
  function stopDictation() { return state.activeRequest || uploading ? cancel() : dictationCommand({type:'dictationstop'}); }
  let stopping=null;
  function stopDictationAndDrain(){
    if(stopping)return stopping;
    stopping=(async()=>{
      // Cancellation acceptance is not settlement. Hold the stop lifetime until
      // the actual request and native upload are gone, then stop the host too.
      if(state.activeRequest||uploading){await stopDictation();if(!await waitDrained())return false;}
      if(!await stopDictation())return false;
      return await waitDrained() && state.completion?.outcome==='completed';
    })().finally(()=>{stopping=null;});return stopping;
  }
  function dictationAudio(id, index, samples) {
    if (!dictationID(id) || !Number.isInteger(index) || index < 0 || index >= 8) return Promise.resolve(false);
    return uploadAudio(samples, {type:'dictationbegin', id, index});
  }
  async function nativeAudio(id, dictation) {
    if (!dictationID(id) || typeof dictation !== 'boolean' || !alive || uploading || busy || waiting || state.phase !== 'ready' || state.activeRequest || state.queued) return false;
    const owner={cancelled:false}; uploading=owner;cancelled=false;
    try {
      const accepted=await command(null,{id,dictation});
      // Cancellation can precede admission identity. Once the native transaction
      // settles, cancel the actual Node request, never release it speculatively.
      if(owner.cancelled && alive && state.activeRequest && !owner.cancelWithIdentity && !busy) await command({type:'cancel',request:state.activeRequest});
      return accepted && !owner.cancelled;
    } finally {if(uploading===owner)uploading=null;later();checkDrained();}
  }
  function audio(samples) { return uploadAudio(samples, {type:'audiobegin'}); }
  async function uploadAudio(samples, begin) {
    if (!alive || uploading || busy || waiting || state.phase !== 'ready' || state.activeRequest || state.queued
        || !(samples instanceof Float32Array) || samples.length < 800 || samples.length > 384000) return false;
    // Own capacity before copying or publishing. A caller may reuse its capture buffer.
    const owner = { cancelled: false }; uploading = owner; cancelled = false;
    try {
      const copy = new Float32Array(samples);
      for (const sample of copy) if (!Number.isFinite(sample) || Math.abs(sample) > 2) return false;
      // Explicit little endian, independent of the renderer host's byte order.
      const bytes = new Uint8Array(copy.length * 4), view = new DataView(bytes.buffer);
      for (let i = 0; i < copy.length; i++) view.setFloat32(i * 4, copy[i], true);
      if (!await command({ ...begin, bytes: bytes.length })) return false;
      const request = state.activeRequest;
      if (!Number.isSafeInteger(request) || request < 1) { fail(); return false; }
      if (owner.cancelled) {
        // Begin had no request identity when cancel was requested. It is known now.
        if (!owner.cancelWithIdentity && alive && !busy && state.phase === 'ready') await command({ type: 'cancel', request });
        return false;
      }
      for (let offset = 0; offset < bytes.length; offset += 32768) {
        if (!alive || owner.cancelled || cancelled || state.activeRequest !== request) return false;
        const part = bytes.subarray(offset, Math.min(offset + 32768, bytes.length));
        let binary = ''; for (const value of part) binary += String.fromCharCode(value);
        if (!await command({ type: 'audiochunk', request, offset, data: btoa(binary) })) return false;
      }
      if (!alive || owner.cancelled || cancelled || state.activeRequest !== request) return false;
      return await command({ type: 'audiocommit', request });
    } finally {
      if (uploading === owner) uploading = null;
      later();checkDrained();
    }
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
    if (alive && uploading && !state.activeRequest && !uploading.cancelled) {
      uploading.cancelled = true; cancelled = true; return Promise.resolve(true);
    }
    if (uploading) uploading.cancelled = true;
    if (!alive || !state.activeRequest || cancelled) return Promise.resolve(false);
    const request = state.activeRequest;
    if (uploading) uploading.cancelWithIdentity = true;
    cancelled = true; waiting = null; ackIntent = null; update({ event: null });
    if (busy) { cancelIntent = request; return Promise.resolve(true); }
    return command({ type: 'cancel', request });
  }
  function dispose() { alive = false; waiting = null; cancelIntent = null; ackIntent = null; unschedule(timer); checkDrained(); }
  return { open, text, audio, nativeAudio, configureAudio, configureDictation, prepareDictation, finishDictation, stopDictation, stopDictationAndDrain, dictationAudio, configure, history, historyDetail, clearHistory, inventory, storage, restore, recover: id => restore(id, true), commit, cancel, dispose };
}

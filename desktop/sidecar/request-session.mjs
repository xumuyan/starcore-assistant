import { createAudioUpload, validAudioLength } from './audio-upload.mjs';
import { validAudioOptions } from './audio-options.mjs';
import { validDetailRequest, validHistoryDetail } from '../history-detail.mjs';
import { validHistoryQuery } from '../history-query.mjs';
// Private, bounded request/event protocol. No renderer or production data access.
import { inventoryRetainedSessions } from './retained-inventory.mjs';
import { validInventory } from './inventory-event.mjs';
import { validRetainedSession } from './retained-session.mjs';
import { validHistoryPage } from './history-page.mjs';
import { validChatOptions } from './chat-options.mjs';
import { recoverSession } from './recover-session.mjs';
import { randomUUID } from 'node:crypto';
import { createServiceAdapter } from './service-adapter.mjs';

const LIMIT = 65_536, EVENT_LIMIT = 32, QUEUE_BYTES = 131_072;
const uuid = value => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
const positive = n => Number.isSafeInteger(n) && n > 0;
export function createRequestSession({ root, makeAdapter = createServiceAdapter, inventory = inventoryRetainedSessions } = {}) {
  const session = randomUUID();
  let phase = 'starting', command = 0, request = 0, revision = 0;
  let active, operation, closing, delivered, bytes = 0, events = [], failed = false;
  let completion = null, cancellationFailed = false;
  let candidate, recoveryAbort, inventoryAbort;
  const emit = event => {
    if (phase !== 'ready' || !active || active.cancelled || failed) return;
    // Explicit projection only. Never forward settings, paths, keys or raw errors.
    let value;
    if (event.type === 'inventory' && validInventory(event)) {
      value = { type: 'inventory', authenticated: false, candidates: event.candidates.map(({ id, layout }) => ({ id, layout, authenticated: false })) };
    } else if (event.type === 'storage' && validRetainedSession(event.id)) {
      value = { type: 'storage', id: event.id };
    } else if (event.type === 'message' && ['user', 'assistant'].includes(event.role) && typeof event.content === 'string') {
      value = { type: 'message', role: event.role, content: event.content };
    } else if (event.type === 'historydetail' && validHistoryDetail(event.detail)) {
      const { row, offset, total, role, content, next } = event.detail;
      value = { type: 'historydetail', detail: { row, offset, total, role, content, next } };
    } else if (event.type === 'history' && validHistoryPage(event)) {
      value = { type: 'history', messages: event.messages.map(row => ({ id: row.id, role: row.role, content: row.content, truncated: row.truncated })), before: event.before, next: event.next, ...(event.query ? { query: event.query } : {}) };
    } else if (['dictationReady', 'dictationState', 'dictationResult', 'dictationError', 'dictationNotice'].includes(event.type)) {
      if (!uuid(event.id) || event.id !== active.dictationID) return;
      if (event.type === 'dictationReady') value = { type: event.type, id: event.id };
      else if (event.type === 'dictationState' && ['loading', 'recording', 'transcribing', 'polishing', 'cancelled'].includes(event.name)) value = { type: event.type, id: event.id, name: event.name };
      else if (event.type === 'dictationResult' && typeof event.text === 'string' && event.text.length <= 8000 && Buffer.byteLength(event.text) <= 24000) value = { type: event.type, id: event.id, text: event.text };
      else if (event.type === 'dictationError' || event.type === 'dictationNotice') value = { type: event.type, id: event.id, code: event.type === 'dictationError' ? 'dictation-error' : 'dictation-notice' };
      else { overflow(); return; }
    } else if (event.type === 'state'  && typeof event.name === 'string') {
      value = { type: 'state', name: event.name.slice(0, 32) };
    } else if (event.type === 'error') value = { type: 'error', code: 'service-error' };
    else return;
    if (!Number.isSafeInteger(revision + 1)) { overflow(); return; }
    const frame = Object.freeze({ session, request: active.id, revision: ++revision, ...value });
    const size = Buffer.byteLength(JSON.stringify(frame));
    if (size > LIMIT / 2 || events.length >= EVENT_LIMIT || bytes + size > QUEUE_BYTES) { overflow(); return; }
    events.push({ frame, size }); bytes += size;
  };
  let adapter = makeAdapter({ root, emit });
  async function discover(current) {
    if (adapter.status().network) throw new Error('offline inventory required');
    inventoryAbort = new AbortController();
    try {
      const result = await inventory(root, { signal: inventoryAbort.signal });
      if (!validInventory(result)) throw new Error('invalid inventory');
      if (!current.cancelled && phase === 'ready') emit({ ...result, type: 'inventory' });
    } finally { inventoryAbort = undefined; }
  }
  async function recover(id, current) {
    if (adapter.status().network || id === adapter.retainedSession()) throw new Error('offline inactive source required');
    recoveryAbort = new AbortController();
    try {
      const copied = await recoverSession(root, id, { signal: recoveryAbort.signal });
      if (!current.cancelled && phase === 'ready') await restore(copied, current);
    } finally { recoveryAbort = undefined; }
  }
  async function restore(id, current) {
    if (adapter.status().network) throw new Error('disable network before restore');
    if (id === adapter.retainedSession()) { emit({ type: 'storage', id }); return; }
    let promoted = false;
    const next = makeAdapter({ root, resume: id, emit(event) { if (promoted) emit(event); } });
    candidate = next;
    try {
      await next.start();
      if (current.cancelled || phase !== 'ready') return;
      // Atomic authority switch. Cancellation after this point is not rollback.
      const previous = adapter; adapter = next; promoted = true; candidate = undefined;
      await previous.close();
      emit({ type: 'storage', id: adapter.retainedSession() });
    } finally {
      if (!promoted) await next.close();
      candidate = undefined;
    }
  }
  function discardUpload(current) {
    current?.upload?.discard();
    if (current) { current.upload = undefined; current.uploadReady?.resolve(); }
  }
  function clear() { events = []; bytes = 0; delivered = undefined; }
  function overflow() {
    failed = true; clear();
    if (active) { active.cancelled = true; discardUpload(active); }
    recoveryAbort?.abort(); inventoryAbort?.abort(); cancelAdapter(active); void candidate?.close().catch(() => {});
  }
  function cancelAdapter(current) {
    if (!current || current.cancellation) return;
    const completion = Promise.withResolvers();
    current.cancellation = completion.promise;
    const fail = () => { current.cancelFailed = true; cancellationFailed = true; completion.resolve(); };
    try { Promise.resolve(adapter.cancel()).then(completion.resolve, fail); }
    catch { fail(); }
  }
  function snapshot() {
    return { session, phase, activeRequest: active?.id ?? null, completion, queued: events.length };
  }
  async function start() {
    if (phase !== 'starting') throw new Error('session retired');
    try {
      await adapter.start();
      if (phase === 'starting') phase = 'ready';
      return snapshot();
    } catch { await close(); throw new Error('session unavailable'); }
  }
  function execute(input) {
    if (phase !== 'ready' || failed) throw new Error('session unavailable');
    if (!input || typeof input !== 'object' || Array.isArray(input) || input.session !== session || !positive(input.sequence) || input.sequence !== command + 1) throw new Error('invalid command identity');
    const keys = { configuredictation: ['enabled'], dictationprepare: ['id'], dictationbegin: ['id', 'index', 'bytes'], dictationfinish: ['id', 'count'], dictationstop: [], configureaudio: ['enabled', 'modelPath'], audiobegin: ['bytes'], audiochunk: ['request', 'offset', 'data'], audiocommit: ['request'], historydetail: ['row', 'offset'], clearhistory: ['id', 'confirmed'], inventory: [], storage: [], restore: ['id'], recover: ['id'], history: ['before', 'query'], configure: ['enabled', 'key', 'model'], text: ['text'], poll: [], ack: ['request', 'revision'], cancel: ['request'] }[input.type];
    if (!keys || Object.keys(input).some(key => !['session', 'sequence', 'type', ...keys].includes(key))) throw new Error('invalid command');
    if (['configuredictation', 'dictationprepare', 'dictationfinish', 'dictationbegin'].includes(input.type)) input = { ...input };
    if (input.type === 'audiochunk' || input.type === 'audiocommit') {
      if (!active || active.cancelled || active.id !== input.request || !active.upload) throw new Error('invalid audio request');
      if (input.type === 'audiochunk') active.upload.append(input.offset, input.data);
      else { const value = active.upload.take(); active.upload = undefined; active.uploadReady.resolve(value); }
    } else if (['audiobegin', 'dictationbegin'].includes(input.type)) {
      if (active || events.length) throw new Error('request still draining or unacknowledged');
      const dictating = input.type === 'dictationbegin';
      if (dictating && (!uuid(input.id) || !Number.isInteger(input.index) || input.index < 0 || input.index >= 8)) throw new Error('invalid dictation chunk');
      if (!validAudioLength(input.bytes)) throw new Error('invalid audio length');
      if (adapter.status().audio !== true) throw new Error('audio unavailable');
      if (!positive(request + 1)) throw new Error('request exhausted');
      const upload = createAudioUpload(input.bytes), uploadReady = Promise.withResolvers();
      active = { id: ++request, cancelled: false, upload, uploadReady, ...(dictating ? { dictationID: input.id } : {}) }; completion = null;
      const current = active;
      operation = uploadReady.promise.then(value => {
        if (!current.cancelled && phase === 'ready') return dictating ? adapter.dictation({ type: 'dictationChunk', id: input.id, index: input.index, audio: value }) : adapter.audio(value);
      }).then(() => finish(current, 'completed'), () => finish(current, 'failed'));
    } else if (['configuredictation', 'dictationprepare', 'dictationfinish', 'dictationstop', 'configureaudio', 'historydetail', 'clearhistory', 'text', 'configure', 'history', 'restore', 'recover', 'storage', 'inventory'].includes(input.type)) {
      if (active || events.length) throw new Error('request still draining or unacknowledged');
      const recovering = input.type === 'recover', restoring = input.type === 'restore' || recovering, storage = input.type === 'storage';
      if (restoring && !validRetainedSession(input.id)) throw new Error('invalid retained session');
      const detail = input.type === 'historydetail';
      if (detail && !validDetailRequest(input.row, input.offset)) throw new Error('invalid detail cursor');
      const clearing = input.type === 'clearhistory';
      if (clearing && (!validRetainedSession(input.id) || input.confirmed !== true)) throw new Error('invalid clear confirmation');
      const discovering = input.type === 'inventory';
      const history = input.type === 'history';
      if (history && input.query !== undefined && !validHistoryQuery(input.query)) throw new Error('invalid history query');
      if (history && !positive(input.before)) throw new Error('invalid history cursor');
      const dictationConfig = input.type === 'configuredictation';
      const preparingDictation = input.type === 'dictationprepare', finishingDictation = input.type === 'dictationfinish';
      const stoppingDictation = input.type === 'dictationstop';
      const dictationCommand = dictationConfig || preparingDictation || finishingDictation || stoppingDictation;
      if (dictationConfig && typeof input.enabled !== 'boolean') throw new Error('invalid dictation configuration');
      if ((preparingDictation || finishingDictation) && !uuid(input.id)) throw new Error('invalid dictation identity');
      if (finishingDictation && (!Number.isInteger(input.count) || input.count < 1 || input.count > 8)) throw new Error('invalid dictation count');
      const audioConfig = input.type === 'configureaudio';
      if (audioConfig && !validAudioOptions({ enabled: input.enabled, modelPath: input.modelPath })) throw new Error('invalid audio configuration');
      const configuring = input.type === 'configure';
      if (configuring && !validChatOptions({ enabled: input.enabled, key: input.key, model: input.model })) throw new Error('invalid chat configuration');
      if (!positive(request + 1)) throw new Error('request exhausted');
      if (!dictationCommand && !audioConfig && !detail && !clearing && !discovering && !restoring && !storage && !configuring && !history && (typeof input.text !== 'string' || !input.text.trim() || input.text.length > 8000 || Buffer.byteLength(input.text) > 24_000 || !positive(request + 1))) throw new Error('invalid text');
      active = { id: ++request, cancelled: false, ...((preparingDictation || finishingDictation) ? { dictationID: input.id } : {}) }; completion = null;
      const current = active;
      // Reserve identity before running service callbacks; cancellation can arrive
      // while the actual Promise is pending, without freeing its slot prematurely.
      operation = Promise.resolve().then(() => {
        if (!current.cancelled && phase === 'ready') return dictationConfig ? adapter.configureDictation(input.enabled) : stoppingDictation ? adapter.cancel() : preparingDictation ? adapter.dictation({ type: 'dictationPrepare', id: input.id }) : finishingDictation ? adapter.dictation({ type: 'dictationFinish', id: input.id, count: input.count }) : audioConfig ? adapter.configureAudio({ enabled: input.enabled, modelPath: input.modelPath }) : detail ? adapter.historyDetail(input.row, input.offset) : clearing ? adapter.clearHistory(input.id, input.confirmed) : discovering ? discover(current) : recovering ? recover(input.id, current) : restoring ? restore(input.id, current) : storage ? emit({ type: 'storage', id: adapter.retainedSession() }) : history ? adapter.readHistory(input.before, input.query ?? '') : configuring ? adapter.configureChat({ enabled: input.enabled, key: input.key, model: input.model }) : adapter.text(input.text);
      }).then(() => finish(current, 'completed'), () => finish(current, 'failed'));
    } else if (input.type === 'cancel') {
      if (!positive(input.request) || input.request !== request) throw new Error('invalid cancellation');
      if (active) {
        if (!active.cancelled) { active.cancelled = true; discardUpload(active); clear(); recoveryAbort?.abort(); inventoryAbort?.abort(); cancelAdapter(active); void candidate?.close().catch(() => {}); }
      } else if (completion?.request === input.request) {
        // Completion can win the transport race. Retire pending presentation,
        // but never rewrite completed/failed as cancelled or roll back history.
        clear();
      } else throw new Error('invalid cancellation');
    } else if (input.type === 'ack') {
      const head = events[0];
      if (!head || delivered !== head.frame.revision || input.request !== head.frame.request || input.revision !== head.frame.revision) throw new Error('invalid acknowledgement');
      bytes -= head.size; events.shift(); delivered = undefined;
    }
    command = input.sequence;
    let event = null;
    if (input.type === 'poll' && events[0]) { event = events[0].frame; delivered = event.revision; }
    return { sequence: command, ...snapshot(), event };
  }
  async function finish(current, outcome) {
    if (current.cancellation) await current.cancellation;
    completion = Object.freeze({ request: current.id, outcome: current.cancelFailed ? 'failed' : current.cancelled ? 'cancelled' : outcome });
    if (active === current) active = undefined;
  }
  function close() {
    if (closing) return closing;
    phase = 'draining'; recoveryAbort?.abort(); inventoryAbort?.abort(); clear(); if (active) { active.cancelled = true; discardUpload(active); }
    // Install closing before invoking adapter callbacks, including synchronous ones.
    closing = Promise.resolve().then(async () => {
      const results = await Promise.allSettled([Promise.resolve().then(() => adapter.close()), Promise.resolve().then(() => candidate?.close()), operation]);
      phase = 'closed';
      if (cancellationFailed || results.some(result => result.status === 'rejected')) throw new Error('session close failed');
      return snapshot();
    });
    return closing;
  }
  return Object.freeze({ session, start, execute, close });
}

export const REQUEST_LINE_LIMIT = LIMIT;

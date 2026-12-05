import { AssistantDictationHost } from '../../src/assistant-dictation-host.mjs';
import { validAudioOptions, validAudioFrame } from './audio-options.mjs';
import { InitializationCleanupError } from '../../src/initialization-cleanup.mjs';
// Explicit isolated service integration; network remains opt-in per session.
// Construction/import performs no disk/network/audio work. The native owner must
// retain its isolation lease until close() resolves; cancellation is not drain.
import { lstatSync, realpathSync, mkdtempSync } from 'node:fs';
import { basename, isAbsolute, join } from 'node:path';
import { validChatOptions, boundedChatFetch } from './chat-options.mjs';
import { validateInWorker } from './restore-worker.mjs';
import { validRetainedSession } from './retained-session.mjs';
import { validHistoryQuery } from '../history-query.mjs';
import { readHistoryDetail } from './read-history-detail.mjs';
import { searchHistory } from './search-history.mjs';
import { AssistantService } from '../../src/assistant-service.mjs';

export function createServiceAdapter({ root, emit, resume, createASR } = {}) {
  if (typeof root !== 'string' || !isAbsolute(root) || typeof emit !== 'function') throw new Error('explicit root and event sink required');
  if (resume !== undefined && !validRetainedSession(resume)) throw new Error('invalid retained session');
  if (createASR !== undefined && typeof createASR !== 'function') throw new Error('invalid audio factory');
  let asr, dictationHost, audioEnabled = false;
  let retained;
  let cleanupFailed = false, cleanupFailure;
  async function releaseASR() {
    const owned = asr; asr = undefined;
    if (!owned) return;
    try { await owned.dispose(); } catch (error) {
      if (!cleanupFailed) { cleanupFailed = true; cleanupFailure = error; }
    }
  }
  function releaseService() {
    // Retire ownership before cleanup callbacks; an uncertain close is never retried.
    const owned = service; service = undefined;
    if (!owned) return;
    const failed = error => { if (!cleanupFailed) { cleanupFailed = true; cleanupFailure = error; } };
    try { owned.keys = {}; } catch (error) { failed(error); }
    try { owned.memory.close(); } catch (error) { failed(error); }
  }
  let phase = 'disabled', service, pending, closing, sessionDir, starting;
  const startupAbort = new AbortController();
  let network = false, configuring = false, cancellation, cancellationFailed = false, cancellationFailure;
  const chatFetch = boundedChatFetch();
  let acceptingEvents = false, generation = 0, activeGeneration, textOutcome;
  const status = () => Object.freeze({ phase, network, audio: audioEnabled, codex: false });
  const sink = event => {
    if (!acceptingEvents || (activeGeneration !== undefined && activeGeneration !== generation)) return;
    if (textOutcome && event.type === 'state' && event.name === 'error') textOutcome.failed = true;
    // A broken presentation sink must not skip database cleanup or abort drain.
    try { emit(event); } catch { /* caller owns delivery/ACK; no retry here */ }
  };
  function ready() { if (phase !== 'ready') throw new Error('service not ready'); }
  async function start() {
    if (phase !== 'disabled') throw new Error('service already started or retired');
    phase = 'starting';
    // Reserve startup before any service callback can synchronously call close.
    starting = Promise.resolve().then(async () => {
      try {
        startupAbort.signal.throwIfAborted();
        const stat = lstatSync(root);
        if (!stat.isDirectory() || stat.isSymbolicLink() || stat.uid !== process.getuid() || (stat.mode & 0o777) !== 0o700 || realpathSync(root) !== root) throw new Error('private canonical root required');
        // Restore only an explicit isolated ID after read-only validation.
        sessionDir = resume === undefined ? mkdtempSync(join(root, 'service-')) : await validateInWorker(root, resume, { signal: startupAbort.signal });
        startupAbort.signal.throwIfAborted();
        if (createASR) {
          asr = createASR();
          if (!asr || ['load', 'transcribe', 'dispose'].some(name => typeof asr[name] !== 'function')) throw new Error('invalid audio capability');
        }
        service = new AssistantService({
          dir: sessionDir, emit: sink, migrateRequests: false,
          codexDatabase: join(sessionDir, 'disabled-codex.sqlite'),
          getTargets: () => [], getLatest: () => null, getThread: () => null, getProjectThread: () => null,
          submit: async () => { throw new Error('Codex disabled'); },
          fetchRequest: (...args) => { if (!network) throw new Error('network disabled'); return chatFetch(...args); },
          asr: asr ?? Object.freeze({ load: async () => { throw new Error('audio disabled'); }, transcribe: async () => { throw new Error('audio disabled'); } }),
        });
        dictationHost = new AssistantDictationHost({ assistant: service, asr: service.asr, emit: sink,
          prepareASR: async () => { if (await service.prepareASR() === false) throw new Error('audio preparation cancelled'); },
          fetchRequest: () => { throw new Error('dictation network disabled'); } });
        acceptingEvents = true;
        await service.configure({ speak: false, autoListen: false, target: '', modelPath: join(sessionDir, 'disabled.gguf') }, {});
        // close() may have retired the adapter during configure's promise turn.
        if (phase === 'starting') { phase = 'ready'; retained = basename(sessionDir); }
        return status();
      } catch (error) {
        if (error instanceof InitializationCleanupError && !cleanupFailed) {
          cleanupFailed = true; cleanupFailure = error;
        }
        acceptingEvents = false;
        // A close owner must drain its cancellation before releasing this service.
        if (!closing) { await releaseASR(); if (!closing) releaseService(); }
        if (phase !== 'draining' && phase !== 'closed') phase = 'failed';
        throw new Error('isolated service start failed');
      }
    });
    return starting;
  }
  async function configureChat(options) {
    ready();
    if (pending || cancellation || dictationHost?.active) throw new Error('operation still draining');
    if (!validChatOptions(options)) throw new Error('invalid chat configuration');
    // Snapshot and reserve before dispatch: configure emits synchronous events
    // and can later become asynchronous without escaping close's drain slot.
    const { enabled, key, model } = options, acceptedGeneration = generation;
    configuring = true; network = false;
    pending = Promise.resolve().then(async () => {
      try {
        if (phase !== 'ready' || generation !== acceptedGeneration) throw new Error('service retiring or cancelled');
        activeGeneration = acceptedGeneration;
        await service.configure({ ...service.config, chatModel: model }, enabled ? { yunqiao: key } : {});
        if (phase !== 'ready' || generation !== acceptedGeneration) throw new Error('service retiring or cancelled');
        network = enabled;
        sink({ type: 'state', name: network ? 'network-enabled' : 'network-disabled' });
        return status();
      } catch (error) {
        network = false; service.keys = {};
        throw error;
      }
    }).finally(() => { pending = undefined; activeGeneration = undefined; configuring = false; });
    return pending;
  }
  async function configureAudio(options) {
    ready();
    if (pending || cancellation || dictationHost?.active) throw new Error('operation still draining');
    if (!validAudioOptions(options)) throw new Error('invalid audio configuration');
    if (!asr) throw new Error('audio unavailable');
    const { enabled, modelPath } = options, acceptedGeneration = generation;
    audioEnabled = false; service.listening = false;
    pending = Promise.resolve().then(async () => {
      try {
        if (phase !== 'ready' || generation !== acceptedGeneration) throw new Error('service retiring or cancelled');
        activeGeneration = acceptedGeneration;
        await service.configure({ ...service.config, modelPath: enabled ? modelPath : join(sessionDir, 'disabled.gguf') }, service.keys);
        if (phase !== 'ready' || generation !== acceptedGeneration) throw new Error('service retiring or cancelled');
        if (enabled && await service.prepareASR() === false) throw new Error('audio preparation cancelled');
        if (phase !== 'ready' || generation !== acceptedGeneration) throw new Error('service retiring or cancelled');
        service.listening = audioEnabled = enabled;
        sink({ type: 'state', name: enabled ? 'audio-enabled' : 'audio-disabled' });
        return status();
      } catch (error) { audioEnabled = false; service.listening = false; throw error; }
    }).finally(() => { pending = undefined; activeGeneration = undefined; });
    return pending;
  }
  // Explicit session opt-in; wire commands retain the same shared-ASR ownership.
  async function configureDictation(enabled) {
    ready();
    if (pending || cancellation || dictationHost?.active) throw new Error('operation still draining');
    if (typeof enabled !== 'boolean') throw new Error('invalid dictation configuration');
    if (enabled && (!asr || !audioEnabled)) throw new Error('audio disabled');
    const acceptedGeneration = generation;
    pending = Promise.resolve().then(async () => {
      if (phase !== 'ready' || generation !== acceptedGeneration) throw new Error('service retiring or cancelled');
      activeGeneration = acceptedGeneration;
      await service.configure({ ...service.config, dictationEnabled: enabled, dictationPolish: false }, service.keys);
      if (phase !== 'ready' || generation !== acceptedGeneration) throw new Error('service retiring or cancelled');
      sink({ type: 'state', name: enabled ? 'dictation-enabled' : 'dictation-disabled' });
    }).finally(() => { pending = undefined; activeGeneration = undefined; });
    return pending;
  }
  function dictation(event) {
    ready();
    if (pending || cancellation) throw new Error('operation still draining');
    if (!audioEnabled || !service.config.dictationEnabled) throw new Error('dictation disabled');
    const keys = event && typeof event === 'object' && !Array.isArray(event) ? Object.keys(event).sort().join(',') : '';
    const validID = typeof event?.id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(event.id);
    const valid = validID && (
      event.type === 'dictationPrepare' && keys === 'id,type' ||
      event.type === 'dictationChunk' && keys === 'audio,id,index,type' && Number.isInteger(event.index) && event.index >= 0 && event.index < 8 && validAudioFrame(event.audio) && event.audio.length <= 1536000 ||
      event.type === 'dictationFinish' && keys === 'count,id,type' && Number.isInteger(event.count) && event.count >= 1 && event.count <= 8);
    if (!valid) throw new Error('invalid dictation event');
    const snapshot = { ...event }, acceptedGeneration = generation;
    pending = Promise.resolve().then(async () => {
      if (phase !== 'ready' || generation !== acceptedGeneration) throw new Error('service retiring or cancelled');
      activeGeneration = acceptedGeneration;
      await dictationHost.handle(snapshot);
    }).finally(() => { pending = undefined; activeGeneration = undefined; });
    return pending;
  }
  function audio(value) {
    ready();
    if (pending || cancellation || dictationHost?.active) throw new Error('operation still draining');
    if (!audioEnabled) throw new Error('audio disabled');
    if (!validAudioFrame(value)) throw new Error('invalid audio frame');
    const acceptedGeneration = generation;
    pending = Promise.resolve().then(async () => {
      if (phase !== 'ready' || generation !== acceptedGeneration) throw new Error('service retiring or cancelled');
      activeGeneration = acceptedGeneration;
      const outcome = textOutcome = { failed: false };
      await service.audio(value);
      if (outcome.failed) throw new Error('isolated audio failed');
    }).finally(() => { textOutcome = undefined; pending = undefined; activeGeneration = undefined; });
    return pending;
  }
  function text(value) {
    ready();
    if (pending || cancellation || dictationHost?.active) throw new Error('operation still draining');
    if (typeof value !== 'string' || !value.trim() || value.length > 8000) throw new Error('invalid text');
    // Reserve before executing: an event callback cannot reenter another command.
    const acceptedGeneration = generation;
    pending = Promise.resolve().then(() => {
      if (phase !== 'ready' || generation !== acceptedGeneration) throw new Error('service retiring or cancelled');
      activeGeneration = acceptedGeneration;
      // Legacy text() reports handled failures as state events, not rejection.
      // Observe only this operation; a nonfatal error notice alone is not failure.
      const outcome = textOutcome = { failed: false };
      return Promise.resolve(service.text(value, 'chat')).then(() => {
        if (outcome.failed) throw new Error('isolated text failed');
      });
    }).finally(() => { textOutcome = undefined; pending = undefined; activeGeneration = undefined; });
    return pending;
  }
  function cancel() {
    ready();
    // Cancel invalidates results, but pending stays occupied until completion.
    generation++; audioEnabled = false; service.listening = false; if (configuring) { network = false; service.keys = {}; }
    return cancelService();
  }
  function cancelService() {
    if (cancellation) return cancellation;
    // Reserve before synchronous callbacks/thenable access; observe failure now.
    const completion = Promise.withResolvers();
    const owned = cancellation = completion.promise;
    owned.catch(() => {});
    const fail = error => {
      if (!cancellationFailed) { cancellationFailed = true; cancellationFailure = error; }
      network = false; acceptingEvents = false; audioEnabled = false;
      if (service) service.listening = false;
      if (phase === 'ready') phase = 'failed';
      completion.reject(error);
    };
    try {
      let dictationFailure = false, dictationError;
      try { dictationHost?.cancel(); } catch (error) { dictationFailure = true; dictationError = error; }
      Promise.resolve(service?.cancel()).then(() => {
        if (dictationFailure) { fail(dictationError); return; }
        if (cancellation === owned) cancellation = undefined;
        completion.resolve(status());
      }, fail);
    } catch (error) { fail(error); }
    return owned;
  }
  function history() {
    ready();
    if (pending || cancellation || dictationHost?.active) throw new Error('operation still draining');
    service.historyPage();
  }
  function readHistory(before, query = '') {
    ready();
    if (pending || cancellation || dictationHost?.active) throw new Error('operation still draining');
    if (!validHistoryQuery(query)) throw new Error('invalid history query');
    if (!Number.isSafeInteger(before) || before < 1) throw new Error('invalid history cursor');
    // Never export vault metadata, paths or arbitrary service event fields.
    const found = query ? searchHistory(service.memory, before, query) : null;
    const rows = found ? found.rows : service.memory.page(before, 4);
    const messages = rows.map(row => {
      if (!Number.isSafeInteger(row.id) || row.id < 1 || !['user', 'assistant'].includes(row.role) || typeof row.content !== 'string') throw new Error('invalid history row');
      const characters = Array.from(row.content);
      return { id: row.id, role: row.role, content: characters.slice(0, 1000).join(''), truncated: characters.length > 1000 };
    });
    sink({ type: 'history', messages, before, next: found ? found.next : rows.length === 4 ? rows[0].id : null, ...(query ? { query } : {}) });
  }
  function historyDetail(row, offset) {
    ready();
    if (pending || cancellation || dictationHost?.active) throw new Error('operation still draining');
    sink({ type: 'historydetail', detail: readHistoryDetail(service.memory, row, offset) });
  }
  function clearHistory(id, confirmed) {
    ready();
    if (pending || cancellation || dictationHost?.active) throw new Error('operation still draining');
    if (network || confirmed !== true || !retained || id !== retained) throw new Error('offline current session confirmation required');
    const acceptedGeneration = generation;
    pending = Promise.resolve().then(() => {
      if (phase !== 'ready' || generation !== acceptedGeneration) throw new Error('service retiring or cancelled');
      // Only the explicitly confirmed current isolated database. No directory deletion.
      service.memory.clear();
      service.history = [];
      sink({ type: 'state', name: 'history-cleared' });
      sink({ type: 'history', messages: [], before: Number.MAX_SAFE_INTEGER, next: null });
    }).finally(() => { pending = undefined; });
    return pending;
  }
  function close() {
    if (closing) return closing;
    if (phase === 'closed') return Promise.resolve(status());
    phase = 'draining'; acceptingEvents = false; network = false; audioEnabled = false;
    if (service) service.listening = false;
    // Publish one completion before abort listeners or cancellation can reenter close.
    const completion = Promise.withResolvers();
    closing = completion.promise;
    let failed = false, failure;
    const recordFailure = error => { if (!failed) { failed = true; failure = error; } };
    try { startupAbort.abort(); } catch (error) { recordFailure(error); }
    // Reuse an explicit cancellation already owned; never launch a duplicate.
    const cancelled = cancelService().catch(recordFailure);
    (async () => {
      try { await starting; } catch { /* start caller receives failure; drain still waits */ }
      try { await pending; } catch { /* original caller receives operation failure */ }
      await cancelled;
      if (cancellationFailed) recordFailure(cancellationFailure);
      try { await dictationHost?.drain(); } catch (error) { recordFailure(error); }
      await releaseASR();
      releaseService();
      if (cleanupFailed) recordFailure(cleanupFailure);
      phase = 'closed';
      if (failed) throw failure;
      return status();
    })().then(completion.resolve, completion.reject);
    return closing;
  }
  // Opaque local ID only; never automatically forwarded through event/wire IPC.
  const retainedSession = () => retained ?? null;
  return Object.freeze({ retainedSession, status, start, configureChat, configureAudio, configureDictation, dictation, audio, text, cancel, history, readHistory, historyDetail, clearHistory, close });
}

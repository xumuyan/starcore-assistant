import { assertRecoveryHistory } from './recovery-history-check.mjs';
import { checkRecoveryCommit } from './recovery-check.mjs';
import { checkConfiguration } from './configuration-check.mjs';
import { requestCheckStage } from './request-check-diagnostic.mjs';
import { waitForRequestCommit } from './request-commit-wait.mjs';
import { checkTextCompletion } from './request-completion-check.mjs';
import { queryStorageCommit } from './storage-check.mjs';
// Fixed synthetic text only. DOM input is not physical OS input acceptance.
let retainedCheck;
export async function runRequestSelfCheck(document) {
  const wait = predicate => waitForRequestCommit(document, predicate);
  await requestCheckStage('open', async () => {
  const open = document.querySelector('[data-request-open]');
  if (!open || open.disabled) throw new Error('request control unavailable');
  open.click();
  await wait(() => document.querySelector('[data-request-phase]')?.dataset.requestPhase === 'ready');
  });
  // Fixed synthetic path only; default bootstrap has no ASR factory and must fail.
  await requestCheckStage('enable', async () => {
    const state = document.querySelector('[data-request-phase]');
    const field = document.querySelector('[data-audio-model]');
    const enable = document.querySelector('[data-audio-enable]');
    const disable = document.querySelector('[data-audio-disable]');
    if (!field || !enable || !disable || !enable.disabled || disable.disabled || state.dataset.requestAudio !== '关闭') throw new Error('request control unavailable');
    const before = Number(state.dataset.requestCompletionId || 0);
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(field, '/synthetic/never-read.gguf');
    field.dispatchEvent(new Event('input', { bubbles: true }));
    await wait(() => !enable.disabled);
    enable.click();
    await wait(() => Number(state.dataset.requestCompletionId) > before && state.dataset.requestComplete === 'failed'
      && state.dataset.requestActive === '' && state.dataset.requestQueued === '0' && state.dataset.requestTransportPending === 'false');
    if (field.value !== '' || state.dataset.requestAudio !== '未启用或状态未确认，请停止通信') throw new Error('unexpected text completion');
  });
  // Synthetic credential only: enable never sends a request by itself. Disable
  // and drain configuration before any text, so this check cannot call gateway.
  await requestCheckStage('enable', async () => {
  const key = document.querySelector('[data-request-key]');
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(key, 'synthetic-webview-key');
  key.dispatchEvent(new Event('input', { bubbles: true }));
  await wait(() => !document.querySelector('[data-request-enable]').disabled);
  await checkConfiguration(document, wait, true);
  if (key.value !== '') throw new Error('credential input retained');
  });
  await requestCheckStage('disable', async () => {
  // An unfinished model draft must not block turning an enabled network off.
  const model = document.querySelector('[data-request-model]');
  const before = document.querySelector('[data-request-phase]').dataset.requestCompletionId;
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(model, 'bad model');
  model.dispatchEvent(new Event('input', { bubbles: true }));
  await wait(() => model.getAttribute('aria-invalid') === 'true');
  if (!document.querySelector('[data-request-enable]').disabled
    || document.querySelector('[data-request-phase]').dataset.requestCompletionId !== before) throw new Error('unexpected text completion');
  await checkConfiguration(document, wait, false);
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(model, 'gpt-6-astra');
  model.dispatchEvent(new Event('input', { bubbles: true }));
  await wait(() => model.getAttribute('aria-invalid') === 'false');
  });
  async function readHistory(expected) {
    return requestCheckStage('history', async () => {
    const previous = document.querySelector('[data-request-history]').dataset.historyRevision;
    document.querySelector('[data-history-load]').click();
    await wait(() => document.querySelector('[data-request-history]').dataset.historyRevision !== previous
      && !document.querySelector('[data-history-load]').disabled);
    const rows = document.querySelector('[data-history-rows]');
    if (expected !== undefined && (expected ? !rows.textContent.includes(expected) : rows.children.length !== 0)) throw new Error('history commit mismatch');
    });
  }
  if (retainedCheck) {
  await requestCheckStage('restore', async () => {
    const field = document.querySelector('[data-storage-id]');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(field, retainedCheck);
    field.dispatchEvent(new Event('input', { bubbles: true }));
    await wait(() => !document.querySelector('[data-storage-restore]').disabled);
    document.querySelector('[data-storage-restore]').click();
    await wait(() => document.querySelector('[data-request-storage]').textContent === retainedCheck
      && !document.querySelector('[data-storage-query]').disabled);
  });
    await readHistory('synthetic WebView request');
  } else await readHistory(null);
  await requestCheckStage('storage', async () => { retainedCheck = await queryStorageCommit(document, wait); });
  await requestCheckStage('storage', async () => {
    const button = document.querySelector('[data-inventory-query]');
    const list = document.querySelector('[data-request-inventory]');
    if (!button || button.disabled || !list) throw new Error('request control unavailable');
    const previous = list.dataset.inventoryRevision;
    button.click();
    await wait(() => list.dataset.inventoryRevision !== previous && !button.disabled);
    const select = document.querySelector('[data-inventory-select]');
    if (select.disabled || select.value !== '') throw new Error('request identity changed');
    for (const id of [retainedCheck, 'service-Wal123', 'service-Jrn123']) {
      if (![...select.options].some(option => option.value === id && !option.disabled && option.textContent.includes('未认证'))) throw new Error('history commit mismatch');
    }
    const completed = document.querySelector('[data-request-phase]').dataset.requestCompletionId;
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(select, retainedCheck);
    select.dispatchEvent(new Event('change', { bubbles: true }));
    await wait(() => document.querySelector('[data-storage-id]').value === retainedCheck);
    if (document.querySelector('[data-request-phase]').dataset.requestCompletionId !== completed || document.querySelector('[data-request-storage]').textContent !== retainedCheck) throw new Error('request identity changed');
  });
  // Exercise the typed recovery command through the actual DOM/Rust path.
  // This deliberately missing candidate must fail without changing authority.
  await requestCheckStage('recover-missing', async () => {
  const recoveryId = document.querySelector('[data-storage-id]');
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(recoveryId, 'service-ZZ0000');
  recoveryId.dispatchEvent(new Event('input', { bubbles: true }));
  await wait(() => !document.querySelector('[data-storage-recover]').disabled);
  document.querySelector('[data-storage-recover]').click();
  await wait(() => document.querySelector('[data-request-phase]').dataset.requestComplete === 'failed'
    && !document.querySelector('[data-storage-query]').disabled);
  });
  await requestCheckStage('authority', async () => {
    if (await queryStorageCommit(document, wait) !== retainedCheck) throw new Error('failed recovery changed authority');
  });
  const value = 'synthetic WebView request';
  await requestCheckStage('text', async () => {
  const input = document.querySelector('[data-request-text]');
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await wait(() => !document.querySelector('[data-request-send]').disabled);
  document.querySelector('[data-request-send]').click();
  await wait(() => {
    const state = document.querySelector('[data-request-phase]');
    return state.dataset.requestComplete === 'completed' && state.dataset.requestQueued === '0'
      && document.querySelector('[data-request-role="user"]')?.textContent === value
      && !!document.querySelector('[data-request-role="assistant"]')?.textContent.trim();
  });
  });
  await readHistory(value);
  // Cancellation can lose to real completion before MutationObserver delivery.
  // Require the new request identity and drain, not a transient enabled button.
  await requestCheckStage('cancel-text', () => checkTextCompletion(document, wait, { cancel: true }));
  await requestCheckStage('resend', () => checkTextCompletion(document, wait));
  await requestCheckStage('history', async () => {
    // Ensure more than one four-row page using only offline synthetic requests.
    for (let i = 0; i < 3; i++) await checkTextCompletion(document, wait);
    await readHistory();
    const view = document.querySelector('[data-request-history]');
    const rows = document.querySelector('[data-history-rows]');
    const newest = rows.textContent;
    if (!document.querySelector('[data-history-newer]').disabled) throw new Error('history commit mismatch');
    async function navigate(selector) {
      const button = document.querySelector(selector), previous = view.dataset.historyRevision;
      if (button.disabled) throw new Error('history commit mismatch');
      button.click();
      await wait(() => view.dataset.historyRevision !== previous && !document.querySelector('[data-history-load]').disabled);
    }
    await navigate('[data-history-older]');
    if (Number(view.dataset.historyBefore) >= Number.MAX_SAFE_INTEGER) throw new Error('history commit mismatch');
    await navigate('[data-history-newer]');
    if (Number(view.dataset.historyBefore) !== Number.MAX_SAFE_INTEGER || rows.textContent !== newest
      || !document.querySelector('[data-history-newer]').disabled) throw new Error('history commit mismatch');
  });
  await requestCheckStage('history', async () => {
    const field = document.querySelector('[data-history-query-input]');
    const view = document.querySelector('[data-request-history]');
    async function search(query, found) {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(field, query);
      field.dispatchEvent(new Event('input', { bubbles: true }));
      await wait(() => !document.querySelector('[data-history-search]').disabled);
      const revision = view.dataset.historyRevision;
      document.querySelector('[data-history-search]').click();
      await wait(() => view.dataset.historyRevision !== revision && !document.querySelector('[data-history-search]').disabled);
      const rows = document.querySelector('[data-history-rows]');
      if (view.dataset.historyQuery !== query || (found ? !rows.textContent.includes(value) : rows.children.length !== 0)) throw new Error('history commit mismatch');
      if (!document.querySelector('[data-history-newer]').disabled) throw new Error('history commit mismatch');
    }
    await search('SYNTHETIC WebView request', true);
    await search('synthetic-no-match-97531', false);
    await readHistory(value);
    if (view.dataset.historyQuery !== '') throw new Error('history commit mismatch');
  });
  await requestCheckStage('history', async () => {
    const field = document.querySelector('[data-request-text]');
    const body = '🙂'.repeat(1000) + 'synthetic detail tail';
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(field, body);
    field.dispatchEvent(new Event('input', { bubbles: true }));
    await wait(() => !document.querySelector('[data-request-send]').disabled);
    await checkTextCompletion(document, wait);
    await readHistory();
    const view = document.querySelector('[data-history-detail-view]');
    async function navigate(button, offset, content) {
      const revision = view.dataset.detailRevision;
      if (!button || button.disabled) throw new Error('history commit mismatch');
      button.click();
      await wait(() => view.dataset.detailRevision !== revision && !document.querySelector('[data-history-load]').disabled);
      if (view.dataset.detailOffset !== String(offset) || document.querySelector('[data-history-detail-content]').textContent !== content) throw new Error('history commit mismatch');
    }
    // Select the last user row, not an older four-row page entry.
    const users = document.querySelectorAll('[data-history-role="user"] [data-history-detail]');
    await navigate(users[users.length - 1], 0, '🙂'.repeat(1000));
    await navigate(document.querySelector('[data-detail-next]'), 1000, 'synthetic detail tail');
    if (!document.querySelector('[data-detail-next]').disabled) throw new Error('history commit mismatch');
    await navigate(document.querySelector('[data-detail-previous]'), 0, '🙂'.repeat(1000));
    if (!document.querySelector('[data-detail-previous]').disabled) throw new Error('history commit mismatch');
  });
  for (const [candidate, expected] of [['service-Wal123','synthetic committed WAL history'], ['service-Jrn123','synthetic committed journal history']]) {
  await requestCheckStage('restore', async () => {
    const queryField = document.querySelector('[data-history-query-input]');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(queryField, 'synthetic recovery draft');
    queryField.dispatchEvent(new Event('input', { bubbles: true }));
    await wait(() => !document.querySelector('[data-history-search]').disabled);
    await checkRecoveryCommit(document, wait, candidate);
    if (document.querySelector('[data-history-detail-view]').dataset.detailRevision !== '') throw new Error('history commit mismatch');
    if (queryField.value !== '') throw new Error('history commit mismatch');
    await readHistory(expected);
    assertRecoveryHistory(document.querySelector('[data-history-rows]'), expected);
    if (!document.querySelector('[data-history-newer]').disabled) throw new Error('history commit mismatch');
    if (document.querySelector('[data-request-phase]').dataset.requestNetwork !== '关闭') throw new Error('history commit mismatch');
  });
  }
  await requestCheckStage('history', async () => {
    const id = await queryStorageCommit(document, wait);
    const field = document.querySelector('[data-history-clear-confirm]');
    const button = document.querySelector('[data-history-clear]');
    if (!button.disabled) throw new Error('clear confirmation missing');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(field, id);
    field.dispatchEvent(new Event('input', { bubbles: true }));
    await wait(() => !button.disabled);
    const before = document.querySelector('[data-request-phase]').dataset.requestCompletionId;
    button.click();
    await wait(() => {
      const state = document.querySelector('[data-request-phase]');
      return state.dataset.requestCompletionId !== before && state.dataset.requestComplete === 'completed'
        && state.dataset.requestQueued === '0' && state.dataset.requestTransportPending === 'false';
    });
    if (field.value !== '' || document.querySelector('[data-request-messages]').children.length
      || document.querySelector('[data-history-rows]').children.length
      || !document.querySelector('[data-history-newer]').disabled) throw new Error('clear history commit mismatch');
    await readHistory(null);
  });
}

import { queryStorageCommit } from './storage-check.mjs';
// Fixed synthetic text only. DOM input is not physical OS input acceptance.
let retainedCheck;
export async function runRequestSelfCheck(document) {
  async function wait(predicate) {
    if (predicate()) return;
    await new Promise((resolve, reject) => {
      const observer = new MutationObserver(() => { if (predicate()) { observer.disconnect(); clearTimeout(timer); resolve(); } });
      observer.observe(document.documentElement, { subtree: true, attributes: true, childList: true, characterData: true });
      const timer = setTimeout(() => { observer.disconnect(); reject(new Error('request commit timeout')); }, 4000);
    });
  }
  const open = document.querySelector('[data-request-open]');
  if (!open || open.disabled) throw new Error('request control unavailable');
  open.click();
  await wait(() => document.querySelector('[data-request-phase]')?.dataset.requestPhase === 'ready');
  // Synthetic credential only: enable never sends a request by itself. Disable
  // and drain configuration before any text, so this check cannot call gateway.
  const key = document.querySelector('[data-request-key]');
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(key, 'synthetic-webview-key');
  key.dispatchEvent(new Event('input', { bubbles: true }));
  await wait(() => !document.querySelector('[data-request-enable]').disabled);
  document.querySelector('[data-request-enable]').click();
  await wait(() => document.querySelector('[data-request-phase]').dataset.requestNetwork === '已启用'
    && !document.querySelector('[data-request-disable]').disabled);
  if (key.value !== '') throw new Error('credential input retained');
  document.querySelector('[data-request-disable]').click();
  await wait(() => document.querySelector('[data-request-phase]').dataset.requestNetwork === '关闭'
    && !document.querySelector('[data-request-disable]').disabled);
  async function readHistory(expected) {
    const previous = document.querySelector('[data-request-history]').dataset.historyRevision;
    document.querySelector('[data-history-load]').click();
    await wait(() => document.querySelector('[data-request-history]').dataset.historyRevision !== previous
      && !document.querySelector('[data-history-load]').disabled);
    const rows = document.querySelector('[data-history-rows]');
    if (expected ? !rows.textContent.includes(expected) : rows.children.length !== 0) throw new Error('history commit mismatch');
  }
  if (retainedCheck) {
    const field = document.querySelector('[data-storage-id]');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(field, retainedCheck);
    field.dispatchEvent(new Event('input', { bubbles: true }));
    await wait(() => !document.querySelector('[data-storage-restore]').disabled);
    document.querySelector('[data-storage-restore]').click();
    await wait(() => document.querySelector('[data-request-storage]').textContent === retainedCheck
      && !document.querySelector('[data-storage-query]').disabled);
    await readHistory('synthetic WebView request');
  } else await readHistory(null);
  retainedCheck = await queryStorageCommit(document, wait);
  // Exercise the typed recovery command through the actual DOM/Rust path.
  // This deliberately missing candidate must fail without changing authority.
  const recoveryId = document.querySelector('[data-storage-id]');
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(recoveryId, 'service-ZZ0000');
  recoveryId.dispatchEvent(new Event('input', { bubbles: true }));
  await wait(() => !document.querySelector('[data-storage-recover]').disabled);
  document.querySelector('[data-storage-recover]').click();
  await wait(() => document.querySelector('[data-request-phase]').dataset.requestComplete === 'failed'
    && !document.querySelector('[data-storage-query]').disabled);
  if (await queryStorageCommit(document, wait) !== retainedCheck) throw new Error('failed recovery changed authority');
  const input = document.querySelector('[data-request-text]');
  const value = 'synthetic WebView request';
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
  await readHistory(value);
  // Exercise the real control while the accepted request is still active in UI.
  // Node may already have completed; cancellation must not kill the session or
  // relabel a completed request as cancelled.
  document.querySelector('[data-request-send]').click();
  await wait(() => !document.querySelector('[data-request-cancel]').disabled);
  document.querySelector('[data-request-cancel]').click();
  await wait(() => {
    const state = document.querySelector('[data-request-phase]');
    return state.dataset.requestPhase === 'ready' && state.dataset.requestQueued === '0'
      && ['completed', 'cancelled'].includes(state.dataset.requestComplete)
      && document.querySelector('[data-request-cancel]').disabled;
  });
  document.querySelector('[data-request-send]').click();
  await wait(() => !document.querySelector('[data-request-cancel]').disabled);
  await wait(() => {
    const state = document.querySelector('[data-request-phase]');
    return state.dataset.requestComplete === 'completed' && state.dataset.requestQueued === '0'
      && document.querySelector('[data-request-cancel]').disabled;
  });

}

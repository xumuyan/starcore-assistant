// Actual recovery button, fresh request and storage publication, full transport drain.
export async function checkRecoveryCommit(document, wait, id, input = (field, value) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(field, value);
  field.dispatchEvent(new Event('input', { bubbles: true }));
}) {
  const field = document.querySelector('[data-storage-id]');
  const button = document.querySelector('[data-storage-recover]');
  const state = document.querySelector('[data-request-phase]');
  const storage = document.querySelector('[data-request-storage]');
  if (!field || !button || !state || !storage || !/^service-[A-Za-z0-9]{6}$/.test(id)) throw new Error('request control unavailable');
  input(field, id); await wait(() => !button.disabled);
  const before = Number(state.dataset.requestCompletionId || 0), revision = storage.dataset.storageRevision, previousId = storage.textContent;
  let request;
  button.click();
  await wait(() => {
    const s = state.dataset;
    if (s.requestPhase === 'error') throw new Error('unexpected text completion');
    for (const value of [s.requestActive,s.requestCompletionId]) {
      const n=Number(value);
      if (!Number.isSafeInteger(n) || n<=before) continue;
      if (request && n!==request) throw new Error('request identity changed');
      request=n;
    }
    if (!request || s.requestCompletionId !== String(request)) return false;
    if (s.requestComplete !== 'completed') throw new Error('unexpected text completion');
    return s.requestPhase==='ready' && s.requestActive==='' && s.requestQueued==='0' && s.requestTransportPending==='false'
      && !button.disabled && storage.dataset.storageRevision!==revision
      && /^service-[A-Za-z0-9]{6}$/.test(storage.textContent) && storage.textContent!==id && storage.textContent!==previousId;
  });
  return storage.textContent;
}

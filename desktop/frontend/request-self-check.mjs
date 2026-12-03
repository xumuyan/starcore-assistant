// Fixed synthetic text only. DOM input is not physical OS input acceptance.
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

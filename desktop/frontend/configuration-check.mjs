// Self-check only: a network label alone is not a fresh configuration receipt.
export async function checkConfiguration(document, wait, enabled) {
  const state = document.querySelector('[data-request-phase]');
  const button = document.querySelector(enabled ? '[data-request-enable]' : '[data-request-disable]');
  const idle = document.querySelector('[data-request-disable]');
  if (!state || !button || button.disabled || !idle) throw new Error('text control unavailable');
  const before = Number(state.dataset.requestCompletionId || 0);
  let request;
  function identify() {
    for (const value of [Number(state.dataset.requestActive || 0), Number(state.dataset.requestCompletionId || 0)]) {
      if (Number.isSafeInteger(value) && value > before) {
        if (request !== undefined && request !== value) throw new Error('request identity changed');
        request = value;
      }
    }
  }
  button.click();
  try {
    await wait(() => {
      identify();
      if (state.dataset.requestPhase === 'error') throw new Error('unexpected text completion');
      if (request === undefined || Number(state.dataset.requestCompletionId) !== request) return false;
      if (state.dataset.requestComplete !== 'completed') throw new Error('unexpected text completion');
      return state.dataset.requestActive === '' && state.dataset.requestQueued === '0'
        && state.dataset.requestTransportPending === 'false' && !idle.disabled
        && state.dataset.requestNetwork === (enabled ? '已启用' : '关闭');
    });
  } catch (error) {
    if (error?.message !== 'request commit timeout') throw error;
    // Closed categories, not values or an arbitrary error/DOM serialization.
    identify();
    const reason = request === undefined ? 'unaccepted'
      : state.dataset.requestTransportPending === 'true' ? 'transport'
      : state.dataset.requestActive !== '' ? 'operation'
      : state.dataset.requestQueued !== '0' ? 'events'
      : state.dataset.requestNetwork !== (enabled ? '已启用' : '关闭') ? 'network'
      : 'controls';
    throw new Error(`configuration deadline ${reason}`);
  }
  return request;
}

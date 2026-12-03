// Self-check only. An enabled cancel button is transient; completion identity
// survives observer coalescing. Never accept the previous request's outcome.
export async function checkTextCompletion(document, wait, { cancel = false } = {}) {
  const state = document.querySelector('[data-request-phase]');
  const send = document.querySelector('[data-request-send]');
  const cancelButton = document.querySelector('[data-request-cancel]');
  if (!state || !send || send.disabled || !cancelButton) throw new Error('text control unavailable');
  const before = Number(state.dataset.requestCompletionId || 0);
  let request, attemptedCancel = false;
  function identity() {
    const active = Number(state.dataset.requestActive || 0);
    const completed = Number(state.dataset.requestCompletionId || 0);
    for (const value of [active, completed]) {
      if (Number.isSafeInteger(value) && value > before) {
        if (request !== undefined && request !== value) throw new Error('request identity changed');
        request = value;
      }
    }
  }
  send.click();
  if (cancel) {
    await wait(() => {
      identity();
      return request !== undefined && (!cancelButton.disabled || Number(state.dataset.requestCompletionId) === request);
    });
    // Completion may already have won; never wait for a vanished active state.
    if (!cancelButton.disabled && Number(state.dataset.requestActive) === request) {
      cancelButton.click(); attemptedCancel = true;
    }
  }
  await wait(() => {
    identity();
    if (request === undefined || Number(state.dataset.requestCompletionId) !== request
      || state.dataset.requestActive !== '' || state.dataset.requestQueued !== '0' || !cancelButton.disabled || send.disabled) return false;
    if (state.dataset.requestPhase !== 'ready' || !['completed', ...(attemptedCancel ? ['cancelled'] : [])].includes(state.dataset.requestComplete)) {
      throw new Error('unexpected text completion');
    }
    return true;
  });
  return { request, attemptedCancel };
}

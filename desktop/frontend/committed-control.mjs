// Observe DOM commits, not background WebView timer polling. Deadline remains 4s.
export function waitForControlCommit(button, status, before, phase, outcome, {
  Observer = MutationObserver, schedule = setTimeout, cancel = clearTimeout,
} = {}) {
  return new Promise((resolve, reject) => {
    let timer, settled = false;
    const observer = new Observer(check);
    function finish(error) {
      if (settled) return;
      settled = true; observer.disconnect(); cancel(timer);
      if (error) reject(error); else resolve();
    }
    function check() {
      if (button.disabled || status.dataset.revision === before) return;
      if (status.dataset.phase !== phase || status.dataset.outcome !== outcome || !status.textContent.trim()) {
        finish(new Error('unexpected committed result'));
      } else finish();
    }
    observer.observe(status, { attributes: true, childList: true, subtree: true, characterData: true });
    observer.observe(button, { attributes: true, attributeFilter: ['disabled'] });
    timer = schedule(() => finish(new Error('control result timeout')), 4000);
    check(); // Also cover a synchronous commit before registration.
  });
}

// Click only our own fixed controls. Not OS input or a physical usability test.
export async function runSidecarSelfCheck(document, invoke, pause = ms => new Promise(resolve => setTimeout(resolve, ms)), exitCheck = false) {
  async function click(command, phase, outcome = '') {
    const button = document.querySelector(`[data-sidecar-command="${command}"]`);
    const status = document.querySelector('[data-sidecar-status]');
    if (!button || button.disabled || !status) throw new Error('control unavailable');
    const before = status.dataset.revision;
    button.click();
    for (let i = 0; i < 160; i++) {
      await pause(25);
      if (!button.disabled && status.dataset.revision !== before) {
        if (status.dataset.phase !== phase || status.dataset.outcome !== outcome || !status.textContent.trim()) throw new Error('unexpected committed result');
        return;
      }
    }
    throw new Error('control result timeout');
  }
  for (let i = 0; i < (exitCheck ? 1 : 2); i++) {
    await click('sidecar_start', 'ready');
    await click('sidecar_service_check', 'service-checked');
    await click('sidecar_ping', 'ready');
    if (!exitCheck) await click('sidecar_stop', 'stopped', 'graceful');
  }
  await invoke('sidecar_check_finish', { passed: true });
  if (exitCheck) {
    const quit = document.querySelector('[data-probe-quit]');
    if (!quit || quit.disabled) throw new Error('quit control unavailable');
    quit.click();
  }
}

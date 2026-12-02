import { runRequestSelfCheck } from './request-self-check.mjs';
import { waitForControlCommit } from './committed-control.mjs';
// Click only our own fixed controls. Not OS input or a physical usability test.
export async function runSidecarSelfCheck(document, invoke, wait = waitForControlCommit, exitCheck = false, requestCheck = runRequestSelfCheck) {
  async function click(command, phase, outcome = '') {
    const button = document.querySelector(`[data-sidecar-command="${command}"]`);
    const status = document.querySelector('[data-sidecar-status]');
    if (!button || button.disabled || !status) throw new Error('control unavailable');
    const before = status.dataset.revision;
    button.click();
    await wait(button, status, before, phase, outcome);
  }
  for (let i = 0; i < (exitCheck ? 1 : 2); i++) {
    await click('sidecar_start', 'ready');
    await click('sidecar_service_check', 'service-checked');
    await click('sidecar_ping', 'ready');
    if (!exitCheck) await requestCheck(document);
    if (!exitCheck) await click('sidecar_stop', 'stopped', 'graceful');
  }
  await invoke('sidecar_check_finish', { passed: true });
  if (exitCheck) {
    const quit = document.querySelector('[data-probe-quit]');
    if (!quit || quit.disabled) throw new Error('quit control unavailable');
    quit.click();
  }
}

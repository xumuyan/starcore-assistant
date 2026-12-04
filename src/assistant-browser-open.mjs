import { spawn } from 'node:child_process';
import { browserURL } from './assistant-browser.mjs';

export function openBrowserURL(value, { signal, platform = process.platform, launch = spawn } = {}) {
  const url = browserURL(value);
  if (platform !== 'darwin') return Promise.reject(new Error('browser platform unavailable'));
  if (signal?.aborted) return Promise.reject(new Error('browser request cancelled'));
  // LaunchServices chooses the system default handler. Never shell, -a, or user flags.
  // Do not kill/retry open on cancellation: a dispatched external effect is not reversible.
  return new Promise((resolve, reject) => {
    let child, failure;
    try { child = launch('/usr/bin/open', [url], { shell: false, stdio: 'ignore' }); }
    catch { reject(new Error('browser dispatch unavailable')); return; }
    child.once('error', () => { failure = true; });
    child.once('close', (code, signal) => {
      if (failure || code !== 0 || signal) reject(new Error('browser dispatch unconfirmed'));
      else resolve();
    });
  });
}

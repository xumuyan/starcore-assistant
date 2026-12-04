import { spawn } from 'node:child_process';
import { browserURL } from './assistant-browser.mjs';

const browsers = Object.freeze({ safari: 'com.apple.Safari', chrome: 'com.google.Chrome', firefox: 'org.mozilla.firefox', edge: 'com.microsoft.edgemac' });
export function openBrowserURL(value, { signal, browser, platform = process.platform, launch = spawn } = {}) {
  if (browser !== undefined && (typeof browser !== 'string' || !Object.hasOwn(browsers, browser))) throw new Error('browser target unavailable');
  const url = value === null && browser !== undefined ? null : browserURL(value);
  const args = browser === undefined ? [url] : ['-b', browsers[browser], ...(url === null ? [] : [url])];
  if (platform !== 'darwin') return Promise.reject(new Error('browser platform unavailable'));
  if (signal?.aborted) return Promise.reject(new Error('browser request cancelled'));
  // Fixed browser bundle IDs only; default URL handling remains unchanged.
  // No user-supplied bundle ID, executable, -a, shell, flags or fallback.
  // Do not kill/retry open on cancellation: a dispatched external effect is not reversible.
  return new Promise((resolve, reject) => {
    let child, failure;
    try { child = launch('/usr/bin/open', args, { shell: false, stdio: 'ignore' }); }
    catch { reject(new Error('browser dispatch unavailable')); return; }
    child.once('error', () => { failure = true; });
    child.once('close', (code, signal) => {
      if (failure || code !== 0 || signal) reject(new Error('browser dispatch unconfirmed'));
      else resolve();
    });
  });
}

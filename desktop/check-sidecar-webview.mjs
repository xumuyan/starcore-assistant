// Explicit WKWebView + Rust + real Node check. No installation or OS input.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
export const steps = ['start', 'service', 'ping', 'stop', 'start', 'service', 'ping', 'stop'];
export function verifySidecarWebview(result, exitCheck = false) {
  if (result.error || result.signal || result.status !== 0) throw new Error('sidecar WebView failed or timed out');
  const lines = String(result.stdout).split(/\r?\n/).filter(line => line.startsWith('T1_'));
  const expected = exitCheck ? [...steps.slice(0, 3).map(step => `T1_WEBVIEW_STEP ${step}`), 'T1_ACTIVE_EXIT ARMED', 'T1_ACTIVE_EXIT PASS'] : [...steps.map(step => `T1_WEBVIEW_STEP ${step}`), 'T1_WEBVIEW_CHECK PASS'];
  if (JSON.stringify(lines) !== JSON.stringify(expected)) throw new Error('sidecar WebView incomplete evidence');
  return lines;
}
export function checkSidecarWebview(exitCheck = false) {
  const binary = fileURLToPath(new URL('./src-tauri/target/debug/moss-desktop-probe', import.meta.url));
  const result = spawnSync(binary, exitCheck ? ['--sidecar-self-check', '--sidecar-exit-check'] : ['--sidecar-self-check'], {
    env: { ...process.env, MOSS_T1_NODE: process.execPath }, encoding: 'utf8', timeout: 30_000, maxBuffer: 64 * 1024,
  });
  for (const line of verifySidecarWebview(result, exitCheck)) console.log(line);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { checkSidecarWebview(process.argv.includes('--exit')); }
  catch { console.error('T1_WEBVIEW_CHECK_FAILED (no product installation; no physical input acceptance)'); process.exitCode = 1; }
}

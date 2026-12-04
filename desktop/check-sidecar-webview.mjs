// Explicit WKWebView + Rust + real Node check. No installation or OS input.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
export const steps = ['start', 'service', 'ping', 'stop', 'start', 'service', 'ping', 'stop'];
export function verifySidecarWebview(result, exitCheck = false) {
  if (result.error || result.signal || result.status !== 0) throw new Error('sidecar WebView failed or timed out');
  const lines = String(result.stdout).split(/\r?\n/).filter(line => line.startsWith('T1_'));
  const expected = exitCheck ? [...steps.slice(0, 3).map(step => `T1_WEBVIEW_STEP ${step}`), 'T1_ACTIVE_EXIT ARMED', 'T1_ACTIVE_EXIT PASS'] : [...steps.map(step => `T1_WEBVIEW_STEP ${step}`), 'T1_RECOVERY_SOURCE_UNCHANGED', 'T1_WEBVIEW_CHECK PASS'];
  if (JSON.stringify(lines) !== JSON.stringify(expected)) throw new Error('sidecar WebView incomplete evidence');
  return lines;
}
export function checkSidecarWebview(exitCheck = false) {
  const binary = fileURLToPath(new URL('./src-tauri/target/debug/moss-desktop-probe', import.meta.url));
  const result = spawnSync(binary, exitCheck ? ['--sidecar-self-check', '--sidecar-exit-check'] : ['--sidecar-self-check'], {
    env: { ...process.env, MOSS_T1_NODE: process.execPath }, encoding: 'utf8', timeout: 30_000, maxBuffer: 64 * 1024,
  });
  try { for (const line of verifySidecarWebview(result, exitCheck)) console.log(line); }
  catch (error) {
    // Fixed lifecycle markers only: never forward arbitrary stderr or payloads.
    const markers = String(result.stdout ?? '').split(/\r?\n/).filter(line => /^(T1_RECOVERY_SOURCE_UNCHANGED|T1_RENDERER_BOUNDARY (received|publishing|published|layout|commit|fault) (none|message|state|history|storage|inventory|error)|T1_REQUEST_BOUNDARY (open|text|poll|history|storage|inventory|restore|recover|enable|disable|ack|cancel) (enter|worker|paced|locked|written|received|validated|retiring|retired|returned|failed) [01]{4}|T1_WEBVIEW_STEP (start|service|ping|stop)|T1_WEBVIEW_CHECK (PASS|FAIL)|T1_ACTIVE_EXIT (ARMED|PASS|FAIL)|T1_REQUEST_FAILURE (open|enable|disable|restore|history|storage|recover-missing|authority|text|cancel-text|resend) (deadline(?:-(?:unaccepted|transport|operation|events|network|controls))?|unavailable|outcome|identity|history|rejected))$/.test(line)).slice(0, 48);
    console.error(JSON.stringify({ status: result.status, signal: result.signal ?? null, error: result.error?.code ?? null, timeout: String(result.stderr ?? '').includes('T1_WEBVIEW_CHECK TIMEOUT'), markers }));
    throw error;
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { checkSidecarWebview(process.argv.includes('--exit')); }
  catch { console.error('T1_WEBVIEW_CHECK_FAILED (no product installation; no physical input acceptance)'); process.exitCode = 1; }
}

// Runs real child lifecycle tests with this process's explicit Node executable.
// Does not launch the installed app, production service or touch user data.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const manifest = fileURLToPath(new URL('./src-tauri/Cargo.toml', import.meta.url));
const result = spawnSync('cargo', ['test', '--manifest-path', manifest, 'sidecar::tests'], {
  env: { ...process.env, MOSS_T1_NODE: process.execPath },
  encoding: 'utf8', timeout: 180_000, maxBuffer: 1024 * 1024,
});
if (result.error || result.signal || result.status !== 0) {
  console.error(`T1_SIDECAR_CHECK_FAILED status=${result.status} signal=${result.signal ?? 'none'} error=${result.error?.code ?? 'none'}`); process.exitCode = 1;
} else {
  process.stdout.write(result.stdout);
  console.log('T1_SIDECAR_TRANSPORT_PASS (real child IPC only; not voice/data/UI acceptance)');
}

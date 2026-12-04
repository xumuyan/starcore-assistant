import {execFileSync} from 'node:child_process';
import {mkdtempSync, rmSync, statSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';

// One owner per suite: no polling/retry and no executable in a shared Cargo
// target. Keep this directory until all suite children have been reaped.
export function isolatedRustBuild({cargo, cwd, temporaryRoot = tmpdir(), run = execFileSync}) {
  const target = mkdtempSync(join(temporaryRoot, 'moss-rust-suite-'));
  let closed = false;
  const close = () => {
    if (closed) return;
    rmSync(target, {recursive: true, force: true, maxRetries: 0});
    closed = true;
  };
  try {
    run(cargo, ['build', '--quiet', '--locked', '--target-dir', target], {cwd, timeout: 300000});
    const host = join(target, 'debug', process.platform === 'win32' ? 'moss-host.exe' : 'moss-host');
    if (!statSync(host).isFile()) throw new Error('isolated Rust executable missing');
    return {host, target, close};
  } catch (error) {
    try { close(); } catch { /* Preserve the build failure; cleanup may leave residue. */ }
    throw error;
  }
}

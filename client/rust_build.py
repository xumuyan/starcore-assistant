"""Fail-closed Rust build diagnostics; never repair the user's global toolchain."""
import os
import subprocess
import sys


def build_rust_host(cargo, cwd, run=subprocess.run):
    env = os.environ.copy()
    # Preserve symbols rather than invoke the installed rust-objcopy with its
    # broken LLVM loader. This is not a release size/signing acceptance claim.
    env['CARGO_PROFILE_RELEASE_STRIP'] = 'none'
    result = run([cargo, 'build', '--release', '--quiet', '--locked'], cwd=str(cwd),
                 env=env, capture_output=True, text=True, timeout=300)
    sys.stdout.write(result.stdout)
    sys.stderr.write(result.stderr)
    if result.returncode != 0:
        raise RuntimeError('Rust host build failed')
    # Cargo may downgrade a failed post-link operation to a warning and exit 0.
    diagnostics = result.stdout + result.stderr
    if any(marker in diagnostics for marker in ('rust-objcopy', 'Library not loaded:',
            'missing manifest in toolchain', 'stripping debug info', 'error:')):
        raise RuntimeError('Rust host build reported toolchain/post-link errors')

import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const script = read('desktop/sidecar/bootstrap.cjs');
function child(input) {
  const result = spawnSync(process.execPath, ['--eval', script], { input, encoding: 'utf8', env: {}, timeout: 5000 });
  assert.ifError(result.error); assert.equal(result.signal, null); return result;
}
test('real bootstrap has bounded versioned handshake, sequential ping and EOF shutdown', () => {
  const result = child('PING 1\nPING 2\n');
  assert.equal(result.status, 0);
  assert.equal(result.stdout, 'MOSS_SIDECAR/1 READY\nPONG 1\nPONG 2\n');
  assert.equal(result.stderr, '');
});
test('bootstrap rejects replay, unknown operations, partial EOF and oversized data', () => {
  for (const input of ['PING 0\n', 'PING 1\nPING 1\n', 'START_SERVICE\n', 'PING 1', 'x'.repeat(129), 'PING 9007199254740992\n']) {
    assert.equal(child(input).status, 2);
  }
});
test('T1 transport is fixed, private, opt-in and settings-only without broadening T0 ACL', () => {
  const acl = JSON.parse(read('desktop/src-tauri/capabilities/sidecar.json'));
  assert.deepEqual(acl.windows, ['settings']);
  assert.deepEqual(acl.permissions, ['allow-sidecar-transport']);
  assert.doesNotMatch(read('desktop/src-tauri/permissions/probe.toml'), /sidecar_start/);
  const config = JSON.parse(read('desktop/src-tauri/tauri.conf.json'));
  assert.ok(config.app.security.capabilities.includes('sidecar'));
  for (const command of ['sidecar_start', 'sidecar_ping', 'sidecar_stop', 'sidecar_service_check']) {
    for (const file of ['desktop/src-tauri/permissions/sidecar.toml', 'desktop/src-tauri/build.rs', 'desktop/src-tauri/src/main.rs', 'desktop/frontend/sidecar-controls.jsx']) assert.ok(read(file).includes(command));
  }
  const rust = read('desktop/src-tauri/src/sidecar.rs');
  for (const pattern of [/env_clear\(\)/, /cfg!\(debug_assertions\)/, /MOSS_T1_NODE/, /sync_channel\(2\)/, /take\(129\)/, /recv_timeout\(DEADLINE\)/, /self\.child\.wait\(\)/, /sidecar retiring/]) assert.match(rust, pattern);
  assert.match(read('desktop/src-tauri/src/main.rs'), /RunEvent::Exit\)[\s\S]*sidecar::Bridge>\(\)\.shutdown\(\)/);
  assert.doesNotMatch(script.replace(/\/\/[^\n]*/g, ''), /require\(|import |fetch\(|child_process|assistant-host|assistant-service/);
  const frontend = read('desktop/frontend/sidecar-controls.jsx');
  assert.match(frontend, /默认关闭/);
  assert.match(frontend, /disabled=\{busy\}/);
  assert.doesNotMatch(frontend, /useEffect|setInterval|fetch\(/);
});

test('macOS consumer ownership is acquired before spawn and inherited until child exit', () => {
  const rust = read('desktop/src-tauri/src/sidecar.rs');
  assert.match(rust, /Lease::acquire\(&base\)\?;\s*let mut session = Session::launch_with_lease/);
  assert.match(rust, /caller\.path\(\)\.data_dir\(\)/);
  assert.match(rust, /lease\.attach\(&mut command\)/);
  const isolation = read('desktop/src-tauri/src/isolation.rs');
  for (const text of ['O_NOFOLLOW', 'O_CLOEXEC', 'O_NONBLOCK', 'O_DIRECTORY', 'LOCK_EX | libc::LOCK_NB', 'libc::dup2(fd, 3)', 'meta.nlink() != 1', '0o700', '0o600', 'platform isolation not implemented']) assert.ok(isolation.includes(text));
  assert.match(isolation, /current_dir\(&self\.root\)\.env\("HOME", &self\.root\)\.env\("TMPDIR", &self\.root\)/);
  const implementation = isolation.split('#[cfg(all(test,')[0];
  assert.doesNotMatch(implementation, /remove_file|LOCK_UN\)|set_permissions|MuYan|codex-weixin/);
  assert.doesNotMatch(read('desktop/check-sidecar.mjs'), /'sidecar::tests'/);
});

test('native build embeds the fixed service entry rather than resolving runtime scripts', () => {
  assert.match(read('desktop/src-tauri/build.rs'), /build-sidecar\.mjs/);
  assert.match(read('desktop/src-tauri/src/sidecar.rs'), /include_str!\(concat!\(env!\("OUT_DIR"\), "\/service-sidecar\.cjs"\)\)/);
  const entry = read('desktop/sidecar/service-bootstrap.mjs');
  assert.match(entry, /createServiceAdapter/);
  assert.match(entry, /await adapter\.close\(\)/);
  assert.match(entry, /SERVICE_OK/);
  assert.doesNotMatch(entry, /JSON\.stringify|assistant-host|process\.argv|fetch\(/);
});

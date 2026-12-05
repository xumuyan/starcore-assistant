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
  for (const pattern of [/env_clear\(\)/, /cfg!\(debug_assertions\)/, /MOSS_T1_NODE/, /sync_channel\(2\)/, /line.len\(\) > limit/, /recv_timeout\(DEADLINE\)/, /self\.child\.wait\(\)/, /sidecar retiring/]) assert.match(rust, pattern);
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
  assert.match(rust, /sidecar_process::spawn\(&node, script, lease.as_ref\(\)\)/);
  const isolation = read('desktop/src-tauri/src/isolation.rs');
  for (const text of ['O_NOFOLLOW', 'O_CLOEXEC', 'O_NONBLOCK', 'O_DIRECTORY', 'LOCK_EX | libc::LOCK_NB', 'meta.nlink() != 1', '0o700', '0o600', 'platform isolation not implemented']) assert.ok(isolation.includes(text));
  const spawn = read('desktop/src-tauri/src/sidecar_process.rs');
  assert.ok(spawn.includes('actions.map(fd.as_raw_fd(), 3)?'));
  assert.ok(spawn.includes('posix_spawn_file_actions_addfchdir_np'));
  assert.ok(spawn.includes('b"HOME="')); assert.ok(spawn.includes('b"TMPDIR="'));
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

test('fork-window diagnostic isolates deliberate pause and does not weaken production locking', () => {
  const isolation = read('desktop/src-tauri/src/isolation.rs');
  const fixture = isolation.slice(isolation.indexOf('pub struct HeldFork'));
  for (const term of ['libc::F_GETFD', 'libc::FD_CLOEXEC', 'libc::poll', 'held.finish()', 'MOSS_T1_FORK_FIXTURE', 'inherited_descriptor_fixture_process', 'Duration::from_secs(10)']) assert.ok(fixture.includes(term));
  const sidecar = read('desktop/src-tauri/src/sidecar.rs');
  const diagnosis = sidecar.slice(sidecar.indexOf('pub fn reaped_session_cannot_reacquire'), sidecar.indexOf('#[test] fn separate_bridges_contend'));
  for (const term of ['session.service_check()', 'StopOutcome::Forced', 'Some(libc::SIGKILL)', 'drop(session)', 'Lease::acquire(&area.0).is_err()', 'contender(&area.0, false)', 'held.finish()', 'bridge.start(', 'StopOutcome::Graceful', 'contender(&area.0, true)']) assert.ok(diagnosis.includes(term));
  assert.doesNotMatch(isolation.split('#[cfg(all(test,')[0], /LOCK_UN\)|remove_file|thread::sleep|handoff_to_child/);
  assert.doesNotMatch(read('desktop/check-sidecar.mjs'), /test-threads|retry/);
});


test('macOS uses atomic spawn and explicit fd actions without a production pre_exec callback', () => {
  const source = read('desktop/src-tauri/src/sidecar_process.rs');
  for (const token of ['libc::posix_spawn(', 'POSIX_SPAWN_CLOEXEC_DEFAULT', 'F_DUPFD_CLOEXEC, 4', 'posix_spawn_file_actions_adddup2', 'posix_spawn_file_actions_addfchdir_np', 'envp.push(ptr::null_mut())', 'libc::waitpid(self.pid', 'self.status = Some(status)', 'if self.try_wait()?.is_some()', 'impl Drop for Child']) assert.ok(source.includes(token), token);
  assert.doesNotMatch(source, /command\.spawn|Command::new|\.pre_exec\(|libc::fork\(|posix_spawnp\(/);
  const sidecar = read('desktop/src-tauri/src/sidecar.rs');
  assert.match(sidecar, /crate::sidecar_process::spawn\(&node, script, lease.as_ref\(\)\)/);
  assert.ok(sidecar.includes('concurrent_spawn_excludes_foreign_fds_and_does_not_hold_other_sessions_open'));
  assert.ok(sidecar.includes('native_spawn_failure_releases_lease_without_retry_or_unlock'));
  assert.doesNotMatch(read('desktop/src-tauri/src/isolation.rs').split('#[cfg(all(test,')[0], /pre_exec/);
});


test('lease acquire and close exclude spawn snapshots while spawn calls stay concurrent', () => {
  const isolation = read('desktop/src-tauri/src/isolation.rs');
  assert.match(isolation, /static DESCRIPTORS: std::sync::RwLock/);
  assert.match(isolation, /pub fn spawn_boundary[\s\S]*DESCRIPTORS.read\(\)/);
  assert.match(isolation, /impl Drop for Lease[\s\S]*descriptor_boundary\(\);[\s\S]*self.file.take\(\)/);
  assert.match(isolation, /pub fn acquire[\s\S]*descriptor_boundary\(\);/);
  assert.ok(isolation.includes('spawn must remain concurrent'));
  assert.ok(isolation.includes('managed_spawns_can_overlap_but_close_waits_for_snapshot_release'));
  assert.match(read('desktop/src-tauri/src/sidecar_process.rs'), /pub fn spawn[\s\S]*spawn_boundary\(\)/);
});

test('request IPC is settings-only, identity-preserving and bounded after explicit upgrade', () => {
  for (const command of ['sidecar_session_open', 'sidecar_request']) {
    for (const file of ['desktop/src-tauri/build.rs', 'desktop/src-tauri/src/main.rs', 'desktop/src-tauri/permissions/sidecar.toml']) assert.ok(read(file).includes(command));
    assert.doesNotMatch(read('desktop/src-tauri/permissions/probe.toml'), new RegExp(command));
  }
  const rust = read('desktop/src-tauri/src/sidecar.rs');
  assert.match(rust, /session.session_id.as_deref\(\) != Some\(identity\) \|\| !command.valid\(\)/);
  assert.match(rust, /reader_business.load\(Ordering::SeqCst\) \{ 65_536 \} else \{ 128 \}/);
  assert.match(rust, /sidecar_request\(caller: WebviewWindow, session: String, command: Request\)[\s\S]*authorize\(caller.label\(\)\)\?/);
  assert.match(rust, /reply.valid\(id, self.request_seq\)/);
  const protocol = read('desktop/src-tauri/src/request_protocol.rs');
  assert.match(protocol, /deny_unknown_fields/);
  assert.match(protocol, /encode_utf16\(\).count\(\) <= 8000/);
  assert.match(protocol, /self.queued > 32/);
});

test('native codesign fixtures join the lease descriptor spawn boundary without holding it through wait',()=>{
 const seal=read('desktop/src-tauri/src/runtime_seal.rs');
 assert.match(seal,/let child=\{let _boundary=crate::isolation::spawn_boundary\(\);[\s\S]*?\.spawn\(\)\.unwrap\(\)\};\s*let result=child.wait_with_output\(\)/);
 assert.doesNotMatch(seal,/\.output\(\)/);
});

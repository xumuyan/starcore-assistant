import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('native voice owner reuses descriptor allowlist and retains PID until real reap',()=>{
 const source=read('desktop/src-tauri/src/voice_helper.rs');
 for(const fact of ['sidecar_process::spawn_native(path)','set_read_timeout','set_write_timeout','65536','self.child.stdin.take()','self.child.try_wait()','self.child.wait()','impl Drop for VoiceHelper']) assert.ok(source.includes(fact),fact);
 assert.doesNotMatch(source,/Command::new|sh -c|MuYan|\.local|requestAccess/);
 const spawn=read('desktop/src-tauri/src/sidecar_process.rs');assert.match(spawn,/spawn_native[\s\S]*spawn_boundary\(\)[\s\S]*spawn_arguments\(executable, &\[\], None\)/);assert.match(spawn,/POSIX_SPAWN_CLOEXEC_DEFAULT/);
});
test('development native check supplies actual helper and verifies Rust result before success',()=>{
 const source=read('desktop/check-voice-helper.mjs');
 for(const fact of ['buildVoiceHelper','MOSS_TEST_VOICE_HELPER:helper','result.signal','result.status!==0','2 passed','finally','rmSync']) assert.ok(source.includes(fact),fact);
});

test('native audio consumer validates closed typed events before returning a complete single segment',()=>{
 const source=read('desktop/src-tauri/src/voice_stream.rs');
 for(const fact of ['deny_unknown_fields','identity(id)','Request::Audiochunk','partial.offset','partial.bytes!=partial.offset','7680000','index>=8','partial.chunks.len()>=47','native session or audio mismatch']) assert.ok(source.includes(fact),fact);
 const owner=read('desktop/src-tauri/src/voice_helper.rs');
 for(const fact of ['self.stream.accept(event.clone())?','audio awaits consumer','if result.is_err() { let _=self.close(); }','self.stream.clone()','pub fn take_audio']) assert.ok(owner.includes(fact),fact);
});

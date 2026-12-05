import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('probe builds native helper only on macOS and packages at a fixed resource path',()=>{
 assert.match(read('desktop/src-tauri/build.rs'),/CARGO_CFG_TARGET_OS[\s\S]*macos[\s\S]*build-voice-helper.mjs/);
 const config=JSON.parse(read('desktop/src-tauri/tauri.macos.conf.json'));
 assert.equal(config.bundle.resources['../../dist/desktop-probe/voice-helper'],'voice/voice-helper');
 assert.match(read('desktop/src-tauri/tauri.conf.json'),/THIRD_PARTY_LICENSES/);
});
test('bundled voice resolution does not scan environment, user configuration or start automatically',()=>{
 const source=read('desktop/src-tauri/src/voice_resource.rs');
 for(const phrase of ['Resources/voice/voice-helper','symlink_metadata','is_symlink()','libc::geteuid()','0o022','0o111','16*1024*1024','voice requires app bundle']) assert.ok(source.includes(phrase),phrase);
 assert.doesNotMatch(source,/var_os|HOME|\.local|Command::new|spawn_native/);
 assert.match(read('desktop/src-tauri/src/voice_helper.rs'),/Self::start\(&crate::voice_resource::bundled\(&executable\)\?\)/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('native lifecycle uses explicit settings commands, bounded worker queue and join-before-release',()=>{
 const source=read('desktop/src-tauri/src/voice_bridge.rs');
 for(const phrase of ['mpsc::sync_channel(1)','try_lock()','spawn_blocking','VoiceHelper::start_bundled','worker.join.join()','caller.label()!="settings"','cfg!(debug_assertions)','impl Drop for VoiceBridge','pub fn shutdown']) assert.ok(source.includes(phrase),phrase);
 assert.doesNotMatch(source.split('#[cfg(test)]')[0],/"start"|"speak"|"hotkeys"|var_os|requestAccess/);
 const main=read('desktop/src-tauri/src/main.rs');assert.match(main,/app.state::<voice_bridge::VoiceBridge>\(\).shutdown\(\)/);
 const permission=read('desktop/src-tauri/permissions/voice.toml');for(const name of ['voice_open','voice_status','voice_close'])assert.ok(permission.includes(name));
 const capability=JSON.parse(read('desktop/src-tauri/capabilities/voice.json'));assert.deepEqual(capability.windows,['settings']);assert.ok(capability.permissions.includes('allow-inert-voice-lifecycle'));
});

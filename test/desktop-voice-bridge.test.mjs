import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('native lifecycle uses explicit settings commands, bounded worker queue and join-before-release',()=>{
 const source=read('desktop/src-tauri/src/voice_bridge.rs');
 for(const phrase of ['mpsc::sync_channel(1)','try_lock()','spawn_blocking','VoiceHelper::start_bundled','worker.join.join()','caller.label()!="settings"','cfg!(debug_assertions)','impl Drop for VoiceBridge','pub fn shutdown']) assert.ok(source.includes(phrase),phrase);
 assert.doesNotMatch(source.split('#[cfg(test)]')[0],/var_os|requestAccess/);
 const main=read('desktop/src-tauri/src/main.rs');assert.match(main,/app.state::<voice_bridge::VoiceBridge>\(\).shutdown\(\)/);
 const permission=read('desktop/src-tauri/permissions/voice.toml');for(const name of ['voice_open','voice_status','voice_close'])assert.ok(permission.includes(name));
 const capability=JSON.parse(read('desktop/src-tauri/capabilities/voice.json'));assert.deepEqual(capability.windows,['settings']);assert.ok(capability.permissions.includes('allow-inert-voice-lifecycle'));
});

test('business bridge is debug gated, closed-action validated and retains audio under bounded backpressure',()=>{
 const source=read('desktop/src-tauri/src/voice_bridge.rs');
 for(const phrase of ['events.len()<32','!helper.audio_pending()','Duration::from_millis(5)','Command::Next','Command::Send','event["type"]!="audioChunk"','"start","finish","stop","speak","hotkeys"','!business && events.is_empty()','voice events await consumer'])assert.ok(source.includes(phrase),phrase);
 assert.match(source,/consumer\(helper.take_audio\(\)/);
 const helper=read('desktop/src-tauri/src/voice_helper.rs');assert.match(helper,/libc::poll\(&mut poll,1,0\)/);assert.match(helper,/Duration::from_secs\(3\)/);
 const permission=read('desktop/src-tauri/permissions/voice-actions.toml');for(const name of ['voice_send','voice_next'])assert.ok(permission.includes(name));
 const capability=JSON.parse(read('desktop/src-tauri/capabilities/voice.json'));assert.deepEqual(capability.windows,['settings']);assert.ok(capability.permissions.includes('allow-bounded-voice-actions'));
});

test('native audio transfer stays on Rust worker and uses one locked Node upload transaction',()=>{
 const bridge=read('desktop/src-tauri/src/voice_bridge.rs');assert.match(bridge,/voice_transfer/);assert.match(bridge,/helper.audio_identity\(\)!=Some\(id.as_str\(\)\)/);assert.match(bridge,/upload_native\(&session,audio,dictation\)/);
 const upload=read('desktop/src-tauri/src/voice_upload.rs');for(const name of ['Request::Dictationbegin','Request::Audiobegin','Request::Audiochunk','Request::Audiocommit','native upload ownership changed','incomplete native upload','audio.mode!='])assert.ok(upload.includes(name),name);
 const sidecar=read('desktop/src-tauri/src/sidecar.rs');assert.match(sidecar,/pub fn upload_native[\s\S]*?self.0.lock\(\)[\s\S]*?voice_upload::upload[\s\S]*?guard.take\(\)/);
 assert.ok(read('desktop/src-tauri/permissions/voice-actions.toml').includes('voice_transfer'));
});

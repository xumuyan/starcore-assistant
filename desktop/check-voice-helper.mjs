// Explicit development check only. Builds a temporary native helper and exercises
// Rust ownership, with no microphone, playback, permission request or installation.
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {buildVoiceHelper} from './build-voice-helper.mjs';
const dir=mkdtempSync(join(tmpdir(),'moss-native-voice-'));
try {
 const helper=buildVoiceHelper(join(dir,'helper'));
 const result=spawnSync('cargo',['test','--bin','moss-desktop-probe','voice_helper::tests','--','--nocapture'],{cwd:new URL('./src-tauri/',import.meta.url),env:{...process.env,MOSS_TEST_VOICE_HELPER:helper},encoding:'utf8',timeout:300000,maxBuffer:1024*1024});
 if(result.error||result.signal||result.status!==0||!result.stdout.includes('2 passed')) throw Error('native helper check failed');
 console.log('VOICE_HELPER_OWNERSHIP PASS');
} finally {rmSync(dir,{recursive:true,force:true});}

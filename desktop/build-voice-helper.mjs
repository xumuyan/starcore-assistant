import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
export function buildVoiceHelper(output) {
 if(process.platform!=='darwin') throw Error('macOS required');
 const root=resolve(import.meta.dirname,'..');
 mkdirSync(resolve(output,'..'),{recursive:true});
 execFileSync('swiftc',['-swift-version','5','-parse-as-library',...['client/Microphone.swift','client/DictationAudio.swift','client/DictationRecorder.swift','client/DictationHotkey.swift','client/AssistantPlayback.swift','desktop/native/VoiceHelper.swift'].map(p=>resolve(root,p)),'-o',output],{timeout:120000,encoding:'utf8'});
 return output;
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn,spawnSync} from 'node:child_process';
import {buildVoiceHelper} from '../desktop/build-voice-helper.mjs';
test('managed helper is inert until explicit commands and EOF reaps child without permissions',{skip:process.platform!=='darwin',timeout:150000},async t=>{
 const dir=mkdtempSync(join(tmpdir(),'moss-voice-helper-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));const binary=buildVoiceHelper(join(dir,'helper'));
 const child=spawn(binary,[],{stdio:['pipe','pipe','pipe']});t.after(()=>{if(child.exitCode===null)child.kill();});let stdout='',stderr='';child.stdout.on('data',b=>stdout+=b);child.stderr.on('data',b=>stderr+=b);
 const exit=new Promise((r,j)=>{child.on('error',j);child.on('exit',(code,signal)=>r({code,signal}));});
 child.stdin.end('{"type":"status"}\n{"type":"start","id":"bad","mode":"dictation"}\n{"type":"hotkeys","enabled":false}\n');
 const result=await Promise.race([exit,new Promise((_,j)=>{const timer=setTimeout(()=>j(Error('helper exit deadline')),20000);timer.unref();})]);
 assert.equal(result.code,0);const events=stdout.trim().split('\n').map(s=>JSON.parse(s));assert.deepEqual(events[0],{type:'ready',version:1});assert.equal(events.find(e=>e.type==='status').active,false);assert.ok(events.some(e=>e.code==='capture-unavailable'));assert.equal(events.some(e=>e.type==='audioChunk'||e.type==='recording'),false);assert.doesNotMatch(stderr,/fatal error/i);
 for(const input of ['{bad}\n','{','x'.repeat(65536)]) { const fault=spawnSync(binary,[],{input,encoding:'utf8',timeout:20000,maxBuffer:65536});assert.equal(fault.status,2);assert.equal(fault.signal,null);assert.equal(fault.error,undefined); }
});
test('helper reuses legacy native modules without AppDelegate stores or permission bypass',()=>{
 const source=readFileSync(new URL('../desktop/native/VoiceHelper.swift',import.meta.url),'utf8');assert.match(source,/Microphone\(\)/);assert.match(source,/DictationRecorder\(\)/);assert.match(source,/preset:"right-control"/);assert.match(source,/32768/);assert.match(source,/pending.count < 65535/);assert.doesNotMatch(source,/requestAccess|CGRequestListenEventAccess|AssistantBridge|UserDefaults|master.key|AppDelegate/);
});

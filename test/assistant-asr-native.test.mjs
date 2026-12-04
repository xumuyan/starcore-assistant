import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

// Native binary compatibility differs by platform; do not silently use another
// library or download a model. A skipped platform is explicitly unaccepted.
test('installed macOS ARM64 ASR rejects synthetic models and exits naturally',{
 skip:process.platform!=='darwin'||process.arch!=='arm64',timeout:20000,
},async t=>{
 const root=mkdtempSync(join(tmpdir(),'moss-asr-native-'));
 writeFileSync(join(root,'invalid.gguf'),Buffer.from('synthetic invalid GGUF\n'),{mode:0o600});
 let child;
 t.after(async()=>{
  if(child&&child.exitCode===null&&child.signalCode===null){
   const closed=new Promise(resolve=>child.once('close',resolve));child.kill('SIGKILL');await closed;
  }
  rmSync(root,{recursive:true,force:true});
 });
 // No inherited NODE_OPTIONS, TRANSCRIBE_LIBRARY, GGML search path, credentials
 // or real HOME. Node path is the current trusted test runtime.
 child=spawn(process.execPath,[fileURLToPath(new URL('../test-helpers/asr-native-failure.mjs',import.meta.url)),root],{
  env:{HOME:root,TMPDIR:root,PATH:'/usr/bin:/bin'},stdio:['ignore','pipe','pipe'],
 });
 let out='',bytes=0,overflow=false,timedOut=false;
 const timer=setTimeout(()=>{timedOut=true;child.kill('SIGKILL');},15000);
 const collect=chunk=>{bytes+=chunk.length;if(bytes>65536){overflow=true;child.kill('SIGKILL');}};
 child.stdout.on('data',chunk=>{collect(chunk);if(!overflow)out+=chunk.toString('utf8');});
 child.stderr.on('data',collect); // Native diagnostics can include fixture paths; never forward them.
 const result=await new Promise((resolve,reject)=>{
  child.once('error',reject);child.once('close',(code,signal)=>resolve({code,signal}));
 }).finally(()=>clearTimeout(timer));
 assert.equal(overflow,false);assert.equal(timedOut,false);
 assert.deepEqual(result,{code:0,signal:null});
 const lines=out.trim().split('\n');assert.equal(lines.length,1);
 assert.ok(lines[0].startsWith('ASR_NATIVE_FAILURE_CHECK '));
 const report=JSON.parse(lines[0].slice('ASR_NATIVE_FAILURE_CHECK '.length));
 assert.deepEqual(Object.keys(report).sort(),['arch','cases','librarySha256','platform','state','version']);
 assert.equal(report.platform,'darwin');assert.equal(report.arch,'arm64');
 assert.match(report.librarySha256,/^[a-f0-9]{64}$/);assert.equal(typeof report.version,'string');
 assert.deepEqual(report.cases,['missing','invalid']);assert.equal(report.state,'empty');
 t.diagnostic('ASR_NATIVE_FAILURE_CHECK '+JSON.stringify(report));
});

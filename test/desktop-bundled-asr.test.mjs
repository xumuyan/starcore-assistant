import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {createBundledASR} from '../desktop/sidecar/bundled-asr.mjs';
import {buildASR} from '../desktop/build-asr.mjs';
test('bundled ASR is lazy, requires explicit resource and owns delayed construction through disposal',async()=>{
 let calls=0,release,disposed=0;const gate=new Promise(r=>release=r);
 const a=createBundledASR({entry:'/fixed/asr.mjs',loadModule:async url=>{calls++;assert.equal(url,'file:///fixed/asr.mjs');await gate;return {LocalASR:class{load(p){return p;}dispose(){disposed++;}}};}});
 assert.equal(calls,0);const load=a.load('/explicit/model.gguf');await Promise.resolve();const close=a.dispose();assert.equal(disposed,0);release();assert.equal(await load,'/explicit/model.gguf');await close;assert.equal(disposed,1);await a.dispose();await assert.rejects(a.load('/x'),/retired/);assert.equal(calls,1);
 for(const entry of [undefined,'relative/asr.mjs','/fixed/other.mjs']){const a=createBundledASR({entry,loadModule:()=>{throw Error('must not load');}});await assert.rejects(a.load('/model'),/unavailable/);await a.dispose();}
});
test('invalid bundled module fails without fallback discovery and close settles failure',async()=>{
 let n=0;const a=createBundledASR({entry:'/fixed/asr.mjs',loadModule:async()=>{n++;return {};}});await assert.rejects(a.load('/model'),/invalid bundled/);await assert.rejects(a.load('/model'),/invalid bundled/);await a.dispose();assert.equal(n,1);
});
test('real staged ASR imports without node_modules and rejects explicit invalid model without device I/O',{skip:process.platform!=='darwin'||process.arch!=='arm64',timeout:30000},async t=>{
 const dir=mkdtempSync(join(tmpdir(),'moss-asr-build-test-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));await buildASR(dir);
 const code=readFileSync(join(dir,'asr.mjs'),'utf8');assert.ok(!code.includes('TRANSCRIBE_LIBRARY'));assert.ok(!code.includes('tryDevTree'));assert.ok(!code.includes('from"koffi"'));
 assert.ok(readFileSync(join(dir,'THIRD_PARTY_LICENSES.txt'),'utf8').includes('LICENSE.ggml'));
 const {LocalASR}=await import(pathToFileURL(join(dir,'asr.mjs')));const a=new LocalASR();await assert.rejects(a.load(join(dir,'explicit-nonexistent-model.gguf')),error=>/loading model .*file not found \(status 3\)/.test(error.message));assert.equal(a.session,null);await a.dispose();
});
test('default upgraded bootstrap injects lazy ASR; native child only admits fixed checked resource',()=>{
 const boot=readFileSync('desktop/sidecar/service-bootstrap.mjs','utf8');assert.ok(boot.includes('createASR:process.env.MOSS_ASR_ENTRY ? createBundledASR : undefined'));
 const spawn=readFileSync('desktop/src-tauri/src/sidecar_process.rs','utf8');assert.ok(spawn.includes('crate::asr_resource::bundled'));assert.ok(spawn.includes('b"MOSS_ASR_ENTRY="'));
 const build=readFileSync('desktop/build-asr.mjs','utf8');assert.ok(build.includes('lock.packages'));assert.ok(build.includes('fixed-asr-native-paths'));
});
test('ASR checkpoint separates invalid-model native evidence from complete device delivery',()=>{
 const doc=readFileSync('docs/verification/2026-12-05-bundled-asr.md','utf8');
 for(const text of ['SC-20261205-053','不是发布者身份','不代表有效模型识别','15秒','两项完整目标不变且未交付','未替换 MuYan.app','右Ctrl/Esc'])assert.ok(doc.includes(text),text);
});

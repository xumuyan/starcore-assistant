import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequestController} from '../desktop/frontend/request-controller.mjs';
import {readFileSync} from 'node:fs';
const turn=()=>new Promise(r=>setImmediate(r));
test('audio configuration refuses malformed drafts locally without consuming IPC',async()=>{
 const calls=[];const controller=createRequestController(async(name,args)=>{calls.push(args);return name==='sidecar_session_open'?'s':{session:'s',phase:'ready',activeRequest:null,queued:0,event:null};},()=>{});
 await controller.open();
 for(const options of [null,{}, {enabled:true,modelPath:'relative'}, {enabled:true,modelPath:'/bad\npath'}, {enabled:false,modelPath:'/model'}, {enabled:true,modelPath:'/model',type:'text'}, {enabled:true,modelPath:'/'+ 'a'.repeat(4096)}])assert.equal(await controller.configureAudio(options),false);
 assert.equal(calls.length,1);assert.equal(await controller.configureAudio({enabled:true,modelPath:'/synthetic/model.gguf'}),true);assert.equal(await controller.configureAudio({enabled:false,modelPath:''}),true);controller.dispose();
});
test('configuration reaches actual default service as a failed completion without enabled event',{timeout:3000},async t=>{
 const {mkdtempSync,realpathSync,rmSync}=await import('node:fs');const {tmpdir}=await import('node:os');const {join}=await import('node:path');
 const {createRequestSession}=await import('../desktop/sidecar/request-session.mjs');
 const root=realpathSync(mkdtempSync(join(tmpdir(),'moss-audio-config-'))),session=createRequestSession({root});await session.start();t.after(async()=>{await session.close();rmSync(root,{recursive:true,force:true});});
 let sequence=0,latest;const controller=createRequestController(async(name,args)=>name==='sidecar_session_open'?session.session:session.execute({session:args.session,sequence:++sequence,...args.command}),s=>{latest=s;},{schedule:fn=>setImmediate(fn),unschedule:clearImmediate});t.after(()=>controller.dispose());await controller.open();
 assert.equal(await controller.configureAudio({enabled:true,modelPath:'/synthetic/never-read.gguf'}),true);
 const deadline=Date.now()+2500;while(!latest.completion){assert.ok(Date.now()<deadline);await turn();}
 assert.equal(latest.completion.outcome,'failed');assert.equal(latest.event,null);assert.ok(!JSON.stringify(latest).includes('never-read'));
});
test('audio configuration UI is explicit, session only and does not optimistically mark enabled',()=>{
 const source=readFileSync(new URL('../desktop/frontend/request-controls.jsx',import.meta.url),'utf8');
 for(const text of ['data-audio-enable','data-audio-disable','data-audio-model','本会话音频设置（默认关闭）','audio-enabled','audio-disabled','data-request-audio','不申请麦克风权限','setAudioStatus(\'等待服务确认\')'])assert.ok(source.includes(text),text);
 assert.ok(!source.includes('getUserMedia'));assert.ok(!source.includes('localStorage'));
});
test('preflight and Node validators agree on macOS absolute paths and strict closed options',async()=>{
 const {validAudioConfiguration}=await import('../desktop/audio-configuration.mjs');const {validAudioOptions}=await import('../desktop/sidecar/audio-options.mjs');
 for(const value of [{enabled:true,modelPath:'/synthetic/中文.gguf'}, {enabled:true,modelPath:'/'+ 'x'.repeat(4095)}, {enabled:false,modelPath:''}, {enabled:true,modelPath:'relative'}, {enabled:true,modelPath:'/bad\u0000'}, {enabled:true,modelPath:'/x',extra:1}, {enabled:true,modelPath:'/'+ '😀'.repeat(2048)}])assert.equal(validAudioConfiguration(value),validAudioOptions(value));
});
test('new WebView self-check uses only synthetic path and fresh failed completion',()=>{
 const source=readFileSync(new URL('../desktop/frontend/request-self-check.mjs',import.meta.url),'utf8');
 assert.ok(source.includes('/synthetic/never-read.gguf'));assert.ok(source.includes("state.dataset.requestComplete === 'failed'"));assert.ok(source.includes('Number(state.dataset.requestCompletionId) > before'));
});

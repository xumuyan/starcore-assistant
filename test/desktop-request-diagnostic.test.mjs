import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {requestCheckStage,requestCheckFailure,requestCheckStages} from '../desktop/frontend/request-check-diagnostic.mjs';
test('stage diagnostics preserve failure without forwarding raw errors, payloads or forged tags',async()=>{
 for(const stage of requestCheckStages){
  let failure;try{await requestCheckStage(stage,()=>{throw Error('private-key-and-chat');});}catch(e){failure=e;}
  assert.deepEqual(requestCheckFailure(failure),{stage,reason:'rejected'});
  assert.equal(JSON.stringify(requestCheckFailure(failure)).includes('private'),false);
  assert.equal(failure.message,'request check failed');
 }
 assert.equal(requestCheckFailure({stage:'text',reason:'outcome'}),null);
 assert.equal(requestCheckFailure(null),null);
 await assert.rejects(requestCheckStage('private',()=>{}),/invalid check stage/);
});
test('fixed failure reasons and success results are distinct, stage runner never retries',async()=>{
 for(const [message,reason] of [['request commit timeout','deadline'],['text control unavailable','unavailable'],['unexpected text completion','outcome'],['request identity changed','identity'],['history commit mismatch','history']]){
  let calls=0;try{await requestCheckStage('text',()=>{calls++;throw Error(message);});assert.fail();}catch(e){assert.deepEqual(requestCheckFailure(e),{stage:'text',reason});}assert.equal(calls,1);
 }
 assert.equal(await requestCheckStage('open',()=>42),42);
});
test('diagnostic is gated by existing explicit native check and never grants a new command or logs renderer strings',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const rust=read('desktop/src-tauri/src/sidecar_check.rs');assert.ok(rust.includes('failure: Option<Failure>'));assert.ok(rust.includes('#[serde(deny_unknown_fields)]'));assert.ok(rust.indexOf('caller.label() != "settings"')<rust.indexOf('if let Some(failure)'));
 assert.ok(rust.indexOf('ok_or("self-check disabled")')<rust.indexOf('if let Some(failure)'));
 assert.ok(rust.includes('if passed || check.exit_mode'));assert.ok(rust.includes('failure.marker()'));
 const probe=read('desktop/frontend/probe.jsx');assert.ok(probe.includes('failure: requestCheckFailure(error)'));
 const check=read('desktop/frontend/request-self-check.mjs');for(const stage of requestCheckStages)assert.ok(check.includes(`requestCheckStage('${stage}'`));
});

test('runner fails closed with diagnostic evidence and retains original pass sequence and bounded buffer',async()=>{
 const {verifySidecarWebview,steps}=await import('../desktop/check-sidecar-webview.mjs');
 const stdout=[...steps.map(step=>`T1_WEBVIEW_STEP ${step}`),'T1_REQUEST_FAILURE resend deadline','T1_WEBVIEW_CHECK PASS'].join('\n');
 assert.throws(()=>verifySidecarWebview({status:0,stdout}),/incomplete/);
 const runner=readFileSync(new URL('../desktop/check-sidecar-webview.mjs',import.meta.url),'utf8');
 assert.ok(runner.includes('timeout: 30_000, maxBuffer: 64 * 1024'));assert.ok(runner.includes('.slice(0, 12)'));assert.ok(runner.includes('T1_REQUEST_FAILURE (open|enable'));
});

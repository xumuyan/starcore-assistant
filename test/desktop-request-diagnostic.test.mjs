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
 assert.ok(runner.includes('timeout: 30_000, maxBuffer: 64 * 1024'));assert.ok(runner.includes('.slice(0, 48)'));assert.ok(runner.includes('T1_REQUEST_FAILURE (open|enable'));
});

test('native boundary evidence is bounded, failure-only and cannot certify rendering or include raw payloads',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const trace=read('desktop/src-tauri/src/request_check_trace.rs');assert.ok(trace.includes('self.entries.len() == 16'));assert.ok(trace.includes('self.entries.pop_front()'));
 assert.ok(trace.includes('u8::from(r.active_request.is_some())'));assert.ok(trace.includes('u8::from(r.event.is_some())'));
 assert.doesNotMatch(trace,/println!|eprintln!|\.content|\.name|\.model|\.key|r\.session/);
 const check=read('desktop/src-tauri/src/sidecar_check.rs');assert.ok(check.includes('if !passed { check.dump_trace(); }'));assert.ok(check.includes('self.trace.try_lock()'));assert.ok(check.includes('if self.base.is_some()'));
 const native=read('desktop/src-tauri/src/sidecar.rs');assert.ok(native.indexOf('authorize(caller.label())?',native.indexOf('pub async fn sidecar_request'))<native.indexOf('let kind = Kind::of'));
 const runner=read('desktop/check-sidecar-webview.mjs');
 const pattern=runner.match(/filter\(line => (\/\^.*?\$\/)\.test\(line\)\)/)[1];
 const accepts=new RegExp(pattern.slice(1,-1));
 for(const boundary of ['paced','locked','written','received','validated','retiring','retired']) {
   assert.ok(accepts.test('T1_REQUEST_BOUNDARY poll '+boundary+' 0000'));
   assert.equal(accepts.test('T1_REQUEST_BOUNDARY poll '+boundary+' private'),false);
 }
 assert.equal(accepts.test('T1_REQUEST_BOUNDARY poll arbitrary 0000'),false);
 const session=native.slice(native.indexOf('fn request_traced(&mut self'),native.indexOf('fn stop(&mut self'));
 assert.ok(session.indexOf('trace(Boundary::Written)')>session.indexOf('writeln!'));
 assert.ok(session.indexOf('trace(Boundary::Received)')>session.indexOf('recv_timeout(DEADLINE)'));
 assert.ok(session.indexOf('trace(Boundary::Validated)')>session.indexOf('reply.valid'));
 assert.ok(native.includes('trace(Boundary::Retiring); guard.take(); trace(Boundary::Retired)'));
 assert.ok(native.includes('result.as_ref().ok()'));assert.ok(read('desktop/src-tauri/src/main.rs').includes('handle.state::<sidecar_check::Check>().dump_trace();'));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NODE_RUNTIME} from '../desktop/stage-node-runtime.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('native package runtime pins agree with offline staging and fixed layout',()=>{
 const code=read('desktop/src-tauri/src/runtime.rs');
 for(const pin of [NODE_RUNTIME.binarySha256,NODE_RUNTIME.licenseSha256])assert.ok(code.includes(pin));
 for(const text of ['Contents/MacOS/node','Contents/Resources/node-runtime/LICENSE','O_NOFOLLOW','O_NONBLOCK','O_CLOEXEC','65536','128*1024*1024','1024*1024','meta.is_file()','size!=meta.len()','meta.mode()&0o111','Sha256::new()'])assert.ok(code.includes(text));
 assert.doesNotMatch(code,/Command::new|set_var|fetch/);
});
test('bundle opt-in conflicts fail closed and release/ACL guards remain before dispatch',()=>{
 const code=read('desktop/src-tauri/src/runtime.rs');
 assert.deepEqual([...code.slice(0,code.indexOf("#[cfg(test)]")).matchAll(/var_os\("([^"]+)"\)/g)].map(m=>m[1]),['MOSS_T1_BUNDLED','MOSS_T1_NODE']);
 assert.ok(code.indexOf('!cfg!(debug_assertions)')<code.indexOf('var_os'));
 for(const text of ['(Some(value), None) if value == "1"','ambiguous or invalid development runtime','bundled runtime platform unsupported','current_exe()'])assert.ok(code.includes(text));
 const sidecar=read('desktop/src-tauri/src/sidecar.rs');assert.ok(sidecar.includes('bundled runtime not available'));
 assert.ok(sidecar.includes('spawn_blocking(move || observed(&caller, "start", crate::runtime::development_runtime().and_then'));
 const start=sidecar.slice(sidecar.indexOf('pub async fn sidecar_start'),sidecar.indexOf('pub async fn sidecar_service_check'));
 assert.ok(start.indexOf('authorize(caller.label())?')<start.indexOf('spawn_blocking'));
 const check=read('desktop/src-tauri/src/sidecar_check.rs');assert.ok(check.indexOf('Some(crate::runtime::development_runtime()?)')<check.indexOf('builder.create(&base)'));
});

test('native manifest is a bounded closed schema before binary validation, not path authority',()=>{
 const native=read('desktop/src-tauri/src/runtime_manifest.rs'),runtime=read('desktop/src-tauri/src/runtime.rs');
 const expected=JSON.parse(native.match(/const EXPECTED: &str = r#"(.*?)"#;/)[1]);
 assert.deepEqual(expected,{schema:1,...NODE_RUNTIME,acceptance:'offline-staged-only',installed:false,signedByProduct:false});
 for(const text of ['deny_unknown_fields','serde_json::from_slice(bytes)','file.take(4097)','meta.len()>4096','O_NOFOLLOW','O_NONBLOCK','O_CLOEXEC','bytes.len() as u64!=meta.len()'])assert.ok(native.includes(text));
 assert.ok(runtime.indexOf('crate::runtime_manifest::verify(')<runtime.indexOf('pinned(&node'));
 assert.doesNotMatch(native.slice(0,native.indexOf('#[cfg(test)]')),/Command::new|fetch|current_exe|var_os/);
});

test('native seal checks strict resources and fixed probe identity without shell or trust fallback',()=>{
 const seal=read('desktop/src-tauri/src/runtime_seal.rs'),production=seal.slice(0,seal.indexOf('#[cfg(all(test'));
 for(const text of ['SecStaticCodeCheckValidity','SecStaticCodeCreateWithPath','SecRequirementCreateWithString','CFRelease','impl Drop for Owned','(1 << 0) | (1 << 3) | (1 << 4)','info[CFBundleIdentifier]','info[CFBundleExecutable]','runtime bundle seal invalid'])assert.ok(production.includes(text));
 assert.doesNotMatch(production,/Command::new|var_os|unwrap|set_var/);
 const runtime=read('desktop/src-tauri/src/runtime.rs');assert.ok(runtime.indexOf('crate::runtime_seal::verify(&app)?')<runtime.indexOf('Ok(node)'));
 assert.ok(runtime.includes('bundled runtime not available'));
});

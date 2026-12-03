import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const source=read('desktop/src-tauri/src/ipc-postmessage.js');
function setup(postMessage) {
 const window={__TAURI_INTERNALS__:{},ipc:{postMessage}};
 const context={window,Map,Uint8Array,ArrayBuffer};
 runInNewContext(source.replace('__INVOKE_KEY__',JSON.stringify('synthetic-key')),context);
 return window;
}
test('native message transport preserves command callbacks payload key and headers with no fetch',()=>{
 const calls=[];const window=setup(data=>calls.push(JSON.parse(data)));
 window.__TAURI_INTERNALS__.postMessage({cmd:'sidecar_request',callback:23,error:24,payload:{session:'synthetic',command:{type:'ack',request:4,revision:7}},options:{headers:{'x-test':'fixed'},customProtocolIpcBlocked:false},__TAURI_INVOKE_KEY__:'forged'});
 assert.deepEqual(calls,[{cmd:'sidecar_request',callback:23,error:24,payload:{session:'synthetic',command:{type:'ack',request:4,revision:7}},options:{headers:{'x-test':'fixed'},customProtocolIpcBlocked:true},__TAURI_INVOKE_KEY__:'synthetic-key'}]);
 assert.equal(window.invokeKey,undefined);assert.ok(!window.__TAURI_INTERNALS__.postMessage.toString().includes('synthetic-key'));
 const descriptor=Object.getOwnPropertyDescriptor(window.__TAURI_INTERNALS__,'postMessage');assert.equal(descriptor.writable,false);assert.equal(descriptor.configurable,false);
});
test('native message serializer retains Tauri map byte buffer and channel hooks and hostile Unicode as JSON',()=>{
 const calls=[];const window=setup(data=>calls.push(JSON.parse(data)));
 const content='</script>\u2028\u2029"\\中文';
 window.__TAURI_INTERNALS__.postMessage({cmd:'synthetic',callback:1,error:2,payload:{content,map:new Map([['a',1]]),bytes:new Uint8Array([0,255]),buffer:new Uint8Array([1,2]).buffer,channel:{__TAURI_TO_IPC_KEY__(){return '__CHANNEL__:3';}}}});
 assert.deepEqual(calls[0].payload,{content,map:{a:1},bytes:[0,255],buffer:[1,2],channel:'__CHANNEL__:3'});
});
test('synchronous transport or serialization failure never retries or calls success',()=>{
 let calls=0;const failure=Error('synthetic failure');const window=setup(()=>{calls++;throw failure;});
 assert.throws(()=>window.__TAURI_INTERNALS__.postMessage({cmd:'sidecar_request',payload:{}}),error=>error===failure);assert.equal(calls,1);
 const circular={};circular.self=circular;
 assert.throws(()=>window.__TAURI_INTERNALS__.postMessage({cmd:'sidecar_request',payload:circular}));assert.equal(calls,1);
});
test('macOS ordinary and check builders share public keyed transport while ACL and deadlines stay intact',()=>{
 const main=read('desktop/src-tauri/src/main.rs');
 assert.match(main,/#\[cfg\(target_os = "macos"\)\]\s*let builder = builder.invoke_system\(include_str!\("ipc-postmessage.js"\)\);/);
 assert.doesNotMatch(source,/\bfetch\(|\beval\(|setTimeout\(|setInterval\(|console\./);
 assert.equal(source.match(/window\.ipc\.postMessage\(data\)/g).length,1);
 const native=read('desktop/src-tauri/src/sidecar.rs');assert.ok(native.includes('authorize(caller.label())?'));assert.ok(native.includes('Duration::from_secs(3)'));
 const acl=JSON.parse(read('desktop/src-tauri/capabilities/sidecar.json'));assert.deepEqual(acl.windows,['settings']);
 const controller=read('desktop/frontend/request-controller.mjs');assert.ok(controller.includes('waiting !== event'));assert.ok(controller.includes('await invoke(\'sidecar_request\''));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('request-owning settings keeps hidden WKWebView scheduling without exposing or focusing windows',()=>{
 const native=read('desktop/src-tauri/src/main.rs');
 assert.ok(native.includes('background_throttling(request_background_policy(label))'));
 assert.ok(native.includes('if label == "settings"'));
 assert.ok(native.includes('BackgroundThrottlingPolicy::Disabled'));
 assert.ok(native.includes('BackgroundThrottlingPolicy::Suspend'));
 assert.ok(native.includes('.visible(false)'));assert.ok(native.includes('.focused(false)'));
 const policy=native.slice(native.indexOf('fn request_background_policy'),native.indexOf('fn window('));
 assert.doesNotMatch(policy,/self.check|sidecar.check|diagnostic|show|focus/);
 assert.ok(native.includes('Duration::from_secs(20)'));assert.ok(read('desktop/frontend/request-commit-wait.mjs').includes('4000'));
 const controls=read('desktop/frontend/request-controls.jsx');assert.ok(controls.includes('useLayoutEffect'));assert.ok(controls.includes('commit(event)'));
});

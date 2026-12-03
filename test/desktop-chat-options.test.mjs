import test from 'node:test';
import assert from 'node:assert/strict';
import { validChatOptions, boundedChatFetch } from '../desktop/sidecar/chat-options.mjs';
const url='https://api.yunqiao.me/v1/responses', options={method:'POST',redirect:'error'};
test('chat credentials require explicit bounded session opt-in and fixed endpoint', async () => {
  assert.ok(validChatOptions({enabled:true,key:'synthetic-only',model:'synthetic'}));
  for (const value of [{enabled:true,key:'',model:'synthetic'},{enabled:false,key:'synthetic',model:'synthetic'},{enabled:true,key:'a\nb',model:'synthetic'},{enabled:true,key:'x'.repeat(4097),model:'synthetic'},{enabled:true,key:'synthetic',model:'bad model'},{enabled:true,key:'synthetic',model:'synthetic',path:'x'}]) assert.ok(!validChatOptions(value));
  const request=boundedChatFetch(()=>assert.fail('must reject before network'));
  await assert.rejects(request('https://other.invalid',options));await assert.rejects(request(url,{...options,redirect:'follow'}));
});
test('gateway reader bounds bytes, rejects bad UTF8/JSON and cancels unread errors', async () => {
  const response=await boundedChatFetch(async()=>new Response('{"output_text":"synthetic"}'))(url,options);
  assert.deepEqual(await response.json(),{output_text:'synthetic'});
  for(const body of ['x'.repeat(262145),'not json',new Uint8Array([255])]) await assert.rejects(boundedChatFetch(async()=>new Response(body))(url,options));
  let cancelled=false;
  const failed=await boundedChatFetch(async()=>new Response(new ReadableStream({cancel(){cancelled=true;}}),{status:401}))(url,options);
  assert.equal(failed.ok,false);assert.equal(failed.status,401);assert.equal(cancelled,true);
});

test('UI has separate opt-in/off selectors and self-check disables before sending text', async () => {
  const {readFileSync}=await import('node:fs');
  const ui=readFileSync(new URL('../desktop/frontend/request-controls.jsx',import.meta.url),'utf8');
  for(const selector of ['data-request-enable','data-request-disable','data-request-key','data-request-model']) assert.equal(ui.split(selector).length,2);
  const check=readFileSync(new URL('../desktop/frontend/request-self-check.mjs',import.meta.url),'utf8');
  assert.ok(check.indexOf("querySelector('[data-request-disable]').click()") < check.indexOf("querySelector('[data-request-send]').click()"));
});

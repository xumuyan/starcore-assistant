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

for(const mode of ['read','size','utf8','json','success'])test(`reader cleanup settles before ${mode} result and never replaces a primary failure`,async()=>{
 const primary=new Error('synthetic read failure'),cleanup=new Error('synthetic cleanup failure');
 const entered=Promise.withResolvers(),gate=Promise.withResolvers();let reads=0,cancels=0,releases=0,settled=false;
 const bodies={size:Buffer.alloc(262145),utf8:Buffer.from([255]),json:Buffer.from('not json'),success:Buffer.from('{"output_text":"synthetic"}')};
 const reader={
  async read(){if(mode==='read')throw primary;return reads++ ? {done:true}:{done:false,value:bodies[mode]};},
  async cancel(){cancels++;entered.resolve();await gate.promise;throw cleanup;},
  releaseLock(){releases++;throw new Error('synthetic release failure');},
 };
 const result=boundedChatFetch(async()=>({ok:true,body:{getReader:()=>reader}}))(url,options)
  .then(value=>({value}),error=>({error})).finally(()=>{settled=true;});
 try{
  await entered.promise;await new Promise(setImmediate);assert.equal(settled,false);assert.equal(releases,0);
 }finally{gate.resolve();}
 const outcome=await result;assert.equal(cancels,1);assert.equal(releases,1);
 if(mode==='read')assert.equal(outcome.error,primary);
 else if(mode==='size')assert.equal(outcome.error.message,'chat response too large');
 else if(mode==='utf8')assert.equal(outcome.error.code,'ERR_ENCODING_INVALID_ENCODED_DATA');
 else if(mode==='json')assert.ok(outcome.error instanceof SyntaxError);
 else assert.equal(outcome.error,cleanup); // A successful read cannot mask failed cleanup.
});

test('real oversized stream cancellation rejects only after settlement and retains size error',async()=>{
 const entered=Promise.withResolvers(),gate=Promise.withResolvers();let settled=false,cancels=0;
 const body=new ReadableStream({start(c){c.enqueue(new Uint8Array(262145));},async cancel(){cancels++;entered.resolve();await gate.promise;throw new Error('synthetic stream cleanup failure');}});
 const result=boundedChatFetch(async()=>new Response(body))(url,options).then(value=>({value}),error=>({error})).finally(()=>{settled=true;});
 try{await entered.promise;await new Promise(setImmediate);assert.equal(settled,false);assert.equal(body.locked,true);}
 finally{gate.resolve();}
 assert.equal((await result).error.message,'chat response too large');assert.equal(cancels,1);assert.equal(body.locked,false);
});

for(const broken of [false,true])test(`release-only failure after ${broken?'failed':'successful'} parse has correct priority`,async()=>{
 const release=new Error('synthetic release-only failure');let reads=0,cancels=0,releases=0;
 const reader={async read(){return reads++?{done:true}:{value:Buffer.from(broken?'not json':'{}'),done:false};},async cancel(){cancels++;},releaseLock(){releases++;throw release;}};
 let caught;try{await boundedChatFetch(async()=>({ok:true,body:{getReader:()=>reader}}))(url,options);}catch(e){caught=e;}
 if(broken)assert.ok(caught instanceof SyntaxError);else assert.equal(caught,release);
 assert.equal(cancels,1);assert.equal(releases,1);
});

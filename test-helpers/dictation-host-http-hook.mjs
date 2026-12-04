// Test-only transport redirection; the real host/service/relay/SQLite remain intact.
import assert from 'node:assert/strict';
import {ConversationMemory} from '../src/assistant-memory.mjs';
import {LocalASR} from '../src/assistant-asr.mjs';
const emit=e=>process.stdout.write(JSON.stringify(e)+'\n');
const endpoint=new URL(process.env.MOSS_TEST_HTTP);
assert.equal(endpoint.hostname,'127.0.0.1');assert.equal(endpoint.protocol,'http:');
const release=Promise.withResolvers();
process.on('message',message=>{assert.deepEqual(message,{release:true});release.resolve();});
const fetchOriginal=globalThis.fetch;
async function failed(error,phase){
 assert.equal(error.name,'AbortError');emit({type:'fixture-aborted',phase});
 // Deliberately hold wrapper settlement after real transport abort. The host
 // must await its caller, not treat the abort signal as completion.
 await release.promise;emit({type:'fixture-settled',phase});throw error;
}
globalThis.fetch=async(url,options)=>{
 assert.equal(url,'https://api.deepseek.com/chat/completions');
 assert.equal(options.method,'POST');assert.equal(options.redirect,'error');
 assert.equal(options.headers.Authorization,'Bearer synthetic-dictation-http-only');
 let response;
 try{response=await fetchOriginal(endpoint,options);}catch(error){return failed(error,'headers');}
 emit({type:'fixture-headers'});
 return {ok:response.ok,status:response.status,json:async()=>{
  emit({type:'fixture-reading'});
  try{return await response.json();}catch(error){return failed(error,'body');}
 }};
};
// Synthetic recognition only: no native model is loaded.
LocalASR.prototype.load=async()=> 'synthetic';
LocalASR.prototype.transcribe=async()=> {emit({type:'fixture-transcribed'});return '合成听写原文';};
const dispose=LocalASR.prototype.dispose;
LocalASR.prototype.dispose=async function(){await dispose.call(this);emit({type:'fixture-asr-disposed'});};
const close=ConversationMemory.prototype.close;
ConversationMemory.prototype.close=function(){const result=close.call(this);emit({type:'fixture-memory-closed'});return result;};

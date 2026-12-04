import test from 'node:test';
import assert from 'node:assert/strict';
import {Writable} from 'node:stream';
import {finishAssistantOutput} from '../src/assistant-output.mjs';

for(const fail of [false,true])test(`output finish waits accepted write callback and preserves failure=${fail}`,async()=>{
 const gate=Promise.withResolvers(),entered=Promise.withResolvers(),failure=new Error('synthetic write failure');
 const output=new Writable({write(chunk,encoding,callback){entered.resolve();gate.promise.then(()=>callback(fail?failure:null));}});
 output.write('合成🙂\n');await entered.promise;
 const counts=['error','finish','close','end'].map(name=>output.listenerCount(name));
 let settled=false;const closing=finishAssistantOutput(output).then(()=>({ok:true}),error=>({error})).finally(()=>{settled=true;});
 await new Promise(resolve=>setImmediate(resolve));assert.equal(settled,false);
 gate.resolve();assert.deepEqual(await closing,fail?{error:failure}:{ok:true});
 assert.deepEqual(['error','finish','close','end'].map(name=>output.listenerCount(name)),counts);
});

test('output finishing rejects a premature close instead of reporting completion',async()=>{
 const output=new Writable({write(){}});output.write('synthetic');
 const closing=finishAssistantOutput(output);output.destroy();
 await assert.rejects(closing,{code:'ERR_STREAM_PREMATURE_CLOSE'});
});

test('output finishing detects an already failed destination',async()=>{
 const output=new Writable({write(_chunk,_encoding,callback){callback();}}),failure=new Error('synthetic broken output');
 output.on('error',()=>{});output.destroy(failure);
 await new Promise(resolve=>output.once('close',resolve));
 await assert.rejects(finishAssistantOutput(output),error=>error===failure);
});

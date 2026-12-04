// Test-only gated ASR; real host, LocalASR queue and encrypted memory.
import assert from 'node:assert/strict';
import {LocalASR} from '../src/assistant-asr.mjs';
import {AssistantService} from '../src/assistant-service.mjs';
import {ConversationMemory} from '../src/assistant-memory.mjs';
const emit=e=>process.stderr.write(JSON.stringify(e)+'\n');
const gate=Promise.withResolvers();
process.on('message',message=>{
 assert.ok(message.release===true);
 if(message.fail)gate.reject(new Error('synthetic late load failure'));else gate.resolve();
});
LocalASR.prototype.load=function(){return this.exclusive(async()=>{
 emit({type:'fixture-load'});
 try{await gate.promise;return 'synthetic';}finally{emit({type:'fixture-settled'});}
});};
const dispose=LocalASR.prototype.dispose;
LocalASR.prototype.dispose=async function(){await dispose.call(this);emit({type:'fixture-asr-disposed'});};
const cancel=AssistantService.prototype.cancel;
AssistantService.prototype.cancel=function(){const value=cancel.call(this);emit({type:'fixture-cancel'});return value;};
const configure=AssistantService.prototype.configure;
AssistantService.prototype.configure=function(...args){emit({type:'fixture-configure'});return configure.apply(this,args);};
const close=ConversationMemory.prototype.close;
ConversationMemory.prototype.close=function(){const value=close.call(this);emit({type:'fixture-memory-closed'});return value;};
process.stdout.on('error',error=>setImmediate(()=>emit({type:'fixture-output-error',code:error.code})));
process.stdin.on('data',()=>setImmediate(()=>emit({type:'fixture-input-observed'})));

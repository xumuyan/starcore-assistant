// Actual host and encrypted memory; only ASR is replaced with IPC-controlled work.
import {registerHooks} from 'node:module';
import {ConversationMemory} from '../src/assistant-memory.mjs';
const emit=e=>process.stdout.write(JSON.stringify(e)+'\n');
const close=ConversationMemory.prototype.close;
ConversationMemory.prototype.close=function(){const result=close.call(this);emit({type:'fixture-memory-closed'});return result;};
const gates=new Map();let id=0;
const gate=kind=>{const n=++id,d=Promise.withResolvers();gates.set(n,d);emit({type:'fixture-work',kind,id:n});return d.promise;};
globalThis.__drainASR=class {load(){return gate('load');}transcribe(){return gate('transcribe');}dispose(){return gate('dispose');}};
const target=new URL('../src/assistant-asr.mjs',import.meta.url).href;
registerHooks({resolve(specifier,context,next){
 if(specifier==='./assistant-asr.mjs'&&new URL(specifier,context.parentURL).href===target)
 return {url:'data:text/javascript,export const LocalASR=globalThis.__drainASR',shortCircuit:true};
 return next(specifier,context);
}});
process.stdin.on('end',()=>setImmediate(()=>emit({type:'fixture-eof-observed'})));
process.on('message',message=>{
 const d=gates.get(message.id);if(!d)throw new Error('unknown fixture work');gates.delete(message.id);
 if(message.fail)d.reject(new Error('synthetic failure'));else d.resolve(message.value??'synthetic');
});

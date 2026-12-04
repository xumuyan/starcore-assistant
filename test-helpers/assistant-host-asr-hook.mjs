// Child-only preload. Replace exactly the host's ASR module, not the service,
// listening helper, stdin dispatcher, encrypted storage or stdout writer.
import {registerHooks} from 'node:module';
const target=new URL('../src/assistant-asr.mjs',import.meta.url).href;
const gates=new Map();let sequence=0;
const emit=event=>process.stdout.write(JSON.stringify(event)+'\n');
globalThis.__syntheticHostASR=class {
 load(){
  const id=++sequence,gate=Promise.withResolvers();gates.set(id,gate);
  emit({type:'fixture-load',id});return gate.promise;
 }
 transcribe(){throw new Error('unexpected synthetic inference');}
 dispose(){}
};
registerHooks({resolve(specifier,context,next){
 if(specifier==='./assistant-asr.mjs'&&new URL(specifier,context.parentURL).href===target)
  return {url:'data:text/javascript,export const LocalASR=globalThis.__syntheticHostASR',shortCircuit:true};
 return next(specifier,context);
}});
process.on('message',message=>{
 const gate=gates.get(message.id);if(!gate)throw new Error('unknown fixture gate');
 gates.delete(message.id);
 if(message.outcome==='failure')gate.reject(new Error('synthetic stale load failure'));
 else gate.resolve('synthetic-'+message.id);
 // Same stdout stream, after Promise continuations; unlike an arbitrary sleep,
 // this bounds negative assertions to a known post-completion checkpoint.
 setImmediate(()=>emit({type:'fixture-settled',id:message.id}));
});

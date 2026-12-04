// Synthetic cancellation gates around real host/ASR queue/encrypted SQLite.
import {AssistantDictationHost} from '../src/assistant-dictation-host.mjs';
import {CodexTaskStatus} from '../src/codex-task-status.mjs';
import {AssistantService} from '../src/assistant-service.mjs';
import {LocalASR} from '../src/assistant-asr.mjs';
import {ConversationMemory} from '../src/assistant-memory.mjs';
const emit=e=>process.stderr.write(JSON.stringify(e)+'\n');
const gates=new Map();let retiring=false;
const work=Promise.withResolvers();
process.stdin.prependOnceListener('end',()=>{retiring=true;});
LocalASR.prototype.load=function(){return this.exclusive(async()=>{emit({type:'fixture-load'});await work.promise;emit({type:'fixture-work-settled'});return 'synthetic';});};
const dispose=LocalASR.prototype.dispose;
LocalASR.prototype.dispose=async function(){await dispose.call(this);emit({type:'fixture-asr-disposed'});};
const close=ConversationMemory.prototype.close;
ConversationMemory.prototype.close=function(){const result=close.call(this);emit({type:'fixture-memory-closed'});return result;};
for(const [kind,prototype,name] of [['dictation',AssistantDictationHost.prototype,'cancel'],['tasks',CodexTaskStatus.prototype,'close'],['assistant',AssistantService.prototype,'cancel']]){
 const original=prototype[name];
 prototype[name]=function(...args){
  const result=original.apply(this,args);if(!retiring)return result;
  emit({type:'fixture-cancel-attempt',kind});
  if(process.env.MOSS_TEST_CANCEL===`throw-${kind}`)throw undefined;
  if(process.env.MOSS_TEST_CANCEL===`getter-${kind}`)return {get then(){throw undefined;}};
  const gate=Promise.withResolvers();gates.set(kind,gate);
  return gate.promise.finally(()=>emit({type:'fixture-cancel-settled',kind}));
 };
}
process.on('message',message=>{
 if(message.kind==='work'){work.resolve();return;}
 const gate=gates.get(message.kind);if(!gate)throw new Error('unknown synthetic gate');gates.delete(message.kind);
 if(message.fail)gate.reject(undefined);else gate.resolve();
});
process.stdin.on('end',()=>setImmediate(()=>emit({type:'fixture-retirement-observed'})));

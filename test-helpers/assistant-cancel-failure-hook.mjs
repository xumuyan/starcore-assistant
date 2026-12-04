import './assistant-broken-output-hook.mjs';
import {AssistantDictationHost} from '../src/assistant-dictation-host.mjs';
import {CodexTaskStatus} from '../src/codex-task-status.mjs';
import {AssistantService} from '../src/assistant-service.mjs';
const emit=e=>process.stderr.write(JSON.stringify(e)+'\n');
let retiring=false;
process.stdin.prependOnceListener('end',()=>{retiring=true;});
for(const [kind,prototype,name] of [
 ['dictation',AssistantDictationHost.prototype,'cancel'],
 ['tasks',CodexTaskStatus.prototype,'close'],
 ['assistant',AssistantService.prototype,'cancel'],
]){
 const original=prototype[name];
 prototype[name]=function(...args){
  if(!retiring)return original.apply(this,args);
  emit({type:'fixture-cancel-attempt',kind});
  try{
   // Fail before the selected cancellation; other independent steps still run.
   if(process.env.MOSS_TEST_CANCEL===kind)throw undefined;
   return original.apply(this,args);
  }finally{if(kind==='assistant')setImmediate(()=>emit({type:'fixture-retirement-observed'}));}
 };
}

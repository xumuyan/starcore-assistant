// Only the test budget (2048 bytes) and write settlement are controlled.
// Production uses the same writer implementation with its default 32 MiB cap.
import './assistant-broken-output-hook.mjs';
import {registerHooks} from 'node:module';
import {createAssistantOutputBudget} from '../src/assistant-output-budget.mjs';
import {AssistantService} from '../src/assistant-service.mjs';
globalThis.__syntheticOutputBudget = (output, options) => createAssistantOutputBudget(output, {...options, limit:2048});
registerHooks({resolve(specifier, context, next) {
 if(specifier === './assistant-output-budget.mjs' && context.parentURL.endsWith('/src/assistant-host.mjs'))
  return {url:'data:text/javascript,export const createAssistantOutputBudget=globalThis.__syntheticOutputBudget',shortCircuit:true};
 return next(specifier,context);
}});
let held,write,configured=false;
const targets=AssistantService.prototype.targets;
AssistantService.prototype.targets=function(){
 if(!configured){configured=true;return targets.call(this);}
 write=process.stdout._write;
 process.stdout._write=function(chunk,encoding,callback){held={chunk,encoding,callback};};
 for(let i=0;i<3;i++)this.emit({type:'fixture-output',text:'x'.repeat(1024)});
 process.stderr.write(JSON.stringify({type:'fixture-output-produced',bytes:process.stdout.writableLength})+'\n');
};
process.on('message',message=>{
 if(!message.release)return;
 process.stdout._write=write;
 if(held)write.call(process.stdout,held.chunk,held.encoding,held.callback);
});

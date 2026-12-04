// No IPC and no Writable/_write replacement: parent deliberately does not read.
import {createAssistantOutputBudget} from '../src/assistant-output-budget.mjs';
import {finishAssistantOutput} from '../src/assistant-output.mjs';
const event={type:'synthetic-pipe',text:'x'.repeat(64*1024)};
let failures=0,accepted=0,finished=false;
const budget=createAssistantOutputBudget(process.stdout,{onFailure:()=>failures++});
while(budget.emit(event))accepted++;
const snapshot=()=>({accepted,failures,pending:budget.pendingBytes,writable:process.stdout.writableLength,finished});
const report=type=>process.stderr.write(JSON.stringify({type,...snapshot()})+'\n');
const completion=finishAssistantOutput(process.stdout);
completion.then(()=>{finished=true;report('finished');process.stdin.destroy();},()=>{process.exitCode=1;process.stdin.destroy();});
setImmediate(()=>report('blocked'));
process.stdin.once('data',()=>setImmediate(()=>report('probe')));

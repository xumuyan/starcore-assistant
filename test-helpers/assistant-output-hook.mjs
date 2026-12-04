// Delay the actual stdout write, not merely a protocol observer. No IPC.
import {ConversationMemory} from '../src/assistant-memory.mjs';
const close=ConversationMemory.prototype.close;
ConversationMemory.prototype.close=function(){
 const result=close.call(this);
 process.stderr.write('FIXTURE_MEMORY_CLOSED\n');
 const write=process.stdout._write;
 process.stdout._write=function(chunk,encoding,callback){
  setTimeout(()=>{
   if(process.env.MOSS_TEST_OUTPUT==='failure')callback(Object.assign(new Error('synthetic broken pipe'),{code:'EPIPE'}));
   else write.call(this,chunk,encoding,callback);
  },30).unref();
 };
 process.stdout.write(JSON.stringify({type:'fixture-memory-closed',text:'合成🙂结束'})+'\n');
 return result;
};

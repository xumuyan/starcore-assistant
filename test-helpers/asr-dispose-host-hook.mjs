// Real LocalASR and host; synthetic transcribe-cpp objects only.
import {registerHooks} from 'node:module';
import {ConversationMemory} from '../src/assistant-memory.mjs';
const emit=e=>process.stdout.write(JSON.stringify(e)+'\n');
const symbol=Symbol.for('moss.synthetic.asr.host-dispose');
globalThis[symbol]={async load(){return {
 backend:'synthetic',
 createSession(){return {dispose(){emit({type:'fixture-session-dispose'});throw undefined;}};},
 dispose(){emit({type:'fixture-model-dispose'});},
};}};
const url='data:text/javascript,'+encodeURIComponent('export const TranscribeModel=globalThis[Symbol.for("moss.synthetic.asr.host-dispose")];');
registerHooks({resolve(specifier,context,next){return specifier==='transcribe-cpp'?{url,shortCircuit:true}:next(specifier,context);}});
const close=ConversationMemory.prototype.close;
ConversationMemory.prototype.close=function(){const result=close.call(this);emit({type:'fixture-memory-closed'});return result;};

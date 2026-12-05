import test from 'node:test';
import assert from 'node:assert/strict';
import {initialDictationView,reduceDictationView,createResultCopy} from '../desktop/frontend/dictation-view.mjs';
import {readFileSync} from 'node:fs';
const id='11111111-1111-4111-8111-111111111111';
test('dictation presentation is session opt-in and ignores foreign business identity',()=>{
 let v=initialDictationView();assert.equal(v.enabled,false);
 v=reduceDictationView(v,{type:'state',name:'dictation-enabled'});assert.equal(v.enabled,true);
 assert.equal(reduceDictationView(v,{type:'dictationResult',id,text:'foreign',revision:1}),v);
 v={...v,id,phase:'preparing'};v=reduceDictationView(v,{type:'dictationReady',id});assert.equal(v.phase,'ready');
 v=reduceDictationView(v,{type:'dictationResult',id,text:'结果\n<&>',revision:3});assert.equal(v.text,'结果\n<&>');
 v=reduceDictationView(v,{type:'dictationError',id});assert.equal(v.text,'结果\n<&>');assert.equal(v.phase,'error');
 assert.equal(reduceDictationView(v,{type:'state',name:'dictation-disabled'}),v);
 v={...v,id:null};v=reduceDictationView(v,{type:'state',name:'dictation-disabled'});assert.equal(v.enabled,false);assert.equal(v.id,null);assert.equal(v.text,'结果\n<&>');
});
test('copy snapshots text and revision, excludes overlap, reports rejection without losing text',async()=>{
 const gate=Promise.withResolvers(),states=[],texts=[];
 const c=createResultCopy(text=>{texts.push(text);return gate.promise},v=>states.push(v));
 const pending=c.copy('first',1);assert.equal(await c.copy('second',2),false);gate.resolve();assert.equal(await pending,true);
 assert.deepEqual(texts,['first']);assert.deepEqual(states,[{phase:'copying',revision:1},{phase:'copied',revision:1}]);
 const errors=[];const f=createResultCopy(()=>{throw Error('private')},v=>errors.push(v));assert.equal(await f.copy('kept',4),false);assert.deepEqual(errors.at(-1),{phase:'failed',revision:4});
 assert.equal(await f.copy('',5),false);
});
test('unmount suppresses late clipboard completion and blocks future writes',async()=>{
 const gate=Promise.withResolvers(),states=[];const c=createResultCopy(()=>gate.promise,v=>states.push(v));const pending=c.copy('synthetic',1);c.dispose();gate.resolve();await pending;
 assert.equal(states.length,1);assert.equal(await c.copy('later',2),false);
});
test('page consumes dictation result before ACK, uses escaped React text and explicit user copy only',()=>{
 const page=readFileSync(new URL('../desktop/frontend/request-controls.jsx',import.meta.url),'utf8');
 assert.match(page,/reduceDictationView\(view, next.event\)/);assert.match(page,/dictationShown.current\?\.dataset.dictationRevision/);assert.match(page,/<DictationControls/);
 const panel=readFileSync(new URL('../desktop/frontend/dictation-controls.jsx',import.meta.url),'utf8');assert.match(panel,/navigator.clipboard.writeText\(text\)/);assert.doesNotMatch(panel,/dangerouslySetInnerHTML|getUserMedia|localStorage/);assert.match(panel,/尚未连接麦克风/);
});

test('stop presentation retains result and ignores late business events until owner settles',async()=>{
 const {settleDictationStop}=await import('../desktop/frontend/dictation-view.mjs');
 const view={...initialDictationView(),enabled:true,id,phase:'stopping',text:'preserved',revision:4};
 for(const event of [{type:'dictationReady',id},{type:'dictationResult',id,text:'late',revision:5},{type:'state',name:'dictation-enabled'},{type:'state',name:'dictation-disabled'}])assert.equal(reduceDictationView(view,event),view);
 assert.equal(settleDictationStop(view,'foreign',true),view);
 const failed=settleDictationStop(view,id,false);assert.equal(failed.id,id);assert.equal(failed.phase,'uncertain');assert.equal(failed.text,'preserved');assert.equal(reduceDictationView(failed,{type:'dictationReady',id}),failed);
 const stopped=settleDictationStop(view,id,true);assert.equal(stopped.phase,'stopped');assert.equal(stopped.id,null);assert.equal(stopped.enabled,false);assert.equal(stopped.text,'preserved');assert.equal(stopped.revision,4);
 assert.equal(settleDictationStop(stopped,id,false),stopped);
});

test('explicit re-enable and fresh preparation isolate prior result, ready and stop callbacks',async()=>{
 const {settleDictationStop,beginDictationPrepare,failDictationPrepare}=await import('../desktop/frontend/dictation-view.mjs');
 const next='22222222-2222-4222-8222-222222222222';
 let v=settleDictationStop({...initialDictationView(),enabled:true,id,phase:'stopping',text:'kept',revision:7},id,true);
 assert.equal(beginDictationPrepare(v,next),v);
 v=reduceDictationView(v,{type:'state',name:'dictation-enabled'});v=beginDictationPrepare(v,next);assert.equal(v.id,next);assert.equal(v.phase,'preparing');assert.equal(v.text,'kept');
 for(const e of [{type:'dictationReady',id},{type:'dictationResult',id,text:'old',revision:8},{type:'state',name:'dictation-enabled'},{type:'state',name:'dictation-disabled'}])assert.equal(reduceDictationView(v,e),v);
 assert.equal(settleDictationStop(v,id,true),v);assert.equal(failDictationPrepare(v,id),v);assert.equal(beginDictationPrepare(v,id),v);
 assert.equal(reduceDictationView(v,{type:'dictationReady',id:next}).phase,'ready');
 const failed=failDictationPrepare(v,next);assert.equal(failed.phase,'uncertain');assert.equal(failed.text,'kept');assert.equal(beginDictationPrepare(failed,id),failed);
});
test('native controls remount per business identity and failed preparation is owner guarded',()=>{
 const source=readFileSync(new URL('../desktop/frontend/request-controls.jsx',import.meta.url),'utf8');
 assert.match(source,/NativeDictationControls key=\{dictation.id\?\?'no-session'\}/);
 assert.match(source,/controller.current===owner\)setDictation\(view=>failDictationPrepare\(view,id\)\)/);
});

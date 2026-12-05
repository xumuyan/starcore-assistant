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
 v=reduceDictationView(v,{type:'state',name:'dictation-disabled'});assert.equal(v.enabled,false);assert.equal(v.id,null);assert.equal(v.text,'结果\n<&>');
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

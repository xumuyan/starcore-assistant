import test from 'node:test';
import assert from 'node:assert/strict';
import { checkConfiguration } from '../desktop/frontend/configuration-check.mjs';
import {requestCheckStage,requestCheckFailure} from '../desktop/frontend/request-check-diagnostic.mjs';
function fixture(){const state={dataset:{requestPhase:'ready',requestCompletionId:'1',requestActive:'',requestComplete:'completed',requestQueued:'0',requestTransportPending:'false',requestNetwork:'关闭'}};let clicks=0;const button={disabled:false,click(){clicks++;}};return{state,button,get clicks(){return clicks;},document:{querySelector:s=>s==='[data-request-phase]'?state:button}};}
test('stale label and prior completion cannot satisfy a new configuration; coalesced new terminal can',async()=>{
 const f=fixture();assert.equal(await checkConfiguration(f.document,async predicate=>{assert.equal(predicate(),false);f.state.dataset.requestCompletionId='2';assert.equal(predicate(),true);},false),2);assert.equal(f.clicks,1);
});
test('configuration requires exact request completion and actual transport/event drain',async()=>{
 const f=fixture();await checkConfiguration(f.document,async predicate=>{Object.assign(f.state.dataset,{requestActive:'2',requestTransportPending:'true'});assert.equal(predicate(),false);Object.assign(f.state.dataset,{requestCompletionId:'2',requestActive:'',requestQueued:'1'});assert.equal(predicate(),false);f.state.dataset.requestQueued='0';assert.equal(predicate(),false);f.state.dataset.requestTransportPending='false';assert.equal(predicate(),true);},false);
});
test('configuration deadline exposes only bounded stage categories and never retries click',async()=>{
 for(const [reason,patch] of [['unaccepted',{}],['transport',{requestActive:'2',requestTransportPending:'true'}],['operation',{requestActive:'2'}],['events',{requestCompletionId:'2',requestQueued:'1'}],['network',{requestCompletionId:'2',requestNetwork:'private'}],['controls',{requestCompletionId:'2'}]]){
 const f=fixture();try{await requestCheckStage('disable',()=>checkConfiguration(f.document,async predicate=>{Object.assign(f.state.dataset,patch);if(reason==='controls')f.button.disabled=true;predicate();throw Error('request commit timeout');},false));assert.fail();}catch(e){assert.deepEqual(requestCheckFailure(e),{stage:'disable',reason:`deadline-${reason}`});}assert.equal(f.clicks,1);
 }
});
test('foreign completion, failed outcome and unavailable control fail closed',async()=>{
 for(const change of [{requestCompletionId:'3'},{requestCompletionId:'2',requestComplete:'failed'}]){const f=fixture();await assert.rejects(checkConfiguration(f.document,async predicate=>{f.state.dataset.requestActive='2';predicate();Object.assign(f.state.dataset,change);predicate();},false));}
 const f=fixture();f.button.disabled=true;await assert.rejects(checkConfiguration(f.document,()=>assert.fail(),false));assert.equal(f.clicks,0);
});

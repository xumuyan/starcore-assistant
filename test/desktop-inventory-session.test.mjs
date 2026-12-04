import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequestSession} from '../desktop/sidecar/request-session.mjs';
import {validInventory} from '../desktop/sidecar/inventory-event.mjs';
const turn=()=>new Promise(r=>setImmediate(r));
const result=()=>({authenticated:false,candidates:[{id:'service-Abc123',layout:'database',authenticated:false}]});
async function setup(t,inventory,network=false){
 const s=createRequestSession({root:'/explicit-test-only',inventory,makeAdapter:()=>({start:async()=>{},status:()=>({network}),cancel(){},close:async()=>{}})});
 t.after(()=>s.close());await s.start();let sequence=0;
 return {s,send(type,extra={}){const v=s.execute({session:s.session,sequence:sequence+1,type,...extra});sequence++;return v;}};
}
test('inventory is explicit, offline, bounded projection with exact repeated poll and one shot ACK',async t=>{
 let calls=0;const {send}=await setup(t,async(root,{signal})=>{calls++;assert.equal(root,'/explicit-test-only');assert.equal(signal.aborted,false);return {...result(),path:'private',candidates:[{...result().candidates[0],secret:'private'}]};});
 await turn();assert.equal(calls,0);assert.throws(()=>send('inventory',{path:'x'}),/command/);
 send('inventory');assert.throws(()=>send('storage'),/draining/);await turn();const r=send('poll');assert.equal(r.completion.outcome,'completed');assert.equal(r.event.type,'inventory');assert.equal(JSON.stringify(r).includes('private'),false);assert.deepEqual(send('poll').event,r.event);
 assert.throws(()=>send('ack',{request:2,revision:r.event.revision}),/acknowledgement/);send('ack',{request:1,revision:r.event.revision});assert.throws(()=>send('ack',{request:1,revision:r.event.revision}),/acknowledgement/);assert.equal(calls,1);
});
test('cancel and close wait actual inventory settlement and suppress late event',async t=>{
 let release,signal;const {s,send}=await setup(t,(_,{signal:s})=>{signal=s;return new Promise(r=>release=r);});send('inventory');await turn();send('cancel',{request:1});assert.equal(signal.aborted,true);assert.equal(send('poll').activeRequest,1);assert.throws(()=>send('inventory'),/draining/);
 let closed=false;const closing=s.close().then(()=>closed=true);await turn();assert.equal(closed,false);release(result());await closing;assert.equal(closed,true);
});
test('pre-execution cancellation never scans; failures and enabled network never emit empty success',async t=>{
 let calls=0;const a=await setup(t,async()=>{calls++;throw Error('private path');});a.send('inventory');a.send('cancel',{request:1});await turn();assert.equal(calls,0);assert.equal(a.send('poll').completion.outcome,'cancelled');
 a.send('inventory');await turn();let r=a.send('poll');assert.equal(r.completion.outcome,'failed');assert.equal(r.event,null);
 const b=await setup(t,async()=>{assert.fail('must not scan');},true);b.send('inventory');await turn();r=b.send('poll');assert.equal(r.completion.outcome,'failed');assert.equal(r.event,null);
});
test('inventory guard rejects auth claims, duplicate/unordered/unsafe IDs, layouts and excess',()=>{
 assert.equal(validInventory(result()),true);assert.equal(validInventory({authenticated:false,candidates:[]}),true);
 for(const v of [null,{...result(),authenticated:true},{...result(),candidates:null},{...result(),candidates:Array(65).fill(result().candidates[0])},
 ...['../escape','service-Abc12\n','service-Abc123\n'].map(id=>({...result(),candidates:[{...result().candidates[0],id}]})),
 ...[{layout:'ready'},{authenticated:true}].map(x=>({...result(),candidates:[{...result().candidates[0],...x}]})),
 {...result(),candidates:[result().candidates[0],result().candidates[0]]}])assert.equal(validInventory(v),false);
});
test('invalid inventory return fails rather than silently completing with no event',async t=>{
 const {send}=await setup(t,async()=>({...result(),authenticated:true}));send('inventory');await turn();const r=send('poll');assert.equal(r.completion.outcome,'failed');assert.equal(r.event,null);
});

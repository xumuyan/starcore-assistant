import test from 'node:test';import assert from 'node:assert/strict';
import {createDictationPump} from '../desktop/frontend/dictation-pump.mjs';
const id='12345678-1234-1234-1234-123456789abc';
function setup(events,extra={}){const calls=[],states=[];const pump=createDictationPump({invoke:async()=>{calls.push('next');return events.shift()??{event:null,audioPending:false};},transfer:async i=>{assert.equal(i,id);calls.push('transfer');return true;},finish:async(i,n)=>{calls.push(['finish',i,n]);return true;},isIdle:()=>true,publish:s=>states.push(s),delay:async()=>{},...extra});return {pump,calls,states};}
test('explicit consumer drains segments then ends exactly once after null event',async()=>{const h=setup([{event:{type:'segment',id},audioPending:true},{event:{type:'recordingEnded',id,count:2},audioPending:true},{event:null,audioPending:false}]);assert.equal(await h.pump.run(id),true);assert.deepEqual(h.calls,['next','transfer','next','transfer','next',['finish',id,2]]);assert.equal(h.states.at(-1).phase,'submitted');});
test('mismatch, empty end and rejected upload fail closed without finalize',async()=>{for(const events of [[{event:{type:'recordingEnded',id:'other'},audioPending:true}],[{event:{type:'recordingEnded',id,count:1},audioPending:false},{event:null,audioPending:false}],[{event:{type:'error'},audioPending:false}]]){const h=setup(events);assert.equal(await h.pump.run(id),false);assert.ok(!h.calls.some(Array.isArray));assert.equal(h.states.at(-1).phase,'uncertain');}const h=setup([{event:null,audioPending:true}],{transfer:async()=>false});assert.equal(await h.pump.run(id),false);assert.equal(h.states.at(-1).count,0);});
test('pause/dispose retain in-flight ownership and prevent late finalize or publication',async()=>{let release;const gate=new Promise(r=>release=r);const h=setup([],{invoke:()=>gate});const p=h.pump.run(id);assert.equal(await h.pump.run(id),false);h.pump.dispose();assert.equal(h.pump.pending(),true);release({event:{type:'recordingEnded',id,count:1},audioPending:true});assert.equal(await p,false);assert.equal(h.pump.pending(),false);assert.deepEqual(h.states,[]);});
test('pause during next retains consumed end event and resumes same identity/count without replay',async()=>{
 let release,reads=0,transfers=0,finishes=0;const gate=new Promise(r=>release=r);let pump;
 pump=createDictationPump({invoke:async()=>{reads++;return reads===1?{event:null,audioPending:true}:reads===2?gate:{event:null,audioPending:false};},transfer:async()=>{transfers++;return true;},finish:async(i,n)=>{assert.equal(i,id);assert.equal(n,1);finishes++;return true;},isIdle:()=>true,publish:()=>{},delay:async()=>{}});
 const run=pump.run(id);while(reads<2)await new Promise(r=>setImmediate(r));pump.pause();release({event:{type:'recordingEnded',id,count:1},audioPending:false});assert.equal(await run,false);
 assert.equal(await pump.run('aaaaaaaa-1234-1234-1234-123456789abc'),false);assert.equal(await pump.run(id),true);assert.equal(transfers,1);assert.equal(finishes,1);assert.equal(await pump.run(id),false);
});
test('uncertain transfer is terminal and never automatically consumes or retries retained audio',async()=>{
 let n=0;const h=setup([{event:null,audioPending:true}],{transfer:async()=>{n++;throw Error('ambiguous');}});
 assert.equal(await h.pump.run(id),false);assert.equal(await h.pump.run(id),false);assert.equal(n,1);
});
test('busy Node waits without consuming native events and dispose during transfer waits actual settlement',async()=>{
 let idle=false,release,transfers=0;const gate=new Promise(r=>release=r);let h;
 h=setup([{event:null,audioPending:true}],{isIdle:()=>idle,delay:async()=>{assert.deepEqual(h.calls,[]);idle=true;},transfer:async()=>{transfers++;return gate;}});
 const p=h.pump.run(id);while(!transfers)await new Promise(r=>setImmediate(r));h.pump.dispose();assert.equal(h.pump.pending(),true);release(true);assert.equal(await p,false);assert.equal(h.pump.pending(),false);assert.deepEqual(h.states,[]);
});
test('eighth segment is accepted but ninth fails before transfer or finalize',async()=>{
 for(const n of [8,9]){const h=setup([...Array.from({length:n},()=>({event:null,audioPending:true})),{event:{type:'recordingEnded',id,count:n},audioPending:false},{event:null,audioPending:false}]);assert.equal(await h.pump.run(id),n===8);assert.equal(h.calls.filter(c=>c==='transfer').length,8);assert.equal(h.states.at(-1).phase,n===8?'submitted':'uncertain');}
});
test('session events require exact identity and only literal null can establish drained queue',async()=>{
 for(const event of [false,0,'',[],{type:'recordingEnded'},{type:'segment'},{type:'recording'},{type:'silence'}]){
  const h=setup([{event:null,audioPending:true},{event,audioPending:false}]);
  assert.equal(await h.pump.run(id),false);assert.equal(h.states.at(-1).phase,'uncertain');assert.ok(!h.calls.some(Array.isArray));
 }
});
test('silence is terminal without empty finalize and cannot contradict transferred audio',async()=>{
 const h=setup([{event:{type:'silence',id},audioPending:false}]);assert.equal(await h.pump.run(id),false);assert.equal(h.states.at(-1).phase,'silent');assert.equal(await h.pump.run(id),false);assert.ok(!h.calls.some(Array.isArray));
 const bad=setup([{event:null,audioPending:true},{event:{type:'silence',id},audioPending:false}]);assert.equal(await bad.pump.run(id),false);assert.equal(bad.states.at(-1).phase,'uncertain');
});
test('end count is mandatory, bounded and must match successful transfers before finish',async()=>{
 for(const count of [undefined,0,9,1.5,2]){const h=setup([{event:null,audioPending:true},{event:{type:'recordingEnded',id,count},audioPending:false},{event:null,audioPending:false}]);assert.equal(await h.pump.run(id),false);assert.equal(h.states.at(-1).phase,'uncertain');assert.ok(!h.calls.some(Array.isArray));}
});
test('settled retains the retired consumer lifetime until actual native operation resolution',async()=>{
 let release,entered=false;const gate=new Promise(r=>release=r);
 const h=setup([],{invoke:async()=>{entered=true;return gate;}});
 const p=h.pump.run(id);while(!entered)await new Promise(r=>setImmediate(r));h.pump.dispose();let drained=false;
 const done=h.pump.settled().then(()=>{drained=true;});await Promise.resolve();assert.equal(drained,false);
 release({event:null,audioPending:false});assert.equal(await p,false);await done;assert.equal(drained,true);assert.deepEqual(h.states,[]);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {drainRequest} from '../test-helpers/drain-request.mjs';
const accepted={session:'s',phase:'ready',activeRequest:1,queued:0,completion:null};
const done={...accepted,activeRequest:null,completion:{request:1,outcome:'completed'}};
test('64 fast polls do not prove asynchronous worker completion; later exact event and terminal ACK do',async()=>{
 let polls=0,acks=0;const event={session:'s',request:1,revision:7,type:'storage',id:'service-AbC123'};
 const send=async(type,payload)=>{if(type==='ack'){acks++;assert.deepEqual(payload,{request:1,revision:7});return done;}polls++;return polls<=80?accepted:{...done,queued:1,event};};
 let oldRecovered;for(let i=0;i<64;i++){const r=await send('poll');if(r.event)oldRecovered=r.event.id;}assert.equal(oldRecovered,undefined);
 polls=0;const result=await drainRequest(send,accepted,{now:()=>polls});assert.deepEqual(result,[event]);assert.equal(polls,81);assert.equal(acks,1);
});
test('drain keeps 3000ms total budget, fails pending work rather than retrying operation',async()=>{
 let clock=0,polls=0;await assert.rejects(drainRequest(async type=>{assert.equal(type,'poll');polls++;clock+=100;return accepted;},accepted,{now:()=>clock}),/deadline/);assert.equal(polls,30);
});
test('failed terminal, foreign identities, event mismatch and unaccepted requests never count as completion',async()=>{
 for(const reply of [{...done,completion:{request:1,outcome:'failed'}},{...done,session:'foreign'},{...done,completion:{request:2,outcome:'completed'}},{...accepted,event:{session:'s',request:2,revision:1}}])await assert.rejects(drainRequest(async()=>reply,accepted));
 await assert.rejects(drainRequest(()=>assert.fail(),{...accepted,activeRequest:null}),/not accepted/);
});
test('event receipt alone does not finish until ACK and actual operation release',async()=>{
 const event={session:'s',request:1,revision:7,type:'storage'};const replies=[{...accepted,event,queued:1},accepted,done],calls=[];
 assert.deepEqual(await drainRequest(async(type)=>{calls.push(type);return replies.shift();},accepted),[event]);assert.deepEqual(calls,['poll','ack','poll']);
});

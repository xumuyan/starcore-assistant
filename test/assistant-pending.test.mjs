import test from 'node:test';
import assert from 'node:assert/strict';
import {createAssistantPending} from '../src/assistant-pending.mjs';

test('capacity retires admission once, never invokes overflow work, and drain waits actual settlement',async()=>{
 const gates=[Promise.withResolvers(),Promise.withResolvers()],errors=[];let overflows=0,extra=0;
 const pending=createAssistantPending({limit:2,onError:e=>errors.push(e),onOverflow:()=>overflows++});
 assert.equal(pending.run(()=>gates[0].promise),true);assert.equal(pending.run(()=>gates[1].promise),true);
 assert.equal(pending.size,2);assert.equal(pending.run(()=>extra++),false);assert.equal(pending.run(()=>extra++),false);
 assert.equal(overflows,1);assert.equal(extra,0);
 let drained=false;const done=pending.drain().then(()=>{drained=true;});
 gates[0].resolve();await new Promise(resolve=>setImmediate(resolve));assert.equal(pending.size,1);assert.equal(drained,false);
 gates[1].reject(undefined);await done;assert.deepEqual(errors,[undefined]);assert.equal(pending.size,0);
 assert.equal(pending.run(()=>extra++),false);
});
test('reservation precedes synchronous callback and reentrant overflow/drain',async()=>{
 let overflow=0,drain,called=0;const gate=Promise.withResolvers();
 const pending=createAssistantPending({limit:1,onError:()=>{},onOverflow:()=>{overflow++;drain=pending.drain();}});
 pending.run(()=>{assert.equal(pending.size,1);assert.equal(pending.run(()=>called++),false);return gate.promise;});
 assert.equal(overflow,1);assert.equal(called,0);let settled=false;drain.then(()=>{settled=true;});
 await new Promise(resolve=>setImmediate(resolve));assert.equal(settled,false);gate.resolve();await drain;
});
test('settlement releases capacity while admission is open, including synchronous falsy failures',async()=>{
 const errors=[],pending=createAssistantPending({limit:1,onError:e=>errors.push(e),onOverflow:()=>assert.fail('overflow')});
 pending.run(()=>{throw undefined;});assert.equal(pending.size,0);assert.deepEqual(errors,[undefined]);
 pending.run(()=>42);await new Promise(resolve=>setImmediate(resolve));assert.equal(pending.size,0);
 await assert.rejects(pending.drain(),/stop admission/);pending.stop();await pending.drain();
});
test('invalid limits are rejected',()=>{
 for(const limit of [0,-1,1.5,NaN,Infinity])assert.throws(()=>createAssistantPending({limit}),RangeError);
});

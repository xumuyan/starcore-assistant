import test from 'node:test';
import assert from 'node:assert/strict';
import {createAssistantOutputBudget} from '../src/assistant-output-budget.mjs';

test('UTF8 bytes include newline, reserve before write, and only callbacks release capacity',()=>{
 const calls=[];let failures=0;const output={writableLength:0,write(line,callback){calls.push({line,callback});return false;}};
 const budget=createAssistantOutputBudget(output,{limit:14,onFailure:()=>failures++});
 assert.equal(budget.emit('🙂'),true);assert.equal(budget.pendingBytes,7);
 assert.equal(budget.emit('🙂'),true);assert.equal(budget.pendingBytes,14);
 assert.equal(budget.emit(''),false);assert.equal(failures,1);assert.equal(calls.length,2);
 calls[0].callback();calls[0].callback();assert.equal(budget.pendingBytes,7);
 calls[1].callback();assert.equal(budget.pendingBytes,0);
 assert.equal(budget.emit('x'),false);assert.equal(failures,1);
});
test('settlement permits reuse before overflow; external writable backlog also counts',()=>{
 let callback,failures=0;const output={writableLength:0,write(_line,done){callback=done;}};
 const budget=createAssistantOutputBudget(output,{limit:8,onFailure:()=>failures++});
 budget.emit('a');callback();assert.equal(budget.pendingBytes,0);budget.emit('b');callback();
 output.writableLength=7;assert.equal(budget.emit('a'),false);assert.equal(failures,1);
});
test('synchronous reentry cannot exceed the reservation',()=>{
 let writes=0,failures=0,budget;const callbacks=[];
 budget=createAssistantOutputBudget({write(_line,callback){writes++;callbacks.push(callback);budget.emit('a');}}, {limit:4,onFailure:()=>failures++});
 assert.equal(budget.emit('a'),false);assert.equal(writes,1);assert.equal(failures,1);assert.equal(budget.pendingBytes,4);
 callbacks[0]();assert.equal(budget.pendingBytes,0);
});
test('serialization failure, synchronous write throw and callback failure retire once',()=>{
 for(const mode of ['json','throw','callback']){
  let failures=0,writes=0;const budget=createAssistantOutputBudget({write(_line,callback){writes++;if(mode==='throw')throw undefined;callback(new Error('synthetic'));}}, {onFailure:()=>failures++});
  const event=mode==='json'?1n:'synthetic';assert.equal(budget.emit(event),false);assert.equal(budget.emit('later'),false);
  assert.equal(failures,1);assert.equal(budget.pendingBytes,0);assert.equal(writes,mode==='json'?0:1);
 }
});
test('invalid output limits reject',()=>{
 for(const limit of [0,-1,1.5,NaN,Infinity])assert.throws(()=>createAssistantOutputBudget({}, {limit}),RangeError);
});

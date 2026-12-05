import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnResultDiagnostic} from '../test-helpers/spawn-result-diagnostic.mjs';
test('spawn assertion diagnostic distinguishes timeout from exit and excludes private fields',()=>{
 const error=Object.freeze({code:'ETIMEDOUT',message:'private',path:'private',spawnargs:['private']});
 const result=Object.freeze({status:null,signal:'SIGTERM',error,stdout:'private',stderr:'private'});
 assert.deepEqual(JSON.parse(spawnResultDiagnostic(result,3000)),{timeoutMs:3000,status:null,signal:'SIGTERM',code:'ETIMEDOUT'});
 assert.equal(result.error,error);assert.equal(result.status,null);
 assert.deepEqual(JSON.parse(spawnResultDiagnostic({status:1,signal:null},5000)),{timeoutMs:5000,status:1,signal:null,code:null});
});
test('spawn diagnostic whitelists error and signal values without copying unknown content',()=>{
 for(const input of [undefined,{status:'private',signal:'private',error:{code:'private'}},{status:NaN,signal:'SIGPRIVATE_INPUT',error:{code:'unknown'}}]){
 const line=spawnResultDiagnostic(input,undefined);assert.doesNotMatch(line,/private|unknown/i);assert.equal(JSON.parse(line).timeoutMs,null);
 }
});

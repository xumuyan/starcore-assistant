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


test('resource exhaustion diagnostic preserves errno category without inducing exhaustion',()=>{
 for(const code of ['EAGAIN','EMFILE','ENFILE'])assert.equal(JSON.parse(spawnResultDiagnostic({status:null,error:{code}},5000)).code,code);
});
test('real missing executable returns original spawn error and safe diagnostic only',async()=>{
 const {spawnSync}=await import('node:child_process');
 const {mkdtempSync,rmSync}=await import('node:fs');
 const {join}=await import('node:path');const {tmpdir}=await import('node:os');
 const root=mkdtempSync(join(tmpdir(),'moss-spawn-diagnostic-'));
 try{const result=spawnSync(join(root,'absent-executable'),[],{timeout:3000,encoding:'utf8'});
 const error=result.error;assert.equal(error?.code,'ENOENT');assert.equal(result.status,null);
 const context=spawnResultDiagnostic(result,3000);assert.equal(JSON.parse(context).code,'ENOENT');assert.equal(result.error,error);assert.ok(!context.includes(root));
 }finally{rmSync(root,{recursive:true,force:true});}
});

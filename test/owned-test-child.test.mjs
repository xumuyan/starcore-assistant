import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {spawn,spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,existsSync,readdirSync} from 'node:fs';
import {tmpdir,homedir} from 'node:os';
import {join} from 'node:path';
import {ownTestChild} from '../test-helpers/owned-test-child.mjs';

function fake() {
 const child=new EventEmitter();child.stdin=new EventEmitter();child.pid=123;child.exitCode=child.signalCode=null;child.kills=0;
 child.kill=()=>{child.kills++;return true;};return child;
}
test('cleanup waits close after error and exit, never treats either as resource settlement',async()=>{
 const child=fake(),owner=ownTestChild(child),failure=new Error('synthetic failure');
 child.emit('spawn');await owner.ready;
 const first=owner.close();assert.equal(owner.close(),first);
 let settled=false;first.then(()=>{settled=true;});await new Promise(resolve=>setImmediate(resolve));assert.equal(child.kills,1);
 child.emit('error',failure);child.exitCode=1;child.emit('exit',1,null);
 await new Promise(resolve=>setImmediate(resolve));assert.equal(settled,false);assert.throws(owner.check,error=>error===failure);
 child.emit('close',1,null);assert.deepEqual(await first,{code:1,signal:null});assert.equal(child.kills,1);
});
test('already closed child and stream error are observed without another kill',async()=>{
 const child=fake(),owner=ownTestChild(child),failure=new Error('synthetic stdin failure');child.emit('spawn');await owner.ready;
 child.stdin.emit('error',failure);child.emit('close',0,null);
 assert.throws(owner.check,error=>error===failure);assert.deepEqual(await owner.close(),{code:0,signal:null});assert.equal(child.kills,0);
});
test('actual ENOENT rejects readiness but closes before fixture removal',{timeout:5000},async t=>{
 const root=mkdtempSync(join(tmpdir(),'moss-owned-child-'));
 t.after(()=>rmSync(root,{recursive:true,force:true}));
 const child=spawn(join(root,'absent'),[],{stdio:['pipe','pipe','pipe']}),owner=ownTestChild(child);let closed=false;
 child.once('close',()=>{assert.ok(existsSync(root));closed=true;});
 await assert.rejects(owner.ready,{code:'ENOENT'});assert.throws(owner.check,{code:'ENOENT'});
 const result=await owner.close();assert.equal(closed,true);assert.equal(result.signal,null);assert.notEqual(result.code,0);
 rmSync(root,{recursive:true,force:true});assert.equal(existsSync(root),false);
});
test('actual running child is reaped and its output closed before cleanup',{timeout:5000},async t=>{
 const child=spawn(process.execPath,['-e','setInterval(()=>{},1000)'],{env:{},stdio:['pipe','pipe','pipe']}),owner=ownTestChild(child);
 const timer=setTimeout(()=>child.kill('SIGKILL'),3000);t.after(async()=>{clearTimeout(timer);await owner.close();});
 await owner.ready;const result=await owner.close();assert.equal(result.signal,'SIGTERM');assert.equal(child.stdout.destroyed,true);assert.equal(child.stderr.destroyed,true);
});

test('actual lifecycle suite reports ENOENT and removes its server fixture before exiting',{timeout:5000,skip:!existsSync(join(homedir(),'.cargo/bin/cargo'))?'cargo absent':false},t=>{
 const root=mkdtempSync(join(tmpdir(),'moss-failed-suite-'));t.after(()=>rmSync(root,{recursive:true,force:true}));
 const env={...process.env,TMPDIR:root,MOSS_LIFECYCLE_TEST_HOST:join(root,'absent')};delete env.NODE_TEST_CONTEXT;
 const result=spawnSync(process.execPath,['--test','--test-name-pattern=^cancel then immediate text: stale success cannot release the new busy owner$','test/rust-chat-lifecycle.test.mjs'],{
  env,encoding:'utf8',timeout:3000,maxBuffer:65536,
 });
 assert.equal(result.error,undefined);assert.equal(result.status,1);assert.equal(result.signal,null);
 assert.match(result.stdout+result.stderr,/ENOENT/);assert.doesNotMatch(result.stdout+result.stderr,/hookFailed|hook failed|timed out/);
 assert.deepEqual(readdirSync(root),[],'fixture must be removed by suite before runner close');
});

test('actual Fish suite reports ENOENT and removes its server fixture before exiting',{timeout:5000,skip:!existsSync(join(homedir(),'.cargo/bin/cargo'))?'cargo absent':false},t=>{
 const root=mkdtempSync(join(tmpdir(),'moss-failed-suite-'));t.after(()=>rmSync(root,{recursive:true,force:true}));
 const env={...process.env,TMPDIR:root,MOSS_FISH_TEST_HOST:join(root,'absent')};delete env.NODE_TEST_CONTEXT;
 const result=spawnSync(process.execPath,['--test','--test-name-pattern=^cancel during synthesis drops the result silently and frees the assistant$','test/rust-fish.test.mjs'],{
  env,encoding:'utf8',timeout:3000,maxBuffer:65536,
 });
 assert.equal(result.error,undefined);assert.equal(result.status,1);assert.equal(result.signal,null);
 assert.match(result.stdout+result.stderr,/ENOENT/);assert.doesNotMatch(result.stdout+result.stderr,/hookFailed|hook failed|timed out/);
 assert.deepEqual(readdirSync(root),[],'fixture must be removed by suite before runner close');
});

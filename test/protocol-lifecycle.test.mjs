import test from 'node:test';import assert from 'node:assert/strict';
import {EventEmitter,once} from 'node:events';import {spawn} from 'node:child_process';
import {observeProtocolLifecycle} from '../test-helpers/protocol-lifecycle.mjs';
test('lifecycle separates ready, exit and actual close with bounded metadata',()=>{
 const child=new EventEmitter();let now=10;const observer=observeProtocolLifecycle(child,{now:()=>now});
 child.emit('spawn');observer.ready();now=15;child.emit('exit',0,null);
 assert.deepEqual(observer.snapshot(),{elapsedMs:5,spawned:true,ready:true,exited:true,closed:false,spawnError:null});
 child.emit('close');assert.equal(observer.snapshot().closed,true);observer.dispose();
 for(const event of ['spawn','error','exit','close'])assert.equal(child.listenerCount(event),0);
});
test('spawn error metadata excludes raw error contents and does not invent exit',()=>{
 const child=new EventEmitter();const observer=observeProtocolLifecycle(child,{now:()=>0});
 child.emit('error',Object.assign(new Error('private'),{code:'EAGAIN',path:'private'}));
 assert.deepEqual(observer.snapshot(),{elapsedMs:0,spawned:false,ready:false,exited:false,closed:false,spawnError:'EAGAIN'});
 observer.dispose();
});
test('real inert child reaches spawn, exit and close without claiming protocol ready',{timeout:3000},async t=>{
 const child=spawn(process.execPath,['-e',''],{stdio:'ignore'});const observer=observeProtocolLifecycle(child);
 const close=once(child,'close');t.after(()=>{if(child.exitCode===null&&child.signalCode===null)child.kill('SIGKILL');observer.dispose();});
 const [code,signal]=await close;assert.equal(code,0);assert.equal(signal,null);
 const state=observer.snapshot();assert.equal(state.spawned,true);assert.equal(state.exited,true);assert.equal(state.closed,true);assert.equal(state.ready,false);
});

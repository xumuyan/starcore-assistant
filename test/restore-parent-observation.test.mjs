import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {observeRestoreParent} from '../test-helpers/restore-parent-observation.mjs';
test('fixed parent boundaries report interval wall/thread CPU/ELU independently, once each',()=>{
 let wall=0,user=0,system=0,active=0,idle=0;const lines=[];
 const mark=observeRestoreParent(s=>lines.push(s),{now:()=>wall,cpu:()=>({user,system}),loop:()=>({active,idle})});
 mark('setup');wall=5000;user=600000;system=40000;active=4900;idle=100;mark('populate');
 wall=5100;user=620000;system=45000;active=4950;idle=150;mark('authenticate');
 assert.deepEqual(lines,['RESTORE_PARENT_PHASE populate wall=5000 cpu=600/40 loop=4900/100','RESTORE_PARENT_PHASE authenticate wall=100 cpu=20/5 loop=50/50']);
 for(const phase of ['over-limit','corrupt-over-limit','complete','closed'])mark(phase);
 for(const phase of ['closed','setup','complete','private-path'])mark(phase);assert.equal(lines.length,6);
});
test('cancelled phases can close early without fabricating completion or delaying settlement',()=>{
 const lines=[];const mark=observeRestoreParent(s=>lines.push(s));mark('setup');mark('populate');mark('closed');mark('complete');
 assert.equal(lines.length,2);assert.match(lines[1],/^RESTORE_PARENT_PHASE closed /);assert.ok(!lines.join('').includes('complete'));
});
test('bad readings and throwing reporter cannot leak error contents or break the caller',()=>{
 for(const value of [NaN,Infinity,-1,1e100]){
  const lines=[];const mark=observeRestoreParent(s=>lines.push(s),{now:()=>value,cpu:()=>{throw Error('private');},loop:()=>({active:value,idle:value})});mark('setup');mark('populate');
  assert.deepEqual(lines,['RESTORE_PARENT_PHASE populate wall=unavailable cpu=unavailable loop=unavailable']);
 }
 const mark=observeRestoreParent(()=>{throw Error('private');});assert.doesNotThrow(()=>{mark('setup');mark('closed');});
});
test('regressing samples are unavailable and unexpected input is neither sampled nor serialized',()=>{
 let time=100,reads=0;const lines=[];const mark=observeRestoreParent(s=>lines.push(s),{now:()=>{reads++;return time;},cpu:()=>({user:time,system:time}),loop:()=>({active:time,idle:time})});
 mark({toString(){throw Error('private');}});mark('authenticate');assert.equal(reads,0);mark('setup');time=0;mark('populate');mark('populate');assert.equal(reads,2);
 assert.deepEqual(lines,['RESTORE_PARENT_PHASE populate wall=unavailable cpu=unavailable loop=unavailable']);
});
test('observation is test-only and keeps maximum row scope, budgets, authentication and byte assertions',()=>{
 const source=readFileSync(new URL('./desktop-restore-worker.test.mjs',import.meta.url),'utf8');
 for(const s of ['timeout:15000','for(let id=1;id<=50000;id++)','50001','vault.seal','assert.ok(ticks>0)','assert.deepEqual(readFileSync(path),before)','assert.deepEqual(readFileSync(path),over)','assert.deepEqual(readFileSync(path),rejectedBytes)','await scope.close()'])assert.ok(source.includes(s));
 const helper=readFileSync(new URL('../test-helpers/restore-parent-observation.mjs',import.meta.url),'utf8');assert.doesNotMatch(helper,/setTimeout\(|setInterval\(|\.terminate\(|\.postMessage\(|JSON\.stringify|readFile/);
});

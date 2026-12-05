import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,realpathSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {createPhaseMetrics,phaseLine} from '../test-helpers/restore-phase-metrics.mjs';
import {launchPhaseWorker} from '../test-helpers/restore-phase-worker.mjs';
import {createRestoreTestScope} from '../test-helpers/restore-test-scope.mjs';
import {superviseRestore} from '../desktop/sidecar/restore-worker.mjs';
import {createServiceAdapter} from '../desktop/sidecar/service-adapter.mjs';
import {LocalVault} from '../src/assistant-vault.mjs';
import {createRestoreBudget} from '../desktop/sidecar/restore-budget.mjs';
function assertYieldCount(line,rows){
 assert.notEqual(phaseLine(line),null);
 const count=Number(/ yield=(\d+)\//.exec(line)[1]);
 // One initial yield plus at least one per 64 rows, at most one per row.
 assert.ok(count>=1+Math.floor(rows/64)&&count<=1+rows);
 return count;
}
test('phase totals have fixed vocabulary and count completed duration once without retaining data',()=>{
 let time=0;const m=createPhaseMetrics(()=>time);const end=m.begin('sqlite');time=12.6;end();end();
 const stop=m.begin('yield');time=20;stop();assert.equal(m.line(),'RESTORE_PHASE_TOTAL sqlite=1/13 crypto=0/0 yield=1/7');
 assert.equal(phaseLine(m.line()),m.line());assert.throws(()=>m.begin('private'),/invalid phase/);
 for(const bad of [null,undefined,m.line()+'\n','secret','RESTORE_PHASE_TOTAL sqlite=1/NaN crypto=0/0 yield=0/0',m.line()+'\nprivate',m.line()+' ',m.line().replace('1/13','10000000/13')])assert.equal(phaseLine(bad),null);
});
test('instrumented real worker authenticates all rows, preserves protocol and rejects corrupt tail',{timeout:5000},async t=>{
 const root=realpathSync(mkdtempSync(join(tmpdir(),'moss-phase-')));const scope=createRestoreTestScope(t.signal,()=>rmSync(root,{recursive:true,force:true}));t.after(()=>scope.close());
 const a=createServiceAdapter({root,emit(){}});await a.start();const id=a.retainedSession();await a.close();const dir=join(root,id,'assistant'),path=join(dir,'conversations.sqlite');const vault=new LocalVault(dir),db=new DatabaseSync(path);
 db.exec('BEGIN');for(let n=1;n<=129;n++)db.prepare('INSERT INTO sealed_messages(id,data) VALUES (?,?)').run(n,vault.seal({role:'user',content:'synthetic only'},`message/${n}`));db.exec('COMMIT');db.close();
 const before=readFileSync(path),facts=[];let worker;
 const run=()=>scope.run(signal=>superviseRestore(root,id,{signal,launch:data=>{worker=launchPhaseWorker(data,f=>facts.push(f));return worker;}}));
 assert.equal(await run(),join(root,id));assert.equal(worker.threadId,-1);assert.deepEqual(readFileSync(path),before);
 assert.equal(facts.length,2);assert.match(facts[1],/^RESTORE_LIFETIME wall=\d+ cpu=\d+\/\d+ loop=\d+\/\d+$/);assert.ok(facts[0].includes('crypto=645/'));assertYieldCount(facts[0],129);
 const writer=new DatabaseSync(path);writer.prepare('UPDATE sealed_messages SET data=? WHERE id=129').run(vault.seal({role:'user',content:'bad tail'},'message/128'));writer.close();const bad=readFileSync(path);
 facts.length=0;await assert.rejects(run(),/invalid retained session/);assert.equal(worker.threadId,-1);assert.deepEqual(readFileSync(path),bad);assert.equal(facts.length,2);assert.match(facts[1],/^RESTORE_LIFETIME wall=\d+ cpu=\d+\/\d+ loop=\d+\/\d+$/);assert.ok(facts[0].includes('crypto=645/'));
});
test('test instrumentation retains fixed product entry, worker options, deadlines and no payload logging',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');const launcher=read('test-helpers/restore-phase-worker.mjs');
 const original=read('desktop/sidecar/restore-worker.mjs');
 for(const option of ['workerData: data','execArgv: []','env: {}','stdout: true','stderr: true','maxOldGenerationSizeMb: 32','maxYoungGenerationSizeMb: 8','stackSizeMb: 2']){assert.ok(launcher.includes(option));assert.ok(original.includes(option));}
 const entry=read('test-helpers/restore-phase-entry.mjs');assert.ok(entry.includes("await import('../desktop/sidecar/restore-worker-entry.mjs')"));assert.doesNotMatch(entry,/\.postMessage\(|\.terminate\(|workerData|JSON\.stringify|console\./);
 const source=read('test/desktop-restore-worker.test.mjs');for(const fact of ['timeout:15000','scope.run(signal=>superviseRestore','launchPhaseWorker(data','50000','50001','assert.ok(ticks>0)','assert.deepEqual(readFileSync(path),before)'])assert.ok(source.includes(fact));
});

test('yield count admits time-slice scheduling beyond nine while preserving row-derived bounds',()=>{
 let time=0,yields=1;const budget=createRestoreBudget(()=>time);
 for(let row=1;row<=129;row++){if(row%14===0)time+=8;if(budget.row(32)){yields++;budget.yielded();}}
 assert.equal(yields,10);
 const line=n=>'RESTORE_PHASE_TOTAL sqlite=141/1 crypto=645/1 yield='+n+'/1';
 for(const n of [3,9,10,99,100,130])assert.equal(assertYieldCount(line(n),129),n);
 for(const n of [0,1,2,131,10000000])assert.throws(()=>assertYieldCount(line(n),129));
 assert.throws(()=>assertYieldCount(line(10)+'\n',129));
});

test('synchronous measurement preserves receiver, argument identity, return and thrown object',()=>{
 let time=10;const m=createPhaseMetrics(()=>time),receiver={},argument={},result={},error={};
 assert.equal(m.measure('sqlite',function(value){assert.equal(this,receiver);assert.equal(value,argument);time=12;return result;},receiver,[argument]),result);
 assert.throws(()=>m.measure('crypto',()=>{time=15;throw error;},null,[]),e=>e===error);
 assert.equal(m.line(),'RESTORE_PHASE_TOTAL sqlite=1/2 crypto=1/3 yield=0/0');
 assert.throws(()=>m.measure('private',()=>{},null,[]),/invalid phase/);
});

test('shared crypto instrumentation counts all real calls including failed authentication without decorating cipher instances',async()=>{
 const crypto=(await import('node:crypto')).default;
 const {instrumentRestoreCrypto}=await import('../test-helpers/restore-phase-crypto.mjs');
 const before=Object.getOwnPropertyDescriptors(crypto.Decipheriv.prototype),create=crypto.createDecipheriv;
 const key=Buffer.alloc(32,7),iv=Buffer.alloc(12,9),aad=Buffer.from('synthetic'),plain=Buffer.from('界🌌');
 const encoder=crypto.createCipheriv('aes-256-gcm',key,iv);encoder.setAAD(aad);const data=Buffer.concat([encoder.update(plain),encoder.final()]),tag=encoder.getAuthTag();
 const metrics=createPhaseMetrics(),restore=instrumentRestoreCrypto(crypto,metrics);
 try {
  const ciphers=[];
  for(const bad of [false,true]){
   const cipher=crypto.createDecipheriv('aes-256-gcm',key,iv);ciphers.push(cipher);
   for(const name of ['setAAD','setAuthTag','update','final'])assert.equal(Object.hasOwn(cipher,name),false);
   assert.equal(cipher.setAAD(aad),cipher);const actualTag=Buffer.from(tag);if(bad)actualTag[0]^=1;
   assert.equal(cipher.setAuthTag(actualTag),cipher);const provisional=cipher.update(data);
   if(bad)assert.throws(()=>cipher.final(),/authenticate/);else assert.deepEqual(Buffer.concat([provisional,cipher.final()]),plain);
  }
  assert.equal(ciphers[0].update,ciphers[1].update);
  assert.match(metrics.line(),/crypto=10\//);
 } finally {restore();restore();}
 assert.equal(crypto.createDecipheriv,create);assert.deepEqual(Object.getOwnPropertyDescriptors(crypto.Decipheriv.prototype),before);
});

test('unsupported instrumentation rolls back earlier method replacement',async()=>{
 const {instrumentRestoreCrypto}=await import('../test-helpers/restore-phase-crypto.mjs');
 const create=()=>{},fake={createDecipheriv:create,Decipheriv:{prototype:{setAAD(){}}}};
 const before=Object.getOwnPropertyDescriptors(fake.Decipheriv.prototype);
 assert.throws(()=>instrumentRestoreCrypto(fake,createPhaseMetrics()),/unsupported crypto instrumentation/);
 assert.equal(fake.createDecipheriv,create);assert.deepEqual(Object.getOwnPropertyDescriptors(fake.Decipheriv.prototype),before);
});

test('worker lifetime facts use fixed bounded numbers and never replace phase totals',async()=>{
 const {lifetimeLine,createLifetimeMetrics}=await import('../test-helpers/restore-phase-metrics.mjs');
 let wall=10,user=2000,system=1000,active=3,idle=2;
 const done=createLifetimeMetrics({now:()=>wall,cpu:()=>({user,system}),loop:()=>({active,idle})});
 wall=30;user=6000;system=3000;active=12;idle=13;
 assert.equal(done(),'RESTORE_LIFETIME wall=20 cpu=4/2 loop=9/11');
 assert.equal(lifetimeLine(done()),done());
 for(const value of [null,done()+'\n',done()+' secret','RESTORE_LIFETIME wall=-1 cpu=0/0 loop=0/0','RESTORE_LIFETIME wall=10000000 cpu=0/0 loop=0/0'])assert.equal(lifetimeLine(value),null);
 const missing=createLifetimeMetrics({now:()=>{throw Error('private');},cpu:()=>{throw Error('private');},loop:()=>{throw Error('private');}});
 assert.equal(missing(),'RESTORE_LIFETIME wall=unavailable cpu=unavailable loop=unavailable');assert.equal(lifetimeLine(missing()),missing());
 wall=-1;assert.equal(done(),'RESTORE_LIFETIME wall=unavailable cpu=4/2 loop=9/11');
});

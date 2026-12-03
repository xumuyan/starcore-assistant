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
 assert.equal(facts.length,1);assert.ok(facts[0].includes('crypto=645/'));assert.match(facts[0],/yield=[3-9]\//);
 const writer=new DatabaseSync(path);writer.prepare('UPDATE sealed_messages SET data=? WHERE id=129').run(vault.seal({role:'user',content:'bad tail'},'message/128'));writer.close();const bad=readFileSync(path);
 facts.length=0;await assert.rejects(run(),/invalid retained session/);assert.equal(worker.threadId,-1);assert.deepEqual(readFileSync(path),bad);assert.equal(facts.length,1);assert.ok(facts[0].includes('crypto=645/'));
});
test('test instrumentation retains fixed product entry, worker options, deadlines and no payload logging',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');const launcher=read('test-helpers/restore-phase-worker.mjs');
 const original=read('desktop/sidecar/restore-worker.mjs');
 for(const option of ['workerData: data','execArgv: []','env: {}','stdout: true','stderr: true','maxOldGenerationSizeMb: 32','maxYoungGenerationSizeMb: 8','stackSizeMb: 2']){assert.ok(launcher.includes(option));assert.ok(original.includes(option));}
 const entry=read('test-helpers/restore-phase-entry.mjs');assert.ok(entry.includes("await import('../desktop/sidecar/restore-worker-entry.mjs')"));assert.doesNotMatch(entry,/\.postMessage\(|\.terminate\(|workerData|JSON\.stringify|console\./);
 const source=read('test/desktop-restore-worker.test.mjs');for(const fact of ['timeout:15000','scope.run(signal=>superviseRestore','launchPhaseWorker(data','50000','50001','assert.ok(ticks>0)','assert.deepEqual(readFileSync(path),before)'])assert.ok(source.includes(fact));
});

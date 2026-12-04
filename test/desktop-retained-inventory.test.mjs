import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,realpathSync,mkdirSync,writeFileSync,readFileSync,readdirSync,rmSync,symlinkSync,chmodSync,linkSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {inventoryRetainedSessions,INVENTORY_LIMITS as L} from '../desktop/sidecar/retained-inventory.mjs';
function fixture(t){const root=realpathSync(mkdtempSync(join(tmpdir(),'moss-inventory-')));t.after(()=>rmSync(root,{recursive:true,force:true}));return root;}
function candidate(root,id,extra=[]){const dir=join(root,id,'assistant');mkdirSync(dir,{recursive:true,mode:0o700});for(const f of ['master.key','conversations.sqlite',...extra])writeFileSync(join(dir,f),'synthetic invalid payload',{mode:0o600});return dir;}
test('inventory distinguishes layouts without authenticating invalid payloads or selecting a latest session',async t=>{
 const root=fixture(t);const a=candidate(root,'service-Aaa001'),b=candidate(root,'service-Aaa002',['conversations.sqlite-journal']);candidate(root,'service-Aaa003',['conversations.sqlite-wal']);candidate(root,'service-Aaa004',['conversations.sqlite-shm','conversations.sqlite-wal']);candidate(root,'service-Aaa005',['unexpected']);
 mkdirSync(join(root,'service-Abc123\n'),{mode:0o700});
 mkdirSync(join(root,'recovery-ignore'),{mode:0o700});writeFileSync(join(root,'not-an-id'),'synthetic');const before=readFileSync(join(a,'conversations.sqlite')),key=readFileSync(join(b,'master.key'));
 const result=await inventoryRetainedSessions(root);assert.equal(result.authenticated,false);assert.deepEqual(result.candidates.map(c=>c.layout),['database','journal','wal','wal','unsupported']);assert.deepEqual(result.candidates.map(c=>c.id),[1,2,3,4,5].map(n=>`service-Aaa00${n}`));
 assert.equal(Object.isFrozen(result),true);assert.equal(Object.isFrozen(result.candidates),true);for(const c of result.candidates){assert.equal(Object.isFrozen(c),true);assert.deepEqual(Object.keys(c),['id','layout','authenticated']);assert.equal(c.authenticated,false);}
 assert.deepEqual(readFileSync(join(a,'conversations.sqlite')),before);assert.deepEqual(readFileSync(join(b,'master.key')),key);assert.equal(JSON.stringify(result).includes('synthetic'),false);assert.equal(JSON.stringify(result).includes(root),false);
});
test('links, hardlinks, unsafe modes and nonregular candidates are unavailable, never traversed or repaired',async t=>{
 const root=fixture(t),external=fixture(t),outside=candidate(external,'service-Out001');symlinkSync(join(external,'service-Out001'),join(root,'service-Aaa001'));
 const b=candidate(root,'service-Aaa002');rmSync(join(b,'master.key'));symlinkSync(join(outside,'master.key'),join(b,'master.key'));
 const c=candidate(root,'service-Aaa003');chmodSync(join(c,'master.key'),0o644);
 const d=candidate(root,'service-Aaa004');rmSync(join(d,'master.key'));linkSync(join(outside,'master.key'),join(d,'master.key'));
 writeFileSync(join(root,'service-Aaa005'),'synthetic',{mode:0o600});const e=candidate(root,'service-Aaa006');rmSync(join(e,'master.key'));mkdirSync(join(e,'master.key'),{mode:0o700});
 const before=readFileSync(join(outside,'master.key'));const r=await inventoryRetainedSessions(root);assert.equal(r.candidates.length,6);for(const c of r.candidates)assert.equal(c.layout,'unavailable');assert.deepEqual(readFileSync(join(outside,'master.key')),before);
});
test('root must be explicit canonical private directory; no filesystem paths escape validation errors',async t=>{
 const root=fixture(t),link=join(fixture(t),'link');symlinkSync(root,link);
 for(const path of [undefined,'relative',link,root+'/../'+root.split('/').pop(),join(root,'missing')])await assert.rejects(inventoryRetainedSessions(path),error=>/^(explicit inventory root required|invalid inventory root)$/.test(error.message));
 chmodSync(root,0o755);await assert.rejects(inventoryRetainedSessions(root),/invalid inventory root/);chmodSync(root,0o700);
});
test('root and candidate limits reject whole inventory without silently truncating and preserve files',async t=>{
 assert.equal(Object.isFrozen(L),true);const root=fixture(t);
 for(let i=0;i<L.rootEntries;i++)writeFileSync(join(root,`ignored-${i}`),'',{mode:0o600});assert.deepEqual((await inventoryRetainedSessions(root)).candidates,[]);
 writeFileSync(join(root,'one-extra'),'');await assert.rejects(inventoryRetainedSessions(root),/inventory limit exceeded/);assert.equal(readdirSync(root).length,L.rootEntries+1);
 const r=fixture(t);for(let i=0;i<L.candidates;i++)mkdirSync(join(r,`service-${String(i).padStart(6,'0')}`),{mode:0o700});assert.equal((await inventoryRetainedSessions(r)).candidates.length,L.candidates);
 mkdirSync(join(r,'service-Extra1'),{mode:0o700});await assert.rejects(inventoryRetainedSessions(r),/inventory limit exceeded/);
});
test('oversized child layout is unavailable and pre-abort or in-flight abort produces no partial list',async t=>{
 const root=fixture(t),dir=candidate(root,'service-Aaa001');for(let i=0;i<L.childEntries;i++)writeFileSync(join(dir,`extra-${i}`),'');assert.equal((await inventoryRetainedSessions(root)).candidates[0].layout,'unavailable');
 const pre=new AbortController();pre.abort();await assert.rejects(inventoryRetainedSessions(root,{signal:pre.signal}),{name:'AbortError'});
 const active=new AbortController();const p=inventoryRetainedSessions(root,{signal:active.signal});active.abort();await assert.rejects(p,{name:'AbortError'});assert.equal(readdirSync(dir).length,L.childEntries+2);
});
test('discovery has no payload reads, mutators, database or worker startup, and is not wired automatically',()=>{
 const source=readFileSync(new URL('../desktop/sidecar/retained-inventory.mjs',import.meta.url),'utf8');
 assert.doesNotMatch(source,/readFile|writeFile|chmod|unlink|rmSync|DatabaseSync|new Worker|createServiceAdapter/);
 for(const file of ['service-adapter.mjs','bootstrap.cjs'])assert.doesNotMatch(readFileSync(new URL(`../desktop/sidecar/${file}`,import.meta.url),'utf8'),/retained-inventory|inventoryRetainedSessions/);
});
test('closed real isolated service is discoverable without reopening its database or changing ciphertext',async t=>{
 const {createServiceAdapter}=await import('../desktop/sidecar/service-adapter.mjs');
 const root=fixture(t),adapter=createServiceAdapter({root,emit(){}});await adapter.start();const id=adapter.retainedSession();try{await adapter.text('synthetic inventory check');}finally{await adapter.close();}
 const dir=join(root,id,'assistant'),files=readdirSync(dir).sort(),before=files.map(f=>readFileSync(join(dir,f)));
 assert.deepEqual(await inventoryRetainedSessions(root),{candidates:[{id,layout:'database',authenticated:false}],authenticated:false});
 assert.deepEqual(readdirSync(dir).sort(),files);files.forEach((f,i)=>assert.deepEqual(readFileSync(join(dir,f)),before[i]));
});

test('layout compares exact filename membership, not comma-joined or inherited object keys',async t=>{
 const root=fixture(t);
 const layouts=[
  ['conversations.sqlite','master.key'],
  ['conversations.sqlite','conversations.sqlite-journal','master.key'],
  ['conversations.sqlite','conversations.sqlite-wal','master.key'],
  ['conversations.sqlite','conversations.sqlite-shm','conversations.sqlite-wal','master.key'],
 ];
 const expected=[],snapshots=[];
 function add(files,layout){
  const id=`service-${String(expected.length).padStart(6,'0')}`,dir=join(root,id,'assistant');
  mkdirSync(dir,{recursive:true,mode:0o700});
  for(const name of files)writeFileSync(join(dir,name),'synthetic only',{mode:0o600});
  expected.push({id,layout,authenticated:false});snapshots.push({dir,files:[...files].sort()});
 }
 // Every partition that merges adjacent names has the same old join(',') key.
 for(const [i,files] of layouts.entries()){
  add(files,['database','journal','wal','wal'][i]);
  for(let mask=0;mask<(1<<(files.length-1))-1;mask++){
   const groups=[files[0]];
   for(let n=1;n<files.length;n++){if(mask&(1<<(n-1)))groups.push(files[n]);else groups[groups.length-1]+=','+files[n];}
   add(groups,'unsupported');
  }
 }
 for(const name of ['__proto__','constructor','toString','hasOwnProperty'])add([name],'unsupported');
 assert.deepEqual(await inventoryRetainedSessions(root),{candidates:expected,authenticated:false});
 for(const {dir,files} of snapshots){assert.deepEqual(readdirSync(dir).sort(),files);for(const file of files)assert.equal(readFileSync(join(dir,file),'utf8'),'synthetic only');}
});

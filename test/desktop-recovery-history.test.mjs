import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { LocalVault } from '../src/assistant-vault.mjs';
import { recoverSession } from '../desktop/sidecar/recover-session.mjs';
import { recoveryHistoryContents, assertRecoveryHistory } from '../desktop/frontend/recovery-history-check.mjs';
function dom(first) {
 return {children:recoveryHistoryContents(first).map((content,i)=>{
 const chars=Array.from(content);return {dataset:{historyRole:i%2?'assistant':'user'},children:[{dataset:{historyPreview:''},children:[],textContent:(i%2?'助理：':'用户：')+chars.slice(0,1000).join('')+(chars.length>1000?'（预览已截断，原记录保留）':'')},{dataset:{historyDetail:String(i+1)},textContent:'分段阅读全文'}]};
 })};
}
test('exact history DOM validation rejects truncation, role, order, extra nodes and markup injection',()=>{
 const first='synthetic committed WAL history';assertRecoveryHistory(dom(first),first);
 for(const corrupt of [r=>r.children.pop(),r=>r.children.reverse(),r=>r.children[1].children[0].textContent+='x',r=>r.children[2].dataset.historyRole='assistant',r=>r.children[3].children.push({}),r=>r.children[0].children[0].children.push({}),r=>r.children[0].children[1].textContent='wrong',r=>delete r.children[0].children[1].dataset.historyDetail,r=>r.children[2].children[0].textContent=r.children[2].children[0].textContent.replace('（预览已截断，原记录保留）','')]){
 const rows=dom(first);corrupt(rows);assert.throws(()=>assertRecoveryHistory(rows,first),/history commit mismatch/);
 }
 assert.throws(()=>assertRecoveryHistory(null,first));
 const contents=recoveryHistoryContents(first);assert.equal(Array.from(contents[1]).length,1000);assert.equal(Array.from(contents[2]).length,1001);
 assert.ok(contents[3].includes('\n\u2028\u2029'));
 assert.ok(Buffer.byteLength(JSON.stringify(contents.map(s=>Array.from(s).slice(0,1000).join(''))))>8000);
});
test('actual native crash scripts retain all four committed encrypted rows including untruncated originals', {timeout:10000}, async t=>{
 const root=mkdtempSync(join(tmpdir(),'moss-history-check-'));t.after(()=>rmSync(root,{recursive:true,force:true}));
 const native=readFileSync(new URL('../desktop/src-tauri/src/recovery_check.rs',import.meta.url),'utf8');
 const script=native.match(/const SCRIPT: &str = r#"([\s\S]*?)"#;/)[1];
 for(const mode of ['WAL','journal']){
 const id=mode==='WAL'?'service-Wal123':'service-Jrn123';
 const source=mode==='WAL'?script:script.replaceAll('service-Wal123',id).replace('PRAGMA journal_mode=WAL;PRAGMA wal_autocheckpoint=0','PRAGMA journal_mode=DELETE;PRAGMA synchronous=FULL').replace('synthetic committed WAL history','synthetic committed journal history');
 const result=spawnSync(process.execPath,['-e',source],{cwd:root,timeout:3000,encoding:'utf8'});assert.equal(result.error,undefined);assert.equal(result.signal,'SIGKILL');
 const files=mode==='WAL'?['conversations.sqlite','conversations.sqlite-wal','conversations.sqlite-shm','master.key']:['conversations.sqlite','conversations.sqlite-journal','master.key'];
 const snapshot=()=>files.map(f=>readFileSync(join(root,id,'assistant',f)));const before=snapshot();
 const restored=await recoverSession(root,id);assert.notEqual(restored,id);
 const dir=join(root,restored,'assistant');const db=new DatabaseSync(join(dir,'conversations.sqlite'),{readOnly:true});
 try {const rows=db.prepare('SELECT id,data FROM sealed_messages ORDER BY id').all();assert.deepEqual(rows.map(r=>r.id),[1,2,3,4]);
 const vault=new LocalVault(dir);const decoded=rows.map(r=>JSON.parse(vault.open(r.data,`message/${r.id}`).toString()));
 assert.deepEqual(decoded,recoveryHistoryContents(`synthetic committed ${mode} history`).map((content,i)=>({role:i%2?'assistant':'user',content})));
 } finally {db.close();}
 assert.deepEqual(snapshot(),before);
 }
});

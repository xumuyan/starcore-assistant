import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {checkRecoveryCommit} from '../desktop/frontend/recovery-check.mjs';
function fixture(){
 const state={dataset:{requestPhase:'ready',requestCompletionId:'3',requestComplete:'completed',requestActive:'',requestQueued:'0',requestTransportPending:'false'}};
 const storage={textContent:'service-Old123',dataset:{storageRevision:'12'}};let clicks=0;
 const button={disabled:false,click(){clicks++;}},field={};
 const nodes={'[data-storage-id]':field,'[data-storage-recover]':button,'[data-request-phase]':state,'[data-request-storage]':storage};
 return{state,storage,button,field,document:{querySelector:s=>nodes[s]},clicks:()=>clicks};
}
test('recovery requires fresh exact request completion, new publication and real drain',async()=>{
 const h=fixture();let count=0;
 const result=await checkRecoveryCommit(h.document,async predicate=>{
 if(++count===1){assert.equal(predicate(),true);return;}
 assert.equal(predicate(),false);h.state.dataset.requestActive='4';assert.equal(predicate(),false);
 h.state.dataset.requestCompletionId='4';h.state.dataset.requestActive='';assert.equal(predicate(),false);
 h.storage.dataset.storageRevision='13';h.storage.textContent='service-Wal123';assert.equal(predicate(),false);
 h.storage.textContent='service-Old123';assert.equal(predicate(),false);
 h.storage.textContent='service-New123';h.state.dataset.requestTransportPending='true';assert.equal(predicate(),false);
 h.state.dataset.requestTransportPending='false';h.state.dataset.requestQueued='1';assert.equal(predicate(),false);
 h.state.dataset.requestQueued='0';assert.equal(predicate(),true);
 },'service-Wal123',(field,value)=>{field.value=value;});
 assert.equal(result,'service-New123');assert.equal(h.clicks(),1);assert.equal(h.field.value,'service-Wal123');
});
test('recovery fails closed on failed completion or identity replacement and does not resubmit',async()=>{
 for(const foreign of [false,true]){
 const h=fixture();let count=0;
 await assert.rejects(checkRecoveryCommit(h.document,async predicate=>{if(++count===1)return;
 h.state.dataset.requestActive='4';assert.equal(predicate(),false);
 h.state.dataset.requestCompletionId=foreign?'5':'4';h.state.dataset.requestComplete='failed';predicate();
 },'service-Wal123',()=>{}),foreign?/identity changed/:/unexpected/);assert.equal(h.clicks(),1);
 }
});
test('fixed crash fixture is native-owned, bounded, not installed and verified only after shutdown',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const source=read('desktop/src-tauri/src/recovery_check.rs');for(const text of ['SIGKILL','wal_autocheckpoint=0','BEGIN IMMEDIATE','jarvis/v1/message/','Duration::from_secs(3)','Lease::acquire(base)','files==self.files'])assert.ok(source.includes(text));
 assert.doesNotMatch(source,/Command::new|println!|env\(/);
 const native=read('desktop/src-tauri/src/sidecar_check.rs');assert.ok(native.includes('!exit_mode && !cfg!(test)'));assert.ok(native.includes('passed && cleaned && source_unchanged'));
 assert.ok(native.indexOf('Bridge>().shutdown()')<native.indexOf('fixture.unchanged(base)'));
 const self=read('desktop/frontend/request-self-check.mjs');assert.ok(self.indexOf("await requestCheckStage('resend'")<self.indexOf("await checkRecoveryCommit"));assert.ok(self.includes("assertRecoveryHistory(document.querySelector('[data-history-rows]'), expected)"));
});

test('both fixed recovery modes require history validation after publication, without replacing text checks',()=>{
 const source=readFileSync(new URL('../desktop/frontend/request-self-check.mjs',import.meta.url),'utf8');
 assert.ok(source.includes("['service-Wal123','synthetic committed WAL history'], ['service-Jrn123','synthetic committed journal history']"));
 assert.ok(source.indexOf('await readHistory(expected)')>source.indexOf('await checkRecoveryCommit(document, wait, candidate)'));
 const fixture=readFileSync(new URL('../desktop/src-tauri/src/recovery_check.rs',import.meta.url),'utf8');
 for(const text of ['PRAGMA journal_mode=DELETE;PRAGMA synchronous=FULL','fixture hot journal failed','snapshot_one(root,JOURNAL_ID)','bytes.len()<=512'])assert.ok(fixture.includes(text));
});

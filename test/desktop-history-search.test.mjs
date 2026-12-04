import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,realpathSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {ConversationMemory} from '../src/assistant-memory.mjs';
import {searchHistory} from '../desktop/sidecar/search-history.mjs';
import {validHistoryPage} from '../desktop/sidecar/history-page.mjs';
import {validHistoryQuery} from '../desktop/history-query.mjs';
import {createHistoryNavigation} from '../desktop/frontend/history-navigation.mjs';
import {createRequestSession} from '../desktop/sidecar/request-session.mjs';
import {drainRequest} from '../test-helpers/drain-request.mjs';
const latest=Number.MAX_SAFE_INTEGER;
function memory(t){const root=realpathSync(mkdtempSync(join(tmpdir(),'moss-search-')));const m=new ConversationMemory(root);t.after(()=>{m.close();rmSync(root,{recursive:true,force:true});});return m;}
test('sparse encrypted search advances at 64 rows, does not confuse partial empty with exhausted',t=>{
 const m=memory(t);m.append('user','合成 NEEDLE🙂');for(let i=0;i<70;i++)m.append('assistant','synthetic other');
 const first=searchHistory(m,latest,'needle🙂');assert.equal(first.rows.length,0);assert.equal(first.next,8);
 const last=searchHistory(m,first.next,'needle🙂');assert.equal(last.rows.length,1);assert.equal(last.rows[0].id,1);assert.equal(last.next,null);
});
test('four results and one MiB ciphertext bound each request without skipping unread rows',t=>{
 const m=memory(t);for(let i=0;i<9;i++)m.append('user','synthetic MATCH');
 const a=searchHistory(m,latest,'match'),b=searchHistory(m,a.next,'match');assert.deepEqual(a.rows.map(x=>x.id),[6,7,8,9]);assert.deepEqual(b.rows.map(x=>x.id),[2,3,4,5]);
 m.clear();for(let i=0;i<7;i++)m.append('user','x'.repeat(240000));
 let opened=0;const open=m.vault.open.bind(m.vault);m.vault.open=(...args)=>{opened++;return open(...args);};
 const c=searchHistory(m,latest,'absent');assert.equal(opened,4);assert.equal(c.next,4);
 const d=searchHistory(m,c.next,'absent');assert.equal(opened,7);assert.equal(d.next,null);
});
test('oversized or malformed encrypted rows fail rather than silently skipping',t=>{
 const m=memory(t);m.append('user','x'.repeat(262144));assert.throws(()=>searchHistory(m,latest,'x'),/row limit/);
 m.clear();m.append('user','synthetic');m.db.prepare('UPDATE sealed_messages SET data=?').run(Buffer.from('bad'));assert.throws(()=>searchHistory(m,latest,'synthetic'));
});
test('query and sparse cursor validation rejects control text, forward cursor and nonsearch sparse continuation',()=>{
 for(const q of [null,123,'a\n','\0','x'.repeat(201)])assert.equal(validHistoryQuery(q),false);
 for(const q of ['', '合成🙂',' '.repeat(200)])assert.equal(validHistoryQuery(q),true);
 const p={before:100,next:36,messages:[],query:'synthetic'};assert.equal(validHistoryPage(p),true);
 for(const bad of [{next:100},{next:0},{query:''},{query:'x\n'},{query:undefined}])assert.equal(validHistoryPage({...p,...bad}),false);
 const nav=createHistoryNavigation();nav.accept({...p,session:'s',revision:1});nav.accept({...p,before:36,next:5,revision:2,session:'s'});assert.equal(nav.snapshot().depth,1);
 nav.accept({...p,before:5,next:null,query:'different',session:'s',revision:3});assert.equal(nav.snapshot().depth,0);
});
test('actual isolated service searches encrypted text through request identity and ACK', {timeout:5000},async t=>{
 const root=realpathSync(mkdtempSync(join(tmpdir(),'moss-search-session-'))),s=createRequestSession({root});
 t.after(async()=>{await s.close();rmSync(root,{recursive:true,force:true});});await s.start();let sequence=0;
 const send=(type,extra={})=>{const r=s.execute({session:s.session,sequence:sequence+1,type,...extra});sequence++;return r;};
 await drainRequest(send,send('text',{text:'synthetic UNIQUE🙂'}));
 assert.throws(()=>send('history',{before:latest,query:'bad\n'}),/query/);
 const events=await drainRequest(send,send('history',{before:latest,query:'unique🙂'}));const page=events.find(x=>x.type==='history');
 assert.equal(page.query,'unique🙂');assert.equal(page.messages.length,1);assert.equal(page.messages[0].content,'synthetic UNIQUE🙂');assert.equal(page.next,null);
 assert.deepEqual(Object.keys(page).sort(),['before','messages','next','query','request','revision','session','type']);
 const empty=(await drainRequest(send,send('history',{before:latest,query:'not-present'}))).find(x=>x.type==='history');assert.deepEqual(empty.messages,[]);assert.equal(empty.next,null);
});

test('controller rejects invalid query locally and keeps query with admitted request',async()=>{
 const {createRequestController}=await import('../desktop/frontend/request-controller.mjs');const calls=[];
 const controller=createRequestController(async(name,args)=>{calls.push(args);return name==='sidecar_session_open'?'s':{session:'s',phase:'ready',activeRequest:null,queued:0,event:null};},()=>{});
 await controller.open();assert.equal(await controller.history(latest,'bad\n'),false);assert.equal(calls.length,1);
 assert.equal(await controller.history(latest,'合成🙂'),true);assert.deepEqual(calls[1].command,{type:'history',before:latest,query:'合成🙂'});controller.dispose();
});

test('both explicit restore paths clear the query draft and cursor state',async()=>{
 const {readFile}=await import('node:fs/promises');
 const source=await readFile(new URL('../desktop/frontend/request-controls.jsx',import.meta.url),'utf8');
 for(const action of ['restore','recover']){
  const handler=source.split('data-storage-'+action+' disabled=')[1].split('</Button>')[0];
  assert.ok(handler.includes("setHistoryQuery('')"));
  assert.ok(handler.includes('setHistoryNavigation(navigation.current.reset())'));
 }
});

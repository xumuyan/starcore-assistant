import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,realpathSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {ConversationMemory} from '../src/assistant-memory.mjs';
import {readHistoryDetail} from '../desktop/sidecar/read-history-detail.mjs';
import {validDetailRequest,validHistoryDetail} from '../desktop/history-detail.mjs';
import {createRequestSession} from '../desktop/sidecar/request-session.mjs';
import {createRequestController} from '../desktop/frontend/request-controller.mjs';
import {drainRequest} from '../test-helpers/drain-request.mjs';
function memory(t){const root=realpathSync(mkdtempSync(join(tmpdir(),'moss-detail-'))),m=new ConversationMemory(root);t.after(()=>{m.close();rmSync(root,{recursive:true,force:true});});return m;}
test('encrypted detail reconstructs complete Unicode content without splitting surrogate pairs or returning metadata',t=>{
 const m=memory(t),content='🙂'.repeat(1000)+'合成\n"<script>synthetic</script>\u0000'+'尾'.repeat(1300);m.append('user',content);let at=0,parts=[];
 do{const d=readHistoryDetail(m,1,at);assert.ok(validHistoryDetail(d));assert.deepEqual(Object.keys(d).sort(),['content','next','offset','role','row','total']);parts.push(d.content);at=d.next;}while(at!==null);
 assert.equal(parts.join(''),content);assert.equal(Array.from(parts[0]).length,1000);assert.equal(readHistoryDetail(m,1,1000).content,parts[1]);
 assert.throws(()=>readHistoryDetail(m,1,3000),/cursor/);assert.throws(()=>readHistoryDetail(m,2,0),/unavailable/);
 m.append('assistant','');assert.deepEqual(readHistoryDetail(m,2,0),{row:2,offset:0,total:0,role:'assistant',content:'',next:null});
});
test('oversize ciphertext is rejected before decrypt; corrupt and malformed payloads cannot become empty success',t=>{
 const m=memory(t);m.append('user','x'.repeat(262144));let opens=0;const open=m.vault.open.bind(m.vault);m.vault.open=(...args)=>{opens++;return open(...args);};assert.throws(()=>readHistoryDetail(m,1,0),/unavailable/);assert.equal(opens,0);
 for(const data of [Buffer.from('bad'),m.vault.seal(JSON.stringify({role:'system',content:'synthetic'}),'message/1'),m.vault.seal(JSON.stringify({role:'user',content:4}),'message/1')]){m.db.prepare('UPDATE sealed_messages SET data=? WHERE id=1').run(data);assert.throws(()=>readHistoryDetail(m,1,0));}
});
test('cursor and detail validation rejects gaps, false progress, oversize or mixed type data',()=>{
 for(const [row,offset] of [[0,0],[1,-1],[1,1],[1,263000],[1,NaN],[1,'0'],[Number.MAX_SAFE_INTEGER+1,0]])assert.equal(validDetailRequest(row,offset),false);
 const d={row:1,offset:0,total:1001,role:'user',content:'\0'.repeat(1000),next:1000};assert.ok(validHistoryDetail(d));
 for(const patch of [{next:null},{next:999},{total:999},{content:'x'.repeat(1001)},{offset:1000},{row:0},{role:'system'},{total:262145}])assert.equal(validHistoryDetail({...d,...patch}),false);
 assert.ok(Buffer.byteLength(JSON.stringify(d))<32768);
});
test('real request/ACK detail reads beyond preview, rejects overlaps and fails after clear without fabricated data',{timeout:5000},async t=>{
 const root=realpathSync(mkdtempSync(join(tmpdir(),'moss-detail-wire-'))),s=createRequestSession({root});t.after(async()=>{await s.close();rmSync(root,{recursive:true,force:true});});await s.start();let sequence=0;
 const send=(type,extra={})=>{const r=s.execute({session:s.session,sequence:sequence+1,type,...extra});sequence++;return r;};
 const text='x'.repeat(1000)+'synthetic beyond preview🙂';await drainRequest(send,send('text',{text}));const page=(await drainRequest(send,send('history',{before:Number.MAX_SAFE_INTEGER})))[0];assert.ok(page.messages[0].truncated);
 for(const fields of [{row:1,offset:1},{row:1,offset:0,path:'x'},{row:1}])assert.throws(()=>send('historydetail',fields));
 const accepted=send('historydetail',{row:1,offset:1000});assert.throws(()=>send('historydetail',{row:1,offset:0}),/draining/);
 const [event]=await drainRequest(send,accepted);assert.equal(event.type,'historydetail');assert.equal(event.detail.content,'synthetic beyond preview🙂');assert.deepEqual(Object.keys(event).sort(),['detail','request','revision','session','type']);
 const id=(await drainRequest(send,send('storage')))[0].id;await drainRequest(send,send('clearhistory',{id,confirmed:true}));await assert.rejects(drainRequest(send,send('historydetail',{row:1,offset:0})),/drain failed/);
});
test('cancel queued detail never calls reader or publishes stale content',{timeout:3000},async t=>{
 let reads=0;const s=createRequestSession({root:'/unused',makeAdapter:()=>({start:async()=>{},historyDetail(){reads++;},cancel(){},close:async()=>{}})});t.after(()=>s.close());await s.start();let sequence=0;
 const send=(type,extra={})=>s.execute({session:s.session,sequence:++sequence,type,...extra});const a=send('historydetail',{row:1,offset:0});send('cancel',{request:a.activeRequest});await assert.rejects(drainRequest(send,a),/drain failed/);assert.equal(reads,0);
});
test('controller detail uses single flight and rejects unconfirmed event copies before ACK',async()=>{
 const calls=[];let release,event={session:'s',request:1,revision:1,type:'historydetail',detail:{row:1,offset:0,total:1,content:'x',role:'user',next:null}};
 const c=createRequestController(async(name,args)=>{if(name==='sidecar_session_open')return 's';calls.push(args.command);if(args.command.type==='historydetail')return new Promise(r=>{release=()=>r({session:'s',phase:'ready',queued:1,activeRequest:null,event});});return {session:'s',phase:'ready',queued:0,activeRequest:null,event:null};},()=>{});
 await c.open();assert.equal(await c.historyDetail(0),false);const task=c.historyDetail(1);assert.equal(await c.historyDetail(1),false);release();await task;assert.equal(await c.historyDetail(1),false);assert.equal(await c.commit({...event}),false);assert.equal(await c.commit(event),true);assert.deepEqual(calls,[{type:'historydetail',row:1,offset:0},{type:'ack',request:1,revision:1}]);c.dispose();
});
test('detail UI requires exact DOM revision ACK, uses escaped text and clears on both authority changes and clear',()=>{
 const source=readFileSync(new URL('../desktop/frontend/request-controls.jsx',import.meta.url),'utf8');assert.ok(source.includes("event.type !== 'historydetail' || detailShown.current?.dataset.detailRevision === String(event.revision)"));assert.ok(source.includes('{detail.detail.content}</pre>'));assert.ok(!source.includes('dangerouslySetInnerHTML'));
 for(const action of ['restore','recover'])assert.ok(source.split('data-storage-'+action+' disabled=')[1].split('</Button>')[0].includes('setDetail(null)'));
 assert.ok(source.split("next.event?.name === 'history-cleared'")[1].split('\n')[0].includes('setDetail(null)'));
});

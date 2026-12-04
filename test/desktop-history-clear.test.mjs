import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,realpathSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServiceAdapter} from '../desktop/sidecar/service-adapter.mjs';
import {createRequestSession} from '../desktop/sidecar/request-session.mjs';
import {createRequestController} from '../desktop/frontend/request-controller.mjs';
import {ConversationMemory} from '../src/assistant-memory.mjs';
import {drainRequest} from '../test-helpers/drain-request.mjs';
async function fixture(t) {
 const root=realpathSync(mkdtempSync(join(tmpdir(),'moss-clear-'))),events=[];
 const a=createServiceAdapter({root,emit:e=>events.push(e)});
 t.after(async()=>{await a.close();rmSync(root,{recursive:true,force:true});});await a.start();return {a,root,events};
}
test('clear requires explicit current identity, offline and idle; other encrypted session survives',async t=>{
 const {a,root,events}=await fixture(t);await a.text('synthetic delete');
 const other=createServiceAdapter({root,emit(){}});await other.start();t.after(()=>other.close());await other.text('synthetic retain');
 const id=a.retainedSession();
 for(const [target,confirmed] of [[id,false],[id,'true'],[other.retainedSession(),true]])assert.throws(()=>a.clearHistory(target,confirmed),/confirmation/);
 await a.configureChat({enabled:true,key:'synthetic-only',model:'synthetic'});assert.throws(()=>a.clearHistory(id,true),/confirmation/);
 await a.configureChat({enabled:false,key:'',model:'synthetic'});
 const pending=a.text('synthetic queued');assert.throws(()=>a.clearHistory(id,true),/draining/);await pending;
 events.length=0;await a.clearHistory(id,true);
 assert.deepEqual(events,[{type:'state',name:'history-cleared'},{type:'history',messages:[],before:Number.MAX_SAFE_INTEGER,next:null}]);
 const m=new ConversationMemory(join(root,id,'assistant'));assert.deepEqual(m.context(),[]);m.close();
 const retained=new ConversationMemory(join(root,other.retainedSession(),'assistant'));assert.equal(retained.context()[0].content,'synthetic retain');retained.close();
 await a.text('synthetic after clear');assert.equal(events.find(e=>e.type==='message'&&e.role==='user').content,'synthetic after clear');
});
test('cancel before clear starts leaves encrypted rows and emits no success',async t=>{
 const {a,root,events}=await fixture(t);await a.text('synthetic survive cancel');events.length=0;
 const clearing=a.clearHistory(a.retainedSession(),true);a.cancel();await assert.rejects(clearing,/cancelled/);
 assert.equal(events.some(e=>e.name==='history-cleared'),false);
 const m=new ConversationMemory(join(root,a.retainedSession(),'assistant'));assert.equal(m.context()[0].content,'synthetic survive cancel');m.close();
});
for(const after of [false,true])test(`clear failure never emits empty history or success; mutation first=${after}`,async t=>{
 const {a,events}=await fixture(t);await a.text('synthetic failure');events.length=0;
 const original=ConversationMemory.prototype.clear;
 t.mock.method(ConversationMemory.prototype,'clear',function(){if(after)original.call(this);throw new Error('synthetic clear failure');});
 await assert.rejects(a.clearHistory(a.retainedSession(),true),/synthetic clear failure/);assert.deepEqual(events,[]);
 a.readHistory(Number.MAX_SAFE_INTEGER);assert.equal(events[0].messages.length,after?0:1);
});
test('clear reserves before callbacks, rejects reentrant commands and close drains it',async t=>{
 const {a,events}=await fixture(t);events.length=0;let closing;
 const original=ConversationMemory.prototype.clear;
 t.mock.method(ConversationMemory.prototype,'clear',function(){assert.throws(()=>a.text('synthetic reentrant'),/draining/);closing=a.close();original.call(this);});
 const clearing=a.clearHistory(a.retainedSession(),true);await clearing;await closing;
 assert.equal(a.status().phase,'closed');assert.deepEqual(events,[]);
});
test('request protocol validates confirmation before admission, ACKs success, and rejects stale identity without deletion', {timeout:5000},async t=>{
 const root=realpathSync(mkdtempSync(join(tmpdir(),'moss-clear-wire-'))),s=createRequestSession({root});
 t.after(async()=>{await s.close();rmSync(root,{recursive:true,force:true});});await s.start();let sequence=0;
 const send=(type,extra={})=>{const reply=s.execute({session:s.session,sequence:sequence+1,type,...extra});sequence++;return reply;};
 await drainRequest(send,send('text',{text:'synthetic wire clear'}));
 const id=(await drainRequest(send,send('storage')))[0].id;
 for(const fields of [{id,confirmed:false},{id},{id:'bad',confirmed:true},{id,confirmed:true,unexpected:1}])assert.throws(()=>send('clearhistory',fields));
 await assert.rejects(drainRequest(send,send('clearhistory',{id:'service-Ab1234',confirmed:true})),/drain failed/);
 const before=await drainRequest(send,send('history',{before:Number.MAX_SAFE_INTEGER}));assert.equal(before[0].messages.length,1);
 const events=await drainRequest(send,send('clearhistory',{id,confirmed:true}));assert.equal(events[0].name,'history-cleared');assert.deepEqual(events[1].messages,[]);
});
test('controller requires explicit confirmation and never issues overlapping clear',async()=>{
 let release;const calls=[];const c=createRequestController(async(name,args)=>{calls.push(args);if(name==='sidecar_session_open')return 's';return new Promise(r=>{release=()=>r({session:'s',phase:'ready',activeRequest:null,queued:0,event:null});});},()=>{});
 await c.open();for(const [id,confirmed] of [['service-Ab1234',false],['bad',true],['service-Ab1234','true']])assert.equal(await c.clearHistory(id,confirmed),false);
 assert.equal(calls.length,1);const task=c.clearHistory('service-Ab1234',true);assert.equal(await c.clearHistory('service-Ab1234',true),false);release();assert.equal(await task,true);assert.deepEqual(calls[1].command,{type:'clearhistory',id:'service-Ab1234',confirmed:true});c.dispose();
});

test('UI requires offline exact-ID confirmation and resets display only on success receipt', async()=>{
 const {readFile}=await import('node:fs/promises');const source=await readFile(new URL('../desktop/frontend/request-controls.jsx',import.meta.url),'utf8');
 assert.match(source,/data-history-clear disabled=\{state.phase !== 'ready' \|\| state.transportPending \|\| !!state.activeRequest \|\| !!state.queued \|\| network !== '关闭' \|\| !retained \|\| clearConfirmation !== retained\}/);
 const click=source.match(/data-history-clear disabled=.*?onClick=\{\(\) => \{(.*?)\}\}/s)[1];assert.ok(!click.includes('setHistory'));assert.ok(click.includes('clearHistory(retained, clearConfirmation === retained)'));
 const success=source.match(/if \(next.event\?\.name === 'history-cleared'\) \{(.*?)\}/s)[1];for(const text of ["setMessages([])","setHistory(null)","setHistoryQuery('')","navigation.current.reset()","setClearConfirmation('')"])assert.ok(success.includes(text),text);
 assert.ok(source.includes('不是磁盘安全擦除'));assert.ok(source.includes('失败可能已部分生效'));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { queryStorageCommit } from '../desktop/frontend/storage-check.mjs';
function fixture() {
 const node={textContent:'service-AbC123',dataset:{storageRevision:'18'}};
 let clicks=0,predicate,resolve;
 const button={disabled:false,click(){clicks++;}};
 const document={querySelector:selector=>selector==='[data-request-storage]'?node:button};
 const wait=fn=>{predicate=fn;return new Promise(done=>{resolve=done;if(fn())done();});};
 return {node,button,document,wait,check(){if(predicate())resolve();return predicate();},clicks:()=>clicks};
}
test('same restored ID cannot satisfy a new storage query before its own revision and drain',async()=>{
 const h=fixture();let done=false;const result=queryStorageCommit(h.document,h.wait).then(id=>{done=true;return id;});
 await Promise.resolve();assert.equal(h.clicks(),1);assert.equal(h.check(),false);assert.equal(done,false);
 h.button.disabled=true;h.node.dataset.storageRevision='19';assert.equal(h.check(),false);
 h.button.disabled=false;assert.equal(h.check(),true);assert.equal(await result,'service-AbC123');
});
test('new revision without valid ID and unavailable controls never count as query completion',async()=>{
 const h=fixture();const pending=queryStorageCommit(h.document,h.wait);h.node.dataset.storageRevision='19';
 h.node.textContent='';assert.equal(h.check(),false);h.node.textContent='service-AbC123';assert.equal(h.check(),true);await pending;
 h.button.disabled=true;await assert.rejects(queryStorageCommit(h.document,h.wait),/unavailable/);assert.equal(h.clicks(),1);
});
test('synchronous commit is accepted and query rejection is not swallowed',async()=>{
 const h=fixture();h.button.click=()=>{h.node.dataset.storageRevision='19';};assert.equal(await queryStorageCommit(h.document,h.wait),'service-AbC123');
 await assert.rejects(queryStorageCommit(h.document,async()=>{throw new Error('request commit timeout');}),/timeout/);
});
test('storage revision is committed in the full React snapshot and reset on restore',()=>{
 const source=readFileSync(new URL('../desktop/frontend/request-controls.jsx',import.meta.url),'utf8');
 assert.match(source,/flushSync\(\(\) => \{[\s\S]*setStorageRevision\(String\(next.event.revision\)\)/);
 assert.ok(source.includes('data-storage-revision={storageRevision}'));assert.ok(source.includes("setRetained(''); setStorageRevision('');"));
 const check=readFileSync(new URL('../desktop/frontend/request-self-check.mjs',import.meta.url),'utf8');
 assert.ok(check.includes('retainedCheck = await queryStorageCommit(document, wait)'));
 assert.ok(check.includes('waitForRequestCommit(document, predicate)'));
 assert.ok(readFileSync(new URL('../desktop/frontend/request-commit-wait.mjs',import.meta.url),'utf8').includes('4000'));
});

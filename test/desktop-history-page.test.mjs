import test from 'node:test';
import assert from 'node:assert/strict';
import { validHistoryPage } from '../desktop/sidecar/history-page.mjs';
test('history projection rejects invalid cursors, order, roles, preview bounds and terminal flags',()=>{
  const row={id:1,role:'user',content:'synthetic',truncated:false},page={before:9,next:null,messages:[row]};
  assert.equal(validHistoryPage(page),true);
  for(const bad of [{before:0},{next:1},{messages:[row,row]},{messages:[{...row,id:9}]},{messages:[{...row,role:'system'}]},{messages:[{...row,content:'x'.repeat(1001)}]},{messages:[{...row,truncated:undefined}]}])assert.equal(validHistoryPage({...page,...bad}),false);
});

test('page ACK requires matching committed history revision and UI retains no unbounded page list',async()=>{
  const {readFileSync}=await import('node:fs');
  const ui=readFileSync(new URL('../desktop/frontend/request-controls.jsx',import.meta.url),'utf8');
  assert.ok(ui.includes("historyShown.current?.dataset.historyRevision === String(event.revision)"));
  assert.ok(ui.includes('setHistory(next.event)'));assert.ok(ui.includes('不是空历史'));
  const check=readFileSync(new URL('../desktop/frontend/request-self-check.mjs',import.meta.url),'utf8');
  assert.ok(check.includes('await readHistory(null)'));assert.ok(check.includes('await readHistory(value)'));
});

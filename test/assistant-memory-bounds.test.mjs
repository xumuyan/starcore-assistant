import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {ConversationMemory} from '../src/assistant-memory.mjs';
function fixture(t) {
 const root=mkdtempSync(join(tmpdir(),'moss-page-bounds-'));const memory=new ConversationMemory(root);
 t.after(()=>{memory.close();rmSync(root,{recursive:true,force:true});});
 memory.db.exec('BEGIN');
 for(let i=1;i<=205;i++)memory.append(i%2?'user':'assistant',i<=201?'older '+i+' '+ '界'.repeat(4096):'recent '+i);
 memory.db.exec('COMMIT');
 const reads=[];const db=memory.db;const prepare=db.prepare.bind(db);
 // Observe actual SQLite materialization, not a mock row count or a timing claim.
 db.prepare=function(sql){const statement=prepare(sql);if(sql.startsWith('SELECT id,data FROM sealed_messages')){
 const all=statement.all.bind(statement);statement.all=(...args)=>{const rows=all(...args);reads.push({rows:rows.length,bytes:rows.reduce((n,r)=>n+r.data.byteLength,0),args});return rows;};
 }return statement;};
 return {memory,reads,root};
}
test('four-row history reads only requested ciphertext and leaves encrypted database unchanged',t=>{
 const {memory,reads,root}=fixture(t);const path=join(root,'conversations.sqlite'),before=readFileSync(path);
 const page=memory.page(Number.MAX_SAFE_INTEGER,4);
 assert.deepEqual(page.map(r=>r.id),[202,203,204,205]);assert.deepEqual(reads.map(r=>r.rows),[4]);assert.ok(reads[0].bytes<2048);
 reads.length=0;assert.deepEqual(memory.page(page[0].id,4).map(r=>r.id),[198,199,200,201]);assert.deepEqual(reads.map(r=>r.rows),[4]);
 assert.deepEqual(readFileSync(path),before);
});
test('context/default/large/empty pages preserve ordering and limits without prefetch excess',t=>{
 const {memory,reads}=fixture(t);
 const context=memory.context();assert.equal(context.length,7);assert.ok(context.reduce((n,r)=>n+r.content.length,0)<=12000);assert.deepEqual(reads.map(r=>r.rows),[16]);
 for(const [limit,expected,batches] of [[50,50,[50]],[201,201,[200,1]],[300,205,[200,5,0]],[0,0,[]],[4.5,5,[5]]]){
 reads.length=0;const page=memory.page(Number.MAX_SAFE_INTEGER,limit);assert.equal(page.length,expected);assert.deepEqual(reads.map(r=>r.rows),batches);
 assert.deepEqual(page.map(r=>r.id),Array.from({length:expected},(_,i)=>206-expected+i));
 }
 reads.length=0;assert.deepEqual(memory.page(1,4),[]);assert.deepEqual(reads.map(r=>r.rows),[0]);
});
test('sparse case-insensitive search retains 200-row scanning and older cursor semantics',t=>{
 const {memory,reads}=fixture(t);
 const page=memory.page(Number.MAX_SAFE_INTEGER,1,'OLDER 1 ');assert.deepEqual(page.map(r=>r.id),[1]);assert.deepEqual(reads.map(r=>r.rows),[200,5]);
 reads.length=0;assert.deepEqual(memory.page(1,1,'older'),[]);assert.deepEqual(reads.map(r=>r.rows),[0]);
 reads.length=0;assert.deepEqual(memory.page(Number.MAX_SAFE_INTEGER,4,'not-present'),[]);assert.deepEqual(reads.map(r=>r.rows),[200,5,0]);
});

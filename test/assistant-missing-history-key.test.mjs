import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync,writeFileSync,existsSync,readdirSync,symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {ConversationMemory} from '../src/assistant-memory.mjs';
import {LocalVault} from '../src/assistant-vault.mjs';
function root(t){const p=mkdtempSync(join(tmpdir(),'moss-missing-history-key-'));t.after(()=>rmSync(p,{recursive:true,force:true}));return p;}
for(const populated of [false,true])test(`missing key refuses existing encrypted schema, populated=${populated}, and original key restores history`,t=>{
 const dir=root(t),key=join(dir,'master.key'),path=join(dir,'conversations.sqlite');const m=new ConversationMemory(dir);if(populated)m.append('user','synthetic retained conversation');m.close();
 const original=readFileSync(key),before=readFileSync(path);rmSync(key);const names=readdirSync(dir).sort();
 assert.throws(()=>new LocalVault(dir),/密钥缺失/);assert.equal(existsSync(key),false);assert.deepEqual(readFileSync(path),before);assert.deepEqual(readdirSync(dir).sort(),names);
 assert.throws(()=>new ConversationMemory(dir),/密钥缺失/);assert.equal(existsSync(key),false);assert.deepEqual(readFileSync(path),before);
 writeFileSync(key,original,{flag:'wx',mode:0o600});const restored=new ConversationMemory(dir);assert.deepEqual(restored.page().map(x=>x.content),populated?['synthetic retained conversation']:[]);restored.close();
});
for(const suffix of ['-wal','-shm','-journal'])test(`orphan SQLite ${suffix} blocks replacement key without reading or modifying it`,t=>{
 const dir=root(t),path=join(dir,'conversations.sqlite'+suffix),before=Buffer.from('synthetic SQLite residue');writeFileSync(path,before);
 assert.throws(()=>new LocalVault(dir),/密钥缺失/);assert.equal(existsSync(join(dir,'master.key')),false);assert.deepEqual(readFileSync(path),before);
});
for(const kind of ['invalid','empty','unknown','link'])test(`unrecognized database ${kind} cannot authorize a replacement key`,t=>{
 const dir=root(t),path=join(dir,'conversations.sqlite');
 if(kind==='invalid')writeFileSync(path,'synthetic invalid SQLite');
 if(kind==='empty'||kind==='unknown'){const db=new DatabaseSync(path);if(kind==='unknown')db.exec('CREATE TABLE unknown(data BLOB)');db.close();}
 if(kind==='link'){writeFileSync(join(dir,'target'),'synthetic target');symlinkSync('target',path);}
 const before=readFileSync(path);assert.throws(()=>new LocalVault(dir),/密钥缺失/);assert.equal(existsSync(join(dir,'master.key')),false);assert.deepEqual(readFileSync(path),before);
});
test('recognized plaintext legacy database still migrates with a new key',t=>{
 const dir=root(t),db=new DatabaseSync(join(dir,'conversations.sqlite'));db.exec('CREATE TABLE messages(id INTEGER PRIMARY KEY,role TEXT,content TEXT,time TEXT,source TEXT)');db.prepare('INSERT INTO messages VALUES(?,?,?,?,?)').run(3,'user','synthetic legacy','date','chat');db.close();
 const m=new ConversationMemory(dir);assert.equal(m.page()[0].content,'synthetic legacy');assert.equal(readFileSync(join(dir,'master.key')).length,32);m.close();
});

for(const schema of [
 'CREATE TABLE messages(id INTEGER PRIMARY KEY,role TEXT,content TEXT,time TEXT,source TEXT); CREATE TABLE sealed_messages(id INTEGER PRIMARY KEY,data BLOB)',
 'CREATE VIEW messages AS SELECT 1 AS id',
 'CREATE TABLE messages(id INTEGER PRIMARY KEY,role TEXT,content BLOB,time TEXT,source TEXT)',
 'CREATE TABLE messages(id INTEGER PRIMARY KEY,role TEXT,content TEXT,time TEXT,source TEXT); CREATE TRIGGER changed AFTER INSERT ON messages BEGIN SELECT 1; END'
])test('only known plaintext table shape can authorize key creation: '+schema.split(';').at(-1),t=>{
 const dir=root(t),path=join(dir,'conversations.sqlite'),db=new DatabaseSync(path);db.exec(schema);db.close();const before=readFileSync(path);
 assert.throws(()=>new LocalVault(dir),/密钥缺失/);assert.equal(existsSync(join(dir,'master.key')),false);assert.deepEqual(readFileSync(path),before);
});
test('preflight uses read-only schema, closes once and never creates a key after uncertain close',t=>{
 const dir=root(t),path=join(dir,'conversations.sqlite'),db=new DatabaseSync(path);db.exec('CREATE TABLE messages(id INTEGER PRIMARY KEY,role TEXT,content TEXT,time TEXT,source TEXT)');db.close();const before=readFileSync(path),close=DatabaseSync.prototype.close;let calls=0;
 t.mock.method(DatabaseSync.prototype,'close',function(){calls++;close.call(this);throw undefined;});
 assert.throws(()=>new LocalVault(dir),e=>e instanceof AggregateError&&e.errors.length===2&&e.errors[1]===undefined);
 assert.equal(calls,1);assert.equal(existsSync(join(dir,'master.key')),false);assert.deepEqual(readFileSync(path),before);
});
test('valid existing key does not invoke missing-key preflight or refuse normal SQLite residue',t=>{
 const dir=root(t),vault=new LocalVault(dir),key=readFileSync(join(dir,'master.key'));writeFileSync(join(dir,'conversations.sqlite-wal'),'synthetic residue');
 const another=new LocalVault(dir);assert.deepEqual(another.key,key);assert.deepEqual(another.open(vault.seal('synthetic','test'),'test'),Buffer.from('"synthetic"'));
});
test('dangling SQLite residue symlink is present, not an absent file',t=>{
 const dir=root(t);symlinkSync('missing-target',join(dir,'conversations.sqlite-wal'));assert.throws(()=>new LocalVault(dir),/密钥缺失/);assert.equal(existsSync(join(dir,'master.key')),false);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync,writeFileSync,existsSync,mkdirSync,symlinkSync,Dir} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {LocalVault} from '../src/assistant-vault.mjs';
function root(t){const p=mkdtempSync(join(tmpdir(),'moss-backup-key-'));t.after(()=>rmSync(p,{recursive:true,force:true}));return p;}
for(const name of ['history.json.sealed','settings.json.sealed','history.json.sealed.tmp','settings.json.sealed.tmp','backups/settings.json.sealed','backups/day/nested/history.json.sealed','backups/day/history.json.sealed.tmp'])test(`missing key refuses orphan encrypted artifact ${name} and restored key decrypts it`,t=>{
 const dir=root(t),key=join(dir,'master.key'),vault=new LocalVault(dir),original=readFileSync(key),path=join(dir,name),bytes=vault.seal(Buffer.from('synthetic backup'),'legacy');
 mkdirSync(dirname(path),{recursive:true});writeFileSync(path,bytes);rmSync(key);
 assert.throws(()=>new LocalVault(dir),/密钥缺失/);assert.equal(existsSync(key),false);assert.deepEqual(readFileSync(path),bytes);
 writeFileSync(key,original,{flag:'wx',mode:0o600});assert.equal(new LocalVault(dir).open(readFileSync(path),'legacy').toString(),'synthetic backup');
});
for(const name of ['credentials.bin','preferences.bin','history.json.sealed','backups','backups/day'])test(`dangling artifact link refuses a new key: ${name}`,t=>{
 const dir=root(t),path=join(dir,name);mkdirSync(dirname(path),{recursive:true});symlinkSync('missing-target',path);
 assert.throws(()=>new LocalVault(dir),/密钥缺失/);assert.equal(existsSync(join(dir,'master.key')),false);
});
test('plaintext backup tree still supports first key and legacy encryption',t=>{
 const dir=root(t),path=join(dir,'backups/day/history.json');mkdirSync(dirname(path),{recursive:true});writeFileSync(path,'synthetic legacy backup');
 const vault=new LocalVault(dir);vault.protectLegacy();assert.equal(existsSync(path),false);assert.equal(vault.open(readFileSync(path+'.sealed'),'legacy').toString(),'synthetic legacy backup');
});
for(const depth of [16,17])test(`backup traversal depth boundary ${depth}`,t=>{
 const dir=root(t),path=join(dir,'backups',...Array(depth).fill('d'));mkdirSync(path,{recursive:true});writeFileSync(join(path,'history.json'),'synthetic');
 if(depth===16)assert.equal(new LocalVault(dir).key.length,32);else {assert.throws(()=>new LocalVault(dir),/密钥缺失/);assert.equal(existsSync(join(dir,'master.key')),false);}
});
for(const entries of [1024,1025])test(`backup traversal entry boundary ${entries}`,t=>{
 const dir=root(t),path=join(dir,'backups');mkdirSync(path);for(let i=0;i<entries;i++)writeFileSync(join(path,`${i}.json`),'');
 if(entries===1024)assert.equal(new LocalVault(dir).key.length,32);else {assert.throws(()=>new LocalVault(dir),/密钥缺失/);assert.equal(existsSync(join(dir,'master.key')),false);}
});
test('backup directory closes once on early encrypted entry rejection',t=>{
 const dir=root(t),path=join(dir,'backups');mkdirSync(path);writeFileSync(join(path,'history.json.sealed'),'synthetic');const close=Dir.prototype.closeSync;let calls=0;
 t.mock.method(Dir.prototype,'closeSync',function(){calls++;return close.call(this);});assert.throws(()=>new LocalVault(dir),/密钥缺失/);assert.equal(calls,1);
});
test('backup directory close failure cannot authorize key creation or retry',t=>{
 const dir=root(t);mkdirSync(join(dir,'backups'));const close=Dir.prototype.closeSync;let calls=0;
 t.mock.method(Dir.prototype,'closeSync',function(){calls++;close.call(this);throw undefined;});assert.throws(()=>new LocalVault(dir),e=>e instanceof AggregateError&&e.errors[1]===undefined);assert.equal(calls,1);assert.equal(existsSync(join(dir,'master.key')),false);
});

test('read failure closes open directory and refuses new key',t=>{
 const dir=root(t);mkdirSync(join(dir,'backups'));const close=Dir.prototype.closeSync;let calls=0;
 t.mock.method(Dir.prototype,'readSync',()=>{throw new Error('synthetic read failure');});t.mock.method(Dir.prototype,'closeSync',function(){calls++;return close.call(this);});
 assert.throws(()=>new LocalVault(dir),/密钥缺失/);assert.equal(calls,1);assert.equal(existsSync(join(dir,'master.key')),false);
});
test('read and close failure preserve both failures without retry',t=>{
 const dir=root(t);mkdirSync(join(dir,'backups'));const close=Dir.prototype.closeSync,primary=new Error('synthetic read failure');let calls=0;
 t.mock.method(Dir.prototype,'readSync',()=>{throw primary;});t.mock.method(Dir.prototype,'closeSync',function(){calls++;close.call(this);throw undefined;});
 assert.throws(()=>new LocalVault(dir),e=>e instanceof AggregateError&&e.errors[0]===primary&&e.errors[1]===undefined);assert.equal(calls,1);assert.equal(existsSync(join(dir,'master.key')),false);
});
test('linked backup tree is not traversed and outside data remains untouched',t=>{
 const dir=root(t),outside=root(t);writeFileSync(join(outside,'history.json'),'synthetic outside');symlinkSync(outside,join(dir,'backups'));let opened=0;
 t.mock.method(Dir.prototype,'readSync',()=>{opened++;assert.fail('must not traverse target');});assert.throws(()=>new LocalVault(dir),/密钥缺失/);assert.equal(opened,0);assert.equal(readFileSync(join(outside,'history.json'),'utf8'),'synthetic outside');assert.equal(existsSync(join(dir,'master.key')),false);
});
test('existing valid key bypasses backup scan and remains usable with encrypted residue',t=>{
 const dir=root(t),v=new LocalVault(dir),key=readFileSync(join(dir,'master.key'));mkdirSync(join(dir,'backups'));writeFileSync(join(dir,'history.json.sealed.tmp'),v.seal('synthetic','legacy'));
 t.mock.method(Dir.prototype,'readSync',()=>assert.fail('existing key must not scan backups'));const next=new LocalVault(dir);assert.deepEqual(next.key,key);assert.equal(next.open(readFileSync(join(dir,'history.json.sealed.tmp')),'legacy').toString(),'"synthetic"');
});
test('all opened parent directories close on nested encrypted entry rejection',t=>{
 const dir=root(t);mkdirSync(join(dir,'backups/day/nested'),{recursive:true});writeFileSync(join(dir,'backups/day/nested/history.json.sealed'),'synthetic');const close=Dir.prototype.closeSync;let calls=0;
 t.mock.method(Dir.prototype,'closeSync',function(){calls++;return close.call(this);});assert.throws(()=>new LocalVault(dir),/密钥缺失/);assert.equal(calls,3);assert.equal(existsSync(join(dir,'master.key')),false);
});

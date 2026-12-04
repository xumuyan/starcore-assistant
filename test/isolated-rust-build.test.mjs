import {spawnSync} from 'node:child_process';
import {ensureHostBinary} from '../test-helpers/rust-host-bin.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {copyFileSync, mkdirSync, mkdtempSync, writeFileSync, rmSync, existsSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {isolatedRustBuild} from '../test-helpers/isolated-rust-build.mjs';

function fixture(t) {
 const root=mkdtempSync(join(tmpdir(),'moss-build-fixture-'));
 t.after(()=>rmSync(root,{recursive:true,force:true}));return root;
}
function builder(calls) {
 return (cargo,args,options)=>{
  calls.push({cargo,args,options});const target=args[args.indexOf('--target-dir')+1];
  mkdirSync(join(target,'debug'));
  writeFileSync(join(target,'debug',process.platform==='win32'?'moss-host.exe':'moss-host'),'synthetic executable');
 };
}
test('suite build owns unique target, keeps build budget, and cleans only its own tree',t=>{
 const root=fixture(t),calls=[],shared=join(root,'target');mkdirSync(shared);writeFileSync(join(shared,'marker'),'keep');
 const options={cargo:'synthetic-cargo',cwd:root,temporaryRoot:root,run:builder(calls)};
 const a=isolatedRustBuild(options),b=isolatedRustBuild(options);
 assert.notEqual(a.target,b.target);assert.equal(calls.length,2);
 for(const call of calls){assert.equal(call.cargo,'synthetic-cargo');assert.deepEqual(call.options,{cwd:root,timeout:300000});assert.deepEqual(call.args.slice(0,-1),['build','--quiet','--locked','--target-dir']);}
 rmSync(shared,{recursive:true});assert.ok(existsSync(a.host));assert.ok(existsSync(b.host));
 a.close();a.close();assert.equal(existsSync(a.target),false);assert.ok(existsSync(b.host));b.close();assert.equal(existsSync(b.target),false);
});
test('failed build runs once, preserves falsy error, and removes owned target',t=>{
 const root=fixture(t);let target,calls=0;
 try{isolatedRustBuild({cargo:'synthetic',cwd:root,temporaryRoot:root,run(_cargo,args){calls++;target=args.at(-1);throw undefined;}});assert.fail('must throw');}
 catch(error){assert.equal(error,undefined);}
 assert.equal(calls,1);assert.equal(existsSync(target),false);
});
test('successful command without expected binary is rejected and cleaned without retry',t=>{
 const root=fixture(t);let target,calls=0;
 assert.throws(()=>isolatedRustBuild({cargo:'synthetic',cwd:root,temporaryRoot:root,run(_cargo,args){calls++;target=args.at(-1);}}),{code:'ENOENT'});
 assert.equal(calls,1);assert.equal(existsSync(target),false);
});

test('existence check does not protect shared executable, while owned target survives shared removal',{skip:process.platform==='win32'?'POSIX executable fixture only':false},async t=>{
 const root=fixture(t),shared=join(root,'shared');copyFileSync('/bin/echo',shared);
 const owned=isolatedRustBuild({cargo:'synthetic',cwd:root,temporaryRoot:root,run(_cargo,args){
  const target=args.at(-1);mkdirSync(join(target,'debug'));copyFileSync('/bin/echo',join(target,'debug','moss-host'));
 }});
 await ensureHostBinary(shared);rmSync(shared);
 const stale=spawnSync(shared,['synthetic'],{timeout:3000});assert.equal(stale.error?.code,'ENOENT');
 const stable=spawnSync(owned.host,['synthetic'],{timeout:3000,encoding:'utf8'});
 assert.equal(stable.status,0);assert.equal(stable.signal,null);assert.equal(stable.stdout,'synthetic\n');owned.close();
});

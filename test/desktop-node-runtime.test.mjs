import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync,writeFileSync,rmSync,symlinkSync,readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {NODE_RUNTIME,readRuntimeManifest,runtimeManifest,validateRuntimeManifest,readPinnedFile,checkedRuntimeCommand,stageNodeRuntime,verifyRuntime} from '../desktop/stage-node-runtime.mjs';
function fixture(t){const dir=mkdtempSync(join(tmpdir(),'moss-runtime-test-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));return dir;}
test('runtime hash pin validates exact opened regular bytes and refuses unsafe types and bounds',t=>{
 const dir=fixture(t),path=join(dir,'file'),bytes=Buffer.from('synthetic executable'),hash=createHash('sha256').update(bytes).digest('hex');writeFileSync(path,bytes);
 assert.deepEqual(readPinnedFile(path,hash,bytes.length),bytes);
 assert.throws(()=>readPinnedFile(path,hash,bytes.length-1),/invalid runtime file/);
 assert.throws(()=>readPinnedFile(path,'0'.repeat(64),100),/hash mismatch/);
 assert.throws(()=>readPinnedFile(dir,hash,100));
 symlinkSync(path,join(dir,'link'));assert.throws(()=>readPinnedFile(join(dir,'link'),hash,100));
 writeFileSync(path,'');assert.throws(()=>readPinnedFile(path,hash,100),/invalid runtime file/);
});
test('runtime extraction refuses nonzero status, signals and timeout even with status zero',()=>{
 const data=Buffer.from('synthetic');assert.equal(checkedRuntimeCommand({status:0,stdout:data}),data);
 for(const value of [{status:1},{status:null},{status:0,signal:'SIGTERM'},{status:0,error:Error('timeout')}])assert.throws(()=>checkedRuntimeCommand(value),/runtime command failed/);
});
test('invalid archive cannot run archive payload or create output in caller directory',t=>{
 const dir=fixture(t),path=join(dir,'malicious.tar.xz');writeFileSync(path,'synthetic untrusted archive');
 assert.throws(()=>stageNodeRuntime(path));assert.deepEqual(readdirSync(dir),['malicious.tar.xz']);
 const result=spawnSync(process.execPath,['desktop/stage-node-runtime.mjs','--archive',path],{encoding:'utf8',timeout:5000});
 assert.equal(result.status,1);assert.equal(result.stdout,'');assert.equal(result.stderr.trim(),'NODE_RUNTIME_FAILED');
 assert.deepEqual(readdirSync(dir),['malicious.tar.xz']);
});
test('runtime verification rejects arbitrary binaries even with plausible manifest',t=>{
 const dir=fixture(t);writeFileSync(join(dir,'node'),'synthetic');writeFileSync(join(dir,'LICENSE'),'synthetic');
 writeFileSync(join(dir,'manifest.json'),JSON.stringify({schema:1,...NODE_RUNTIME,acceptance:'offline-staged-only',installed:false,signedByProduct:false}));
 assert.throws(()=>verifyRuntime(dir),/hash mismatch/);
});
test('pinned runtime preparation remains offline and keeps product release gate closed',()=>{
 assert.ok(Object.isFrozen(NODE_RUNTIME));assert.equal(NODE_RUNTIME.version,'24.15.0');assert.equal(NODE_RUNTIME.arch,'arm64');
 for(const key of ['archiveSha256','binarySha256','licenseSha256'])assert.match(NODE_RUNTIME[key],/^[a-f0-9]{64}$/);
 const code=readFileSync(new URL('../desktop/stage-node-runtime.mjs',import.meta.url),'utf8');
 assert.ok(code.indexOf('const bytes=readPinnedFile(archive')<code.indexOf("const directory=realpathSync(mkdtempSync"));
 for(const text of ["env:{}","constants.O_NOFOLLOW","constants.O_NONBLOCK","['-xOf',snapshot","'LICENSE'","node:sqlite","installed:false","signedByProduct:false"])assert.ok(code.includes(text),text);
 assert.doesNotMatch(code,/fetch\(|https\.get\(|codesign|\/Applications\//);
 const sidecar=readFileSync(new URL('../desktop/src-tauri/src/sidecar.rs',import.meta.url),'utf8');assert.ok(sidecar.includes('bundled runtime not available'));
});

test('runtime manifest refuses altered identity, license, signature and installation claims',()=>{
 const m=runtimeManifest();assert.equal(validateRuntimeManifest(m),m);
 for(const [key,value] of Object.entries({schema:2,version:'other',arch:'x64',platform:'win32',licenseSha256:'0'.repeat(64),binarySha256:'0'.repeat(64),archiveSha256:'0'.repeat(64),checksums:'https://example.invalid',installed:true,signedByProduct:true,acceptance:'release',extra:1}))assert.throws(()=>validateRuntimeManifest({...m,[key]:value}));
 for(const value of [null,[],{},undefined])assert.throws(()=>validateRuntimeManifest(value));
});

test('runtime manifest rejects final-component symlinks without touching their targets',t=>{
 const dir=fixture(t),target=join(dir,'target'),link=join(dir,'manifest.json'),bytes=JSON.stringify(runtimeManifest())+'\n';
 writeFileSync(target,bytes);symlinkSync(target,link);
 assert.throws(()=>readRuntimeManifest(link));assert.equal(readFileSync(target,'utf8'),bytes);
});
test('runtime manifest limits input to 4096 bytes before parsing including JSON whitespace',t=>{
 const dir=fixture(t),path=join(dir,'manifest.json'),json=JSON.stringify(runtimeManifest());
 assert.ok(Buffer.byteLength(json)<4096);
 for(const size of [4096,4097,2*1024*1024+json.length]){
  writeFileSync(path,json+' '.repeat(size-Buffer.byteLength(json)));
  if(size===4096)assert.deepEqual(readRuntimeManifest(path),runtimeManifest());
  else assert.throws(()=>readRuntimeManifest(path));
 }
});

test('runtime manifest rejects invalid encoding, shape, empty files and directories',t=>{
 const dir=fixture(t),path=join(dir,'manifest.json'),json=JSON.stringify(runtimeManifest());
 for(const bytes of ['', '{', 'null', '[]', '{}', json.replace('24.15.0','24.15.1'), Buffer.concat([Buffer.from(json),Buffer.from([0xff])]), '\ufeff'+json]){
  writeFileSync(path,bytes);assert.throws(()=>readRuntimeManifest(path));
 }
 assert.throws(()=>readRuntimeManifest(dir));
 writeFileSync(path,json+'\n');assert.deepEqual(readRuntimeManifest(path),runtimeManifest());
});
test('runtime manifest refuses FIFOs without waiting for a writer',{skip:process.platform==='win32'},t=>{
 const dir=fixture(t),path=join(dir,'manifest.json');
 const mk=spawnSync('mkfifo',[path],{timeout:1000});assert.equal(mk.status,0);
 const entry=new URL('../desktop/stage-node-runtime.mjs',import.meta.url).href;
 const result=spawnSync(process.execPath,['--input-type=module','-e',`import{readRuntimeManifest}from ${JSON.stringify(entry)};try{readRuntimeManifest(process.argv[1]);process.exitCode=2;}catch{console.log('FIFO_REJECTED');}`,path],{encoding:'utf8',timeout:2000});
 assert.equal(result.error,undefined);assert.equal(result.signal,null);assert.equal(result.status,0);assert.equal(result.stdout.trim(),'FIFO_REJECTED');
});
test('artifact verifier routes manifest through bounded opened-descriptor reader',()=>{
 const code=readFileSync(new URL('../desktop/stage-node-runtime.mjs',import.meta.url),'utf8');
 assert.ok(code.includes("readRuntimeManifest(join(directory,'manifest.json'))"));
 assert.ok(code.includes('readRuntimeFile(path,4096)'));assert.doesNotMatch(code,/readFileSync/);
 assert.ok(code.includes('finally{closeSync(fd);}'));
});

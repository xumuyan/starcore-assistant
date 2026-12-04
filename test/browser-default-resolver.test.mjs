import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {PassThrough} from 'node:stream';
function child(){const c=new EventEmitter();c.stdout=new PassThrough();c.kills=0;c.kill=()=>{c.kills++;return true;};return c;}
async function resolver(){return (await import('../src/assistant-browser-default.mjs')).resolveDefaultBrowser;}
for(const browser of ['safari','chrome','firefox','edge'])test(`default helper ${browser} output waits actual close`,async()=>{
 const resolve=await resolver(),c=child();let args,settled=false;
 const p=resolve({helper:'/synthetic/MossBrowserResolver',launch:(...a)=>{args=a;return c;}});p.then(()=>{settled=true;},()=>{settled=true;});
 assert.deepEqual(args,['/synthetic/MossBrowserResolver',['--resolve-default-browser'],{shell:false,stdio:['ignore','pipe','ignore']}]);
 c.stdout.write(browser+'\n');await Promise.resolve();assert.equal(settled,false);c.emit('close',0,null);assert.equal(await p,browser);
});
for(const output of ['safari','safari\nchrome\n','Safari\n','constructor\n','com.apple.Safari\n','safari\n\n','x'.repeat(64)])test(`default helper rejects malformed output ${JSON.stringify(output.slice(0,20))}`,async()=>{
 const resolve=await resolver(),c=child();const p=resolve({helper:'/synthetic/helper',launch:()=>c});const rejected=assert.rejects(p,/unavailable/);
 c.stdout.write(output);c.emit('close',0,null);await rejected;assert.ok(c.kills<=1);
});
test('default helper abort and pipe errors retain child until actual close',async()=>{
 const resolve=await resolver();
 for(const reason of ['abort','error','stream','overflow']){
  const c=child(),controller=new AbortController();let done=false;
  const p=resolve({helper:'/synthetic/helper',signal:controller.signal,launch:()=>c});p.catch(()=>{done=true;});
  if(reason==='abort')controller.abort();else if(reason==='error')c.emit('error',new Error('synthetic'));else if(reason==='stream')c.stdout.emit('error',new Error('synthetic'));else c.stdout.write('x'.repeat(64));
  await Promise.resolve();assert.equal(done,false);c.stdout.write('safari\n');c.emit('close',0,null);await assert.rejects(p);assert.ok(c.kills<=1);
 }
});
test('default helper nonzero/signal, unavailable path, preabort and spawn faults fail closed',async()=>{
 const resolve=await resolver();
 for(const helper of [undefined,'relative/helper','',1])await assert.rejects(resolve({helper,launch:()=>assert.fail('bad helper launched')}));
 await assert.rejects(resolve({helper:'/synthetic/helper',signal:AbortSignal.abort(),launch:()=>assert.fail('preabort launched')}));
 await assert.rejects(resolve({helper:'/synthetic/helper',launch:()=>{throw undefined;}}));
 for(const [code,signal] of [[1,null],[0,'SIGTERM']]){const c=child(),p=resolve({helper:'/synthetic/helper',launch:()=>c});c.stdout.write('safari\n');c.emit('close',code,signal);await assert.rejects(p);}
});

test('native default-browser policy rejects ambiguity and nonbrowser IDs',{skip:process.platform!=='darwin'?'Swift/macOS frameworks required':false},async()=>{
 const {execFileSync}=await import('node:child_process');const {mkdtempSync,rmSync,readFileSync}=await import('node:fs');const {join}=await import('node:path');const {tmpdir}=await import('node:os');
 const dir=mkdtempSync(join(tmpdir(),'moss-browser-policy-'));
 try{
  execFileSync('swiftc',['-swift-version','5','-framework','AppKit','client/BrowserDefault.swift','test/fixtures/browser-default.swift','-o',join(dir,'check')],{timeout:120000});
  assert.match(execFileSync(join(dir,'check'),[],{encoding:'utf8',timeout:20000}),/BROWSER_DEFAULT_POLICY_OK/);
  execFileSync('swiftc',['-swift-version','5','-framework','AppKit','client/BrowserDefault.swift','client/helpers/browser-default-main.swift','-o',join(dir,'helper')],{timeout:120000});
  for(const args of [[],['--open-default-browser','/Applications/Other.app'],['--open-default-browser','https://example.org'],['--unknown']]){
   assert.throws(()=>execFileSync(join(dir,'helper'),args,{timeout:20000,stdio:'pipe'}),error=>error.status===1);
  }
  const source=readFileSync('client/BrowserDefault.swift','utf8');assert.doesNotMatch(source,/\.open\(|LSSet|Process\(/);
  assert.match(readFileSync('client/AssistantBridge.swift','utf8'),/environment\["MOSS_BROWSER_RESOLVER"\] = Bundle\.main\.url\(forAuxiliaryExecutable: "MossBrowserResolver"\)\?\.path/);
  assert.match(readFileSync('client/build.py','utf8'),/codesign.*str\(resolver\)/);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('real default query child remains owned after abort until stdio close',{timeout:3000},async()=>{
 const resolve=await resolver();const {spawn}=await import('node:child_process');const controller=new AbortController();let child,done=false;
 const p=resolve({helper:'/synthetic/helper',signal:controller.signal,launch:()=>{
  child=spawn(process.execPath,['-e',"process.on('SIGTERM',()=>process.send('aborted'));process.on('message',()=>process.exit(0));process.send('ready');"],{stdio:['ignore','pipe','ignore','ipc']});return child;
 }});p.catch(()=>{done=true;});const closed=new Promise(r=>child.once('close',r));const timer=setTimeout(()=>child.kill('SIGKILL'),2000);
 try{
  await new Promise((r,j)=>{child.once('message',r);child.once('error',j);});
  const aborted=new Promise(r=>child.once('message',r));controller.abort();await aborted;assert.equal(done,false);
  child.send('finish');await assert.rejects(p);await closed;assert.equal(child.exitCode,0);
 }finally{clearTimeout(timer);if(child.exitCode===null&&child.signalCode===null)child.kill('SIGKILL');await closed;}
});

test('system default token is accepted only as complete fixed output',async()=>{
 const resolve=await resolver(),c=child();const p=resolve({helper:'/synthetic/helper',launch:()=>c});c.stdout.write('system\n');c.emit('close',0,null);assert.equal(await p,'system');
});
for(const outcome of ['success','error','overflow','nonzero','signal','invalid'])test(`native default open ${outcome} waits close and never kills dispatched request`,async()=>{
 const {openDefaultBrowser}=await import('../src/assistant-browser-default.mjs');const c=child(),controller=new AbortController();let args,done=false;
 const p=openDefaultBrowser({helper:'/synthetic/helper',signal:controller.signal,launch:(...a)=>{args=a;return c;}});p.then(()=>{done=true;},()=>{done=true;});
 assert.deepEqual(args,['/synthetic/helper',['--open-default-browser'],{shell:false,stdio:['ignore','pipe','ignore']}]);
 if(outcome==='error')c.emit('error',new Error('synthetic'));if(outcome==='overflow')c.stdout.write('x'.repeat(64));
 controller.abort();await Promise.resolve();assert.equal(done,false);assert.equal(c.kills,0);
 c.stdout.write(outcome==='invalid'?'system\n':'opened\n');c.emit('close',outcome==='nonzero'?1:0,outcome==='signal'?'SIGTERM':null);
 if(outcome==='success')await p;else await assert.rejects(p);assert.equal(c.kills,0);
});
test('native open preabort and missing helper never spawn',async()=>{
 const {openDefaultBrowser}=await import('../src/assistant-browser-default.mjs');const launch=()=>assert.fail('unexpected launch');
 await assert.rejects(openDefaultBrowser({helper:'/synthetic/helper',signal:AbortSignal.abort(),launch}));
 await assert.rejects(openDefaultBrowser({helper:undefined,launch}));
});

test('real native-open stand-in survives cancellation until actual close',{timeout:3000},async()=>{
 const {openDefaultBrowser}=await import('../src/assistant-browser-default.mjs');const {spawn}=await import('node:child_process');const controller=new AbortController();let c,done=false;
 const p=openDefaultBrowser({helper:'/synthetic/helper',signal:controller.signal,launch:()=>{
  c=spawn(process.execPath,['-e',"process.on('message',()=>{process.stdout.write('opened\\n');process.exit(0);});process.send('ready');"],{stdio:['ignore','pipe','ignore','ipc']});return c;
 }});p.then(()=>{done=true;},()=>{done=true;});const closed=new Promise(r=>c.once('close',r)),timer=setTimeout(()=>c.kill('SIGKILL'),2000);
 try{await new Promise((r,j)=>{c.once('message',r);c.once('error',j);});controller.abort();await Promise.resolve();assert.equal(done,false);c.send('finish');await p;await closed;assert.equal(c.exitCode,0);}
 finally{clearTimeout(timer);if(c.exitCode===null&&c.signalCode===null)c.kill('SIGKILL');await closed;}
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openBrowserURL} from '../src/assistant-browser-open.mjs';
import {browserIntent,browserURL} from '../src/assistant-browser.mjs';
import {assistantDefaults,validateSettings} from '../src/assistant-core.mjs';
import {AssistantService} from '../src/assistant-service.mjs';

test('browser opt-in defaults off and rejects non-boolean values',()=>{
 assert.equal(assistantDefaults.browserVoiceEnabled,false);assert.equal(validateSettings({}).browserVoiceEnabled,false);
 assert.equal(validateSettings({browserVoiceEnabled:true}).browserVoiceEnabled,true);
 for(const value of [1,'true',null,{},[]])assert.throws(()=>validateSettings({browserVoiceEnabled:value}));
});
for(const value of ['file:///tmp/a','javascript:alert(1)','https://user:pass@example.org','https:///example.org','https://example.org\\x','https://example.org/\n','https://example.org/%0a','https://example.org/\u200b','--help','https://example.org/'+ 'a'.repeat(2048),'https://@example.org'])test(`browser rejects unsafe URL ${JSON.stringify(value.slice(0,50))}`,()=>{assert.throws(()=>browserURL(value));assert.ok(browserIntent('打开浏览器进入'+value).error);});
test('literal intent preserves explicit URL and does not infer from conversation',()=>{
 assert.deepEqual(browserIntent('请打开浏览器进入https://example.org/a?q=你好#x'),{url:'https://example.org/a?q=%E4%BD%A0%E5%A5%BD#x'});
 for(const text of ['你能打开浏览器吗','不要打开浏览器','他说打开浏览器进入https://example.org','访问https://example.org'])assert.equal(browserIntent(text),null);
 assert.deepEqual(browserIntent('打开浏览器'),{url:null});assert.ok(browserIntent('打开浏览器进入example.org').error);
});
for(const outcome of ['ok','error','nonzero','signal'])test(`launcher waits actual close ${outcome}`,async()=>{
 const child=new EventEmitter();let args,done=false;
 const p=openBrowserURL('https://example.org',{platform:'darwin',launch:(...a)=>{args=a;return child;}});p.then(()=>{done=true;},()=>{done=true;});
 assert.deepEqual(args,['/usr/bin/open',['https://example.org/'],{shell:false,stdio:'ignore'}]);
 if(outcome==='error')child.emit('error',new Error('synthetic'));
 await Promise.resolve();assert.equal(done,false);
 child.emit('close',outcome==='nonzero'?1:0,outcome==='signal'?'SIGTERM':null);
 if(outcome==='ok')await p;else await assert.rejects(p,/unconfirmed/);
});
test('unsupported, aborted and synchronous spawn failure never retry',async()=>{
 let calls=0;const launch=()=>{calls++;throw undefined;};
 await assert.rejects(openBrowserURL('https://example.org',{platform:'win32',launch}));
 await assert.rejects(openBrowserURL('https://example.org',{platform:'darwin',signal:AbortSignal.abort(),launch}));assert.equal(calls,0);
 await assert.rejects(openBrowserURL('https://example.org',{platform:'darwin',launch}));assert.equal(calls,1);
});
function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'moss-browser-')),events=[],calls=[];
 const service=new AssistantService({dir,asr:{},emit:e=>events.push(e),openBrowser:async(...args)=>{calls.push(args);},getLatest:()=>null,getProjectThread:()=>null,getTargets:()=>[],migrateRequests:false});
 service.config={...service.config,browserVoiceEnabled:true,speak:false};
 t.after(()=>{service.memory.close();rmSync(dir,{recursive:true,force:true});});return{service,events,calls};
}
for(const enabled of [false,true])for(const voice of [false,true])test(`browser requires opt-in and voice enabled=${enabled} voice=${voice}`,{timeout:3000},async t=>{
 const {service,events,calls}=fixture(t);service.config.browserVoiceEnabled=enabled;
 await service.text('打开浏览器进入https://example.org','chat',{voice});assert.equal(calls.length,Number(enabled&&voice));
 if(enabled&&voice){assert.deepEqual(service.memory.context(),[]);assert.match(events.at(-2).content,/尚未确认页面加载/);}
});
for(const boundary of ['stopAudio','executing'])test(`cancellation before ${boundary} prevents browser dispatch`,{timeout:3000},async t=>{
 const {service,events,calls}=fixture(t);let once=false;service.emit=e=>{events.push(e);if(!once&&(e.type===boundary||e.name===boundary)){once=true;service.cancel();}};
 await service.text('打开浏览器进入https://example.org','chat',{voice:true});assert.equal(calls.length,0);assert.equal(service.browserPending,false);
});
test('cancelled dispatch remains reserved until actual settlement and cannot clear newer owner',{timeout:3000},async t=>{
 const {service,events}=fixture(t),gate=Promise.withResolvers();let calls=0;service.openBrowser=()=>{calls++;return gate.promise;};
 const old=service.text('打开浏览器进入https://example.org','chat',{voice:true});assert.equal(service.browserPending,true);service.cancel();
 await service.text('打开浏览器进入https://example.org','chat',{voice:true});assert.equal(calls,1);
 service.busy=true;const controller=service.controller=new AbortController();const boundary=events.length;gate.resolve();await old;
 assert.equal(service.browserPending,false);assert.equal(service.controller,controller);assert.equal(service.busy,true);assert.equal(events.length,boundary);
});
test('dispatch failure reports uncertainty once without retry or raw URL history',{timeout:3000},async t=>{
 const {service,events}=fixture(t);let calls=0;service.openBrowser=async()=>{calls++;throw undefined;};
 await service.text('打开浏览器进入https://example.org','chat',{voice:true});assert.equal(calls,1);assert.equal(service.busy,false);assert.equal(service.browserPending,false);
 assert.match(events.at(-1).message,/未自动重试/);assert.deepEqual(service.memory.context(),[]);
});
test('unwired isolated service and invalid instruction never dispatch',{timeout:3000},async t=>{
 const {service,events,calls}=fixture(t);await service.text('打开浏览器进入file:///tmp/a','chat',{voice:true});assert.equal(calls.length,0);
 service.openBrowser=undefined;await service.text('打开浏览器进入https://example.org','chat',{voice:true});assert.match(events.at(-1).message,/尚未接通/);
});
test('wake-admitted synthetic audio routes to browser without chat or polish request',{timeout:3000},async t=>{
 const {service,calls}=fixture(t);service.listening=true;service.prepareASR=async()=>true;
 service.asr.transcribe=async()=> '沐言，打开浏览器进入https://example.org';
 service.fetch=()=>{assert.fail('browser command must not reach chat provider');};
 service.keys={yunqiao:'synthetic',deepseek:'synthetic'};service.config.polishEnabled=true;
 await service.audio('synthetic');assert.equal(calls.length,1);assert.equal(service.asrBusy,false);
 service.wake.sleep();service.asr.transcribe=async()=> '打开浏览器进入https://example.org';await service.audio('synthetic');assert.equal(calls.length,1);
});
test('executing callback failure retires browser reservation without launching',{timeout:3000},async t=>{
 const {service,calls}=fixture(t);service.emit=e=>{if(e.name==='executing')throw undefined;};
 await service.text('打开浏览器进入https://example.org','chat',{voice:true});assert.equal(calls.length,0);assert.equal(service.browserPending,false);assert.equal(service.busy,false);
});
test('launcher owns real child until close even after cancellation',{timeout:3000},async()=>{
 const {spawn}=await import('node:child_process');const controller=new AbortController();let child,done=false;
 const p=openBrowserURL('https://example.org',{platform:'darwin',signal:controller.signal,launch:()=>{
  child=spawn(process.execPath,['-e',"process.on('message',()=>process.exit(0));process.send('ready');"],{stdio:['ignore','ignore','ignore','ipc']});return child;
 }});p.then(()=>{done=true;},()=>{done=true;});
 const closed=new Promise(resolve=>child.once('close',resolve));const timer=setTimeout(()=>child.kill('SIGKILL'),2000);
 try{await new Promise((resolve,reject)=>{child.once('message',resolve);child.once('error',reject);});controller.abort();await Promise.resolve();assert.equal(done,false);child.send('finish');await p;await closed;assert.equal(child.exitCode,0);}
 finally{clearTimeout(timer);if(child.exitCode===null&&child.signalCode===null)child.kill('SIGKILL');await closed;}
});

for(const [name,browser,bundle] of [['Safari','safari','com.apple.Safari'],['Chrome','chrome','com.google.Chrome'],['Firefox','firefox','org.mozilla.firefox'],['Edge','edge','com.microsoft.edgemac']]){
 test(`explicit ${name} intent uses fixed identity and optional URL`,async()=>{
  assert.deepEqual(browserIntent(`打开${name}浏览器`),{browser,url:null});
  assert.deepEqual(browserIntent(`请打开${name}浏览器进入https://example.org`),{browser,url:'https://example.org/'});
  for(const url of [null,'https://example.org']){
   const child=new EventEmitter();let args;
   const p=openBrowserURL(url,{platform:'darwin',browser,launch:(...a)=>{args=a;return child;}});
   assert.deepEqual(args,['/usr/bin/open',['-b',bundle,...(url===null?[]:['https://example.org/'])],{shell:false,stdio:'ignore'}]);
   child.emit('close',0,null);await p;
  }
 });
 test(`voice ${name} dispatch passes browser identity without saving command`,{timeout:3000},async t=>{
  const {service,calls,events}=fixture(t);
  await service.text(`打开${name}浏览器`,'chat',{voice:true});
  assert.equal(calls.length,1);assert.equal(calls[0][0],null);assert.equal(calls[0][1].browser,browser);
  assert.deepEqual(service.memory.context(),[]);assert.ok(events.some(e=>e.content?.includes('尚未确认窗口显示')));
 });
}
test('named browser whitelist rejects supplied paths, bundles and unsupported names',()=>{
 for(const name of ['/Applications/Safari.app','com.apple.Safari','Terminal','Safari -a Terminal','Safari\n','Safari\u200b'])assert.equal(browserIntent(`打开${name}浏览器`),null);
 for(const browser of ['__proto__','constructor','toString','com.apple.Safari','/Applications/Safari.app',null,1,{},'default'])assert.throws(()=>openBrowserURL(null,{platform:'darwin',browser,launch:()=>assert.fail('invalid target launched')}));
 for(const url of ['file:///tmp/a','javascript:alert(1)','https://user:pass@example.org'])assert.ok(browserIntent('打开Safari浏览器进入'+url).error);
 assert.ok(browserIntent('打开Safari浏览器进入').error,'explicit URL verb requires URL');
});
test('named browser keeps voice opt-in, cancellation and no-fallback semantics',{timeout:3000},async t=>{
 const {service,calls,events}=fixture(t);
 service.config.browserVoiceEnabled=false;await service.text('打开Safari浏览器','chat',{voice:true});assert.equal(calls.length,0);
 service.config.browserVoiceEnabled=true;await service.text('打开Safari浏览器','chat',{voice:false});assert.equal(calls.length,0);
 const gate=Promise.withResolvers();let count=0;service.openBrowser=()=>{count++;return gate.promise;};
 const first=service.text('打开Safari浏览器','chat',{voice:true});assert.equal(service.browserPending,true);service.cancel();
 await service.text('打开Chrome浏览器','chat',{voice:true});assert.equal(count,1);
 gate.reject(new Error('missing synthetic browser'));await first;assert.equal(service.browserPending,false);
 const boundary=events.length;service.openBrowser=async()=>{count++;throw undefined;};
 await service.text('打开Firefox浏览器','chat',{voice:true});assert.equal(count,2);assert.ok(events.slice(boundary).some(e=>e.message?.includes('未自动重试')));
});
for(const outcome of ['error','nonzero','signal'])test(`named browser ${outcome} does not fall back and waits close`,async()=>{
 const child=new EventEmitter();let calls=0,settled=false;
 const p=openBrowserURL(null,{platform:'darwin',browser:'safari',launch:()=>{calls++;return child;}});p.catch(()=>{settled=true;});
 if(outcome==='error')child.emit('error',new Error('synthetic missing application'));
 await Promise.resolve();assert.equal(settled,false);assert.equal(calls,1);
 child.emit('close',outcome==='nonzero'?1:0,outcome==='signal'?'SIGTERM':null);
 await assert.rejects(p,/unconfirmed/);assert.equal(calls,1);
});
test('named browser pre-cancel and unsupported platform never launch',async()=>{
 const launch=()=>assert.fail('must not launch');
 await assert.rejects(openBrowserURL(null,{browser:'safari',platform:'darwin',signal:AbortSignal.abort(),launch}));
 await assert.rejects(openBrowserURL(null,{browser:'safari',platform:'win32',launch}));
});
test('wake-admitted named browser does not call provider or save raw command',{timeout:3000},async t=>{
 const {service,calls}=fixture(t);service.listening=true;service.prepareASR=async()=>true;
 service.asr.transcribe=async()=> '沐言，打开Safari浏览器';service.fetch=()=>assert.fail('unexpected provider');
 await service.audio('synthetic');assert.equal(calls.length,1);assert.equal(calls[0][1].browser,'safari');assert.equal(service.asrBusy,false);
 assert.deepEqual(service.memory.context(),[]);
});

test('bare default browser intent differs from missing explicit URL',()=>{
 for(const text of ['打开浏览器','请打开浏览器'])assert.deepEqual(browserIntent(text),{url:null});
 for(const text of ['打开浏览器进入','打开浏览器访问','打开浏览器打开'])assert.ok(browserIntent(text).error);
});
test('bare browser resolves default once and launches no guessed URL',async()=>{
 let resolutions=0,args;const child=new EventEmitter();
 const p=openBrowserURL(null,{platform:'darwin',resolveDefault:async()=>{resolutions++;return 'firefox';},launch:(...a)=>{args=a;return child;}});
 await Promise.resolve();assert.equal(resolutions,1);assert.deepEqual(args,['/usr/bin/open',['-b','org.mozilla.firefox'],{shell:false,stdio:'ignore'}]);
 child.emit('close',0,null);await p;
});
test('default browser resolution failure never falls back or launches',async()=>{
 for(const result of [undefined,null,'default','constructor','com.apple.Safari','/Applications/Safari.app']){
  await assert.rejects(Promise.resolve().then(()=>openBrowserURL(null,{platform:'darwin',resolveDefault:async()=>result,launch:()=>assert.fail('fallback launch')})));
 }
 await assert.rejects(Promise.resolve().then(()=>openBrowserURL(null,{platform:'darwin',launch:()=>assert.fail('missing resolver launch')})));
});
test('cancel during default resolution waits settlement and suppresses launch',async()=>{
 const gate=Promise.withResolvers(),controller=new AbortController();let started=false,settled=false;
 const p=openBrowserURL(null,{platform:'darwin',signal:controller.signal,resolveDefault:()=>{started=true;return gate.promise;},launch:()=>assert.fail('cancelled launch')});
 p.catch(()=>{settled=true;});assert.equal(started,true);controller.abort();await Promise.resolve();assert.equal(settled,false);
 gate.resolve('safari');await assert.rejects(p,/cancelled/);
});
test('named or URL requests never query default browser',async()=>{
 for(const [url,browser] of [['https://example.org',undefined],[null,'chrome']]){
  const child=new EventEmitter();const p=openBrowserURL(url,{platform:'darwin',browser,resolveDefault:()=>assert.fail('unexpected query'),launch:()=>child});child.emit('close',0,null);await p;
 }
});
test('bare browser voice reserves ownership across default query',{timeout:3000},async t=>{
 const {service,calls,events}=fixture(t);await service.text('打开浏览器','chat',{voice:true});
 assert.equal(calls.length,1);assert.equal(calls[0][0],null);assert.equal(calls[0][1].browser,undefined);assert.deepEqual(service.memory.context(),[]);
 assert.ok(events.some(e=>e.content?.includes('尚未确认窗口显示')));
});
test('unavailable default prompts explicit selection without fallback',{timeout:3000},async t=>{
 const {service,events,calls}=fixture(t);service.openBrowser=async(...args)=>{calls.push(args);throw new Error('unavailable');};
 await service.text('打开浏览器','chat',{voice:true});assert.equal(calls.length,1);
 assert.ok(events.some(e=>e.message?.includes('请明确指定Safari')));assert.equal(service.browserPending,false);assert.equal(service.busy,false);
});

test('system default selection uses native operation without accepting application arguments',async()=>{
 let opens=0;const signal=new AbortController().signal;
 await openBrowserURL(null,{platform:'darwin',signal,resolveDefault:async()=> 'system',openDefault:async options=>{assert.deepEqual(options,{signal});opens++;},launch:()=>assert.fail('generic launch')});
 assert.equal(opens,1);
 await assert.rejects(openBrowserURL(null,{platform:'darwin',resolveDefault:async()=> 'system',launch:()=>assert.fail('missing native opener')}));
});
test('system default launch remains pending after cancellation without retry',async()=>{
 const gate=Promise.withResolvers(),controller=new AbortController();let calls=0,done=false;
 const p=openBrowserURL(null,{platform:'darwin',signal:controller.signal,resolveDefault:async()=> 'system',openDefault:()=>{calls++;return gate.promise;},launch:()=>assert.fail('fallback')});p.then(()=>{done=true;},()=>{done=true;});
 await Promise.resolve();assert.equal(calls,1);controller.abort();await Promise.resolve();assert.equal(done,false);gate.resolve();await p;assert.equal(calls,1);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createProtocolOutput} from '../test-helpers/protocol-output.mjs';
import {ConversationMemory} from '../src/assistant-memory.mjs';

for(const phase of ['headers','body'])test(`dictation host keeps new recording local while cancelled HTTP ${phase} remains unsettled`,{timeout:5000},async t=>{
 const root=mkdtempSync(join(tmpdir(),'moss-host-http-')),sockets=new Set();
 let requests=0,requestError,responseClosed=false;
 let cleanupChild=async()=>{};
 const server=createServer((req,res)=>{
  requests++;
  try{
   assert.equal(req.method,'POST');assert.equal(req.url,'/responses');
   assert.equal(req.headers.authorization,'Bearer synthetic-dictation-http-only');
  }catch(error){requestError=error;}
  req.resume();res.on('close',()=>{responseClosed=true;});
  if(phase==='body'){
   res.writeHead(200,{'Content-Type':'application/json'});
   res.write('{"output_text":"synthetic unfinished'); // Deliberately no end/complete JSON.
  }
 });
 server.on('connection',socket=>{sockets.add(socket);socket.on('close',()=>sockets.delete(socket));});
 t.after(async()=>{await cleanupChild();for(const socket of sockets)socket.destroy();await new Promise(resolve=>server.close(resolve));rmSync(root,{recursive:true,force:true});});
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 const child=spawn(process.execPath,['--import',fileURLToPath(new URL('../test-helpers/dictation-host-http-hook.mjs',import.meta.url)),fileURLToPath(new URL('../src/assistant-host.mjs',import.meta.url))],{
  env:{HOME:root,TMPDIR:root,PATH:'/usr/bin:/bin',CODEX_WEIXIN_STATE_DIR:join(root,'state'),MOSS_TEST_HTTP:`http://127.0.0.1:${server.address().port}/responses`},stdio:['pipe','pipe','pipe','ipc'],
 });
 const output=createProtocolOutput();let bytes=0,overflow=false,timedOut=false,spawnError;
 child.on('error',e=>{spawnError=e;});child.stdin.on('error',()=>{});
 const closed=new Promise(resolve=>child.once('close',(code,signal)=>resolve({code,signal})));
 const timer=setTimeout(()=>{timedOut=true;child.kill('SIGKILL');},4000);
 cleanupChild=async()=>{clearTimeout(timer);if(child.exitCode===null&&child.signalCode===null)child.kill('SIGKILL');await closed;};
 const count=chunk=>{bytes+=chunk.length;if(bytes>65536){overflow=true;child.kill('SIGKILL');}};
 child.stdout.on('data',chunk=>{count(chunk);if(!overflow)output.append(chunk);});child.stderr.on('data',count);
 const events=()=>output.lines().map(line=>JSON.parse(line));
 async function wait(predicate){
  const until=performance.now()+3000;
  while(performance.now()<until){
   if(spawnError)throw spawnError;if(requestError)throw requestError;
   assert.equal(overflow,false);assert.equal(timedOut,false);
   if(predicate())return;
   assert.equal(child.exitCode,null,'host exited before settlement');
   await new Promise(resolve=>setTimeout(resolve,5));
  }
  assert.fail('host HTTP response missing');
 }
 const has=type=>events().some(e=>e.type===type),send=e=>child.stdin.write(JSON.stringify(e)+'\n');
 const model=join(root,'synthetic.gguf');writeFileSync(model,'synthetic',{mode:0o600});
 const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
 send({type:'configure',settings:{speak:false,modelPath:model,dictationEnabled:true,dictationPolish:true},keys:{deepseek:'synthetic-dictation-http-only'}});
 await wait(()=>has('configured'));send({type:'dictationPrepare',id});await wait(()=>has('dictationReady'));
 const pcm=Buffer.alloc(3200);for(let i=0;i<pcm.length;i+=4)pcm.writeFloatLE(.1,i);
 send({type:'dictationChunk',id,index:0,audio:pcm.toString('base64')});
 await wait(()=>has('fixture-transcribed'));send({type:'dictationFinish',id,count:1});
 await wait(()=>requests===1&&(phase==='headers'||has('fixture-reading')));
 send({type:'dictationCancel',id});
 await wait(()=>has('fixture-aborted')&&responseClosed);
 const next='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
 send({type:'dictationPrepare',id:next});
 await wait(()=>events().some(e=>e.type==='dictationReady'&&e.id===next));
 send({type:'dictationChunk',id:next,index:0,audio:pcm.toString('base64')});
 await wait(()=>events().filter(e=>e.type==='fixture-transcribed').length===2);
 send({type:'dictationFinish',id:next,count:1});
 await wait(()=>events().some(e=>e.type==='dictationResult'&&e.id===next));
 assert.deepEqual(events().filter(e=>e.type==='dictationResult'),[{type:'dictationResult',id:next,text:'合成听写原文'}]);
 assert.equal(events().filter(e=>e.type==='dictationNotice'&&e.id===next).length,1);
 assert.equal(requests,1);
 const before=events().length;child.stdin.end();
 assert.equal(has('fixture-memory-closed'),false);assert.equal(has('fixture-asr-disposed'),false);
 assert.equal(child.exitCode,null);
 child.send({release:true});assert.deepEqual(await closed,{code:0,signal:null});
 const records=events();
 assert.deepEqual(records.filter(e=>e.type.startsWith('fixture-')&&!['fixture-headers','fixture-reading','fixture-transcribed'].includes(e.type)),[
  {type:'fixture-aborted',phase},{type:'fixture-settled',phase},{type:'fixture-asr-disposed'},{type:'fixture-memory-closed'},
 ]);
 assert.equal(records.slice(before).some(e=>['message','speak','error','usage','dictationResult','dictationNotice','dictationError'].includes(e.type)),false);
 assert.equal(requests,1);assert.equal(overflow,false);assert.equal(timedOut,false);
 const memory=new ConversationMemory(join(root,'state','assistant'));
 try{assert.deepEqual(memory.context().map(({role,content})=>({role,content})),[]);}finally{memory.close();}
});

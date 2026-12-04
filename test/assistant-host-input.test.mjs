import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createProtocolOutput} from '../test-helpers/protocol-output.mjs';

test('host drops oversized fragmented input and accepts next command with final EOF fragment',{timeout:5000},async t=>{
 const root=mkdtempSync(join(tmpdir(),'moss-host-input-'));
 const child=spawn(process.execPath,[fileURLToPath(new URL('../src/assistant-host.mjs',import.meta.url))],{
  env:{HOME:root,TMPDIR:root,PATH:'/usr/bin:/bin',CODEX_WEIXIN_STATE_DIR:join(root,'state')},stdio:['pipe','pipe','pipe'],
 });
 const output=createProtocolOutput();let stderr='',bytes=0,overflow=false,timedOut=false,spawnError;
 child.on('error',e=>{spawnError=e;});child.stdin.on('error',()=>{});
 const closed=new Promise(resolve=>child.once('close',(code,signal)=>resolve({code,signal})));
 const timer=setTimeout(()=>{timedOut=true;child.kill('SIGKILL');},4000);
 t.after(async()=>{clearTimeout(timer);if(child.exitCode===null&&child.signalCode===null)child.kill('SIGKILL');await closed;rmSync(root,{recursive:true,force:true});});
 const count=chunk=>{bytes+=chunk.length;if(bytes>65536){overflow=true;child.kill('SIGKILL');}};
 child.stdout.on('data',chunk=>{count(chunk);if(!overflow)output.append(chunk);});child.stderr.on('data',chunk=>{count(chunk);if(!overflow)stderr+=chunk.toString();});
 const events=()=>output.lines().map(line=>JSON.parse(line));
 async function write(chunk){await new Promise((resolve,reject)=>child.stdin.write(chunk,error=>error?reject(error):resolve()));}
 // Exceed the existing 3 Mi UTF16-unit limit without sending a delimiter.
 for(let i=0;i<49;i++)await write(Buffer.alloc(65536,120));
 await write('\r');await write('\n');
 const command=Buffer.from(JSON.stringify({type:'configure',settings:{wakeWord:'合成🙂'},keys:{}}));
 const emoji=command.indexOf(Buffer.from('🙂'));
 await write(command.subarray(0,emoji+1));await write(command.subarray(emoji+1));
 // A final complete command without newline is still dispatched at EOF.
 child.stdin.end();assert.deepEqual(await closed,{code:0,signal:null});
 assert.equal(events().filter(e=>e.type==='configured').length,1);
 assert.equal(events().some(e=>e.type==='error'),false);
 assert.equal(overflow,false);assert.equal(timedOut,false);assert.equal(spawnError,undefined);
});

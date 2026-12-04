import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequestController} from '../desktop/frontend/request-controller.mjs';
import {validChatOptions} from '../desktop/sidecar/chat-options.mjs';
import {readFileSync} from 'node:fs';
const invalid = [null, {}, {enabled:true,key:'',model:'gpt-6-astra'},
  {enabled:true,key:'synthetic key',model:'gpt-6-astra'},
  {enabled:true,key:'synthetic\n',model:'gpt-6-astra'},
  {enabled:true,key:'合成',model:'gpt-6-astra'},
  {enabled:true,key:'x'.repeat(4097),model:'gpt-6-astra'},
  {enabled:true,key:'synthetic',model:''},
  {enabled:true,key:'synthetic',model:'bad model'},
  {enabled:true,key:'synthetic',model:'m'.repeat(101)},
  {enabled:false,key:'synthetic',model:'gpt-6-astra'},
  {enabled:false,key:'',model:'gpt-6-astra',type:'text'}];
test('invalid configuration stays local and does not retire a usable session', async () => {
  const calls=[],states=[];
  const controller=createRequestController(async (name,args)=>{
    calls.push([name,args]);
    if(name==='sidecar_session_open')return 'synthetic-session';
    if(!validChatOptions(Object.fromEntries(Object.entries(args.command).filter(([key])=>key!=='type'))))throw new Error('invalid native command');
    return {session:'synthetic-session',phase:'ready',activeRequest:null,queued:0,event:null};
  }, state=>states.push(state));
  await controller.open();
  for(const value of invalid)assert.equal(await controller.configure(value),false);
  assert.equal(calls.length,1);assert.equal(states.at(-1).phase,'ready');
  assert.equal(await controller.configure({enabled:true,key:'synthetic-only',model:'gpt-6-astra'}),true);
  assert.equal(await controller.configure({enabled:false,key:'',model:'gpt-6-astra'}),true);
  assert.equal(calls.length,3);controller.dispose();
});
test('shared configuration validator retains strict key/model bounds without trimming', () => {
  for(const value of invalid)assert.ok(!validChatOptions(value));
  for(const model of ['m', 'A0._:/-', 'm'.repeat(100)]) {
    assert.ok(validChatOptions({enabled:true,key:'!'.repeat(4096),model}));
    assert.ok(validChatOptions({enabled:false,key:'',model}));
  }
});
test('UI keeps invalid drafts local but disabling network remains available', () => {
  const source=readFileSync(new URL('../desktop/frontend/request-controls.jsx',import.meta.url),'utf8');
  assert.ok(source.includes('|| !validConfiguration}'));
  assert.ok(source.includes('aria-invalid={!validModel}'));
  assert.ok(source.includes("model: validModel ? model : 'gpt-6-astra'"));
  assert.ok(source.includes('仍可关闭联网'));
  assert.ok(source.includes('不自动修剪或保存'));
});

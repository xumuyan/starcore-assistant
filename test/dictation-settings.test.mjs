import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {assistantDefaults} from '../src/assistant-core.mjs';

// Exercise the actual settings script with a minimal DOM, without WebKit,
// permissions, credentials, persisted preferences or external connections.
function settingsPage(){
  const elements=new Map(), sent=[];
  function element(type=''){
    return {type,value:'',checked:false,hidden:true,children:[],dataset:{},style:{},
      classList:{toggle(){}},cloneNode(){return element();},setAttribute(){},getAttribute(){return null;},focus(){},
      replaceChildren(...items){this.children=items;},append(...items){this.children.push(...items);},
      querySelector(){return element();},querySelectorAll(){return [];},addEventListener(){}};
  }
  const html=readFileSync(new URL('../client/hud/index.html',import.meta.url),'utf8');
  for(const tag of html.matchAll(/<[^>]+\bid="([^"]+)"[^>]*>/g)) elements.set(tag[1],element(tag[0].match(/type="([^"]+)"/)?.[1]));
  const document={getElementById:id=>elements.get(id),createElement:()=>element(),createTextNode:text=>({textContent:text}),
    body:element(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){},dispatchEvent(){}};
  const window={webkit:{messageHandlers:{assistant:{postMessage:event=>sent.push(event)}}}};
  vm.runInNewContext(readFileSync(new URL('../client/hud/app.js',import.meta.url),'utf8'),
    {window,document,CustomEvent:class{},Event:class{},setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,Date});
  window.receive({type:'configured',settings:{...assistantDefaults},hasGateway:false,hasDeepSeek:false,hasFish:false});
  return {elements,sent,receive:window.receive};
}

test('dictation settings retain old values and save independent opt-in fields',()=>{
  const p=settingsPage(), get=id=>p.elements.get(id);
  assert.equal(get('set-dictationEnabled').checked,false);
  assert.equal(get('set-dictationPolish').checked,false);
  assert.equal(get('set-dictationHotkey').value,'right-option');
  get('set-dictationEnabled').checked=true;get('set-dictationHotkey').value='right-control';
  get('settings-form').onsubmit({preventDefault(){}});
  const saved=p.sent.at(-1);
  assert.equal(saved.action,'save');assert.equal(saved.settings.dictationEnabled,true);
  assert.equal(saved.settings.dictationHotkey,'right-control');assert.equal(saved.settings.dictationPolish,false);
  for(const key of ['name','wakeWord','autoListen','polishEnabled','target','voice']) assert.equal(saved.settings[key],assistantDefaults[key]);
});

test('permission buttons request only their explicit scope and render status as text',()=>{
  const p=settingsPage();
  for(const kind of ['input','accessibility','microphone']){
    p.elements.get('dictation-'+kind).onclick();
    assert.equal(p.sent.at(-1).action,'dictationPermission');assert.equal(p.sent.at(-1).kind,kind);
  }
  p.elements.get('dictation-refresh').onclick();assert.equal(p.sent.at(-1).action,'dictationRefresh');
  p.receive({type:'dictationStatus',enabled:true,monitoring:false,inputMonitoring:false,accessibility:true,microphone:true,detail:'<b>tap failed</b>'});
  const status=p.elements.get('dictation-status');
  assert.match(status.textContent,/尚未就绪/);assert.match(status.textContent,/输入监控待授权/);
  assert.match(status.textContent,/<b>tap failed<\/b>/);assert.equal(status.innerHTML,undefined);
});


test('permissions have vertical individual red/green states and recover when access changes',()=>{
  const p=settingsPage(), get=id=>p.elements.get(id);
  for(const granted of [false,true,false]){
    p.receive({type:'dictationStatus',enabled:false,inputMonitoring:granted,accessibility:granted,microphone:granted});
    for(const kind of ['input','accessibility','microphone']){
      assert.equal(get('permission-'+kind+'-row').dataset.state,granted?'granted':'missing');
      assert.equal(get('permission-'+kind+'-status').textContent,granted?'✓ 已允许':'！未允许');
    }
    assert.equal(get('dictation-input-help').hidden,granted);
  }
  get('dictation-preview').onclick();assert.equal(p.sent.at(-1).action,'dictationShowPanel');
  get('dictation-reveal').onclick();assert.equal(p.sent.at(-1).action,'dictationRevealApp');
  assert.equal(p.sent.filter(e=>e.action==='save').length,0,'preview never enables input');
  const css=readFileSync(new URL('../client/hud/panels.css',import.meta.url),'utf8');
  assert.match(css,/#dictation-settings \.dictation-permissions\{[^}]*flex-direction:column/);
  assert.match(css,/data-state="granted"[^}]*color:#147345/);
  assert.match(css,/\.dictation-permission span\{[^}]*color:#b32e40/);
});

test('browser voice control is explicit opt-in and retains unrelated settings',()=>{
  const p=settingsPage(), get=id=>p.elements.get(id), control=get('set-browserVoiceEnabled');
  assert.ok(control);assert.equal(control.checked,false);assert.equal(control.disabled,false);
  assert.equal(p.sent.filter(e=>e.action==='save').length,0);
  control.checked=true;get('settings-form').onsubmit({preventDefault(){}});
  const saved=p.sent.at(-1);assert.equal(saved.action,'save');assert.equal(saved.settings.browserVoiceEnabled,true);
  for(const key of Object.keys(assistantDefaults))if(key!=='browserVoiceEnabled')assert.equal(saved.settings[key],assistantDefaults[key]);
  p.receive({type:'configured',settings:saved.settings});assert.equal(control.checked,true);
  control.checked=false;get('settings-form').onsubmit({preventDefault(){}});assert.equal(p.sent.at(-1).settings.browserVoiceEnabled,false);
});
test('old or unsupported host settings reset and disable browser control without fabricating capability',()=>{
  const p=settingsPage(), control=p.elements.get('set-browserVoiceEnabled');assert.ok(control);
  for(const value of [undefined,'true',1,null]){
    p.receive({type:'configured',settings:{...assistantDefaults,browserVoiceEnabled:true}});
    const config={...assistantDefaults};if(value===undefined)delete config.browserVoiceEnabled;else config.browserVoiceEnabled=value;
    p.receive({type:'configured',settings:config});assert.equal(control.checked,false);assert.equal(control.disabled,true);
    assert.equal(p.sent.filter(e=>e.action==='save').length,0);
  }
});
test('browser settings explain URL limits and irreversible dispatch without adding navigation',()=>{
  const html=readFileSync(new URL('../client/hud/index.html',import.meta.url),'utf8');
  assert.match(html,/id="set-browserVoiceEnabled"[^>]*aria-describedby="browser-voice-help"/);
  assert.match(html,/默认关闭/);assert.match(html,/https:\/\//);assert.match(html,/取消不能撤销/);
});
test('settings save round trip enables and disables actual service browser dispatch',{timeout:3000},async t=>{
  const {AssistantService}=await import('../src/assistant-service.mjs');
  const {mkdtempSync,rmSync}=await import('node:fs');const {tmpdir}=await import('node:os');const {join}=await import('node:path');
  const dir=mkdtempSync(join(tmpdir(),'moss-browser-settings-')),p=settingsPage();let calls=0;
  const service=new AssistantService({dir,asr:{},getTargets:()=>[],getLatest:()=>null,getProjectThread:()=>null,migrateRequests:false,
    openBrowser:async()=>{calls++;},emit:e=>{if(e.type==='configured')p.receive(e);}});
  t.after(()=>{service.memory.close();rmSync(dir,{recursive:true,force:true});});
  await service.configure({...assistantDefaults,speak:false},{});
  for(const enabled of [true,false]){
    p.elements.get('set-browserVoiceEnabled').checked=enabled;p.elements.get('settings-form').onsubmit({preventDefault(){}});
    await service.configure(p.sent.at(-1).settings,{});assert.equal(service.config.browserVoiceEnabled,enabled);
    assert.equal(p.elements.get('set-browserVoiceEnabled').checked,enabled);
    await service.text('打开浏览器进入https://example.org','chat',{voice:true});assert.equal(calls,1);
  }
});

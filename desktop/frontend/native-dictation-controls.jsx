import React,{useRef,useState,useEffect} from 'react';
import {invoke} from '@tauri-apps/api/core';
import {createDictationActions} from './dictation-actions.mjs';
import {createDictationPump} from './dictation-pump.mjs';
import {Button} from './beui.jsx';
// Explicit diagnostic controls. Opt-in pump only; no automatic start, permission request,
// hotkey enablement or speech. Unmount does not pretend native stop settled.
export function NativeDictationControls({view,state,transfer,finish,stopNode,onStopping,onStopped,transport=invoke}){
 const [status,setStatus]=useState('默认关闭；先启用原生辅助、有效模型及准备听写会话。');
 const [busy,setBusy]=useState(false);const [audio,setAudio]=useState(false);
 const [count,setCount]=useState(0);
 const [started,setStarted]=useState(false),[ended,setEnded]=useState(false);
 useEffect(()=>{setCount(0);setAudio(false);setStarted(false);setEnded(false);},[view.id]);
 const pump=useRef(null),latest=useRef(null);latest.current={state,transfer,finish,stopNode,id:view.id};
 useEffect(()=>{return()=>{pump.current?.dispose();pump.current=null;};},[view.id,transport]);
 const actions=useRef(null);const [actionBusy,setActionBusy]=useState(false);
 useEffect(()=>{const owned=createDictationActions({invoke:transport,retire:()=>{const owned=pump.current;owned?.dispose();return owned?.settled();},stopNode:()=>latest.current.id===view.id?latest.current.stopNode():Promise.resolve(false),publish:phase=>{if(mounted.current)setStatus(`控制：${phase}。finish-written不是实际结束；native-closed-node-stop-requested仅确认原生关闭和Node停止请求，仍需等待识别实际收尾。uncertain时勿重试会话。`);}});actions.current=owned;return()=>{owned.dispose();if(actions.current===owned)actions.current=null;};},[view.id,transport]);
 async function control(kind){const owned=actions.current;if(!owned||owned.pending())return;const id=view.id;if(kind==='cancel')onStopping?.(id);setActionBusy(true);try{const ok=await owned.run(kind);if(kind==='cancel'&&mounted.current&&actions.current===owned)onStopped?.(id,ok);}finally{if(mounted.current)setActionBusy(false);}}
 const pending=useRef(false),mounted=useRef(true);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
 async function run(kind){
  if(pending.current)return;pending.current=true;setBusy(true);
  try{
   if(kind==='pump'){
    const id=view.id;
    const owned=pump.current??createDictationPump({invoke:transport,transfer:id=>latest.current.id===id?latest.current.transfer(id):Promise.resolve(false),finish:(id,n)=>latest.current.id===id?latest.current.finish(id,n):Promise.resolve(false),isIdle:()=>{const s=latest.current.state;return latest.current.id===id&&s.phase==='ready'&&!s.transportPending&&!s.activeRequest&&!s.queued;},publish:result=>{if(mounted.current)setCount(result.count);if(mounted.current)setStatus(`自动接线：${result.phase}；片段 ${result.count}。submitted仅代表结束请求已提交，结果以页面确认/ACK为准；uncertain时请关闭辅助程序。`);}});
    pump.current=owned;await owned.run(id);
   }else if(kind==='poll'){
    const result=await transport('voice_next');
    if(!result||typeof result.audioPending!=='boolean'||!Object.hasOwn(result,'event'))throw Error('invalid native event');
    if(mounted.current){if(result.event?.id===view.id&&result.event.type==='recordingEnded')setEnded(true);setAudio(result.audioPending);setStatus(result.event?`原生事件：${result.event.type}；仅原生状态，不代表识别完成。`:'暂无事件；不代表会话已结束。');}
   }else if(kind==='finalize'){
    const accepted=await finish(view.id,count);if(mounted.current)setStatus(accepted?'已提交听写结束请求；结果仍等待识别和页面确认。':'听写结束未确认；保留已有结果。');
   }else if(kind==='transfer'){
    const accepted=await transfer(view.id);
    if(mounted.current){if(accepted){setAudio(false);setCount(value=>value+1);}setStatus(accepted?'上传已确认；识别状态及结果以页面提交/ACK为准。':'上传未确认；请停止并关闭，不自动重传。');}
   }else{
    const action=kind==='start'?{type:'start',id:view.id,mode:'dictation'}:{type:kind};
    const result=await transport('voice_send',{action});
    if(result?.accepted!==true)throw Error('invalid action receipt');
    if(mounted.current){if(kind==='stop')setAudio(false);if(kind==='start')setStarted(true);setStatus('命令已写入；请读取事件确认，写入不代表录音/停止已完成。');}
   }
  }catch{if(mounted.current)setStatus('原生操作未确认；不代表已停止，请显式关闭辅助程序。');}
  finally{pending.current=false;if(mounted.current)setBusy(false);}
 }
 const prepared=!!view.id&&['ready','recording'].includes(view.phase);
 const idle=state.phase==='ready'&&!state.transportPending&&!state.activeRequest&&!state.queued;
 return <details><summary>原生听写收音接线（默认关闭）</summary>
  <p>仅隔离设置验证。开始收音需要已正常授权的麦克风和显式有效模型；这里不请求权限。与其他原生会话互斥。停止原生收音不会取消已上传的 Node 识别，请另用取消当前请求及停止听写会话。页面卸载不代表停止。</p>
  <p role="status" data-native-dictation-status>{status}</p>
  <Button size="sm" disabled={busy||started||!prepared||!idle} onClick={()=>{void run('start');}}>开始原生听写收音</Button>
  <Button size="sm" disabled={busy||(!pump.current&&count!==0)||!started||!prepared||!idle} onClick={()=>{void run('pump');}}>连续接收并识别片段</Button>
  <Button size="sm" disabled={!busy} onClick={()=>pump.current?.pause()}>暂停自动接线（不代表停止收音）</Button>
  <Button size="sm" disabled={actionBusy||!started||!view.id} onClick={()=>{void control('finish');}}>结束自动收音</Button>
  <Button size="sm" disabled={actionBusy||!view.id} onClick={()=>{void control('cancel');}}>关闭原生并请求取消听写</Button>
  <Button size="sm" disabled={busy||!view.id} onClick={()=>{void control('finish');}}>结束收音并生成片段</Button>
  <Button size="sm" disabled={busy||!!pump.current} onClick={()=>{void run('poll');}}>读取下一原生事件</Button>
  <Button size="sm" disabled={busy||!!pump.current||!audio||!prepared||!idle} onClick={()=>{void run('transfer');}}>上传完整片段至当前听写会话</Button>
  <Button size="sm" disabled={busy||!!pump.current||!ended||audio||!idle||!view.id||count<1||count>8} onClick={()=>{void run('finalize');}}>提交听写结束并生成结果</Button>
  <Button size="sm" disabled={actionBusy||!view.id} onClick={()=>{void control('cancel');}}>停止收音并取消听写</Button>
 </details>;
}

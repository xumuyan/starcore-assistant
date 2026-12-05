import React,{useRef,useState,useEffect} from 'react';
import {invoke} from '@tauri-apps/api/core';
import {Button} from './beui.jsx';
import {createVoiceLifecycle} from './voice-lifecycle.mjs';
export function VoiceControls({transport=invoke}){
 const [state,setState]=useState({phase:'disabled',microphone:false,revision:0,pending:false});
 const controller=useRef(null);
 useEffect(()=>{
  const owned=createVoiceLifecycle({invoke:transport,publish:setState});controller.current=owned;
  return ()=>{owned.dispose();if(controller.current===owned)controller.current=null;};
 },[transport]);
 const message=state.phase==='ready'?'包内辅助程序就绪，尚未收音。麦克风权限：'+(state.microphone?'已授权':'未授权；本操作不申请权限。'):state.phase==='uncertain'?'操作未确认；不代表辅助程序已关闭，请显式关闭后重试。':'原生辅助程序默认关闭。';
 return <section aria-label="原生语音辅助程序" data-voice-lifecycle>
  <p role="status" data-voice-phase={state.phase} data-voice-revision={state.revision}>{message}</p>
  <p>仅 debug 隔离验证；启用只检查包内辅助程序，不启用麦克风、播放或快捷键。页面卸载不冒充关闭确认，进程仍由 Rust 持有到显式关闭或应用退出。识别模型、音频运输及两模式闭环尚未接通。</p>
  <Button size="sm" data-voice-command="voice_open" disabled={state.pending||state.phase!=='disabled'} onClick={()=>{void controller.current?.run('voice_open');}}>启用原生辅助</Button>
  <Button size="sm" data-voice-command="voice_status" disabled={state.pending||state.phase==='disabled'} onClick={()=>{void controller.current?.run('voice_status');}}>检查原生状态</Button>
  <Button size="sm" data-voice-command="voice_close" disabled={state.pending} onClick={()=>{void controller.current?.run('voice_close');}}>关闭原生辅助</Button>
 </section>;
}

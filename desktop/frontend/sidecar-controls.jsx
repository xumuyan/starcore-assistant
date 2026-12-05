import React, { useState, useRef } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { VoiceControls } from './voice-controls.jsx';
import { RequestControls } from './request-controls.jsx';
import { Button } from './beui.jsx';

export function SidecarControls() {
  const pending = useRef(false);
  const [requests, setRequests] = useState(false);
  const [generation, setGeneration] = useState(0);
  const [result, setResult] = useState({ phase: "disabled", outcome: "", revision: 0 });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('T1 通信默认关闭；未接入语音、聊天或真实数据。');
  async function run(name) {
    if (pending.current) return;
    pending.current = true; setBusy(true);
    try {
      const state = await invoke(name);
      if (name === 'sidecar_stop' || name === 'sidecar_start') { setRequests(false); setGeneration(value => value + 1); }
      setResult(previous => ({ phase: state.phase, outcome: state.stopOutcome ?? "", revision: previous.revision + 1 }));
      setMessage(state.phase === 'service-checked' ? '隔离服务检查完成：空历史、外部能力关闭、数据库已关闭' : state.phase === 'ready' ? 'Node 通信已就绪（仅握手，业务服务未启动）' : state.stopOutcome === 'graceful' ? 'Node 已正常关闭并回收' : state.stopOutcome === 'forced' ? 'Node 超时后已强制结束；未确认优雅关闭' : state.stopOutcome === 'exited' ? 'Node 已退出并回收；未确认优雅关闭' : 'Node 未运行');
    } catch {
      setResult(previous => ({ phase: "error", outcome: "", revision: previous.revision + 1 }));
      setMessage('通信未确认：开发启动需配置 MOSS_T1_NODE；可停止后重试，不自动重启。');
    } finally { pending.current = false; setBusy(false); }
  }
  return <>
    <VoiceControls />
    <p role="status" data-sidecar-status data-phase={result.phase} data-outcome={result.outcome} data-revision={result.revision}>{message}</p>
    <div className="probe-actions">
      <Button size="sm" data-sidecar-command="sidecar_start" disabled={busy || requests} onClick={() => run('sidecar_start')}>启用 T1 通信</Button>
      <Button size="sm" data-sidecar-command="sidecar_ping" disabled={busy || requests} onClick={() => run('sidecar_ping')}>检查通信</Button>
      <Button size="sm" data-sidecar-command="sidecar_service_check" disabled={busy || requests} onClick={() => run('sidecar_service_check')}>检查本地服务</Button>
      <Button size="sm" data-sidecar-command="sidecar_stop" disabled={busy} onClick={() => run('sidecar_stop')}>停止通信</Button>
    </div>
    {!busy && ['ready', 'service-checked'].includes(result.phase) && <RequestControls key={generation} onOpen={() => setRequests(true)} />}
  </>;
}

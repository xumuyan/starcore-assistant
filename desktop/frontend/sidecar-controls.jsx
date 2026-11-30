import React, { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { Button } from './beui.jsx';

export function SidecarControls() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('T1 通信默认关闭；未接入语音、聊天或真实数据。');
  async function run(name) {
    if (busy) return;
    setBusy(true);
    try {
      const state = await invoke(name);
      setMessage(state.phase === 'service-checked' ? '隔离服务检查完成：空历史、外部能力关闭、数据库已关闭' : state.phase === 'ready' ? 'Node 通信已就绪（仅握手，业务服务未启动）' : 'Node 通信已停止');
    } catch {
      setMessage('通信未确认：开发启动需配置 MOSS_T1_NODE；可停止后重试，不自动重启。');
    } finally { setBusy(false); }
  }
  return <>
    <p role="status">{message}</p>
    <div className="probe-actions">
      <Button size="sm" disabled={busy} onClick={() => run('sidecar_start')}>启用 T1 通信</Button>
      <Button size="sm" disabled={busy} onClick={() => run('sidecar_ping')}>检查通信</Button>
      <Button size="sm" disabled={busy} onClick={() => run('sidecar_service_check')}>检查本地服务</Button>
      <Button size="sm" disabled={busy} onClick={() => run('sidecar_stop')}>停止通信</Button>
    </div>
  </>;
}

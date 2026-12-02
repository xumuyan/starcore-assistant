import React, { useState, useRef, useLayoutEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { Button } from './beui.jsx';
import { createRequestController } from './request-controller.mjs';

export function RequestControls({ onOpen }) {
  const [state, setState] = useState({ phase: 'disabled' });
  const [text, setText] = useState('');
  const [messages, setMessages] = useState([]);
  const controller = useRef(null);
  const shown = useRef(null);
  useLayoutEffect(() => {
    const current = createRequestController(invoke, next => {
      setState(next);
      if (next.event?.type === 'message') setMessages(previous => [...previous.filter(item => item.revision !== next.event.revision), next.event].slice(-32));
    }); controller.current = current;
    return () => { current.dispose(); controller.current = null; };
  }, []);
  useLayoutEffect(() => {
    const event = state.event;
    if (event && shown.current?.dataset.revision === String(event.revision)) {
      // Runs after React has committed the matching text to our DOM node.
      void controller.current?.commit(event);
    }
  }, [state.event]);
  async function open() { onOpen(); await controller.current?.open(); }
  const event = state.event;
  const content = event?.type === 'message' ? event.content : event?.type === 'state' ? event.name : event ? '本地服务错误' : '';
  return <section className="probe-request" aria-label="隔离文本验证" data-request-phase={state.phase} data-request-complete={state.completion?.outcome ?? ''} data-request-queued={state.queued ?? 0}>
    <p>隔离文本验证：不联网、不启用麦克风、不读取旧历史。</p>
    <Button size="sm" data-request-open disabled={state.phase !== 'disabled'} onClick={open}>打开隔离会话</Button>
    <form onSubmit={event => { event.preventDefault(); void controller.current?.text(text); }}>
      <label>测试文字<textarea data-request-text maxLength={8000} value={text} onChange={event => setText(event.target.value)} disabled={state.phase !== 'ready'} /></label>
      <Button size="sm" data-request-send type="submit" disabled={state.phase !== 'ready' || !!state.activeRequest || !!state.queued || !text.trim()}>发送</Button>
      <Button size="sm" type="button" data-request-cancel disabled={!state.activeRequest} onClick={() => { void controller.current?.cancel(); }}>取消当前请求</Button>
    </form>
    <p role="status">{state.phase === 'error' ? '会话未确认，请停止通信后重新启用。' : state.phase === 'ready' ? `隔离会话已打开；${state.activeRequest ? '处理中' : state.completion?.outcome ?? '等待输入'}` : '会话默认关闭'}</p>
    <div data-request-messages>{messages.map(item => <p key={item.revision} data-request-role={item.role}>{item.content}</p>)}</div>
    <p ref={shown} data-request-event data-revision={event?.revision ?? ''} aria-live="polite">{content}</p>
  </section>;
}

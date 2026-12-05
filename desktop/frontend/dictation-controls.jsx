import React, { useLayoutEffect, useRef, useState } from 'react';
import { Button } from './beui.jsx';
import { createResultCopy } from './dictation-view.mjs';
const labels = { disabled:'关闭', idle:'已启用，尚未准备', preparing:'等待准备确认', loading:'加载模型', ready:'识别会话已准备（尚未收音）', recording:'识别会话已准备（尚未收音）', transcribing:'正在识别', polishing:'正在处理', result:'识别结果已到达', error:'听写失败；保留已有结果', notice:'听写提示；保留已有结果', stopping:'等待停止确认', cancelled:'听写已取消', stopped:'停止请求已完成；重新使用需启用音频', uncertain:'状态未确认，请停止通信' };
export function DictationControls({ view, state, configure, prepare, stop, onPreparedIntent, onStopIntent, resultRef }) {
  const [copy, setCopy] = useState({phase:'idle',revision:null});
  const copier = useRef(null);
  useLayoutEffect(() => {
    const current=createResultCopy(text => {
      if (!navigator.clipboard?.writeText) throw Error('clipboard unavailable');
      return navigator.clipboard.writeText(text);
    }, setCopy); copier.current=current;
    return () => { current.dispose(); copier.current=null; };
  }, []);
  const idle = state.phase === 'ready' && !state.transportPending && !state.activeRequest && !state.queued;
  return <details><summary>本会话独立听写（默认关闭）</summary>
    <p>复用旧听写内核，不进入聊天。当前仅识别会话控制，尚未连接麦克风、右 Ctrl、Esc 或跨应用插入；准备成功不代表正在录音。</p>
    <p role="status" data-dictation-status data-dictation-phase={view.phase}>{labels[view.phase] ?? '听写状态未确认'}</p>
    <Button size="sm" data-dictation-enable disabled={!idle || view.enabled} onClick={() => configure(true)}>启用独立听写</Button>
    <Button size="sm" data-dictation-disable disabled={!idle || !view.enabled || !!view.id} onClick={() => configure(false)}>关闭独立听写</Button>
    <Button size="sm" data-dictation-prepare disabled={!idle || !view.enabled || !!view.id || view.phase!=='idle'} onClick={() => { const id=crypto.randomUUID(); onPreparedIntent(id); void prepare(id); }}>准备识别会话（不收音）</Button>
    <Button size="sm" data-dictation-stop disabled={state.phase !== 'ready' || !view.id || view.phase==='stopping'} onClick={() => { onStopIntent(); void stop(); }}>停止听写会话</Button>
    <section ref={resultRef} data-dictation-result data-dictation-revision={view.revision ?? ''} aria-label="独立听写结果">
      <p style={{whiteSpace:'pre-wrap'}}>{view.text || '尚无识别结果'}</p>
      <Button size="sm" data-dictation-copy disabled={!view.text || copy.phase==='copying'} onClick={() => { void copier.current?.copy(view.text, view.revision); }}>复制识别结果</Button>
      <p role="status">{copy.revision === view.revision ? ({copying:'正在复制',copied:'已复制',failed:'复制失败，请手动选择上方结果复制'})[copy.phase] : ''}</p>
    </section>
  </details>;
}

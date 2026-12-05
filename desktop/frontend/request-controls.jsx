import { NativeDictationControls } from './native-dictation-controls.jsx';
import { DictationControls } from './dictation-controls.jsx';
import { initialDictationView, reduceDictationView, settleDictationStop, beginDictationPrepare, failDictationPrepare } from './dictation-view.mjs';
import { validAudioConfiguration } from '../audio-configuration.mjs';
import { validHistoryQuery } from '../history-query.mjs';
import React, { useState, useRef, useLayoutEffect } from 'react';
import { flushSync } from 'react-dom';
import { invoke } from '@tauri-apps/api/core';
import { Button } from './beui.jsx';
import { createRendererTrace } from './request-renderer-trace.mjs';
import { validChatOptions } from '../chat-configuration.mjs';
import { createHistoryNavigation } from './history-navigation.mjs';
import { createRequestController } from './request-controller.mjs';

export function RequestControls({ onOpen }) {
  const [dictation, setDictation] = useState(initialDictationView);
  const dictationShown = useRef(null);
  const dictationRequest = useRef(null);
  const stoppingTask=useRef(null);
  function beginStop(id){setDictation(view=>view.id===id?{...view,phase:'stopping'}:view);}
  function endStop(id,ok){setDictation(view=>settleDictationStop(view,id,ok));if(ok)setAudioStatus('关闭');}
  function stopVisibleDictation(){
    if(stoppingTask.current)return stoppingTask.current;
    const id=dictation.id,owner=controller.current;if(!id||!owner)return Promise.resolve(false);
    beginStop(id);
    const task=owner.stopDictationAndDrain().then(ok=>{if(controller.current===owner)endStop(id,ok);return ok;},()=>{if(controller.current===owner)endStop(id,false);return false;}).finally(()=>{if(stoppingTask.current===task)stoppingTask.current=null;});
    stoppingTask.current=task;return task;
  }
  const [state, setState] = useState({ phase: 'disabled' });
  const [retained, setRetained] = useState('');
  const [storageRevision, setStorageRevision] = useState('');
  const [inventory, setInventory] = useState(null);
  const [inventoryStatus, setInventoryStatus] = useState('尚未查询');
  const inventoryRequest = useRef(null);
  const inventoryShown = useRef(null);
  const [resume, setResume] = useState('');
  const [text, setText] = useState('');
  const [clearConfirmation, setClearConfirmation] = useState('');
  const [historyQuery, setHistoryQuery] = useState('');
  const [detail, setDetail] = useState(null);
  const detailShown = useRef(null);
  const [history, setHistory] = useState(null);
  const navigation = useRef(createHistoryNavigation());
  const [historyNavigation, setHistoryNavigation] = useState(navigation.current.snapshot());
  const [historyError, setHistoryError] = useState(false);
  const [audioStatus, setAudioStatus] = useState('关闭');
  const [audioModel, setAudioModel] = useState('');
  const audioRequest = useRef(null);
  const [network, setNetwork] = useState('关闭');
  const [key, setKey] = useState('');
  const [model, setModel] = useState('gpt-6-astra');
  const [messages, setMessages] = useState([]);
  const controller = useRef(null);
  const trace = useRef(createRendererTrace(invoke, new URLSearchParams(location.search).get('sidecarCheck') === '1'));
  const shown = useRef(null);
  const historyShown = useRef(null);
  useLayoutEffect(() => {
    const current = createRequestController(invoke, next => {
      // Commit one complete snapshot while the IPC response task is running.
      // ACK remains in the matching layout effect, never before DOM commit.
      flushSync(() => {
      setState(next);
      if (dictationRequest.current === 'pending' && next.activeRequest) dictationRequest.current = next.activeRequest;
      if (next.event) setDictation(view => reduceDictationView(view, next.event));
      if (next.completion?.request === dictationRequest.current) {
        if (next.completion.outcome !== 'completed') setDictation(view => view.phase==='stopping'?view:({...view, phase:'uncertain'}));
        dictationRequest.current = null;
      }
      if (next.phase === 'error') setDictation(view => ({...view, phase:'uncertain'}));
      if (audioRequest.current === 'pending' && next.activeRequest) audioRequest.current = next.activeRequest;
      if (next.event?.name === 'audio-enabled') setAudioStatus('已启用');
      if (next.event?.name === 'audio-disabled') setAudioStatus('关闭');
      if (next.completion?.request === audioRequest.current && next.completion.outcome !== 'completed') { setAudioStatus('未启用或状态未确认，请停止通信'); audioRequest.current = null; }
      if (next.phase === 'error') setAudioStatus('通信未确认，请停止通信');
      if (inventoryRequest.current === 'pending' && next.activeRequest) inventoryRequest.current = next.activeRequest;
      if (next.event?.type === 'inventory') { setInventory(next.event); setInventoryStatus('仅目录布局，未认证；选择不会恢复'); }
      if (next.completion?.request === inventoryRequest.current && next.completion.outcome !== 'completed') { setInventory(null); setInventoryStatus('查询未完成，不代表没有记录'); inventoryRequest.current = null; }
      if (next.phase === 'error') { setInventory(null); setInventoryStatus('通信未确认，不代表没有记录'); }

      if (next.event?.type === 'storage') { setRetained(next.event.id); setStorageRevision(String(next.event.revision)); }
      if (next.event?.type === 'historydetail') { setDetail(next.event); setHistoryError(false); }
      if (next.event?.type === 'history') { const view = navigation.current.accept(next.event); setHistory(view.page); setHistoryNavigation(view); setHistoryError(false); }
      if (next.completion?.outcome === 'failed' || next.phase === 'error') setHistoryError(true);
      if (next.event?.name === 'history-cleared') { setMessages([]); setHistory(null); setDetail(null); setHistoryQuery(''); setHistoryNavigation(navigation.current.reset()); setClearConfirmation(''); }
      if (next.event?.name === 'network-enabled') setNetwork('已启用');
      if (next.event?.name === 'network-disabled') setNetwork('关闭');
      if (next.phase === 'error') setNetwork('未确认，请停止通信');
      if (next.event?.type === 'message') setMessages(previous => [...previous.filter(item => item.revision !== next.event.revision), next.event].slice(-32));
      });
    }, { trace: trace.current }); controller.current = current;
    return () => { current.dispose(); controller.current = null; };
  }, []);
  useLayoutEffect(() => {
    const event = state.event;
    if (event) trace.current('layout', event.type);
    if (event && shown.current?.dataset.revision === String(event.revision)
      && (event.type !== 'dictationResult' || dictationShown.current?.dataset.dictationRevision === String(event.revision))
      && (event.type !== 'inventory' || inventoryShown.current?.dataset.inventoryRevision === String(event.revision))
      && (event.type !== 'historydetail' || detailShown.current?.dataset.detailRevision === String(event.revision))
      && (event.type !== 'history' || historyShown.current?.dataset.historyRevision === String(event.revision))) {
      // Runs after React has committed the matching text to our DOM node.
      void controller.current?.commit(event);
    }
  }, [state.event]);
  async function open() { onOpen(); await controller.current?.open(); }
  const validConfiguration = validChatOptions({ enabled: true, key, model });
  const validModel = validChatOptions({ enabled: false, key: '', model });
  const event = state.event;
  const content = event?.type === 'dictationResult' ? event.text : event?.type?.startsWith('dictation') ? '独立听写状态已更新' : event?.type === 'inventory' ? '隔离候选清单已读取（未认证）' : event?.type === 'storage' ? `当前隔离编号：${event.id}` : event?.type === 'historydetail' ? '当前记录分段已读取' : event?.type === 'history' ? '当前会话历史已读取' : event?.type === 'message' ? event.content : event?.type === 'state' ? event.name : event ? '本地服务错误' : '';
  return <section className="probe-request" aria-label="隔离文本验证" data-request-audio={audioStatus} data-request-network={network} data-request-phase={state.phase} data-request-transport-pending={state.transportPending ? 'true' : 'false'} data-request-active={state.activeRequest ?? ''} data-request-completion-id={state.completion?.request ?? ''} data-request-complete={state.completion?.outcome ?? ''} data-request-queued={state.queued ?? 0}>
    <p>隔离文本验证：默认不联网；不启用麦克风、不读取旧历史。</p>
    <Button size="sm" data-request-open disabled={state.phase !== 'disabled'} onClick={open}>打开隔离会话</Button>
    <details><summary>隔离会话恢复（显式编号）</summary>
      <p>仅此验证壳的隔离记录，不扫描旧产品或猜测最近记录。停止通信不删除记录。校验失败不替换当前会话；取消可能发生在切换之后，不保证回滚，请重新查询编号。</p>
      <p>当前隔离编号：<span data-request-storage data-storage-revision={storageRevision}>{retained || '尚未确认'}</span></p>
      <Button size="sm" data-storage-query disabled={state.phase !== 'ready' || state.transportPending || !!state.activeRequest || !!state.queued} onClick={() => { void controller.current?.storage(); }}>查询当前编号</Button>
      <Button size="sm" data-inventory-query disabled={state.phase !== 'ready' || state.transportPending || !!state.activeRequest || !!state.queued || network !== '关闭'} onClick={() => {
        inventoryRequest.current = 'pending'; setInventory(null); setResume(''); setInventoryStatus('正在查询；取消仍需等待实际收尾');
        void controller.current?.inventory();
      }}>查询此隔离根的候选记录</Button>
      <section ref={inventoryShown} data-request-inventory data-inventory-revision={inventory?.revision ?? ''} aria-label="未认证恢复候选">
        <p role="status">{inventoryStatus}{inventory?.candidates.length === 0 ? '；未发现匹配编号' : ''}</p>
        <label>选择编号（不会自动恢复）<select data-inventory-select value={resume} disabled={!inventory || state.phase !== 'ready' || state.transportPending || !!state.activeRequest || !!state.queued || network !== '关闭'} onChange={event => setResume(event.target.value)}>
          <option value="">请选择；不默认选择最新</option>
          {resume && !inventory?.candidates.some(row => row.id === resume) && <option value={resume}>{resume}（手工输入）</option>}
          {inventory?.candidates.map(row => <option key={row.id} value={row.id} disabled={['unsupported', 'unavailable'].includes(row.layout)}>{row.id} · {({database:'数据库布局',journal:'回滚日志布局',wal:'WAL布局',unsupported:'不支持布局',unavailable:'不可检查'})[row.layout]} · 未认证</option>)}
        </select></label>
        <p>清单不是实时快照；最多检查256个根目录项、64个候选。只列编号及布局，不读取密钥或聊天，不代表能恢复；失败不是空清单。选定后仍须单独点击恢复并重新完整认证。不扫描生产数据或回收临时残留。</p>
      </section>
      <label>要恢复的隔离编号<input data-storage-id value={resume} maxLength={14} onChange={event => setResume(event.target.value)} /></label>
      <Button size="sm" data-storage-restore disabled={state.phase !== 'ready' || state.transportPending || !!state.activeRequest || !!state.queued || network !== '关闭' || !/^service-[A-Za-z0-9]{6}$/.test(resume)} onClick={() => {
        setRetained(''); setStorageRevision(''); setHistory(null); setDetail(null); setHistoryQuery(''); setClearConfirmation(''); setHistoryNavigation(navigation.current.reset()); setMessages([]); setKey(''); setText('');
        void controller.current?.restore(resume);
      }}>关闭联网后恢复此编号</Button>
      <Button size="sm" data-storage-recover disabled={state.phase !== 'ready' || state.transportPending || !!state.activeRequest || !!state.queued || network !== '关闭' || !/^service-[A-Za-z0-9]{6}$/.test(resume) || resume === retained} onClick={() => {
        setRetained(''); setStorageRevision(''); setHistory(null); setDetail(null); setHistoryQuery(''); setClearConfirmation(''); setHistoryNavigation(navigation.current.reset()); setMessages([]); setKey(''); setText('');
        void controller.current?.recover(resume);
      }}>保留原库，从回滚日志/WAL恢复副本</Button>
      <p>仅离线且非当前编号；原库和日志不改动。支持完整rollback journal或WAL；WAL校验失败或尾部不完整会拒绝，不静默丢弃记录；SHM仅在副本重建。副本完整认证后切换到新编号；取消可能发生在副本保留或切换之后，不等于回滚。异常进程退出可能留下recovery临时目录，不自动扫描或删除。</p>
      <p>恢复会逐批认证全部密文，可取消；支持上限为64 MiB数据库、5万条、单条密文256 KiB及10秒校验预算，超限拒绝而不截断原记录。认证在独立工作线程执行，取消或超时请求终止后仍等待实际退出；系统I/O阻塞不保证即时终止；不是崩溃修复或旧数据迁移。恢复后联网仍关闭；以后启用联网会发送恢复的上下文，可能产生费用。</p>
    </details>
    <details><summary>本会话音频设置（默认关闭）</summary>
      <p>仅本隔离会话使用，不保存路径、不扫描真实模型，不申请麦克风权限。目前默认服务缺少ASR工厂，启用会失败；此入口不代表语音已可用。</p>
      <label>模型绝对路径<input data-audio-model autoComplete="off" maxLength={4096} value={audioModel} onChange={event => setAudioModel(event.target.value)} /></label>
      <p role="status">本会话音频：{audioStatus}</p>
      <Button size="sm" data-audio-enable disabled={state.phase !== 'ready' || state.transportPending || !!state.activeRequest || !!state.queued || !validAudioConfiguration({ enabled: true, modelPath: audioModel })} onClick={() => {
        const modelPath = audioModel; setAudioModel(''); audioRequest.current = 'pending'; setAudioStatus('等待服务确认');
        void controller.current?.configureAudio({ enabled: true, modelPath });
      }}>尝试启用本会话音频</Button>
      <Button size="sm" data-audio-disable disabled={state.phase !== 'ready' || state.transportPending || !!state.activeRequest || !!state.queued} onClick={() => {
        setAudioModel(''); audioRequest.current = 'pending'; setAudioStatus('等待服务确认');
        void controller.current?.configureAudio({ enabled: false, modelPath: '' });
      }}>关闭本会话音频</Button>
      <p>仅服务成功事件确认启用或关闭。失败不代表原生资源已释放；可停止通信结束隔离会话。</p>
    </details>
    <NativeDictationControls key={dictation.id??'no-session'} onStopping={beginStop} onStopped={endStop} stopNode={()=>controller.current?.stopDictationAndDrain()} view={dictation} state={state} transfer={id=>controller.current?.nativeAudio(id,true)} finish={(id,count)=>controller.current?.finishDictation(id,count)} />
    <DictationControls view={dictation} state={state} resultRef={dictationShown}
      configure={enabled => { dictationRequest.current='pending'; void controller.current?.configureDictation(enabled); }}
      prepare={async id => {const owner=controller.current;try{const ok=await owner?.prepareDictation(id);if(!ok&&controller.current===owner)setDictation(view=>failDictationPrepare(view,id));return ok;}catch{if(controller.current===owner)setDictation(view=>failDictationPrepare(view,id));return false;}}}
      stop={stopVisibleDictation}
      onPreparedIntent={id => { dictationRequest.current='pending'; setDictation(view=>beginDictationPrepare(view,id)); }}
      onStopIntent={() => {}} />
    <p>本会话联网：{network}</p>
    <details><summary>会话联网设置（默认关闭）</summary>
      <p>仅向 https://api.yunqiao.me/v1 发送后续文字及本会话上下文，可能产生费用。密钥不保存；停止通信后失效。此设置不启用语音、Codex或提醒。</p>
      <label>云桥密钥<input data-request-key type="password" autoComplete="off" maxLength={4096} value={key} onChange={event => setKey(event.target.value)} /></label>
      <label>聊天模型<input data-request-model aria-invalid={!validModel} maxLength={100} value={model} onChange={event => setModel(event.target.value)} /></label>
      <p data-request-config-validation role="status">{!validModel ? '模型须为1–100个英文字母、数字或 . _ : / -；仍可关闭联网。' : key && !validConfiguration ? '密钥须为1–4096个可见ASCII字符，不含空格或换行。' : '密钥仅用于本会话，不自动修剪或保存。'}</p>
      <Button size="sm" data-request-enable disabled={state.phase !== 'ready' || state.transportPending || !!state.activeRequest || !!state.queued || !validConfiguration} onClick={() => { const value = key; setKey(''); void controller.current?.configure({ enabled: true, key: value, model }); }}>启用本会话联网</Button>
      <Button size="sm" data-request-disable disabled={state.phase !== 'ready' || state.transportPending || !!state.activeRequest || !!state.queued} onClick={() => { setKey(''); void controller.current?.configure({ enabled: false, key: '', model: validModel ? model : 'gpt-6-astra' }); }}>关闭本会话联网</Button>
    </details>
    <form onSubmit={event => { event.preventDefault(); void controller.current?.text(text); }}>
      <label>测试文字<textarea data-request-text maxLength={8000} value={text} onChange={event => setText(event.target.value)} disabled={state.phase !== 'ready'} /></label>
      <Button size="sm" data-request-send type="submit" disabled={state.phase !== 'ready' || state.transportPending || !!state.activeRequest || !!state.queued || !text.trim()}>发送</Button>
      <Button size="sm" type="button" data-request-cancel disabled={!state.activeRequest} onClick={() => { void controller.current?.cancel(); }}>取消当前请求</Button>
    </form>
    <p role="status">{state.phase === 'error' ? '会话未确认，请停止通信后重新启用。' : state.phase === 'ready' ? `隔离会话已打开；${state.activeRequest ? '处理中' : state.completion?.outcome ?? '等待输入'}` : '会话默认关闭'}</p>
    <div data-request-messages>{messages.map(item => <p key={item.revision} data-request-role={item.role}>{item.content}</p>)}</div>
    <section ref={historyShown} aria-label="当前会话加密历史" data-request-history data-history-revision={history?.revision ?? ''} data-history-before={history?.before ?? ''} data-history-query={history?.query ?? ''}>
      <h3>当前会话历史</h3><p>仅当前隔离会话，尚未接入旧产品历史；每页最多4条，单条预览最多1000个字符，原记录不修改。</p>
      <details><summary>清空当前隔离会话</summary>
        <p>先关闭联网并查询当前编号，再输入该编号确认。仅删除当前隔离数据库中的聊天记录；不删除其他会话、密钥、备份或旧产品数据。不能撤销，取消不保证回滚；不是磁盘安全擦除。失败可能已部分生效，请重新读取历史，不要自动重试。</p>
        <label>输入当前隔离编号确认<input data-history-clear-confirm value={clearConfirmation} maxLength={14} onChange={event => setClearConfirmation(event.target.value)} /></label>
        <Button size="sm" data-history-clear disabled={state.phase !== 'ready' || state.transportPending || !!state.activeRequest || !!state.queued || network !== '关闭' || !retained || clearConfirmation !== retained} onClick={() => { void controller.current?.clearHistory(retained, clearConfirmation === retained); }}>确认清空当前隔离会话</Button>
      </details>
      <label>本会话历史关键词<input data-history-query-input maxLength={200} value={historyQuery} onChange={event => setHistoryQuery(event.target.value)} aria-invalid={!validHistoryQuery(historyQuery)} /></label>
      <Button size="sm" data-history-search disabled={state.phase !== 'ready' || state.transportPending || !!state.activeRequest || !!state.queued || !historyQuery || !validHistoryQuery(historyQuery)} onClick={() => { void controller.current?.history(Number.MAX_SAFE_INTEGER, historyQuery); }}>搜索本会话</Button>
      <p>仅显式搜索当前隔离会话；不联网、不建明文索引。每次最多扫描64条、1 MiB密文，单条超过256 KiB会失败；最多显示4条匹配。关键词最长200个UTF-16单位，不含控制字符，按不区分大小写的字面子串匹配，不自动修剪。没有匹配但仍有更早游标时，请继续搜索；分页不是数据库快照。</p>
      {history?.query && <p>当前结果关键词：{history.query}</p>}
      <Button size="sm" data-history-load disabled={state.phase !== 'ready' || state.transportPending || !!state.activeRequest || !!state.queued} onClick={() => { void controller.current?.history(); }}>读取最新记录</Button>
      <Button size="sm" data-history-older disabled={state.phase !== 'ready' || state.transportPending || !!state.activeRequest || !!state.queued || !history?.next} onClick={() => { void controller.current?.history(history.next, history.query ?? ''); }}>更早记录</Button>
      <Button size="sm" data-history-newer disabled={state.phase !== 'ready' || state.transportPending || !!state.activeRequest || !!state.queued || !historyNavigation.newer} onClick={() => { void controller.current?.history(historyNavigation.newer, history?.query ?? ''); }}>返回较新记录</Button>
      {historyNavigation.truncated && <p role="status">仅保留最近64步返回路径；仍可继续查看更早记录或重新读取最新记录。</p>}
      <p role="status">{historyError ? '操作失败，历史可能未更新；不是空历史。' : !history ? '尚未读取' : history.messages.length ? '已读取当前页' : history.query && history.next ? '本批未找到匹配，仍可继续更早搜索' : history.query ? '已扫描到底，本页无匹配' : '当前页没有记录'}</p>
      <div data-history-rows>{history?.messages.map(row => <p key={row.id} data-history-role={row.role}><span data-history-preview>{row.role === 'user' ? '用户：' : '助理：'}{row.content}{row.truncated ? '（预览已截断，原记录保留）' : ''}</span><Button size="sm" data-history-detail={row.id} disabled={state.phase !== 'ready' || state.transportPending || !!state.activeRequest || !!state.queued} onClick={() => { void controller.current?.historyDetail(row.id); }}>分段阅读全文</Button></p>)}</div>
      <section ref={detailShown} aria-label="当前记录分段正文" data-history-detail-view data-detail-revision={detail?.revision ?? ''} data-detail-offset={detail?.detail.offset ?? ''}>
        <p>仅显式读取当前隔离会话中的单条记录；每段最多1000个Unicode码点，单条密文上限256 KiB。只保留当前段，不自动加载、复制或联网；每段重新读取，不是数据库快照。失败保留先前段并显示操作失败，不代表记录为空。</p>
        {detail && <><p>记录{detail.detail.row} · {detail.detail.role === 'user' ? '用户' : '助理'} · 起点{detail.detail.offset} / 共{detail.detail.total}个码点</p>
          <pre data-history-detail-content style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{detail.detail.content}</pre>
          <Button size="sm" data-detail-previous disabled={state.phase !== 'ready' || state.transportPending || !!state.activeRequest || !!state.queued || detail.detail.offset === 0} onClick={() => { void controller.current?.historyDetail(detail.detail.row, detail.detail.offset - 1000); }}>上一段</Button>
          <Button size="sm" data-detail-next disabled={state.phase !== 'ready' || state.transportPending || !!state.activeRequest || !!state.queued || detail.detail.next === null} onClick={() => { void controller.current?.historyDetail(detail.detail.row, detail.detail.next); }}>下一段</Button>
          <Button size="sm" data-detail-close disabled={state.transportPending || !!state.activeRequest || !!state.queued} onClick={() => setDetail(null)}>收起正文</Button></>}
      </section>
    </section>
    <p ref={shown} data-request-event data-revision={event?.revision ?? ''} aria-live="polite">{content}</p>
  </section>;
}

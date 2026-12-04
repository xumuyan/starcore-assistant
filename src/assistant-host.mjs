import { resolveDefaultBrowser, openDefaultBrowser } from './assistant-browser-default.mjs';
import { openBrowserURL } from './assistant-browser-open.mjs';
import {createAssistantOutputBudget} from './assistant-output-budget.mjs';
import {createAssistantPending} from './assistant-pending.mjs';
import {finishAssistantOutput} from './assistant-output.mjs';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {CodexTaskStatus} from './codex-task-status.mjs';
import {createAssistantInput} from './assistant-input.mjs';
import { AssistantService } from './assistant-service.mjs';
import { LocalASR } from './assistant-asr.mjs';
import { setAssistantListening } from './assistant-listening.mjs';
import { AssistantDictationHost } from './assistant-dictation-host.mjs';
import { CompletionVoiceReminder } from './assistant-reminder.mjs';

process.umask(0o077);
let outputFailed = false, inputFailed = false, capacityFailed = false, finishingOutput = false, outputTerminated = false;
// Keep broken-pipe errors from skipping owned work/resource cleanup.
process.stdout.on('error', () => { outputFailed = true; shutdown(); });
// A terminal output channel cannot deliver future responses even without EPIPE.
// Only the host's final end(), after all producers settle, is intentional.
for (const terminal of ['finish', 'close']) process.stdout.on(terminal, () => {
  outputTerminated = true;
  if (!finishingOutput) { outputFailed = true; shutdown(); }
});
const output = createAssistantOutputBudget(process.stdout, {
  onFailure: () => { outputFailed = true; shutdown(); },
});
const emit = event => { if (!outputFailed) output.emit(event); };
const taskStatus = new CodexTaskStatus(join(homedir(), '.codex/state_5.sqlite'));
const asr = new LocalASR();
const assistant = new AssistantService({ emit, asr, openBrowser: (url, options) => openBrowserURL(url, { ...options, openDefault: ({signal}) => openDefaultBrowser({helper: process.env.MOSS_BROWSER_RESOLVER, signal}), resolveDefault: ({signal}) => resolveDefaultBrowser({helper: process.env.MOSS_BROWSER_RESOLVER, signal}) }) });
const dictation = new AssistantDictationHost({ assistant, asr, emit });
const reminder = new CompletionVoiceReminder({ service: assistant, isBusy: () => dictation.active });
// Each operation handles its own concurrency. Abort/listen/stop must be able to
// arrive during inference or an HTTP request; do not serialize the input stream.
let closing = false;
const pending = createAssistantPending({
  onError: error => {
    if (!closing) emit({ type: 'error', message: error?.message || '本机助理操作失败，请检查配置后再试' });
  },
  onOverflow: () => { capacityFailed = true; shutdown(); },
});
const input = createAssistantInput(process.stdin);
input.on('failure', () => { inputFailed = true; shutdown(); });
input.on('line', line => {
  if (closing || line.length > 3 * 1024 * 1024) return;
  pending.run(async () => {
    const event = JSON.parse(line);
    // Preserve synchronous ownership of original text/audio before the next line.
    const handled = dictation.handle(event);
    if (handled === true || (handled && await handled)) return;
    switch (event.type) {
      case 'tasks': emit(taskStatus.snapshot()); break;
      case 'configure': await assistant.configure(event.settings, event.keys); break;
      case 'listen': await setAssistantListening(assistant, event.enabled, emit); break;
      case 'audio': await assistant.audio(event.audio); break;
      case 'text': await assistant.text(event.text, event.mode); break;
      case 'cancel': assistant.cancel(); assistant.wake.activate(); break;
      case 'sleep': assistant.sleep(); break;
      case 'clear': assistant.clear(); break;
      case 'targets': assistant.targets(); break;
      case 'latest': assistant.latest(); break;
      case 'historyPage': assistant.historyPage(event.before, event.query); break;
      case 'previewVoice': await assistant.previewVoice(); break;
      case 'activate': assistant.wake.activate(); assistant.state('listening', '请说，我在听'); break;
      case 'playbackEnded': assistant.playing = false; assistant.wake.activate(); assistant.state(assistant.listening ? 'listening' : 'idle', assistant.listening ? '可以继续说' : '播放结束'); break;
    }
  });
});
const timer = setInterval(() => { assistant.tick(); pending.run(() => reminder.tick()); }, 1000);
timer.unref();
// A lost response channel retires the host even while stdin remains open.
// EOF and output failure share one idempotent cancellation/drain path.
function shutdown() {
  if (closing) return;
  closing = true;
  pending.stop();
  input.stop();
  clearInterval(timer);
  // Pending Promises alone do not keep Node alive after stdin EOF.
  const draining = setInterval(() => {}, 1000);
  assistant.listening = false;
  let code = 0;
  // A failed cancellation must not skip other owners or release active work.
  // Attempt each independent step once and report failure after draining.
  const cancellations = [];
  for (const cancel of [() => dictation.cancel(), () => taskStatus.close(), () => assistant.cancel()]) {
    // Observe rejection immediately, before any work drain can yield.
    try { cancellations.push(Promise.resolve(cancel()).catch(() => { code = 1; })); } catch { code = 1; }
  }
  // Cancellation invalidates effects; it does not settle native/HTTP work.
  // Keep memory and ASR alive until every accepted operation has returned.
  (async () => {
    await pending.drain();
    // A rejected work drain is a failed shutdown, not permission to abandon
    // other cancellation settlements or independent resource cleanup.
    try { await dictation.drain(); } catch { code = 1; }
    await Promise.all(cancellations);
    try { await asr.dispose(); } catch { code = 1; }
    try { assistant.memory.close(); } catch { code = 1; }
    finishingOutput = true;
    try { if (!outputTerminated) await finishAssistantOutput(process.stdout); } catch { code = 1; }
    if (outputFailed || inputFailed || capacityFailed) code = 1;
    clearInterval(draining);
    process.exit(code);
  })();
}
input.on('close', shutdown);

import { setImmediate as yieldTurn } from 'node:timers/promises';

// The retained accumulator is bounded; fetch chunks, native buffers and the
// later base64/event representation are separate allocations, not an RSS cap.
export const SPEECH_BODY_LIMIT = 20 * 1024 * 1024;
export async function readSpeechBody(response, signal) {
  let reader, buffer, size = 0, reads = 0, ended = false, failed = false, failure;
  try {
    reader = response.body?.getReader();
    if (!response.ok) throw new Error(`Fish Audio 请求失败（HTTP ${response.status}）`);
    if (!reader) throw new Error('语音响应流不可用');
    while (true) {
      // Even already-resolved empty reads must allow timers and cancellation
      // callbacks to run. This is a scheduling bound, not a wall-clock SLA.
      if (reads === 64) { await yieldTurn(); reads = 0; }
      signal?.throwIfAborted();
      reads++;
      const {done, value} = await reader.read();
      signal?.throwIfAborted();
      if (done) { ended = true; break; }
      if (!(value instanceof Uint8Array)) throw new Error('语音响应格式异常');
      if (value.byteLength > SPEECH_BODY_LIMIT - size) throw new Error('语音响应大小异常');
      if (!value.byteLength) continue;
      buffer ??= Buffer.allocUnsafe(SPEECH_BODY_LIMIT);
      buffer.set(value, size); size += value.byteLength;
    }
    if (!size) throw new Error('语音响应大小异常');
  } catch (error) { failed = true; failure = error; }
  finally {
    if (reader) {
      if (!ended) {
        try { await reader.cancel(); }
        catch (error) { if (!failed) { failed = true; failure = error; } }
      }
      try { reader.releaseLock(); }
      catch (error) { if (!failed) { failed = true; failure = error; } }
    }
  }
  if (failed) throw failure;
  return buffer.subarray(0, size);
}

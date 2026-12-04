import {EventEmitter} from 'node:events';
import {StringDecoder} from 'node:string_decoder';

const SLICE = 4096;
// Same UTF16-unit line limit and CR/LF/final-fragment semantics as the host's
// former readline gate, but discard oversized lines before the delimiter.
export function createAssistantInput(stream, {limit = 3 * 1024 * 1024} = {}) {
  if (!Number.isSafeInteger(limit) || limit < 1) throw new RangeError('invalid input limit');
  const input = new EventEmitter(), decoder = new StringDecoder('utf8');
  let parts = [], tail = '', length = 0, dropping = false, skipLF = false, stopped = false, ended = false;
  const clear = () => { parts = []; tail = ''; length = 0; };
  Object.defineProperties(input, {
    bufferedLength: {get: () => length},
    bufferedSegments: {get: () => parts.length + (tail ? 1 : 0)},
  });
  input.stop = () => { stopped = true; clear(); decoder.end(); };
  function append(text) {
    if (dropping || !text.length) return;
    if (length + text.length > limit) { clear(); dropping = true; return; }
    length += text.length;
    // Coalesce tiny chunks so the retained fragment count is bounded too.
    tail += text;
    if (tail.length >= SLICE) { parts.push(tail); tail = ''; }
  }
  function line() {
    const value = dropping ? null : parts.join('') + tail;
    clear(); dropping = false;
    if (value !== null) input.emit('line', value);
  }
  function consume(text) {
    let start = 0;
    for (let i = 0; i < text.length && !stopped; i++) {
      const char = text[i];
      if (skipLF) { skipLF = false; if (char === '\n') { start = i + 1; continue; } }
      if (char !== '\r' && char !== '\n') continue;
      append(text.slice(start, i)); skipLF = char === '\r';
      start = i + 1; line();
    }
    if (!stopped) append(text.slice(start));
  }
  function data(chunk) {
    // Limit temporary decoded strings independently of the source chunk size.
    for (let at = 0; at < chunk.length && !stopped; at += SLICE) {
      const slice = chunk.subarray(at, at + SLICE);
      consume(decoder.write(slice));
    }
  }
  function finish(failed = false) {
    if (ended) return;
    ended = true;
    input.stop();
    stream.off('data', data);
    if (failed) input.emit('failure');
    input.emit('close');
  }
  function end() {
    if (ended) return;
    // readline discards an incomplete UTF8 suffix at EOF (not invalid bytes
    // already decoded). Keep that compatibility rather than fabricate a line.
    decoder.end();
    if (!stopped && length) line();
    finish();
  }
  stream.on('data', data); stream.once('end', end);
  // A transport failure is not EOF: never dispatch its unterminated fragment.
  // Keep the error observer through close so late transport errors cannot crash
  // the owner while it is draining. Only the first terminal event is published.
  stream.on('error', () => finish(true));
  stream.once('close', () => finish(true));
  return input;
}

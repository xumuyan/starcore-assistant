import { REQUEST_LINE_LIMIT } from './request-session.mjs';
const decoder = new TextDecoder('utf-8', { fatal: true });
// One bounded response per caller command; no unsolicited event stream. If the
// pipe cannot accept a reply, retire instead of accumulating an unbounded queue.
export function dispatchRequest(bytes, session, output) {
  if (bytes.length > REQUEST_LINE_LIMIT) throw new Error('request too large');
  const input = JSON.parse(decoder.decode(bytes));
  const response = JSON.stringify(session.execute(input)) + '\n';
  if (Buffer.byteLength(response) > REQUEST_LINE_LIMIT || !output.write(response)) throw new Error('response backpressure');
}

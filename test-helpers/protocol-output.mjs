// Test-only stdout observation. Only complete newline-delimited responses count.
// StringDecoder retains split UTF8 bytes; this is observation, not wire validation.
import { StringDecoder } from 'node:string_decoder';
export function createProtocolOutput() {
  const decoder = new StringDecoder('utf8');
  let output = '';
  return {
    append(chunk) { output += decoder.write(chunk); },
    text() { return output; },
    lines() { return output.slice(0, output.lastIndexOf('\n') + 1).split('\n').slice(0, -1); },
  };
}

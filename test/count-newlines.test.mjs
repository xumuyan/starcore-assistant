import test from 'node:test';
import assert from 'node:assert/strict';
import {countNewlines} from '../test-helpers/count-newlines.mjs';

test('newline byte scan matches an independent byte loop on binary and Unicode boundaries', () => {
  const samples = [Buffer.alloc(0), Buffer.from('\n'), Buffer.from('\n\n\r\n'),
    Buffer.alloc(65536, 10), Buffer.alloc(65536, 120),
    Buffer.from('合成🙂\n末尾\r\n'), Buffer.from(Array.from({length: 65536}, (_, i) => i % 256))];
  for (const bytes of samples) {
    let expected = 0;
    for (const byte of bytes) if (byte === 10) expected++;
    assert.equal(countNewlines(bytes), expected);
    for (const size of [1, 7, 4096, 65536]) {
      let actual = 0;
      for (let at = 0; at < bytes.length; at += size) actual += countNewlines(bytes.subarray(at, at + size));
      assert.equal(actual, expected);
    }
  }
});

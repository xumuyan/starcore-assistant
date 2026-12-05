// One preallocated upload per request; no chunk list, arbitrary offsets or retries.
export const AUDIO_CHUNK_BYTES = 32768;
export function validAudioLength(bytes) {
  return Number.isSafeInteger(bytes) && bytes >= 3200 && bytes <= 1536000 && bytes % 4 === 0;
}
export function createAudioUpload(bytes) {
  if (!validAudioLength(bytes)) throw new Error('invalid audio length');
  let buffer = Buffer.alloc(bytes), offset = 0;
  return Object.freeze({
    append(position, data) {
      if (!buffer || position !== offset || !Number.isSafeInteger(position)) throw new Error('invalid audio offset');
      const expected = Math.min(AUDIO_CHUNK_BYTES, bytes - offset);
      if (!expected || typeof data !== 'string' || data.length !== 4 * Math.ceil(expected / 3)
          || !/^[A-Za-z0-9+/]*={0,2}$/.test(data)) throw new Error('invalid audio chunk');
      const chunk = Buffer.from(data, 'base64');
      if (chunk.length !== expected || chunk.toString('base64') !== data) throw new Error('invalid audio chunk');
      for (let i = 0; i < chunk.length; i += 4) {
        const sample = chunk.readFloatLE(i);
        if (!Number.isFinite(sample) || Math.abs(sample) > 2) throw new Error('invalid audio sample');
      }
      chunk.copy(buffer, offset); offset += chunk.length;
    },
    take() {
      if (!buffer || offset !== bytes) throw new Error('incomplete audio upload');
      const value = buffer.toString('base64'); buffer = undefined; return value;
    },
    discard() { buffer = undefined; },
  });
}

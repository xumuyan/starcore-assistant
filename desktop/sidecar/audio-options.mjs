import {isAbsolute} from 'node:path';
export function validAudioOptions(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).sort().join(',') === 'enabled,modelPath'
    && typeof value.enabled === 'boolean' && typeof value.modelPath === 'string'
    && (value.enabled ? value.modelPath.length <= 4096 && isAbsolute(value.modelPath) && !/[\x00-\x1f\x7f]/.test(value.modelPath) : value.modelPath === '');
}
// 16 kHz Float32 mono, same duration/sample bounds as LocalASR. Validate before
// allocating/queuing inference. A frame bound is not an IPC or total RSS bound.
export function validAudioFrame(value) {
  if (typeof value !== 'string' || value.length < 4268 || value.length > 2048000 || value.length % 4
      || !/^[A-Za-z0-9+/]*={0,2}$/.test(value)) return false;
  const bytes = Buffer.from(value, 'base64');
  if (bytes.length < 3200 || bytes.length > 1536000 || bytes.length % 4 || bytes.toString('base64') !== value) return false;
  for (let i=0;i<bytes.length;i+=4) {
    const sample=bytes.readFloatLE(i);
    if (!Number.isFinite(sample) || Math.abs(sample)>2) return false;
  }
  return true;
}

// Test-worker only. No keys, arguments, results or cipher instances retained.
export function instrumentRestoreCrypto(crypto, metrics) {
  const originals = [];
  function wrap(object, name) {
    const descriptor = Object.getOwnPropertyDescriptor(object, name);
    if (!descriptor || typeof descriptor.value !== 'function') throw new Error('unsupported crypto instrumentation');
    const original = descriptor.value;
    Object.defineProperty(object, name, { ...descriptor, value: function(...args) {
      return metrics.measure('crypto', original, this, args);
    } });
    originals.push([object, name, descriptor]);
  }
  function restore() {
    for (const [object, name, descriptor] of originals.splice(0).reverse()) Object.defineProperty(object, name, descriptor);
  }
  try {
    wrap(crypto, 'createDecipheriv');
    for (const name of ['setAAD', 'setAuthTag', 'update', 'final']) wrap(crypto.Decipheriv.prototype, name);
  } catch (error) { restore(); throw error; }
  return restore;
}

// Loaded only by the explicit test factory. Production entry/protocol unchanged.
import crypto from 'node:crypto';
import timers from 'node:timers/promises';
import { DatabaseSync, StatementSync } from 'node:sqlite';
import { syncBuiltinESMExports } from 'node:module';
import { createPhaseMetrics, createLifetimeMetrics } from './restore-phase-metrics.mjs';
import { instrumentRestoreCrypto } from './restore-phase-crypto.mjs';
const metrics = createPhaseMetrics();
const lifetime = createLifetimeMetrics();
function wrap(object, name, kind) {
  const original = object[name];
  object[name] = function(...args) {
    return metrics.measure(kind, original, this, args);
  };
}
for (const name of ['prepare', 'exec', 'close']) wrap(DatabaseSync.prototype, name, 'sqlite');
for (const name of ['get', 'all']) wrap(StatementSync.prototype, name, 'sqlite');
const iterate = StatementSync.prototype.iterate;
StatementSync.prototype.iterate = function(...args) {
  const iterator = Reflect.apply(iterate, this, args);
  wrap(iterator, 'next', 'sqlite'); wrap(iterator, 'return', 'sqlite');
  return iterator;
};
// These prototypes are local to this explicit test worker. A shared wrapper
// preserves receiver/arguments/return/throw and does not decorate each cipher.
instrumentRestoreCrypto(crypto, metrics);
const immediate = timers.setImmediate;
timers.setImmediate = function(...args) {
  const end = metrics.begin('yield');
  try { return Reflect.apply(immediate, this, args).finally(end); } catch (error) { end(); throw error; }
};
syncBuiltinESMExports();
// One partial sample plus final totals, fixed numeric facts only. Timer cannot
// keep worker alive and is not a deadline. Termination may suppress final facts.
const sample = setTimeout(() => process.stderr.write(metrics.line() + '\n'), 8000);
sample.unref();
process.once('beforeExit', () => { clearTimeout(sample); process.stderr.write(metrics.line() + '\n' + lifetime() + '\n'); });
await import('../desktop/sidecar/restore-worker-entry.mjs');

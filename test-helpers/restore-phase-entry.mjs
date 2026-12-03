// Loaded only by the explicit test factory. Production entry/protocol unchanged.
import crypto from 'node:crypto';
import timers from 'node:timers/promises';
import { DatabaseSync, StatementSync } from 'node:sqlite';
import { syncBuiltinESMExports } from 'node:module';
import { createPhaseMetrics } from './restore-phase-metrics.mjs';
const metrics = createPhaseMetrics();
function wrap(object, name, kind) {
  const original = object[name];
  object[name] = function(...args) {
    const end = metrics.begin(kind);
    try { return Reflect.apply(original, this, args); } finally { end(); }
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
const decipher = crypto.createDecipheriv;
crypto.createDecipheriv = function(...args) {
  const end = metrics.begin('crypto'); let result;
  try { result = Reflect.apply(decipher, this, args); } finally { end(); }
  for (const name of ['setAAD', 'setAuthTag', 'update', 'final']) wrap(result, name, 'crypto');
  return result;
};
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
process.once('beforeExit', () => { clearTimeout(sample); process.stderr.write(metrics.line() + '\n'); });
await import('../desktop/sidecar/restore-worker-entry.mjs');

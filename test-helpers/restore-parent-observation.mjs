// Test-only, fixed phase boundaries; no timer, worker hook or payload input.
// Thread CPU excludes restore workers; ELU active is NOT CPU time.
const phases = Object.freeze(['setup', 'populate', 'authenticate', 'over-limit', 'corrupt-over-limit', 'complete', 'closed']);
export function observeRestoreParent(report, {
  now = () => performance.now(), cpu = () => process.threadCpuUsage(),
  loop = () => performance.eventLoopUtilization(),
} = {}) {
  let index = 0, previous;
  function read(fn, fields) {
    try {
      const value = fn();
      const result = fields.map(field => field === null ? value : value[field]);
      return result.every(n => Number.isFinite(n) && n >= 0 && n <= Number.MAX_SAFE_INTEGER) ? result : null;
    } catch { return null; }
  }
  function difference(current, prior, scale = 1) {
    if (!current || !prior) return null;
    const values = current.map((n, i) => (n - prior[i]) / scale);
    return values.every(n => Number.isFinite(n) && n >= 0 && n <= 9999999) ? values.map(Math.round) : null;
  }
  return phase => {
    const expected = phases[index];
    // closed may follow cancellation from any boundary; all others are ordered.
    if (index >= phases.length || (phase !== expected && phase !== 'closed')) return;
    index = phase === 'closed' ? phases.length : index + 1;
    const current = {wall: read(now, [null]), cpu: read(cpu, ['user', 'system']), loop: read(loop, ['active', 'idle'])};
    if (previous) {
      const wall = difference(current.wall, previous.wall), usage = difference(current.cpu, previous.cpu, 1000), elu = difference(current.loop, previous.loop);
      const line = `RESTORE_PARENT_PHASE ${phase} wall=${wall ? wall[0] : 'unavailable'} cpu=${usage ? usage.join('/') : 'unavailable'} loop=${elu ? elu.join('/') : 'unavailable'}`;
      try { report(line); } catch {}
    }
    previous = current;
  };
}

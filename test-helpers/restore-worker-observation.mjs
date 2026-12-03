// Test-side observation only: never changes worker messages, deadlines or drain.
// Fixed facts only. Event-loop active time includes blocking I/O, not just CPU.
export function observeRestoreWorker(worker, report, {
  now = () => performance.now(), schedule = setTimeout, unschedule = clearTimeout,
} = {}) {
  const start = now(); let exited = false;
  const emit = (phase, extra = '') => {
    try { report(`RESTORE_WORKER_PHASE ${phase} ${Math.round(now() - start)}ms${extra}`); } catch {}
  };
  const milliseconds = value => Number.isFinite(value) && value >= 0 ? Math.round(value) : null;
  function sample() {
    if (exited) return;
    emit('sample');
    try {
      const usage = worker.performance.eventLoopUtilization();
      const active = milliseconds(usage.active), idle = milliseconds(usage.idle);
      if (active !== null && idle !== null) emit('loop', ` active=${active}ms idle=${idle}ms`);
    } catch { emit('loop-unavailable'); }
    try {
      void Promise.resolve(worker.cpuUsage()).then(usage => {
        if (exited) return;
        const user = milliseconds(usage.user / 1000), system = milliseconds(usage.system / 1000);
        if (user !== null && system !== null) emit('cpu', ` user=${user}ms system=${system}ms`);
      }).catch(() => { if (!exited) emit('cpu-unavailable'); });
    } catch { emit('cpu-unavailable'); }
  }
  const online = () => emit('online');
  // Do not inspect or serialize receipt, error, thread ID, path or workerData.
  const receipt = () => emit('receipt');
  const error = () => emit('error');
  const exit = () => {
    exited = true; unschedule(timer);
    worker.removeListener('online', online); worker.removeListener('message', receipt);
    worker.removeListener('error', error);
    emit('exit');
  };
  worker.once('online', online); worker.once('message', receipt);
  worker.once('error', error); worker.once('exit', exit);
  const timer = schedule(sample, 8000);
  emit('launched');
  return worker;
}

import { Worker } from 'node:worker_threads';
import { phaseLine, lifetimeLine } from './restore-phase-metrics.mjs';
// Original resource limits and exact workerData; only the test entry differs.
export function launchPhaseWorker(data, report) {
  const worker = new Worker(new URL('./restore-phase-entry.mjs', import.meta.url), {
    workerData: data, execArgv: [], env: {}, stdout: true, stderr: true,
    resourceLimits: { maxOldGenerationSizeMb: 32, maxYoungGenerationSizeMb: 8, stackSizeMb: 2 },
  });
  let buffer = '', bytes = 0, accepted = 0, lifetimeAccepted = false;
  const receive = chunk => {
    bytes += chunk.length;
    if (bytes > 2048) { buffer = ''; worker.stderr.removeListener('data', receive); return; }
    buffer += chunk.toString();
    let i;
    while ((i = buffer.indexOf('\n')) >= 0) {
      const raw = buffer.slice(0, i);
      const line = phaseLine(raw), lifetime = lifetimeLine(raw); buffer = buffer.slice(i + 1);
      if (lifetime && !lifetimeAccepted) { lifetimeAccepted = true; try { report(lifetime); } catch {} }
      if (line && accepted < 2) { accepted++; try { report(line); } catch {} }
    }
  };
  worker.stderr.on('data', receive);
  worker.once('exit', () => { worker.stderr.removeListener('data', receive); buffer = ''; });
  return worker;
}

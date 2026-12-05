// Test-worker only. Fixed aggregate vocabulary, no arguments/results retained.
export function createPhaseMetrics(now = () => performance.now()) {
  const totals = Object.fromEntries(['sqlite', 'crypto', 'yield'].map(k => [k, { count: 0, ms: 0 }]));
  function begin(kind) {
    const item = totals[kind];
    if (!item) throw new Error('invalid phase');
    const start = now(); item.count++;
    let ended = false;
    return () => { if (!ended) { ended = true; item.ms += Math.max(0, now() - start); } };
  }
  // Synchronous calls cannot finish twice. Account directly in finally instead
  // of allocating one end closure for every SQLite/crypto operation.
  function measure(kind, method, receiver, args) {
    const item = totals[kind];
    if (!item) throw new Error('invalid phase');
    const start = now(); item.count++;
    try { return Reflect.apply(method, receiver, args); }
    finally { item.ms += Math.max(0, now() - start); }
  }
  function line() {
    return 'RESTORE_PHASE_TOTAL ' + Object.entries(totals).map(([k,v]) => `${k}=${v.count}/${Math.round(v.ms)}`).join(' ');
  }
  return Object.freeze({ begin, measure, line });
}
// Reject arbitrary worker output; never log a raw diagnostic stream.
export function phaseLine(value) {
  return typeof value === 'string' && !value.includes('\n') && /^RESTORE_PHASE_TOTAL sqlite=\d{1,7}\/\d{1,7} crypto=\d{1,7}\/\d{1,7} yield=\d{1,7}\/\d{1,7}$/.test(value) ? value : null;
}

// Test worker lifetime only: wall and ELU include waiting; thread CPU does not.
// Optional APIs/reporting must not change validation or actual-exit ownership.
export function createLifetimeMetrics({now=()=>performance.now(),cpu=()=>process.threadCpuUsage(),loop=()=>performance.eventLoopUtilization()}={}) {
  const read=fn=>{try{return fn();}catch{return null;}};
  const start=read(now),usage=read(cpu),elu=read(loop);
  function delta(value,prior,scale=1) {
    if(!Number.isFinite(value)||!Number.isFinite(prior))return null;
    const n=(value-prior)/scale;
    return n>=0&&n<=9999999?Math.round(n):null;
  }
  const pair=(current,previous,fields,scale)=>{
    const values=fields.map(k=>delta(current?.[k],previous?.[k],scale));
    return values.every(n=>n!==null)?values.join('/'):'unavailable';
  };
  return ()=>`RESTORE_LIFETIME wall=${delta(read(now),start)??'unavailable'} cpu=${pair(read(cpu),usage,['user','system'],1000)} loop=${pair(read(loop),elu,['active','idle'],1)}`;
}
export function lifetimeLine(value) {
  return typeof value==='string' && !value.includes('\n') && /^RESTORE_LIFETIME wall=(?:\d{1,7}|unavailable) cpu=(?:\d{1,7}\/\d{1,7}|unavailable) loop=(?:\d{1,7}\/\d{1,7}|unavailable)$/.test(value)?value:null;
}

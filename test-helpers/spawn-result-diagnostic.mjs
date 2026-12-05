// Assertion context only: no retries, argument/env/output logging or timeout changes.
export function spawnResultDiagnostic(result,timeoutMs){
 const integer=value=>Number.isSafeInteger(value)?value:null;
 return JSON.stringify({
  timeoutMs:integer(timeoutMs),status:integer(result?.status),
  signal:typeof result?.signal==='string'&&/^SIG[A-Z0-9]{1,12}$/.test(result.signal)?result.signal:null,
  code:['ETIMEDOUT','ENOENT','EACCES','ENOBUFS','EAGAIN','EMFILE','ENFILE'].includes(result?.error?.code)?result.error.code:null,
 });
}

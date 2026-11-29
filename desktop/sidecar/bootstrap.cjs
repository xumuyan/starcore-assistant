// T1 transport bootstrap only. Deliberately does not import the production host:
// its constructors open real stores and discover Codex targets before consent.
// Inherited private stdio, no TCP listener, no caller-supplied paths or payloads.
'use strict';
process.stdout.write('MOSS_SIDECAR/1 READY\n');
let pending = '';
let next = 1;
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => {
  pending += chunk;
  if (Buffer.byteLength(pending) > 128) process.exit(2);
  let end;
  while ((end = pending.indexOf('\n')) !== -1) {
    const line = pending.slice(0, end);
    pending = pending.slice(end + 1);
    if (line !== `PING ${next}` || !Number.isSafeInteger(next)) process.exit(2);
    process.stdout.write(`PONG ${next}\n`);
    next++;
  }
});
// Parent disappearance closes stdin: no daemon, child fork or background work.
process.stdin.on('end', () => process.exit(pending ? 2 : 0));
process.stdin.on('error', () => process.exit(2));
process.stdout.on('error', () => process.exit(2));

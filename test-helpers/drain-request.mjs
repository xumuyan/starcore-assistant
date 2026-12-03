// Test-only: observe the actual request terminal state, not a number of polls.
// The command's existing 3s budget is also the total drain deadline. The real
// harness retains its independent 5s child watchdog and per-response deadline.
export async function drainRequest(send, accepted, { now = () => performance.now() } = {}) {
  const deadline = now() + 3000;
  const request = accepted.activeRequest;
  if (!Number.isSafeInteger(request) || request < 1) throw new Error('request not accepted');
  const events = [];
  function check(reply) {
    if (now() >= deadline) throw new Error('request drain deadline');
    if (reply.session !== accepted.session || reply.phase !== 'ready'
      || (reply.activeRequest !== null && reply.activeRequest !== request)
      || (reply.completion && reply.completion.request !== request)) throw new Error('request drain identity');
  }
  for (;;) {
    if (now() >= deadline) throw new Error('request drain deadline');
    const reply = await send('poll'); check(reply);
    if (reply.event) {
      if (reply.event.session !== accepted.session || reply.event.request !== request) throw new Error('request event identity');
      events.push(reply.event);
      if (events.length > 32) throw new Error('request event limit');
      const ack = await send('ack', { request, revision: reply.event.revision }); check(ack);
      // A terminal ACK is sufficient evidence, but not an earlier event receipt.
      if (!ack.activeRequest && ack.queued === 0 && ack.completion) {
        if (ack.completion.outcome !== 'completed') throw new Error('request drain failed');
        return events;
      }
    } else if (reply.activeRequest === null && reply.queued === 0 && reply.completion) {
      if (reply.completion.outcome !== 'completed') throw new Error('request drain failed');
      return events;
    }
  }
}

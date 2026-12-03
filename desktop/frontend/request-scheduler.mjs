// Native request IPC owns the 50ms poll pacing. A hidden WebView timer must not
// be responsible for forwarding the next request. A token invalidates queued
// microtasks on command/close without creating a second in-flight IPC.
export function scheduleRequest(callback) {
  const token = { cancelled: false };
  queueMicrotask(() => { if (!token.cancelled) callback(); });
  return token;
}
export function unscheduleRequest(token) { if (token) token.cancelled = true; }

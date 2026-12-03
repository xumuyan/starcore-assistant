// Fixed vocabulary only: never serialize Error.message, input, IDs or content.
export const requestCheckStages = Object.freeze(['open', 'enable', 'disable', 'restore', 'history', 'storage', 'recover-missing', 'authority', 'text', 'cancel-text', 'resend']);
const failures = new WeakMap();
export async function requestCheckStage(stage, work) {
  if (!requestCheckStages.includes(stage)) throw new Error('invalid check stage');
  try { return await work(); }
  catch (error) {
    const configurationReason = ['unaccepted', 'transport', 'operation', 'events', 'network', 'controls'].find(value => error?.message === `configuration deadline ${value}`);
    const reason = configurationReason ? `deadline-${configurationReason}` : error?.message === 'request commit timeout' ? 'deadline'
      : error?.message === 'text control unavailable' ? 'unavailable'
      : error?.message === 'unexpected text completion' ? 'outcome'
      : error?.message === 'request identity changed' ? 'identity'
      : error?.message === 'history commit mismatch' ? 'history'
      : 'rejected';
    const failure = new Error('request check failed');
    failures.set(failure, Object.freeze({ stage, reason }));
    throw failure;
  }
}
export function requestCheckFailure(error) { return failures.get(error) ?? null; }

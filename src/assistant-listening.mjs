// Host-level ownership: a late preparation must not arm capture or stop a newer
// listening request. Cancellation/configuration also invalidate via generation.
const owners = new WeakMap();
export async function setAssistantListening(assistant, enabled, emit) {
  const owner = {}; owners.set(assistant, owner);
  assistant.listening = !!enabled;
  // Disabling cancels once; reserve its resulting generation before callbacks.
  const generation = assistant.generation + (enabled ? 0 : 1);
  const owned = () => owners.get(assistant) === owner && generation === assistant.generation;
  const current = () => owned() && assistant.listening;
  if (!enabled) {
    assistant.cancel();
    if (!owned()) return;
    assistant.wake.sleep(); emit({ type: 'capture', enabled: false });
    return;
  }
  try {
    if (await assistant.prepareASR() === false || !current()) return;
    assistant.state('armed', '等待唤醒词');
    if (!current()) return;
    emit({ type: 'capture', enabled: true });
  } catch (error) {
    if (!current()) return;
    assistant.listening = false; emit({ type: 'capture', enabled: false });
    if (!owned()) return;
    assistant.state('error', '本地模型未能加载');
    if (!owned()) return;
    assistant.error(error.message);
  }
}

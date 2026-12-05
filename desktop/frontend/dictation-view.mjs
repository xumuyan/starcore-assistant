// Session-local presentation only. No clipboard, permissions, capture or persistence.
export const initialDictationView = () => ({ enabled: false, id: null, phase: 'disabled', text: '', revision: null });
export function reduceDictationView(view, event) {
  if (view.phase==='stopping'||view.phase==='uncertain') return view;
  if (!view.id && event?.type === 'state' && event.name === 'dictation-enabled') return { ...view, enabled: true, phase: 'idle' };
  if (!view.id && event?.type === 'state' && event.name === 'dictation-disabled') return { ...initialDictationView(), text: view.text, revision: view.revision };
  if (!view.id || event?.id !== view.id) return view;
  switch (event.type) {
    case 'dictationReady': return { ...view, phase: 'ready' };
    case 'dictationState': return { ...view, phase: event.name };
    case 'dictationResult': return { ...view, phase: 'result', text: event.text, revision: event.revision };
    case 'dictationError': return { ...view, phase: 'error' };
    case 'dictationNotice': return { ...view, phase: 'notice' };
    default: return view;
  }
}
export function createResultCopy(write, publish) {
  let alive = true, owner = null;
  async function copy(text, revision) {
    if (!alive || owner || typeof text !== 'string' || !text || !Number.isSafeInteger(revision)) return false;
    const current = {}; owner = current;
    publish({ phase: 'copying', revision });
    try { await write(text); if (alive && owner === current) publish({ phase: 'copied', revision }); return true; }
    catch { if (alive && owner === current) publish({ phase: 'failed', revision }); return false; }
    finally { if (owner === current) owner = null; }
  }
  return { copy, dispose() { alive = false; owner = null; } };
}

// Only the owner which entered stopping may settle it. Preserve displayed text.
export function settleDictationStop(view,id,success){
 if(view.id!==id||view.phase!=='stopping')return view;
 return success===true?{...view,enabled:false,id:null,phase:'stopped'}:{...view,phase:'uncertain'};
}

export function beginDictationPrepare(view,id){
 if(!view.enabled||view.id||view.phase!=='idle'||typeof id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id))return view;
 return {...view,id,phase:'preparing'};
}
export function failDictationPrepare(view,id){
 return view.id===id&&view.phase==='preparing'?{...view,phase:'uncertain'}:view;
}

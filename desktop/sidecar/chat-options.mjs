// Session-only opt-in. Never import existing configuration or echo credentials.
export function validChatOptions(value) {
  return value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).every(key => ['enabled', 'key', 'model'].includes(key))
    && typeof value.enabled === 'boolean' && typeof value.key === 'string'
    && (value.enabled ? /^[\x21-\x7e]{1,4096}$/.test(value.key) : value.key === '')
    && typeof value.model === 'string' && /^[a-zA-Z0-9._:/-]{1,100}$/.test(value.model);
}
// Bound the sidecar's gateway response before the legacy service parses it.
// The existing production fetch path is unchanged.
export function boundedChatFetch(fetchRequest = fetch) {
  return async (url, options) => {
    if (url !== 'https://api.yunqiao.me/v1/responses' || options.method !== 'POST' || options.redirect !== 'error') throw new Error('unsupported chat endpoint');
    const response = await fetchRequest(url, options);
    if (!response.ok) { await response.body?.cancel(); return { ok: false, status: response.status }; }
    const reader = response.body?.getReader();
    if (!reader) throw new Error('chat response unavailable');
    let failed = false;
    try {
      const chunks = []; let bytes = 0;
      while (true) {
        const part = await reader.read();
        if (part.done) break;
        bytes += part.value.byteLength;
        if (bytes > 262144) throw new Error('chat response too large');
        chunks.push(part.value);
      }
      const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)));
      return { ok: true, json: async () => data };
    } catch (error) { failed = true; throw error; }
    finally {
      // Drain cleanup even on failure. Cleanup must not replace the read/parse
      // error, and cancellation failure takes precedence over release failure.
      try { await reader.cancel(); }
      catch (error) { if (!failed) { failed = true; throw error; } }
      finally {
        try { reader.releaseLock(); }
        catch (error) { if (!failed) throw error; }
      }
    }
  };
}

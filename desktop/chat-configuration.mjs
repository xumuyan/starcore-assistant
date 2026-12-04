// Session-only opt-in. Never import existing configuration or echo credentials.
export function validChatOptions(value) {
  return value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).every(key => ['enabled', 'key', 'model'].includes(key))
    && typeof value.enabled === 'boolean' && typeof value.key === 'string'
    && (value.enabled ? /^[\x21-\x7e]{1,4096}$/.test(value.key) : value.key === '')
    && typeof value.model === 'string' && /^[a-zA-Z0-9._:/-]{1,100}$/.test(value.model);
}

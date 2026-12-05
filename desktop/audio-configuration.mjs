// Renderer preflight for the macOS-first protocol. Native/Node validate again.
// No trimming, path resolution, filesystem access or persisted configuration.
export function validAudioConfiguration(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).sort().join(',') === 'enabled,modelPath'
    && typeof value.enabled === 'boolean' && typeof value.modelPath === 'string'
    && (value.enabled ? value.modelPath.startsWith('/') && value.modelPath.length <= 4096
      && !/[\x00-\x1f\x7f]/.test(value.modelPath) : value.modelPath === '');
}

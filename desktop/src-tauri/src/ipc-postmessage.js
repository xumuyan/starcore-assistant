// macOS transport selected through Tauri's public Builder::invoke_system API.
// Serialization follows Tauri 2.12.5 scripts/process-ipc-message-fn.js:
// Copyright 2019-2024 Tauri Programme within The Commons Conservancy
// SPDX-License-Identifier: Apache-2.0 OR MIT
// No fetch fallback/retry: an uncertain delivery must never duplicate a command.
;(function () {
  // Tauri substitutes a per-process key. Keep it out of the installed function's
  // source text, globals, logs and return value, as in Tauri's default transport.
  const invokeKey = __INVOKE_KEY__;
  Object.defineProperty(window.__TAURI_INTERNALS__, 'postMessage', {
    value: function (message) {
      const { cmd, callback, error, payload, options } = message;
      const data = JSON.stringify({
        cmd, callback, error, payload,
        // Prevent large responses from switching back to fetch-channel IPC.
        options: { ...options, customProtocolIpcBlocked: true },
        __TAURI_INVOKE_KEY__: invokeKey,
      }, (_key, value) => {
        if (value instanceof Map) return Object.fromEntries(value.entries());
        if (value instanceof Uint8Array) return Array.from(value);
        if (value instanceof ArrayBuffer) return Array.from(new Uint8Array(value));
        if (typeof value === 'object' && value !== null && '__TAURI_TO_IPC_KEY__' in value) {
          return value.__TAURI_TO_IPC_KEY__();
        }
        return value;
      });
      window.ipc.postMessage(data);
    },
  });
})();

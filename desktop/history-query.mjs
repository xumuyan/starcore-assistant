// Shared plain-value check; Rust and sidecar remain independent boundaries.
export function validHistoryQuery(query) {
  return typeof query === 'string' && query.length <= 200 && !/[\u0000-\u001f\u007f]/.test(query);
}

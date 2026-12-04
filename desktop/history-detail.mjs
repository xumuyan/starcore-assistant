// Code-point offsets, not UTF-16 indices. One visible chunk; no body cache.
export function validDetailRequest(row, offset) {
  return Number.isSafeInteger(row) && row > 0 && Number.isSafeInteger(offset)
    && offset >= 0 && offset <= 262144 && offset % 1000 === 0;
}
export function validHistoryDetail(d) {
  if (!d || !validDetailRequest(d.row, d.offset) || !['user', 'assistant'].includes(d.role)
    || !Number.isSafeInteger(d.total) || d.total < 0 || d.total > 262144
    || (d.offset !== 0 && d.offset >= d.total) || typeof d.content !== 'string') return false;
  return Array.from(d.content).length === Math.min(1000, d.total - d.offset)
    && d.next === (d.offset + 1000 < d.total ? d.offset + 1000 : null);
}

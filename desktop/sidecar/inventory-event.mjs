// Projection guard shared by the isolated request boundary; discovery is never auth.
export function validInventory(value) {
  if (!value || value.authenticated !== false || !Array.isArray(value.candidates) || value.candidates.length > 64) return false;
  let previous = '';
  for (const row of value.candidates) {
    if (!row || typeof row.id !== 'string' || row.id.length !== 14 || !/^service-[A-Za-z0-9]{6}$/.test(row.id) || row.id <= previous
      || !['database', 'journal', 'wal', 'unsupported', 'unavailable'].includes(row.layout) || row.authenticated !== false) return false;
    previous = row.id;
  }
  return true;
}

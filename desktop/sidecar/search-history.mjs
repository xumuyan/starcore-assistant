// Explicit bounded search of the current isolated encrypted session. No index,
// transcript cache or automatic continuation. Limits cover ciphertext scanned,
// not total process memory or an OS I/O deadline.
export function searchHistory(memory, before, query) {
  const needle = query.toLowerCase();
  const messages = [];
  let cursor = before, bytes = 0, scanned = 0;
  const statement = memory.db.prepare('SELECT id,length(data) AS bytes FROM sealed_messages WHERE id<? ORDER BY id DESC LIMIT 1');
  while (scanned < 64 && messages.length < 4) {
    const row = statement.get(cursor);
    if (!row) return { rows: messages.reverse(), next: null };
    if (!Number.isSafeInteger(row.id) || row.id < 1 || !Number.isSafeInteger(row.bytes) || row.bytes < 1 || row.bytes > 262144) throw new Error('history search row limit');
    // Return progress already made rather than silently skipping an unread row.
    if (bytes + row.bytes > 1048576) break;
    const sealed = memory.db.prepare('SELECT data FROM sealed_messages WHERE id=?').get(row.id);
    const message = JSON.parse(memory.vault.open(sealed.data, `message/${row.id}`));
    if (!['user', 'assistant'].includes(message.role) || typeof message.content !== 'string') throw new Error('invalid history row');
    cursor = row.id; bytes += row.bytes; scanned++;
    if (message.content.toLowerCase().includes(needle)) messages.push({ ...message, id: row.id });
  }
  return { rows: messages.reverse(), next: cursor };
}

import { validDetailRequest } from '../history-detail.mjs';
// Check encrypted byte count before fetching/decrypting the single row. This is
// not incremental decryption or an I/O deadline; each explicit chunk re-reads it.
export function readHistoryDetail(memory, row, offset) {
  if (!validDetailRequest(row, offset)) throw new Error('invalid detail cursor');
  const meta = memory.db.prepare('SELECT length(data) AS bytes FROM sealed_messages WHERE id=?').get(row);
  if (!meta || !Number.isSafeInteger(meta.bytes) || meta.bytes < 1 || meta.bytes > 262144) throw new Error('history detail unavailable');
  const sealed = memory.db.prepare('SELECT data FROM sealed_messages WHERE id=?').get(row);
  const message = JSON.parse(memory.vault.open(sealed.data, `message/${row}`));
  if (!['user', 'assistant'].includes(message.role) || typeof message.content !== 'string') throw new Error('invalid history detail');
  const characters = Array.from(message.content), total = characters.length;
  if (total > 262144 || (offset !== 0 && offset >= total)) throw new Error('invalid detail cursor');
  return { row, offset, total, role: message.role, content: characters.slice(offset, offset + 1000).join(''), next: offset + 1000 < total ? offset + 1000 : null };
}

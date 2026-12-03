// Adapter-only restore boundary. The native owner must hold its existing root
// lease through start/work/close; this is not an additional ownership mechanism.
// Never enumerate, guess "latest", import legacy files, repair modes or keys.
import { lstatSync, realpathSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createDecipheriv } from 'node:crypto';
import { setImmediate as yieldTurn } from 'node:timers/promises';
import { DatabaseSync } from 'node:sqlite';

export const validRetainedSession = value => typeof value === 'string' && /^service-[A-Za-z0-9]{6}$/.test(value);
function privateNode(path, directory) {
  const stat = lstatSync(path);
  if (stat.isSymbolicLink() || (directory ? !stat.isDirectory() : !stat.isFile()) || stat.uid !== process.getuid() || (stat.mode & 0o777) !== (directory ? 0o700 : 0o600) || (!directory && stat.nlink !== 1) || realpathSync(path) !== path) throw new Error('invalid retained session');
}
export async function validateRetainedSession(root, id, { signal } = {}) {
  signal?.throwIfAborted();
  await yieldTurn(undefined, { signal });
  signal?.throwIfAborted();
  if (!validRetainedSession(id)) throw new Error('invalid retained session');
  const dir = join(root, id), assistant = join(dir, 'assistant');
  privateNode(root, true); privateNode(dir, true); privateNode(assistant, true);
  if (readdirSync(dir).some(name => name !== 'assistant')) throw new Error('unsupported retained session');
  const names = readdirSync(assistant).sort();
  if (names.join(',') !== 'conversations.sqlite,master.key') throw new Error('unsupported retained session');
  const keyPath = join(assistant, 'master.key'), dbPath = join(assistant, 'conversations.sqlite');
  privateNode(keyPath, false); privateNode(dbPath, false);
  const key = readFileSync(keyPath);
  if (key.length !== 32) throw new Error('invalid retained session');
  // Validate before AssistantService/LocalVault constructors, which otherwise
  // create missing keys and import legacy data. Fail closed, never auto-reset.
  let db;
  try {
    db = new DatabaseSync(dbPath, { readOnly: true });
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all().map(row => row.name);
    if (tables.join(',') !== 'metadata,sealed_messages' || !db.prepare('SELECT value FROM metadata WHERE key=?').get('legacy-imported')) throw new Error('unsupported retained session');
    let checked = 0;
    for (const row of db.prepare('SELECT id,data FROM sealed_messages ORDER BY id').iterate()) {
      signal?.throwIfAborted();
      if (!Number.isSafeInteger(row.id) || row.id < 1) throw new Error('invalid retained session');
      const data = Buffer.from(row.data);
      if (data.length < 32 || data.subarray(0, 4).toString() !== 'JRV1') throw new Error('invalid retained session');
      const cipher = createDecipheriv('aes-256-gcm', key, data.subarray(4, 16));
      cipher.setAAD(Buffer.from(`jarvis/v1/message/${row.id}`)); cipher.setAuthTag(data.subarray(-16));
      const value = JSON.parse(Buffer.concat([cipher.update(data.subarray(16, -16)), cipher.final()]));
      if (!['user', 'assistant'].includes(value.role) || typeof value.content !== 'string') throw new Error('invalid retained session');
      // Bound uninterrupted row processing, not total database size or latency.
      if (++checked % 64 === 0) await yieldTurn(undefined, { signal });
    }
  } finally { try { db?.close(); } finally { key.fill(0); } }
  signal?.throwIfAborted();
  return dir;
}

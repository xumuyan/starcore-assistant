// Explicit isolated restore boundary. The native owner must hold its existing root
// lease through start/work/close; this is not an additional ownership mechanism.
// Never enumerate, guess "latest", import legacy files, repair modes or keys.
import { lstatSync, realpathSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createDecipheriv, createSecretKey } from 'node:crypto';
import { setImmediate as yieldTurn } from 'node:timers/promises';
import { createRestoreBudget, RESTORE_LIMITS } from './restore-budget.mjs';
import { DatabaseSync } from 'node:sqlite';
import { createRestoreAAD } from './restore-aad.mjs';

// CASE is lazy in SQLite: invalid type/size never crosses the JS boundary as
// a blob. One ordered scan replaces one extra primary-key lookup per record.
// No WHERE filter: every row must still reach the validator, including bad rows.
export const RESTORE_ROW_QUERY =
  `SELECT id,length(data) AS size,typeof(data) AS kind,CASE WHEN typeof(data)='blob' AND length(data) BETWEEN ? AND ? THEN data ELSE NULL END AS data FROM sealed_messages ORDER BY id`;

export const validRetainedSession = value => typeof value === 'string' && /^service-[A-Za-z0-9]{6}$/.test(value);
export function privateNode(path, directory) {
  const stat = lstatSync(path);
  if (stat.isSymbolicLink() || (directory ? !stat.isDirectory() : !stat.isFile()) || stat.uid !== process.getuid() || (stat.mode & 0o777) !== (directory ? 0o700 : 0o600) || (!directory && stat.nlink !== 1) || realpathSync(path) !== path) throw new Error('invalid retained session');
  return stat;
}
export async function validateRetainedSession(root, id, { signal } = {}) {
  const budget = createRestoreBudget();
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
  if (privateNode(keyPath, false).size !== 32) throw new Error('invalid retained session');
  const databaseSize = privateNode(dbPath, false).size;
  if (databaseSize > RESTORE_LIMITS.databaseBytes) throw new Error('restore limits exceeded');
  budget.check();
  const key = readFileSync(keyPath);
  if (key.length !== 32) throw new Error('invalid retained session');
  // Validate before AssistantService/LocalVault constructors, which otherwise
  // create missing keys and import legacy data. Fail closed, never auto-reset.
  let db;
  try {
    db = new DatabaseSync(dbPath, { readOnly: true });
    db.exec('PRAGMA trusted_schema=OFF; PRAGMA query_only=ON;');
    const schema = db.prepare('SELECT type,name,sql FROM sqlite_master ORDER BY name').all();
    const expected = {
      metadata: ['table', 'CREATE TABLE metadata (key TEXT PRIMARY KEY, value TEXT)'],
      sealed_messages: ['table', 'CREATE TABLE sealed_messages (id INTEGER PRIMARY KEY, data BLOB NOT NULL)'],
      sqlite_autoindex_metadata_1: ['index', null],
    };
    if (schema.length !== 3 || schema.some(row => !Object.hasOwn(expected, row.name) || row.type !== expected[row.name][0] || row.sql !== expected[row.name][1])) throw new Error('unsupported retained session');
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all().map(row => row.name);
    if (tables.join(',') !== 'metadata,sealed_messages' || !db.prepare('SELECT value FROM metadata WHERE key=?').get('legacy-imported')) throw new Error('unsupported retained session');
    budget.check();
    // Reject a known oversized population before doing avoidable cryptography.
    // The per-row count remains authoritative if files change outside our lease.
    if (db.prepare('SELECT count(*) AS count FROM sealed_messages').get().count > RESTORE_LIMITS.rows) throw new Error('restore limits exceeded');
    budget.check();
    // Reuse one native secret-key handle within this validation, not one raw
    // key conversion per row. Each row still gets an independent GCM context.
    // KeyObject owns its copy; clearing this input is not secure heap erasure.
    const secret = createSecretKey(key);
    key.fill(0);
    // The guarded projection returns NULL, not a truncated/allocated bad blob.
    // budget.row still checks count, total bytes and time before authentication.
    // Fixed projection order avoids constructing a named-property object for
    // each row. This is statement-local; schema/metadata reads remain objects.
    const rows = db.prepare(RESTORE_ROW_QUERY);
    rows.setReturnArrays(true);
    const aad = createRestoreAAD();
    for (const [rowId, size, kind, bytes] of rows.iterate(32, RESTORE_LIMITS.rowBytes)) {
      signal?.throwIfAborted();
      if (!Number.isSafeInteger(rowId) || rowId < 1) throw new Error('invalid retained session');
      if (kind !== 'blob') throw new Error('invalid retained session');
      const shouldYield = budget.row(size);
      if (!(bytes instanceof Uint8Array) || bytes.byteLength !== size) throw new Error('invalid retained session');
      // SQLite owns this row's Uint8Array. Keep a bounded view of exactly its
      // byte range instead of copying the whole ciphertext again. Nothing in
      // authentication mutates it; all GCM calls finish before the next row.
      const data = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      if (data.length < 32 || data.subarray(0, 4).toString() !== 'JRV1') throw new Error('invalid retained session');
      const cipher = createDecipheriv('aes-256-gcm', secret, data.subarray(4, 16));
      cipher.setAAD(aad(rowId)); cipher.setAuthTag(data.subarray(-16));
      let plaintext, tail, joined;
      try {
        plaintext = cipher.update(data.subarray(16, -16));
        // Authenticate before parsing provisional plaintext. Preserve byte
        // concatenation for a nonempty tail (including split UTF-8 sequences).
        tail = cipher.final();
        const value = JSON.parse(tail.length ? (joined = Buffer.concat([plaintext, tail])) : plaintext);
        if (!['user', 'assistant'].includes(value.role) || typeof value.content !== 'string') throw new Error('invalid retained session');
      } finally {
        // Only returned, owned plaintext buffers; never wipe SQLite ciphertext.
        // Runs before yielding, including bad tags, parse/shape failures or a
        // failed concatenation. Not secure erasure of JS strings/native copies.
        plaintext?.fill(0); tail?.fill(0); joined?.fill(0);
      }
      if (shouldYield) { await yieldTurn(undefined, { signal }); budget.yielded(); }
    }
  } finally { try { db?.close(); } finally { key.fill(0); } }
  signal?.throwIfAborted(); budget.check();
  return dir;
}

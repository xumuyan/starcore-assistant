// Explicit, offline discovery only; not authentication or permission to restore.
// Caller owns the native root lease and must await settlement before release.
// Explicit request only; never on startup. Never selects latest, opens payloads or repairs.
import { lstat, realpath, opendir } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';

export const INVENTORY_LIMITS = Object.freeze({ rootEntries: 256, candidates: 64, childEntries: 8 });
const validId = name => name.length === 14 && /^service-[A-Za-z0-9]{6}$/.test(name);
async function privateNode(path, directory) {
  const s = await lstat(path);
  if (s.isSymbolicLink() || (directory ? !s.isDirectory() : !s.isFile()) || s.uid !== process.getuid()
    || (s.mode & 0o777) !== (directory ? 0o700 : 0o600) || (!directory && s.nlink !== 1)
    || await realpath(path) !== path) throw Error('invalid inventory node');
}
async function names(path, limit, signal) {
  signal?.throwIfAborted();
  const result = [];
  // Async iterator closes its directory handle on success, throw and abort.
  for await (const entry of await opendir(path, { bufferSize: 8 })) {
    signal?.throwIfAborted();
    if (result.length === limit) throw Error('inventory limit exceeded');
    result.push(entry.name);
  }
  signal?.throwIfAborted();
  return result.sort();
}
async function layout(root, id, signal) {
  const dir = join(root, id), assistant = join(dir, 'assistant');
  await privateNode(dir, true);
  if ((await names(dir, INVENTORY_LIMITS.childEntries, signal)).join(',') !== 'assistant') return 'unsupported';
  await privateNode(assistant, true);
  const files = await names(assistant, INVENTORY_LIMITS.childEntries, signal);
  // Compare array membership, never a delimiter-joined key: commas are legal
  // filename bytes. Array lookup also has no inherited object-key fallback.
  const layouts = [
    [['conversations.sqlite', 'master.key'], 'database'],
    [['conversations.sqlite', 'conversations.sqlite-journal', 'master.key'], 'journal'],
    [['conversations.sqlite', 'conversations.sqlite-wal', 'master.key'], 'wal'],
    [['conversations.sqlite', 'conversations.sqlite-shm', 'conversations.sqlite-wal', 'master.key'], 'wal'],
  ];
  const kind = layouts.find(([expected]) => files.length === expected.length
    && files.every((file, i) => file === expected[i]))?.[1];
  if (!kind) return 'unsupported';
  for (const file of files) { signal?.throwIfAborted(); await privateNode(join(assistant, file), false); }
  return kind;
}
export async function inventoryRetainedSessions(root, { signal } = {}) {
  signal?.throwIfAborted();
  if (typeof root !== 'string' || !isAbsolute(root)) throw Error('explicit inventory root required');
  try { await privateNode(root, true); } catch { throw Error('invalid inventory root'); }
  let entries;
  try { entries = await names(root, INVENTORY_LIMITS.rootEntries, signal); }
  catch (error) {
    signal?.throwIfAborted();
    throw Error(error.message === 'inventory limit exceeded' ? 'inventory limit exceeded' : 'inventory unavailable');
  }
  const ids = entries.filter(validId);
  if (ids.length > INVENTORY_LIMITS.candidates) throw Error('inventory limit exceeded');
  const candidates = [];
  for (const id of ids) {
    signal?.throwIfAborted();
    let kind;
    try { kind = await layout(root, id, signal); }
    catch { signal?.throwIfAborted(); kind = 'unavailable'; }
    candidates.push(Object.freeze({ id, layout: kind, authenticated: false }));
  }
  signal?.throwIfAborted();
  return Object.freeze({ candidates: Object.freeze(candidates), authenticated: false });
}

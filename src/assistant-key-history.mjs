import {InitializationCleanupError} from './initialization-cleanup.mjs';
import {lstatSync} from 'node:fs';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';

function node(path) {
  try { return lstatSync(path); }
  catch (error) { if (error.code === 'ENOENT') return null; throw error; }
}
// Only the known plaintext SQLite predecessor may authorize initial key creation.
// No recovery, chmod, writes, row reads or key guessing in this preflight. This is
// not a filesystem snapshot or a defense against a concurrent same-user writer.
export function historyAllowsNewKey(root) {
  let db, failure;
  try {
    const path = join(root, 'conversations.sqlite');
    for (const suffix of ['-wal', '-shm', '-journal']) if (node(path + suffix)) return false;
    const stat = node(path);
    if (!stat) return true;
    if (!stat.isFile() || stat.isSymbolicLink() || stat.size === 0 || stat.size > 64 * 1024 * 1024) return false;
    db = new DatabaseSync(path, {readOnly: true});
    db.exec('PRAGMA query_only=ON; PRAGMA trusted_schema=OFF;');
    const tables = db.prepare("SELECT name,type FROM sqlite_master LIMIT 4").all();
    if (!tables.some(x => x.name === 'messages' && x.type === 'table') ||
        tables.some(x => !['messages', 'metadata', 'sqlite_autoindex_metadata_1'].includes(x.name) ||
          x.type !== (x.name === 'sqlite_autoindex_metadata_1' ? 'index' : 'table'))) return false;
    const columns = db.prepare("PRAGMA table_info('messages')").all();
    const expected = [['id','INTEGER',1],['role','TEXT',0],['content','TEXT',0],['time','TEXT',0],['source','TEXT',0]];
    if (columns.length !== expected.length || columns.some((c,i) => c.name !== expected[i][0] || c.type !== expected[i][1] || c.pk !== expected[i][2])) return false;
    return true;
  } catch (error) { failure = error; return false; }
  finally {
    // finally runs before the caller can create a key, even on a true result.
    const owned = db; db = undefined;
    if (owned) try { owned.close(); }
    catch (cleanup) { throw new InitializationCleanupError(failure, cleanup); }
  }
}

import {lstatSync,opendirSync} from 'node:fs';
import {join} from 'node:path';
import {InitializationCleanupError} from './initialization-cleanup.mjs';

function node(path) {
  try { return lstatSync(path); }
  catch (error) { if (error.code === 'ENOENT') return null; throw error; }
}
// Metadata-only preflight of artifacts written by LocalVault. Not a snapshot,
// arbitrary-directory search, decryption or repair operation.
export function backupsAllowNewKey(root) {
  let entries = 0;
  function visit(path, depth) {
    if (depth > 16) return false;
    const stat = node(path);
    if (!stat) return false;
    if (!stat.isDirectory() || stat.isSymbolicLink()) return false;
    const dir = opendirSync(path, {bufferSize: 1});
    let failure;
    try {
      for (let entry; (entry = dir.readSync());) {
        if (++entries > 1024) return false;
        if (entry.name.endsWith('.sealed') || entry.name.endsWith('.sealed.tmp')) return false;
        const file = join(path, entry.name), info = node(file);
        if (!info || info.isSymbolicLink()) return false;
        if (info.isDirectory()) { if (!visit(file, depth + 1)) return false; }
        else if (!info.isFile()) return false;
      }
      return true;
    } catch (error) { failure = error; throw error; }
    finally {
      try { dir.closeSync(); }
      catch (cleanup) { throw new InitializationCleanupError(failure, cleanup); }
    }
  }
  try {
    for (const name of ['credentials.bin','preferences.bin','history.json.sealed','settings.json.sealed','history.json.sealed.tmp','settings.json.sealed.tmp']) {
      if (node(join(root, name))) return false;
    }
    const path = join(root, 'backups');
    return node(path) ? visit(path, 0) : true;
  } catch (error) {
    if (error instanceof InitializationCleanupError) throw error;
    return false;
  }
}

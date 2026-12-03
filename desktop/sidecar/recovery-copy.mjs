// Explicit rollback-journal recovery, on an owned private copy only. The caller
// holds the native root lease and must not run a writer for the source session.
import { copyFileSync, constants, lstatSync, readdirSync, unlinkSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { privateNode, validRetainedSession, validateRetainedSession } from './retained-session.mjs';
import { RESTORE_LIMITS } from './restore-budget.mjs';

export async function recoverCopy(root, id, stage) {
  if (!validRetainedSession(id)) throw new Error('invalid retained session');
  privateNode(root, true); privateNode(stage, true);
  if (!stage.startsWith(`${root}/recovery-`) || stage.slice(root.length + 1).includes('/') || readdirSync(stage).length) throw new Error('invalid retained session');
  const source = join(root, id), assistant = join(source, 'assistant');
  privateNode(source, true); privateNode(assistant, true);
  if (readdirSync(source).join(',') !== 'assistant') throw new Error('unsupported retained session');
  const names = readdirSync(assistant).sort();
  if (names.join(',') !== 'conversations.sqlite,conversations.sqlite-journal,master.key') throw new Error('unsupported retained session');
  const stats = names.map(name => {
    const path = join(assistant, name), stat = privateNode(path, false);
    if (name === 'master.key' ? stat.size !== 32 : stat.size > RESTORE_LIMITS.databaseBytes) throw new Error('restore limits exceeded');
    return lstatSync(path, { bigint: true });
  });
  const destination = join(stage, id), target = join(destination, 'assistant');
  mkdirSync(destination, { mode: 0o700 }); mkdirSync(target, { mode: 0o700 });
  names.forEach(name => copyFileSync(join(assistant, name), join(target, name), constants.COPYFILE_EXCL));
  // Detect ordinary concurrent change; this is not malicious same-user defense.
  const unchanged = () => {
    if (readdirSync(assistant).sort().join(',') !== names.join(',')) throw new Error('invalid retained session');
    names.forEach((name, i) => {
      privateNode(join(assistant, name), false);
      const now = lstatSync(join(assistant, name), { bigint: true });
      if (['dev','ino','size','mtimeNs','ctimeNs'].some(key => now[key] !== stats[i][key])) throw new Error('invalid retained session');
    });
  };
  unchanged();
  // SQLite may roll back a hot journal here, but only the copied files can change.
  let db;
  try {
    db = new DatabaseSync(join(target, 'conversations.sqlite'));
    db.exec('PRAGMA trusted_schema=OFF;');
    const check = db.prepare('PRAGMA integrity_check(1)').all();
    if (check.length !== 1 || check[0].integrity_check !== 'ok') throw new Error('invalid retained session');
  } finally { db?.close(); }
  // A cold journal is no longer needed after a successful copy-only integrity check.
  // Do not remove any source file, and reject any unexpected copied side files.
  if (readdirSync(target).includes('conversations.sqlite-journal')) unlinkSync(join(target, 'conversations.sqlite-journal'));
  await validateRetainedSession(stage, id);
  unchanged();
}

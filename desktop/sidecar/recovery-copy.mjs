// Explicit journal/WAL recovery, on an owned private copy only. The caller
// holds the native root lease and must not run a writer for the source session.
import { copyFileSync, constants, lstatSync, readdirSync, unlinkSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { privateNode, validRetainedSession, validateRetainedSession } from './retained-session.mjs';
import { validateWal } from './wal-validation.mjs';
import { RESTORE_LIMITS } from './restore-budget.mjs';

export async function recoverCopy(root, id, stage) {
  if (!validRetainedSession(id)) throw new Error('invalid retained session');
  privateNode(root, true); privateNode(stage, true);
  if (!stage.startsWith(`${root}/recovery-`) || stage.slice(root.length + 1).includes('/') || readdirSync(stage).length) throw new Error('invalid retained session');
  const source = join(root, id), assistant = join(source, 'assistant');
  privateNode(source, true); privateNode(assistant, true);
  if (readdirSync(source).join(',') !== 'assistant') throw new Error('unsupported retained session');
  const names = readdirSync(assistant).sort();
  const layout = names.join(',');
  const wal = layout === 'conversations.sqlite,conversations.sqlite-wal,master.key'
    || layout === 'conversations.sqlite,conversations.sqlite-shm,conversations.sqlite-wal,master.key';
  if (!wal && layout !== 'conversations.sqlite,conversations.sqlite-journal,master.key') throw new Error('unsupported retained session');
  const stats = names.map(name => {
    const path = join(assistant, name), stat = privateNode(path, false);
    if (name === 'master.key' ? stat.size !== 32 : stat.size > RESTORE_LIMITS.databaseBytes) throw new Error('restore limits exceeded');
    return lstatSync(path, { bigint: true });
  });
  const destination = join(stage, id), target = join(destination, 'assistant');
  mkdirSync(destination, { mode: 0o700 }); mkdirSync(target, { mode: 0o700 });
  // SHM is a disposable index/lock cache, not authoritative history. Validate
  // its file safety above, but reconstruct it from the copied WAL only.
  names.filter(name => name !== 'conversations.sqlite-shm').forEach(name => copyFileSync(join(assistant, name), join(target, name), constants.COPYFILE_EXCL));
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
  const walInfo = wal ? validateWal(join(target, 'conversations.sqlite-wal'), join(target, 'conversations.sqlite')) : null;
  let db;
  try {
    db = new DatabaseSync(join(target, 'conversations.sqlite'));
    db.exec('PRAGMA trusted_schema=OFF;');
    if (wal) {
      const applied = db.prepare('PRAGMA wal_checkpoint(FULL)').get();
      if (!applied || applied.busy !== 0 || applied.log !== walInfo.committedFrames
        || applied.checkpointed !== walInfo.committedFrames) throw new Error('invalid retained session');
      const checkpoint = db.prepare('PRAGMA wal_checkpoint(TRUNCATE)').get();
      if (!checkpoint || checkpoint.busy !== 0 || checkpoint.log !== 0 || checkpoint.checkpointed !== 0) throw new Error('invalid retained session');
      const mode = db.prepare('PRAGMA journal_mode=DELETE').get();
      if (mode?.journal_mode !== 'delete') throw new Error('invalid retained session');
    }
    const check = db.prepare('PRAGMA integrity_check(1)').all();
    if (check.length !== 1 || check[0].integrity_check !== 'ok') throw new Error('invalid retained session');
  } finally { db?.close(); }
  // A cold journal is no longer needed after a successful copy-only integrity check.
  // Do not remove any source file, and reject any unexpected copied side files.
  if (readdirSync(target).includes('conversations.sqlite-journal')) unlinkSync(join(target, 'conversations.sqlite-journal'));
  await validateRetainedSession(stage, id);
  unchanged();
}

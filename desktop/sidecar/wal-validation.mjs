// Strict supported WAL envelope. Reject incomplete/corrupt tails instead of
// allowing SQLite to silently ignore them and publish an older history.
import { openSync, closeSync, readSync, fstatSync } from 'node:fs';
import { RESTORE_LIMITS, createRestoreBudget } from './restore-budget.mjs';
export function validateWal(path, databasePath) {
  const fd = openSync(path, 'r'), budget = createRestoreBudget();
  const invalid = () => { throw new Error('invalid retained session'); };
  try {
    const bytes = fstatSync(fd).size;
    if (bytes > RESTORE_LIMITS.databaseBytes) throw new Error('restore limits exceeded');
    const header = Buffer.alloc(32);
    if (readSync(fd, header, 0, 32, 0) !== 32) invalid();
    const magic = header.readUInt32BE(0), page = header.readUInt32BE(8);
    if (![0x377f0682, 0x377f0683].includes(magic) || header.readUInt32BE(4) !== 3007000
      || page < 512 || page > 65536 || (page & (page - 1)) || bytes <= 32 || (bytes - 32) % (page + 24)) invalid();
    if (databasePath) {
      const database = openSync(databasePath, 'r'), dbHeader = Buffer.alloc(100);
      try {
        if (readSync(database, dbHeader, 0, 100, 0) !== 100
          || dbHeader.subarray(0, 16).toString() !== 'SQLite format 3\0'
          || dbHeader[18] !== 2 || dbHeader[19] !== 2
          || (dbHeader.readUInt16BE(16) === 1 ? 65536 : dbHeader.readUInt16BE(16)) !== page) invalid();
      } finally { closeSync(database); }
    }
    const word = magic === 0x377f0682 ? (b, i) => b.readUInt32LE(i) : (b, i) => b.readUInt32BE(i);
    let s0 = 0, s1 = 0;
    const checksum = b => { for (let i = 0; i < b.length; i += 8) {
      s0 = (s0 + word(b, i) + s1) >>> 0; s1 = (s1 + word(b, i + 4) + s0) >>> 0;
    } };
    checksum(header.subarray(0, 24));
    if (s0 !== header.readUInt32BE(24) || s1 !== header.readUInt32BE(28)) invalid();
    const frame = Buffer.alloc(page + 24); let committedFrames = 0;
    for (let offset = 32; offset < bytes; offset += frame.length) {
      budget.check();
      if (readSync(fd, frame, 0, frame.length, offset) !== frame.length || frame.readUInt32BE(0) === 0
        || frame.readUInt32BE(0) > RESTORE_LIMITS.databaseBytes / page
        || frame.readUInt32BE(4) > RESTORE_LIMITS.databaseBytes / page
        || !frame.subarray(8, 16).equals(header.subarray(16, 24))) invalid();
      checksum(frame.subarray(0, 8)); checksum(frame.subarray(24));
      if (s0 !== frame.readUInt32BE(16) || s1 !== frame.readUInt32BE(20)) invalid();
      if (frame.readUInt32BE(4)) committedFrames = (offset - 32) / frame.length + 1;
    }
    if (!committedFrames) invalid();
    return { pageSize: page, committedFrames, frames: (bytes - 32) / frame.length };
  } finally { closeSync(fd); }
}

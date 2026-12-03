"""Bounded regular-tar streaming for the explicit complete-lock collection only."""
import gzip
import hashlib
import importlib.util
import io
import json
import os
from pathlib import Path
import re
import shutil
import stat
import sys
import tarfile
import tempfile

spec = importlib.util.spec_from_file_location('comparison', Path(__file__).with_name('check-native-sources.py'))
comparison = importlib.util.module_from_spec(spec)
spec.loader.exec_module(comparison)
CHUNK = 64 * 1024
# Separate full-lock envelope, not a change to the original 244-package tools.
PACKAGE_LIMIT = 192 * 1024 * 1024
TOTAL_LIMIT = 1024 * 1024 * 1024
FILE_LIMIT = 16 * 1024 * 1024


class Limited:
    def __init__(self, stream, budget):
        self.stream, self.budget, self.used = stream, budget, 0

    def read(self, size):
        if not 0 < size <= CHUNK:
            raise ValueError('invalid streaming read')
        data = self.stream.read(size)
        self.used += len(data)
        self.budget[0] += len(data)
        if self.used > PACKAGE_LIMIT or self.budget[0] > TOTAL_LIMIT:
            raise ValueError('inflated stream limit')
        return data

    def exact(self, size):
        data = self.read(size)
        if len(data) != size:
            raise ValueError('truncated archive')
        return data


def stream_package(archive, prefix, base, budget):
    """Parse fixed headers before allocation; only bounded GNU long names allowed."""
    files, executable, source_modes = {}, [], {}
    count = 0
    with gzip.GzipFile(fileobj=io.BytesIO(archive)) as zipped:
        stream = Limited(zipped, budget)
        long_name = None
        while True:
            header = stream.exact(512)
            if header == bytes(512):
                if long_name is not None:
                    raise ValueError('dangling long name')
                if stream.exact(512) != bytes(512):
                    raise ValueError('invalid tar end')
                # Consume the gzip trailer/CRC and all padding, rejecting hidden members.
                while True:
                    padding = stream.read(CHUNK)
                    if not padding:
                        break
                    if any(padding):
                        raise ValueError('nonzero trailing archive data')
                break
            # frombuf parses only this block; it never follows extension payloads.
            item = tarfile.TarInfo.frombuf(header, 'utf-8', 'strict')
            if item.type == tarfile.GNUTYPE_LONGNAME:
                if long_name is not None or item.name != '././@LongLink' or not 1 < item.size <= 4096 or item.linkname:
                    raise ValueError('invalid long name header')
                encoded = stream.exact(item.size)
                if encoded[-1:] != b'\x00' or b'\x00' in encoded[:-1]:
                    raise ValueError('invalid long name value')
                long_name = encoded[:-1].decode('utf-8', 'strict')
                padding = (-item.size) % 512
                if padding and any(stream.exact(padding)):
                    raise ValueError('nonzero long name padding')
                continue
            if item.type not in (tarfile.REGTYPE, tarfile.AREGTYPE) or item.linkname or item.sparse is not None:
                raise ValueError('unsupported tar member')
            if long_name is not None:
                item.name, long_name = long_name, None
            if not item.name.startswith(prefix + '/'):
                raise ValueError('archive prefix mismatch')
            name = item.name[len(prefix) + 1:]
            parts = name.split('/')
            if (not name or '\\' in name or any(p in ('', '.', '..') for p in parts)
                    or len(parts) > 20 or any(ord(c) < 32 or ord(c) == 127 for c in name)
                    or name in ('.cargo-ok', '.cargo-checksum.json') or name in files):
                raise ValueError('unsafe or duplicate member')
            if item.size < 0 or item.size > FILE_LIMIT or len(files) >= 20000:
                raise ValueError('archive member limit')
            if item.mode & 0o7000 or item.mode & ~0o100777:
                raise ValueError('unsupported source mode')
            # No set-ID, group or other permission is restored. Execution is only
            # recorded/restored to owner; this tool never executes source files.
            mode = 0o700 if item.mode & 0o111 else 0o600
            directory = base
            for part in parts[:-1]:
                directory /= part
                directory.mkdir(mode=0o700, exist_ok=True)
                comparison.directory(directory)
            target = directory / parts[-1]
            fd = os.open(target, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, mode)
            hasher = hashlib.sha256()
            with os.fdopen(fd, 'wb') as output:
                remaining = item.size
                while remaining:
                    data = stream.exact(min(CHUNK, remaining))
                    output.write(data)
                    hasher.update(data)
                    remaining -= len(data)
            padding = (-item.size) % 512
            if padding and any(stream.exact(padding)):
                raise ValueError('nonzero member padding')
            # Independently re-read the just-written file with a bounded descriptor.
            written = comparison.read_regular(target, FILE_LIMIT, True)
            info = target.lstat()
            if len(written) != item.size or comparison.digest(written) != hasher.hexdigest() or info.st_mode & 0o777 != mode:
                raise ValueError('written source mismatch')
            del written
            files[name] = hasher.hexdigest()
            source_modes[name] = item.mode
            count += item.size
            if mode == 0o700:
                executable.append(name)
        if not files:
            raise ValueError('empty source archive')
    # Check exact membership too, including case/normalization collisions via O_EXCL.
    actual = set()
    for directory, dirs, names in os.walk(base, followlinks=False):
        for name in dirs + names:
            path = Path(directory) / name
            info = path.lstat()
            if stat.S_ISREG(info.st_mode):
                actual.add(path.relative_to(base).as_posix())
            elif not stat.S_ISDIR(info.st_mode):
                raise ValueError('unsafe output member')
    if actual != set(files):
        raise ValueError('written membership mismatch')
    return {'files': files, 'bytes': count, 'executable': executable, 'sourceModes': source_modes}


def write_new(path, data):
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
    with os.fdopen(fd, 'wb') as output:
        output.write(data)


def materialize(staged, parent, lock):
    staged, parent, lock = Path(staged), Path(parent), Path(lock)
    comparison.directory(staged)
    comparison.directory(parent)
    raw = comparison.read_regular(comparison.member(staged, 'sources.json'), 4 * 1024 * 1024)
    manifest = json.loads(raw)
    lock_bytes = comparison.read_regular(lock, 4 * 1024 * 1024)
    entries = manifest.get('archives')
    if (manifest.get('schema') != 1 or manifest.get('scope') != 'cargo-lock-registry-packages-not-resolve-or-link-map'
            or manifest.get('acceptance') != 'locked-archive-staging-not-source-obligation-clearance'
            or manifest.get('complete') is not False or manifest.get('published') is not False
            or manifest.get('built') is not False or manifest.get('lockSha256') != comparison.digest(lock_bytes)
            or not isinstance(entries, list) or not 0 < len(entries) <= 2000):
        raise ValueError('unsupported lock collection')
    # Bind to the generated lock's registry identities, not only its supplied digest.
    locked = {}
    text = lock_bytes.decode('utf-8', 'strict')
    if not re.match(r'(?:#[^\n]*\n|\s)*version = 4\s*\n', text):
        raise ValueError('unsupported source lock')
    if re.search(r'^\s*\[(?!\[package\]\]\s*$)', text, re.M):
        raise ValueError('unsupported lock section')
    for block in text.split('[[package]]')[1:]:
        fields = {}
        for key in ('name', 'version', 'source', 'checksum'):
            values = re.findall(r'^' + key + r' = "([^"\\\r\n]+)"$', block, re.M)
            declarations = re.findall(r'^\s*' + key + r'\s*=', block, re.M)
            if len(values) != len(declarations) or len(values) > 1:
                raise ValueError('ambiguous source lock')
            if values:
                fields[key] = values[0]
        if 'source' not in fields:
            continue
        identity = (fields.get('name'), fields.get('version'))
        if fields['source'] != 'registry+https://github.com/rust-lang/crates.io-index' or identity in locked or not re.fullmatch('[a-f0-9]{64}', fields.get('checksum', '')):
            raise ValueError('unsupported locked identity')
        locked[identity] = fields['checksum']
    seen = set()
    for entry in entries:
        name, version = entry['name'], entry['version']
        prefix = name + '-' + version
        if (not re.fullmatch(r'[-a-zA-Z0-9_]+', name) or not re.fullmatch(r'[-a-zA-Z0-9.+]+', version)
                or entry.get('source') != 'registry+https://github.com/rust-lang/crates.io-index'
                or prefix in seen or entry['path'] != 'archives/' + prefix + '.crate'
                or locked.get((name, version)) != entry['sha256']):
            raise ValueError('invalid locked archive')
        seen.add(prefix)
    if len(seen) != len(locked):
        raise ValueError('lock membership mismatch')
    if shutil.disk_usage(parent).free < TOTAL_LIMIT + 128 * 1024 * 1024:
        raise ValueError('insufficient source capacity')
    root = Path(tempfile.mkdtemp(prefix='moss-locked-vendor-', dir=parent))
    try:
        vendor = root / 'vendor'
        vendor.mkdir(mode=0o700)
        budget, compressed, rows = [0], 0, []
        for entry in entries:
            archive = comparison.read_regular(comparison.member(staged, entry['path']), FILE_LIMIT)
            if comparison.digest(archive) != entry['sha256'] or len(archive) != entry['bytes']:
                raise ValueError('archive checksum mismatch')
            compressed += len(archive)
            if compressed > 128 * 1024 * 1024:
                raise ValueError('compressed total limit')
            base = vendor / (entry['name'] + '-' + entry['version'])
            base.mkdir(mode=0o700)
            row = stream_package(archive, base.name, base, budget)
            checksum = json.dumps({'files': row['files'], 'package': entry['sha256']}, sort_keys=True).encode() + b'\n'
            write_new(base / '.cargo-checksum.json', checksum)
            rows.append({'name': entry['name'], 'version': entry['version'], 'archiveSha256': entry['sha256'],
                         'files': len(row['files']), 'bytes': row['bytes'], 'executable': row['executable'],
                         'sourceModes': row['sourceModes'], 'checksumSha256': comparison.digest(checksum), 'licenseReview': 'pending'})
        path = str(vendor.resolve())
        if any(ord(c) < 32 or ord(c) == 127 for c in path):
            raise ValueError('unsupported vendor path')
        config = ('[source.crates-io]\nreplace-with = "moss-locked"\n[source.moss-locked]\ndirectory = '
                  + json.dumps(path, ensure_ascii=False) + '\n[net]\noffline = true\n').encode()
        write_new(root / 'cargo-source.toml', config)
        if comparison.read_regular(lock, 4 * 1024 * 1024) != lock_bytes or comparison.read_regular(staged / 'sources.json', 4 * 1024 * 1024) != raw:
            raise ValueError('source inputs changed')
        report = {'schema': 1, 'acceptance': 'streamed-lock-directory-source-not-build-or-distribution-clearance',
                  'complete': False, 'published': False, 'built': False, 'scope': manifest['scope'],
                  'sourcesManifestSha256': comparison.digest(raw), 'lockSha256': comparison.digest(lock_bytes),
                  'configSha256': comparison.digest(config), 'inflatedBytes': budget[0],
                  'packages': len(rows), 'files': sum(x['files'] for x in rows), 'bytes': sum(x['bytes'] for x in rows),
                  'limitations': ['No archive code executed; no resolver, build, publisher authentication or distribution clearance.',
                                  'Regular tar members with bounded GNU long names only; PAX, links and special members rejected.',
                                  'Owner execute bit restored when any archive execute bit is set; all other files 0600, directories 0700.',
                                  'No atomic snapshot, hard I/O deadline, malicious same-account or ancestor-race protection.',
                                  'Compressed archive and one written member can be buffered; streaming is not a process-wide memory cap.',
                                  'Expanded license inventory and all recipient distribution obligations remain pending.'],
                  'dependencies': rows}
        write_new(root / 'vendor.json', json.dumps(report, indent=2).encode() + b'\n')
        return root
    except BaseException:
        shutil.rmtree(root)
        raise


if __name__ == '__main__':
    try:
        if len(sys.argv) != 7 or sys.argv[1] != '--staged' or sys.argv[3] != '--parent' or sys.argv[5] != '--lock':
            raise ValueError('explicit staged, parent and lock required')
        print('LOCKED_VENDOR_PREPARED ' + str(materialize(sys.argv[2], sys.argv[4], sys.argv[6])))
    except Exception:
        print('LOCKED_VENDOR_FAILED', file=sys.stderr)
        sys.exit(1)

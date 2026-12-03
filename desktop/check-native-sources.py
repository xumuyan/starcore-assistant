"""Read-only byte comparison; never extract archives or execute crate code."""
import gzip
import hashlib
import io
import json
import os
from pathlib import Path
import re
import stat
import sys
import tarfile


def digest(data):
    return hashlib.sha256(data).hexdigest()


def read_regular(path, maximum, empty=False):
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    try:
        info = os.fstat(fd)
        if not stat.S_ISREG(info.st_mode) or info.st_size > maximum or (not empty and not info.st_size):
            raise ValueError('source file size/type invalid')
        with os.fdopen(os.dup(fd), 'rb') as stream:
            data = stream.read(info.st_size + 1)
        if len(data) != info.st_size:
            raise ValueError('source file changed')
        return data
    finally:
        os.close(fd)


def directory(path):
    info = path.lstat()
    if not stat.S_ISDIR(info.st_mode):
        raise ValueError('unsafe source directory')


def member(root, name):
    if not isinstance(name, str) or '\\' in name or any(x in ('', '.', '..') for x in name.split('/')):
        raise ValueError('unsafe member path')
    current = root
    for part in name.split('/'):
        current = current / part
        if stat.S_ISLNK(current.lstat().st_mode):
            raise ValueError('linked source member')
    return current


def compare_archive(archive, base, prefix):
    directory(base)
    # Bound inflation before tar parsing, including PAX/longname metadata.
    with gzip.GzipFile(fileobj=io.BytesIO(archive)) as stream:
        raw = stream.read(64 * 1024 * 1024 + 1)
    if len(raw) > 64 * 1024 * 1024:
        raise ValueError('inflated archive limit')
    expected = set()
    total = 0
    with tarfile.open(fileobj=io.BytesIO(raw), mode='r:') as tar:
        for item in tar:
            if not item.name.startswith(prefix + '/'):
                raise ValueError('archive prefix mismatch')
            name = item.name[len(prefix) + 1:]
            if not name or '\\' in name or any(p in ('', '.', '..') for p in name.split('/')):
                raise ValueError('unsafe archive member')
            if not item.isfile() or item.linkname or item.sparse is not None:
                raise ValueError('unsupported archive member')
            if name in expected or name == '.cargo-ok':
                raise ValueError('duplicate or reserved archive member')
            if item.size > 16 * 1024 * 1024 or len(expected) >= 20000:
                raise ValueError('archive member limit')
            expected.add(name)
            with tar.extractfile(item) as stream:
                data = stream.read(item.size + 1)
            if len(data) != item.size or read_regular(member(base, name), 16 * 1024 * 1024, True) != data:
                raise ValueError('source bytes differ')
            total += len(data)
    if not expected:
        raise ValueError('empty source archive')
    actual = set()
    visited = 0

    def walk(path, prefix='', depth=0):
        nonlocal visited
        if depth > 20:
            raise ValueError('cache depth limit')
        for entry in sorted(path.iterdir()):
            visited += 1
            if visited > 25000:
                raise ValueError('cache entry limit')
            kind = entry.lstat().st_mode
            name = prefix + entry.name
            if stat.S_ISDIR(kind):
                walk(entry, name + '/', depth + 1)
            elif stat.S_ISREG(kind):
                actual.add(name)
            else:
                raise ValueError('unsafe cache entry')
    walk(base)
    if '.cargo-ok' in actual:
        if read_regular(base / '.cargo-ok', 64) != b'{"v":1}':
            raise ValueError('unknown cargo marker')
        actual.remove('.cargo-ok')
    if actual != expected:
        raise ValueError('source membership differs')
    return {'files': len(expected), 'bytes': total}


def compare_sources(staged, cache):
    staged, cache = Path(staged), Path(cache)
    directory(staged)
    directory(cache)
    manifest_bytes = read_regular(member(staged, 'sources.json'), 4 * 1024 * 1024)
    manifest = json.loads(manifest_bytes)
    archives = manifest.get('archives')
    if (manifest.get('schema') != 1 or manifest.get('target') != 'aarch64-apple-darwin'
            or manifest.get('acceptance') != 'locked-archive-staging-not-source-obligation-clearance'
            or manifest.get('complete') is not False or manifest.get('published') is not False
            or not isinstance(archives, list) or not 0 < len(archives) <= 2000):
        raise ValueError('unsupported source manifest')
    rows, seen = [], set()
    compressed = expanded = 0
    for entry in archives:
        name, version = entry['name'], entry['version']
        if (not re.fullmatch(r'[-a-zA-Z0-9_]+', name) or not re.fullmatch(r'[-a-zA-Z0-9.+]+', version)
                or entry.get('source') != 'registry+https://github.com/rust-lang/crates.io-index'):
            raise ValueError('unsupported source identity')
        prefix = name + '-' + version
        if prefix in seen or entry['path'] != 'archives/' + prefix + '.crate':
            raise ValueError('duplicate or invalid source path')
        seen.add(prefix)
        data = read_regular(member(staged, entry['path']), 16 * 1024 * 1024)
        if digest(data) != entry['sha256'] or len(data) != entry['bytes']:
            raise ValueError('archive identity mismatch')
        compressed += len(data)
        if compressed > 128 * 1024 * 1024:
            raise ValueError('compressed total limit')
        result = compare_archive(data, member(cache, prefix), prefix)
        expanded += result['bytes']
        if expanded > 512 * 1024 * 1024:
            raise ValueError('source total limit')
        rows.append({'name': name, 'version': version, 'archiveSha256': entry['sha256'], **result})
    return {'schema': 1, 'acceptance': 'archive-cache-byte-comparison-only', 'complete': False,
            'published': False, 'sourcesManifestSha256': digest(manifest_bytes),
            'archives': len(rows), 'files': sum(p['files'] for p in rows), 'bytes': expanded,
            'limitations': ['Observed cache bytes only, not build input attestation or a final link map.',
                            'Manifest checksums are supplied; this check does not authenticate publishers or independently parse Cargo.lock.',
                            'No atomic filesystem snapshot or hard I/O deadline; postcheck changes remain possible.',
                            'Recipient source access and all distribution obligations remain pending.'],
            'dependencies': rows}


if __name__ == '__main__':
    try:
        if len(sys.argv) != 5 or sys.argv[1] != '--staged' or sys.argv[3] != '--cache':
            raise ValueError('explicit staged and cache directories required')
        print(json.dumps(compare_sources(sys.argv[2], sys.argv[4]), ensure_ascii=True, indent=2))
    except Exception:
        print('NATIVE_SOURCE_COMPARISON_FAILED', file=sys.stderr)
        sys.exit(1)

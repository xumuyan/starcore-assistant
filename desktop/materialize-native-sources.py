"""Explicit isolated source materialization. Never run archive code or alter Cargo caches."""
import gzip
import importlib.util
import io
import json
import os
from pathlib import Path
import re
import shutil
import sys
import tarfile
import tempfile

spec = importlib.util.spec_from_file_location('source_comparison', Path(__file__).with_name('check-native-sources.py'))
comparison = importlib.util.module_from_spec(spec)
spec.loader.exec_module(comparison)


def members(data, prefix):
    with gzip.GzipFile(fileobj=io.BytesIO(data)) as stream:
        raw = stream.read(64 * 1024 * 1024 + 1)
    if len(raw) > 64 * 1024 * 1024:
        raise ValueError('inflated archive limit')
    rows, seen = [], set()
    with tarfile.open(fileobj=io.BytesIO(raw), mode='r:') as tar:
        for item in tar:
            if not item.name.startswith(prefix + '/'):
                raise ValueError('archive prefix mismatch')
            name = item.name[len(prefix) + 1:]
            parts = name.split('/')
            if (not name or '\\' in name or any(p in ('', '.', '..') for p in parts)
                    or len(parts) > 20 or '\x00' in name):
                raise ValueError('unsafe archive path')
            if (not item.isfile() or item.linkname or item.sparse is not None
                    or name in seen or name == '.cargo-ok'):
                raise ValueError('unsupported archive member')
            if item.size < 0 or item.size > 16 * 1024 * 1024 or len(rows) >= 20000:
                raise ValueError('archive member limit')
            seen.add(name)
            with tar.extractfile(item) as stream:
                content = stream.read(item.size + 1)
            if len(content) != item.size:
                raise ValueError('truncated archive member')
            rows.append((name, content))
    if not rows:
        raise ValueError('empty source archive')
    # No file may serve as another file's parent, regardless of ordering.
    for name in seen:
        parts = name.split('/')
        if any('/'.join(parts[:i]) in seen for i in range(1, len(parts))):
            raise ValueError('archive path conflict')
    return rows


def materialize(staged, parent):
    staged, parent = Path(staged), Path(parent)
    comparison.directory(staged)
    comparison.directory(parent)
    manifest_bytes = comparison.read_regular(comparison.member(staged, 'sources.json'), 4 * 1024 * 1024)
    manifest = json.loads(manifest_bytes)
    entries = manifest.get('archives')
    if (manifest.get('schema') != 1 or manifest.get('target') != 'aarch64-apple-darwin'
            or manifest.get('acceptance') != 'locked-archive-staging-not-source-obligation-clearance'
            or manifest.get('complete') is not False or manifest.get('published') is not False
            or not isinstance(entries, list) or not 0 < len(entries) <= 2000):
        raise ValueError('unsupported source manifest')
    seen = set()
    for entry in entries:
        if (not re.fullmatch(r'[-a-zA-Z0-9_]+', entry['name'])
                or not re.fullmatch(r'[-a-zA-Z0-9.+]+', entry['version'])
                or entry.get('source') != 'registry+https://github.com/rust-lang/crates.io-index'):
            raise ValueError('unsupported source identity')
        prefix = entry['name'] + '-' + entry['version']
        if prefix in seen or entry['path'] != 'archives/' + prefix + '.crate':
            raise ValueError('invalid archive path')
        seen.add(prefix)
    root = Path(tempfile.mkdtemp(prefix='moss-source-tree-', dir=parent))
    try:
        cache = root / 'sources'
        cache.mkdir(mode=0o700)
        compressed = total = 0
        for entry in entries:
            prefix = entry['name'] + '-' + entry['version']
            data = comparison.read_regular(comparison.member(staged, entry['path']), 16 * 1024 * 1024)
            if len(data) != entry['bytes'] or comparison.digest(data) != entry['sha256']:
                raise ValueError('archive checksum mismatch')
            compressed += len(data)
            if compressed > 128 * 1024 * 1024:
                raise ValueError('compressed total limit')
            rows = members(data, prefix)
            total += sum(len(content) for _, content in rows)
            if total > 512 * 1024 * 1024:
                raise ValueError('source total limit')
            base = cache / prefix
            base.mkdir(mode=0o700)
            for name, content in rows:
                parts = name.split('/')
                directory = base
                for part in parts[:-1]:
                    directory = directory / part
                    directory.mkdir(mode=0o700, exist_ok=True)
                    comparison.directory(directory)
                # O_EXCL also rejects filesystem case/normalization collisions.
                fd = os.open(directory / parts[-1], os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
                with os.fdopen(fd, 'wb') as stream:
                    stream.write(content)
        # Existing strict byte/member comparison, without exceptions or deduplication.
        report = comparison.compare_sources(staged, cache)
        if report['sourcesManifestSha256'] != comparison.digest(manifest_bytes):
            raise ValueError('source manifest changed')
        report.update({'acceptance': 'isolated-source-tree-only-not-build-or-distribution-clearance',
                       'built': False, 'installed': False,
                       'materialization': 'regular-files-only-private-modes-no-archive-metadata-or-code-execution'})
        report['limitations'].append('All files use private 0600 modes, not archive executable modes; this is not a Cargo vendor source or a validated build tree.')
        fd = os.open(root / 'comparison.json', os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
        with os.fdopen(fd, 'w') as stream:
            json.dump(report, stream, indent=2)
            stream.write('\n')
        return root
    except BaseException:
        shutil.rmtree(root)
        raise


if __name__ == '__main__':
    try:
        if len(sys.argv) != 5 or sys.argv[1] != '--staged' or sys.argv[3] != '--parent':
            raise ValueError('explicit staged and parent directories required')
        print('NATIVE_SOURCE_TREE ' + str(materialize(sys.argv[2], sys.argv[4])))
    except Exception:
        print('NATIVE_SOURCE_TREE_FAILED', file=sys.stderr)
        sys.exit(1)

"""Offline comparison of recorded JS input bytes to lock-bound npm archives.
No extraction, package execution, cache repair or build/release approval.
"""
import base64
import gzip
import hashlib
import io
import json
from pathlib import Path
import re
import sys
import tarfile
from importlib.util import spec_from_file_location, module_from_spec

_spec = spec_from_file_location('native_source_reader', Path(__file__).with_name('check-native-sources.py'))
_reader = module_from_spec(_spec)
_spec.loader.exec_module(_reader)
read_regular, member, directory = _reader.read_regular, _reader.member, _reader.directory


def sha(data):
    return hashlib.sha256(data).hexdigest()


def safe_path(name):
    if (not isinstance(name, str) or len(name) > 4096 or '\\' in name
            or any(ord(c) < 32 or ord(c) == 127 for c in name)
            or any(p in ('', '.', '..') for p in name.split('/'))):
        raise ValueError('unsafe npm member')
    return name


def archive_files(data):
    # Includes tar metadata in inflation bound; gzip CRC/trailer checked to EOF.
    with gzip.GzipFile(fileobj=io.BytesIO(data)) as stream:
        raw = stream.read(64 * 1024 * 1024 + 1)
    if len(raw) > 64 * 1024 * 1024:
        raise ValueError('npm inflation limit')
    files, seen = {}, set()
    with tarfile.open(fileobj=io.BytesIO(raw), mode='r:') as tar:
        for item in tar:
            name = safe_path(item.name.rstrip('/') if item.isdir() else item.name)
            if not (name == 'package' or name.startswith('package/')):
                raise ValueError('npm prefix mismatch')
            if name in seen or len(seen) >= 20000:
                raise ValueError('npm duplicate/member limit')
            seen.add(name)
            if item.pax_headers or item.linkname or item.sparse is not None or not (item.isfile() or item.isdir()):
                raise ValueError('unsupported npm member')
            if item.isdir():
                continue
            if item.size > 16 * 1024 * 1024 or name == 'package':
                raise ValueError('npm member size invalid')
            with tar.extractfile(item) as stream:
                content = stream.read(item.size + 1)
            if len(content) != item.size:
                raise ValueError('npm member truncated')
            files[name[8:]] = content
    if 'package.json' not in files:
        raise ValueError('npm manifest missing')
    return files, len(raw)


def verify(evidence_path, root, archives):
    root, archives = Path(root), Path(archives)
    directory(root)
    directory(archives)
    evidence_bytes = read_regular(Path(evidence_path), 16 * 1024 * 1024)
    evidence = json.loads(evidence_bytes)
    if (evidence.get('schema') != 1 or evidence.get('scope') != 'frontend-and-sidecar-only'
            or evidence.get('acceptance') != 'post-build-esbuild-input-observation-only'
            or evidence.get('complete') is not False):
        raise ValueError('unsupported JS evidence')
    lock_bytes = read_regular(member(root, 'package-lock.json'), 16 * 1024 * 1024)
    lock = json.loads(lock_bytes)
    if sha(lock_bytes) != evidence['packageLockSha256'] or lock.get('lockfileVersion') != 3:
        raise ValueError('npm lock drift')
    rows = evidence['packages'] + evidence['auxiliaryPackages']
    if not 0 < len(rows) <= 2000:
        raise ValueError('npm package count invalid')
    packages = {}
    for row in rows:
        path = safe_path(row['path'])
        if not re.fullmatch(r'(?:node_modules/(?:@[A-Za-z0-9_.-]+/)?[A-Za-z0-9_.-]+/)*node_modules/(?:@[A-Za-z0-9_.-]+/)?[A-Za-z0-9_.-]+', path):
            raise ValueError('unsupported npm package path')
        if path in packages and packages[path] != row:
            raise ValueError('conflicting npm package')
        packages[path] = row
    selected = {}
    inputs = evidence['inputs'] + evidence['auxiliaryInputs']
    if len(inputs) > 20000:
        raise ValueError('npm input count invalid')
    for row in inputs:
        path = safe_path(row['path'])
        if not path.startswith('node_modules/'):
            continue
        if path in selected and selected[path] != row:
            raise ValueError('conflicting npm input')
        selected[path] = row
    owners = {}
    for path in selected:
        matches = [p for p in packages if path.startswith(p + '/')]
        if not matches:
            raise ValueError('unbound npm input')
        owners[path] = max(matches, key=len)
    results, compressed, inflated, compared = [], 0, 0, 0
    for path, row in sorted(packages.items()):
        pin = lock['packages'].get(path, {})
        sri = row['lockIntegrity']
        if (pin.get('version') != row['version'] or pin.get('integrity') != sri or pin.get('link')
                or not isinstance(sri, str) or not sri.startswith('sha512-')):
            raise ValueError('npm lock identity mismatch')
        digest = base64.b64decode(sri[7:], validate=True)
        if len(digest) != 64 or base64.b64encode(digest).decode() != sri[7:]:
            raise ValueError('invalid npm integrity')
        archive_name = digest.hex() + '.tgz'
        data = read_regular(member(archives, archive_name), 16 * 1024 * 1024)
        compressed += len(data)
        if compressed > 128 * 1024 * 1024:
            raise ValueError('npm compressed total limit')
        if hashlib.sha512(data).digest() != digest:
            raise ValueError('npm archive integrity mismatch')
        files, size = archive_files(data)
        inflated += size
        if inflated > 512 * 1024 * 1024:
            raise ValueError('npm inflated total limit')
        manifest = files['package.json']
        pkg = json.loads(manifest)
        if pkg.get('name') != row['name'] or pkg.get('version') != row['version'] or sha(manifest) != row['manifestSha256']:
            raise ValueError('npm archive manifest mismatch')
        if read_regular(member(root, path + '/package.json'), 16 * 1024 * 1024) != manifest:
            raise ValueError('installed npm manifest differs')
        count = 0
        for input_path, input_row in selected.items():
            if owners[input_path] != path:
                continue
            content = files.get(input_path[len(path) + 1:])
            if content is None or len(content) != input_row['bytes'] or sha(content) != input_row['sha256']:
                raise ValueError('recorded npm input differs')
            if read_regular(member(root, input_path), 16 * 1024 * 1024, True) != content:
                raise ValueError('installed npm input differs')
            count += 1
        compared += count
        results.append({'path': path, 'name': row['name'], 'version': row['version'],
                        'archive': archive_name, 'archiveSha256': sha(data), 'archiveBytes': len(data),
                        'lockIntegrity': sri, 'matchedInputs': count, 'integrityVerified': True})
    return {'schema': 1, 'acceptance': 'lock-archive-selected-input-comparison-only',
            'complete': False, 'published': False, 'evidenceSha256': sha(evidence_bytes),
            'packageLockSha256': sha(lock_bytes), 'matchedInputs': compared, 'packages': results,
            'limitations': ['Selected recorded npm inputs and manifests only, not whole node_modules membership.',
                           'Lock integrity is not publisher authentication or license clearance.',
                           'No atomic build snapshot, tool binary, SDK/native link or final application proof.',
                           'Read-only parsing has byte limits, not a hard I/O deadline.']}


if __name__ == '__main__':
    try:
        if len(sys.argv) != 7 or sys.argv[1::2] != ['--evidence', '--root', '--archives']:
            raise ValueError('explicit inputs required')
        print(json.dumps(verify(sys.argv[2], sys.argv[4], sys.argv[6]), indent=2))
    except Exception:
        print('NPM_BUILD_INPUT_CHECK_FAILED', file=sys.stderr)
        sys.exit(1)

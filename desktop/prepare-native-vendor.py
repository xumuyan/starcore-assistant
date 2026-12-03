"""Prepare a new Cargo directory source from an already verified isolated tree.
No downloads, archive extraction, builds or workspace configuration changes.
"""
import importlib.util
import json
import os
from pathlib import Path
import shutil
import sys
import tempfile

spec = importlib.util.spec_from_file_location('comparison', Path(__file__).with_name('check-native-sources.py'))
comparison = importlib.util.module_from_spec(spec)
spec.loader.exec_module(comparison)


def write_new(path, data):
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
    with os.fdopen(fd, 'wb') as stream:
        stream.write(data)


def prepare(staged, sources, parent):
    staged, sources, parent = Path(staged), Path(sources), Path(parent)
    comparison.directory(parent)
    # All archive hashes, members and source bytes must match before writing.
    checked = comparison.compare_sources(staged, sources)
    manifest_bytes = comparison.read_regular(comparison.member(staged, 'sources.json'), 4 * 1024 * 1024)
    if comparison.digest(manifest_bytes) != checked['sourcesManifestSha256']:
        raise ValueError('manifest changed')
    manifest = json.loads(manifest_bytes)
    root = Path(tempfile.mkdtemp(prefix='moss-native-vendor-', dir=parent))
    try:
        vendor = root / 'vendor'
        vendor.mkdir(mode=0o700)
        rows = []
        for entry in manifest['archives']:
            prefix = entry['name'] + '-' + entry['version']
            base = comparison.member(sources, prefix)
            destination = vendor / prefix
            destination.mkdir(mode=0o700)
            hashes = {}
            def copy(directory, target, relative='', depth=0):
                if depth > 20:
                    raise ValueError('source depth limit')
                for path in sorted(directory.iterdir()):
                    name = relative + path.name
                    if path.is_symlink():
                        raise ValueError('linked source')
                    if path.is_dir():
                        (target / path.name).mkdir(mode=0o700)
                        copy(path, target / path.name, name + '/', depth + 1)
                    elif name == '.cargo-ok':
                        if comparison.read_regular(path, 64) != b'{"v":1}':
                            raise ValueError('unknown cargo marker')
                    else:
                        if name == '.cargo-checksum.json':
                            raise ValueError('reserved cargo checksum')
                        content = comparison.read_regular(path, 16 * 1024 * 1024, True)
                        write_new(target / path.name, content)
                        hashes[name] = comparison.digest(content)
            copy(base, destination)
            # Recheck copied members against the archive BEFORE adding Cargo metadata.
            archive = comparison.read_regular(comparison.member(staged, entry['path']), 16 * 1024 * 1024)
            if comparison.digest(archive) != entry['sha256'] or len(archive) != entry['bytes']:
                raise ValueError('archive changed')
            copied = comparison.compare_archive(archive, destination, prefix)
            checksum = json.dumps({'files': hashes, 'package': entry['sha256']}, sort_keys=True).encode() + b'\n'
            write_new(destination / '.cargo-checksum.json', checksum)
            rows.append({'name': entry['name'], 'version': entry['version'],
                         'archiveSha256': entry['sha256'], 'checksumSha256': comparison.digest(checksum), **copied})
        # JSON basic strings are valid TOML basic strings for these paths. Reject
        # control characters explicitly rather than relying on JSON-only escapes.
        absolute = str(vendor.resolve())
        if any(ord(c) < 32 or ord(c) == 127 for c in absolute):
            raise ValueError('unsupported vendor path')
        config = ('[source.crates-io]\nreplace-with = "moss-isolated"\n'
                  '[source.moss-isolated]\ndirectory = ' + json.dumps(absolute, ensure_ascii=False) + '\n'
                  '[net]\noffline = true\n')
        write_new(root / 'cargo-source.toml', config.encode())
        # Validate source tree again; the source itself is never given checksum files.
        if comparison.compare_sources(staged, sources) != checked:
            raise ValueError('source changed')
        report = {'schema': 1, 'acceptance': 'cargo-directory-source-preparation-only',
                  'complete': False, 'published': False, 'built': False,
                  'sourcesManifestSha256': checked['sourcesManifestSha256'],
                  'configSha256': comparison.digest(config.encode()), 'dependencies': rows,
                  'limitations': ['Manifest checksums are supplied, not independent lock or publisher authentication.',
                                  'Cargo resolution and compilation require separate acceptance; target-filtered sources may omit resolver dependencies.',
                                  'Files are private 0600 copies; executable mode requirements are not restored or validated.',
                                  'No atomic snapshot, hard I/O deadline or same-account ancestor race protection.',
                                  'Final build correspondence, license notices and recipient access remain pending.']}
        write_new(root / 'vendor.json', json.dumps(report, indent=2).encode() + b'\n')
        return root
    except BaseException:
        shutil.rmtree(root)
        raise


if __name__ == '__main__':
    try:
        if len(sys.argv) != 7 or sys.argv[1] != '--staged' or sys.argv[3] != '--sources' or sys.argv[5] != '--parent':
            raise ValueError('explicit staged, sources and parent required')
        print('NATIVE_VENDOR_PREPARED ' + str(prepare(sys.argv[2], sys.argv[4], sys.argv[6])))
    except Exception:
        print('NATIVE_VENDOR_FAILED', file=sys.stderr)
        sys.exit(1)

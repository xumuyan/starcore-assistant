import gzip
import importlib.util
import io
import json
import os
from pathlib import Path
import tarfile
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('locked_vendor', Path(__file__).resolve().parents[1] / 'desktop/materialize-locked-vendor.py')
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)


def archive(rows):
    out = io.BytesIO()
    with tarfile.open(fileobj=out, mode='w:gz', format=tarfile.USTAR_FORMAT) as t:
        for name, content, kind, mode in rows:
            item = tarfile.TarInfo('sample-1/' + name)
            item.type, item.mode = kind, mode
            item.size = len(content)
            if kind in (tarfile.SYMTYPE, tarfile.LNKTYPE):
                item.linkname = '/outside'
            t.addfile(item, io.BytesIO(content))
    return out.getvalue()


class StreamedVendor(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(prefix='moss-stream-vendor-test-')
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.staged = self.root / 'stage'
        (self.staged / 'archives').mkdir(parents=True)
        self.parent = self.root / 'parent'
        self.parent.mkdir()
        self.lock = self.root / 'Cargo.lock'
        self.rows = [('src/lib.rs', b'pub fn value() -> u8 { 7 }\n', tarfile.REGTYPE, 0o644),
                     ('script', b'#!/bin/sh\nexit 42\n', tarfile.REGTYPE, 0o755), ('empty', b'', tarfile.REGTYPE, 0o600)]

    def prepare(self, rows=None):
        data = archive(self.rows if rows is None else rows)
        digest = m.comparison.digest(data)
        (self.staged / 'archives/sample-1.crate').write_bytes(data)
        self.lock.write_text('version = 4\n[[package]]\nname = "sample"\nversion = "1"\nsource = "registry+https://github.com/rust-lang/crates.io-index"\nchecksum = "' + digest + '"\n')
        self.manifest = {'schema': 1, 'scope': 'cargo-lock-registry-packages-not-resolve-or-link-map',
                         'acceptance': 'locked-archive-staging-not-source-obligation-clearance', 'complete': False,
                         'published': False, 'built': False, 'lockSha256': m.comparison.digest(self.lock.read_bytes()),
                         'archives': [{'name': 'sample', 'version': '1', 'source': 'registry+https://github.com/rust-lang/crates.io-index',
                                       'sha256': digest, 'path': 'archives/sample-1.crate', 'bytes': len(data)}]}
        self.save()
        return data

    def save(self):
        (self.staged / 'sources.json').write_text(json.dumps(self.manifest))

    def run_stage(self):
        return m.materialize(self.staged, self.parent, self.lock)

    def test_bytes_checksums_modes_and_separate_outputs(self):
        original = self.prepare()
        first = self.run_stage()
        second = self.run_stage()
        self.assertNotEqual(first, second)
        base = first / 'vendor/sample-1'
        checksum = json.loads((base / '.cargo-checksum.json').read_bytes())
        self.assertEqual(checksum['package'], m.comparison.digest(original))
        for name, content, _, mode in self.rows:
            self.assertEqual((base / name).read_bytes(), content)
            self.assertEqual(checksum['files'][name], m.comparison.digest(content))
            self.assertEqual((base / name).stat().st_mode & 0o777, 0o700 if mode & 0o111 else 0o600)
        report = json.loads((first / 'vendor.json').read_bytes())
        self.assertEqual(report['files'], 3)
        self.assertEqual(report['dependencies'][0]['executable'], ['script'])
        for key in ['built', 'published', 'complete']: self.assertFalse(report[key])
        self.assertEqual((self.staged / 'archives/sample-1.crate').read_bytes(), original)

    def test_lock_drift_checksum_and_capacity_fail_without_touching_old(self):
        self.prepare()
        old = self.parent / 'preserve'
        old.write_bytes(b'keep')
        self.lock.write_bytes(b'drift')
        with self.assertRaises(ValueError): self.run_stage()
        self.prepare()
        (self.staged / 'archives/sample-1.crate').write_bytes(b'drift')
        with self.assertRaisesRegex(ValueError, 'checksum'): self.run_stage()
        self.prepare()
        with patch.object(m.shutil, 'disk_usage', return_value=type('Usage', (), {'free': 1})()):
            with self.assertRaisesRegex(ValueError, 'capacity'): self.run_stage()
        self.assertEqual(list(self.parent.iterdir()), [old])
        self.assertEqual(old.read_bytes(), b'keep')

    def test_traversal_links_duplicate_conflict_modes_reserved_and_extensions(self):
        bad = [[(name, b'x', tarfile.REGTYPE, 0o644)] for name in ['../escape', '/absolute', './a', 'a//b', 'a\\b', '.cargo-ok', '.cargo-checksum.json']]
        bad += [[('link', b'', kind, 0o644)] for kind in [tarfile.SYMTYPE, tarfile.LNKTYPE, tarfile.FIFOTYPE, tarfile.DIRTYPE, tarfile.XHDTYPE, tarfile.GNUTYPE_LONGNAME, tarfile.GNUTYPE_SPARSE]]
        bad += [self.rows * 2, [('a', b'x', tarfile.REGTYPE, 0o644), ('a/b', b'x', tarfile.REGTYPE, 0o644)], [('setid', b'x', tarfile.REGTYPE, 0o4755)]]
        for rows in bad:
            with self.subTest(rows=rows):
                self.prepare(rows)
                with self.assertRaises((ValueError, OSError)): self.run_stage()
                self.assertEqual(list(self.parent.iterdir()), [])

    def test_truncation_crc_and_hidden_trailing_data_rejected(self):
        data = self.prepare()
        raw = gzip.decompress(data)
        for broken in [data[:-8], data[:-4] + bytes(4), gzip.compress(raw + b'hidden'), gzip.compress(raw[:600])]:
            with self.subTest(length=len(broken)):
                base = self.parent / 'copy'
                base.mkdir()
                try:
                    with self.assertRaises((ValueError, EOFError, OSError)): m.stream_package(broken, 'sample-1', base, [0])
                finally: m.shutil.rmtree(base)

    def test_stream_and_member_limits_include_padding_with_bounded_reads(self):
        data = self.prepare()
        base = self.parent / 'copy'
        base.mkdir()
        with patch.object(m, 'PACKAGE_LIMIT', 1024):
            with self.assertRaisesRegex(ValueError, 'stream limit'): m.stream_package(data, 'sample-1', base, [0])
        m.shutil.rmtree(base);base.mkdir()
        with patch.object(m, 'TOTAL_LIMIT', 1024):
            with self.assertRaisesRegex(ValueError, 'stream limit'): m.stream_package(data, 'sample-1', base, [0])
        m.shutil.rmtree(base);base.mkdir()
        with patch.object(m, 'FILE_LIMIT', 1):
            with self.assertRaisesRegex(ValueError, 'member limit'): m.stream_package(data, 'sample-1', base, [0])
        calls = []
        class Reader:
            def read(self, n): calls.append(n);return b'x' * n
        limited = m.Limited(Reader(), [0])
        with self.assertRaises(ValueError): limited.read(m.CHUNK + 1)
        self.assertEqual(calls, [])
        self.assertEqual(len(limited.read(m.CHUNK)), m.CHUNK)

    def test_case_collision_never_overwrites_and_input_link_refused(self):
        self.prepare([('README', b'upper', tarfile.REGTYPE, 0o644), ('Readme', b'mixed', tarfile.REGTYPE, 0o644)])
        (self.root / 'CASE').write_bytes(b'x')
        if (self.root / 'case').exists():
            with self.assertRaises(FileExistsError): self.run_stage()
            self.assertEqual(list(self.parent.iterdir()), [])
        else:
            base = self.run_stage() / 'vendor/sample-1'
            self.assertNotEqual((base / 'README').stat().st_ino, (base / 'Readme').stat().st_ino)
        path = self.staged / 'archives/sample-1.crate'
        saved = self.root / 'saved'
        path.rename(saved);path.symlink_to(saved)
        with self.assertRaises(ValueError): self.run_stage()

    def test_bounded_gnu_longname_and_dangling_metadata(self):
        out = io.BytesIO()
        name = 'sample-1/' + 'x' * 150
        with tarfile.open(fileobj=out, mode='w:gz', format=tarfile.GNU_FORMAT) as t:
            item = tarfile.TarInfo(name);item.size = 1
            t.addfile(item, io.BytesIO(b'x'))
        base = self.parent / 'gnu';base.mkdir()
        result = m.stream_package(out.getvalue(), 'sample-1', base, [0])
        self.assertEqual(result['files']['x' * 150], m.comparison.digest(b'x'))
        for value in [b'x' * 4097, b'../escape\x00', b'x\x00y\x00']:
            header = tarfile.TarInfo('././@LongLink');header.type = tarfile.GNUTYPE_LONGNAME;header.size = len(value)
            raw = header.tobuf(format=tarfile.GNU_FORMAT) + value + bytes((-len(value)) % 512) + bytes(1024)
            with self.assertRaises(ValueError): m.stream_package(gzip.compress(raw), 'sample-1', base, [0])

    def test_lock_membership_foreign_source_and_escaped_identity_rejected(self):
        self.prepare()
        original = self.lock.read_text()
        for text in [original + original.split('version = 4')[1],
                     original.replace('registry+https://github.com/rust-lang/crates.io-index', 'git+https://example.invalid/source'),
                     original.replace('source = "registry', 'source = "\\u0072egistry')]:
            self.lock.write_text(text)
            self.manifest['lockSha256'] = m.comparison.digest(self.lock.read_bytes());self.save()
            with self.assertRaises(ValueError): self.run_stage()
            self.assertEqual(list(self.parent.iterdir()), [])
        self.prepare();self.manifest['archives'] = [];self.save()
        with self.assertRaises(ValueError): self.run_stage()


unittest.main()

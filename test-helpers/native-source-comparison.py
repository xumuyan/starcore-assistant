import importlib.util
import io
import json
from pathlib import Path
import tempfile
import tarfile
import unittest

spec = importlib.util.spec_from_file_location('source_check', Path(__file__).resolve().parents[1] / 'desktop/check-native-sources.py')
check = importlib.util.module_from_spec(spec)
spec.loader.exec_module(check)


def archive(entries):
    result = io.BytesIO()
    with tarfile.open(fileobj=result, mode='w:gz') as tar:
        for name, data, kind in entries:
            info = tarfile.TarInfo(name)
            info.type = kind
            info.size = len(data) if kind == tarfile.REGTYPE else 0
            if kind in (tarfile.SYMTYPE, tarfile.LNKTYPE):
                info.linkname = 'src/lib.rs'
            tar.addfile(info, io.BytesIO(data))
    return result.getvalue()


class Comparison(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='moss-source-comparison-')
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.base = self.root / 'crate-1'
        (self.base / 'src').mkdir(parents=True)
        (self.base / 'src/lib.rs').write_bytes(b'synthetic\x00source\r\n')
        (self.base / '.cargo-ok').write_bytes(b'{"v":1}')
        self.entries = [('crate-1/src/lib.rs', b'synthetic\x00source\r\n', tarfile.REGTYPE)]

    def run_check(self, entries=None):
        return check.compare_archive(archive(self.entries if entries is None else entries), self.base, 'crate-1')

    def test_exact_bytes_empty_files_and_read_only(self):
        (self.base / 'empty').write_bytes(b'')
        self.entries.append(('crate-1/empty', b'', tarfile.REGTYPE))
        self.assertEqual(self.run_check(), {'files': 2, 'bytes': 18})
        self.assertEqual((self.base / 'src/lib.rs').read_bytes(), b'synthetic\x00source\r\n')

    def test_changed_missing_and_extra_files_reject(self):
        (self.base / 'src/lib.rs').write_bytes(b'changed')
        with self.assertRaisesRegex(ValueError, 'bytes differ'): self.run_check()
        (self.base / 'src/lib.rs').unlink()
        with self.assertRaises(FileNotFoundError): self.run_check()
        (self.base / 'src/lib.rs').write_bytes(self.entries[0][1])
        (self.base / 'extra.rs').write_bytes(b'unrecorded')
        with self.assertRaisesRegex(ValueError, 'membership differs'): self.run_check()

    def test_paths_links_duplicate_and_special_members_reject(self):
        for name in ['crate-1/../escape', 'crate-1//bad', '/absolute', 'other/a', 'crate-1/./a', 'crate-1/a\\b']:
            with self.subTest(name=name), self.assertRaises(ValueError):
                self.run_check([(name, b'x', tarfile.REGTYPE)])
        with self.assertRaisesRegex(ValueError, 'duplicate'): self.run_check(self.entries * 2)
        for kind in [tarfile.SYMTYPE, tarfile.LNKTYPE, tarfile.DIRTYPE, tarfile.FIFOTYPE]:
            with self.subTest(kind=kind), self.assertRaises(ValueError):
                self.run_check([('crate-1/link', b'', kind)])

    def test_cache_links_and_unknown_marker_reject(self):
        (self.base / '.cargo-ok').write_bytes(b'{"v":2}')
        with self.assertRaisesRegex(ValueError, 'unknown cargo marker'): self.run_check()
        (self.base / '.cargo-ok').unlink()
        (self.base / 'src/lib.rs').unlink()
        (self.base / 'src/lib.rs').symlink_to('/dev/null')
        with self.assertRaisesRegex(ValueError, 'linked'): self.run_check()

    def test_truncated_compressed_input_and_inflation_limit(self):
        with self.assertRaises(Exception): check.compare_archive(archive(self.entries)[:20], self.base, 'crate-1')
        import gzip
        with self.assertRaisesRegex(ValueError, 'inflated archive limit'):
            check.compare_archive(gzip.compress(bytes(64 * 1024 * 1024 + 1)), self.base, 'crate-1')

    def test_case_collapsed_archive_names_are_not_silently_deduplicated(self):
        (self.base / 'Readme.md').write_bytes(b'same content')
        entries = self.entries + [('crate-1/Readme.md', b'same content', tarfile.REGTYPE),
                                  ('crate-1/README.md', b'same content', tarfile.REGTYPE)]
        # Case-sensitive hosts reject the missing path; case-insensitive hosts
        # read both aliases but must still reject the differing member sets.
        with self.assertRaises((ValueError, FileNotFoundError)):
            self.run_check(entries)

    def test_manifest_identity_and_report_limits(self):
        staged = self.root / 'stage'
        (staged / 'archives').mkdir(parents=True)
        data = archive(self.entries)
        (staged / 'archives/crate-1.crate').write_bytes(data)
        entry = {'name': 'crate', 'version': '1', 'source': 'registry+https://github.com/rust-lang/crates.io-index',
                 'path': 'archives/crate-1.crate', 'sha256': check.digest(data), 'bytes': len(data)}
        manifest = {'schema': 1, 'target': 'aarch64-apple-darwin',
                    'acceptance': 'locked-archive-staging-not-source-obligation-clearance',
                    'complete': False, 'published': False, 'archives': [entry]}
        path = staged / 'sources.json'
        path.write_text(json.dumps(manifest))
        result = check.compare_sources(staged, self.root)
        self.assertFalse(result['complete'])
        self.assertFalse(result['published'])
        self.assertEqual(result['files'], 1)
        self.assertNotIn(str(self.root), json.dumps(result))
        entry['sha256'] = '0' * 64
        path.write_text(json.dumps(manifest))
        with self.assertRaisesRegex(ValueError, 'identity mismatch'): check.compare_sources(staged, self.root)


unittest.main()

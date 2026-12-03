import importlib.util
import io
import json
import os
from pathlib import Path
import tarfile
import tempfile
import unittest

spec = importlib.util.spec_from_file_location('materialization', Path(__file__).resolve().parents[1] / 'desktop/materialize-native-sources.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


def archive(rows):
    out = io.BytesIO()
    with tarfile.open(fileobj=out, mode='w:gz') as tar:
        for name, content, kind in rows:
            item = tarfile.TarInfo(name)
            item.type = kind
            item.size = len(content) if kind == tarfile.REGTYPE else 0
            if kind in (tarfile.SYMTYPE, tarfile.LNKTYPE):
                item.linkname = '/tmp/outside'
            tar.addfile(item, io.BytesIO(content))
    return out.getvalue()


class Materialization(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='moss-source-materialization-test-')
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.stage = self.root / 'staged'
        (self.stage / 'archives').mkdir(parents=True)
        self.parent = self.root / 'output'
        self.parent.mkdir()
        self.rows = [('sample-1/src/lib.rs', b'synthetic\x00\r\n', tarfile.REGTYPE), ('sample-1/empty', b'', tarfile.REGTYPE)]

    def prepare(self, rows=None):
        data = archive(self.rows if rows is None else rows)
        (self.stage / 'archives/sample-1.crate').write_bytes(data)
        self.manifest = {'schema': 1, 'target': 'aarch64-apple-darwin', 'complete': False, 'published': False,
                         'acceptance': 'locked-archive-staging-not-source-obligation-clearance',
                         'archives': [{'name': 'sample', 'version': '1', 'source': 'registry+https://github.com/rust-lang/crates.io-index',
                                       'path': 'archives/sample-1.crate', 'sha256': module.comparison.digest(data), 'bytes': len(data)}]}
        self.save()
        return data

    def save(self):
        (self.stage / 'sources.json').write_text(json.dumps(self.manifest))

    def run_stage(self):
        return module.materialize(self.stage, self.parent)

    def test_bytes_modes_report_and_existing_output_preserved(self):
        data = self.prepare()
        first = self.run_stage()
        second = self.run_stage()
        self.assertNotEqual(first, second)
        self.assertEqual((first / 'sources/sample-1/src/lib.rs').read_bytes(), b'synthetic\x00\r\n')
        self.assertEqual((self.stage / 'archives/sample-1.crate').read_bytes(), data)
        self.assertEqual((first / 'sources/sample-1/src/lib.rs').stat().st_mode & 0o777, 0o600)
        self.assertEqual(first.stat().st_mode & 0o777, 0o700)
        report = json.loads((first / 'comparison.json').read_bytes())
        for key in ['complete', 'published', 'built', 'installed']:
            self.assertFalse(report[key])
        self.assertEqual(report['files'], 2)
        self.assertNotIn(str(self.root), json.dumps(report))

    def test_checksum_failure_cleans_only_new_directory(self):
        self.prepare()
        old = self.parent / 'keep'
        old.write_bytes(b'preserve')
        (self.stage / 'archives/sample-1.crate').write_bytes(b'bad')
        with self.assertRaisesRegex(ValueError, 'checksum mismatch'): self.run_stage()
        self.assertEqual(list(self.parent.iterdir()), [old])

    def test_paths_links_duplicates_file_parent_conflicts_and_marker_rejected(self):
        bad_sets = [[(name, b'x', tarfile.REGTYPE)] for name in ['../escape', 'sample-1/../escape', '/absolute', 'sample-1//a', 'sample-1/./a', 'sample-1/a\\b', 'sample-1/.cargo-ok']]
        bad_sets += [[('sample-1/a', b'', kind)] for kind in [tarfile.SYMTYPE, tarfile.LNKTYPE, tarfile.FIFOTYPE, tarfile.DIRTYPE]]
        bad_sets += [self.rows * 2, [('sample-1/a', b'x', tarfile.REGTYPE), ('sample-1/a/b', b'y', tarfile.REGTYPE)]]
        for rows in bad_sets:
            with self.subTest(rows=rows):
                self.prepare(rows)
                with self.assertRaises(ValueError): self.run_stage()
                self.assertEqual(list(self.parent.iterdir()), [])

    def test_size_and_inflation_limits(self):
        self.prepare([('sample-1/large', bytes(16 * 1024 * 1024 + 1), tarfile.REGTYPE)])
        with self.assertRaisesRegex(ValueError, 'member limit'): self.run_stage()
        import gzip
        with self.assertRaisesRegex(ValueError, 'inflated archive limit'):
            module.members(gzip.compress(bytes(64 * 1024 * 1024 + 1)), 'sample-1')
        self.assertEqual(list(self.parent.iterdir()), [])

    def test_case_collision_preserved_or_rejected_never_overwritten(self):
        self.prepare([('sample-1/README', b'upper', tarfile.REGTYPE), ('sample-1/Readme', b'mixed', tarfile.REGTYPE)])
        probe = self.root / 'CASE'
        probe.write_bytes(b'probe')
        if (self.root / 'case').exists():
            with self.assertRaises(FileExistsError): self.run_stage()
            self.assertEqual(list(self.parent.iterdir()), [])
        else:
            result = self.run_stage()
            self.assertEqual((result / 'sources/sample-1/README').read_bytes(), b'upper')
            self.assertEqual((result / 'sources/sample-1/Readme').read_bytes(), b'mixed')

    def test_input_symlink_and_manifest_escape_rejected(self):
        self.prepare()
        original = self.stage / 'archives/sample-1.crate'
        moved = self.root / 'saved.crate'
        original.rename(moved)
        original.symlink_to(moved)
        with self.assertRaises(ValueError): self.run_stage()
        original.unlink()
        moved.rename(original)
        self.manifest['archives'][0]['path'] = '../escape'
        self.save()
        with self.assertRaisesRegex(ValueError, 'invalid archive path'): self.run_stage()
        self.assertEqual(list(self.parent.iterdir()), [])


unittest.main()

import hashlib
import importlib.util
import io
import json
from pathlib import Path
import tarfile
import tempfile
import subprocess
import os
import unittest

spec = importlib.util.spec_from_file_location('vendor', Path(__file__).resolve().parents[1] / 'desktop/prepare-native-vendor.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class Vendor(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='moss-vendor-test-')
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.staged = self.root / 'staged'
        self.sources = self.root / 'sources'
        self.parent = self.root / 'output'
        (self.staged / 'archives').mkdir(parents=True)
        self.parent.mkdir()
        self.rows = {'Cargo.toml': b'[package]\nname="sample"\nversion="1.0.0"\nedition="2021"\n',
                     'src/lib.rs': b'pub fn value() -> u8 { 7 }\n', 'empty': b''}
        self.prepare_fixture()

    def prepare_fixture(self):
        base = self.sources / 'sample-1.0.0'
        out = io.BytesIO()
        with tarfile.open(fileobj=out, mode='w:gz') as tar:
            for name, content in self.rows.items():
                path = base / name
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(content)
                info = tarfile.TarInfo('sample-1.0.0/' + name)
                info.size = len(content)
                tar.addfile(info, io.BytesIO(content))
        data = out.getvalue()
        (self.staged / 'archives/sample-1.0.0.crate').write_bytes(data)
        self.hash = hashlib.sha256(data).hexdigest()
        manifest = {'schema': 1, 'target': 'aarch64-apple-darwin', 'complete': False, 'published': False,
                    'acceptance': 'locked-archive-staging-not-source-obligation-clearance',
                    'archives': [{'name': 'sample', 'version': '1.0.0', 'source': 'registry+https://github.com/rust-lang/crates.io-index',
                                  'path': 'archives/sample-1.0.0.crate', 'sha256': self.hash, 'bytes': len(data)}]}
        (self.staged / 'sources.json').write_text(json.dumps(manifest))

    def run_prepare(self):
        return module.prepare(self.staged, self.sources, self.parent)

    def test_exact_hashes_copy_modes_and_no_source_mutation(self):
        before = module.comparison.compare_sources(self.staged, self.sources)
        result = self.run_prepare()
        base = result / 'vendor/sample-1.0.0'
        checksum = json.loads((base / '.cargo-checksum.json').read_bytes())
        self.assertEqual(checksum['package'], self.hash)
        self.assertEqual(checksum['files'], {name: hashlib.sha256(data).hexdigest() for name, data in self.rows.items()})
        for name, data in self.rows.items():
            self.assertEqual((base / name).read_bytes(), data)
            self.assertEqual((base / name).stat().st_mode & 0o777, 0o600)
        self.assertEqual(result.stat().st_mode & 0o777, 0o700)
        self.assertEqual(before, module.comparison.compare_sources(self.staged, self.sources))
        self.assertFalse((self.sources / 'sample-1.0.0/.cargo-checksum.json').exists())
        report = json.loads((result / 'vendor.json').read_bytes())
        for key in ['built', 'complete', 'published']: self.assertFalse(report[key])
        self.assertNotIn(str(self.root), json.dumps(report))
        config = (result / 'cargo-source.toml').read_text()
        self.assertIn('replace-with = "moss-isolated"', config)
        self.assertIn('offline = true', config)

    def test_input_drift_does_not_create_output(self):
        (self.sources / 'sample-1.0.0/src/lib.rs').write_bytes(b'drift')
        with self.assertRaises(ValueError): self.run_prepare()
        self.assertEqual(list(self.parent.iterdir()), [])

    def test_reserved_checksum_rejected_and_old_output_preserved(self):
        self.rows['.cargo-checksum.json'] = b'{}'
        self.prepare_fixture()
        old = self.parent / 'keep'
        old.write_bytes(b'old')
        with self.assertRaisesRegex(ValueError, 'reserved cargo checksum'): self.run_prepare()
        self.assertEqual(list(self.parent.iterdir()), [old])

    def test_cargo_marker_omitted_and_paths_escaped(self):
        (self.sources / 'sample-1.0.0/.cargo-ok').write_bytes(b'{"v":1}')
        self.parent = self.parent / 'space " and \\ slash'
        self.parent.mkdir()
        result = self.run_prepare()
        config = (result / 'cargo-source.toml').read_text()
        self.assertIn('\\"', config)
        self.assertIn('\\\\', config)
        self.assertFalse((result / 'vendor/sample-1.0.0/.cargo-ok').exists())
        self.assertEqual((self.sources / 'sample-1.0.0/.cargo-ok').read_bytes(), b'{"v":1}')

    def test_actual_cargo_compiles_copy_and_rejects_changed_source(self):
        result = self.run_prepare()
        project = self.root / 'consumer'
        (project / 'src').mkdir(parents=True)
        (project / 'Cargo.toml').write_text('[package]\nname="consumer"\nversion="0.1.0"\nedition="2021"\n[dependencies]\nsample="=1.0.0"\n')
        (project / 'src/lib.rs').write_text('pub fn read() -> u8 { sample::value() }\n')
        (project / 'Cargo.lock').write_text('version = 4\n\n[[package]]\nname = "consumer"\nversion = "0.1.0"\ndependencies = ["sample"]\n\n[[package]]\nname = "sample"\nversion = "1.0.0"\nsource = "registry+https://github.com/rust-lang/crates.io-index"\nchecksum = "' + self.hash + '"\n')
        env = dict(os.environ, CARGO_HOME=str(self.root / 'cargo-home'), CARGO_TARGET_DIR=str(self.root / 'target'))
        args = ['cargo', 'check', '--locked', '--offline', '--config', str(result / 'cargo-source.toml')]
        success = subprocess.run(args, cwd=project, env=env, capture_output=True, timeout=10)
        self.assertEqual(success.returncode, 0, success.stderr.decode())
        # A fresh target prevents Cargo freshness from hiding the modified file.
        (result / 'vendor/sample-1.0.0/src/lib.rs').write_text('pub fn value() -> u8 { 8 }')
        env['CARGO_TARGET_DIR'] = str(self.root / 'tampered-target')
        failure = subprocess.run(args, cwd=project, env=env, capture_output=True, timeout=10)
        self.assertNotEqual(failure.returncode, 0)
        self.assertIn(b'checksum', failure.stderr)
        self.assertEqual((self.sources / 'sample-1.0.0/src/lib.rs').read_bytes(), self.rows['src/lib.rs'])

    def test_linked_source_rejected(self):
        base = self.sources / 'sample-1.0.0'
        (base / 'empty').unlink()
        (base / 'empty').symlink_to(base / 'Cargo.toml')
        with self.assertRaises(ValueError): self.run_prepare()
        self.assertEqual(list(self.parent.iterdir()), [])


if __name__ == '__main__':
    unittest.main()

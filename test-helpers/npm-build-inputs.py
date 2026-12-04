import base64
import copy
import gzip
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import tarfile
import tempfile
import unittest

spec = importlib.util.spec_from_file_location('checker', Path(__file__).parents[1] / 'desktop/check-npm-build-inputs.py')
checker = importlib.util.module_from_spec(spec)
spec.loader.exec_module(checker)


def archive(members):
    out = io.BytesIO()
    with tarfile.open(fileobj=out, mode='w', format=tarfile.USTAR_FORMAT) as tar:
        for name, data, kind in members:
            info = tarfile.TarInfo(name)
            info.type = kind
            info.size = len(data) if kind == tarfile.REGTYPE else 0
            tar.addfile(info, io.BytesIO(data))
    return gzip.compress(out.getvalue())


class Check(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.pkg = self.root / 'node_modules/@scope/pkg'
        self.pkg.mkdir(parents=True)
        self.arc = self.root / 'archives'
        self.arc.mkdir()
        self.manifest = b'{"name":"@scope/pkg","version":"1.0.0"}'
        self.code = b'export default 1;'
        data = archive([('package/package.json', self.manifest, tarfile.REGTYPE), ('package/a.js', self.code, tarfile.REGTYPE)])
        self.digest = hashlib.sha512(data).digest()
        self.archive_path = self.arc / (self.digest.hex()+'.tgz')
        self.archive_path.write_bytes(data)
        self.sri = 'sha512-'+base64.b64encode(self.digest).decode()
        lock = {'lockfileVersion': 3, 'packages': {'node_modules/@scope/pkg': {'version':'1.0.0','integrity':self.sri}}}
        lock_bytes = json.dumps(lock).encode()
        (self.root/'package-lock.json').write_bytes(lock_bytes)
        (self.pkg/'package.json').write_bytes(self.manifest)
        (self.pkg/'a.js').write_bytes(self.code)
        self.evidence = {'schema':1,'scope':'frontend-and-sidecar-only','acceptance':'post-build-esbuild-input-observation-only','complete':False,'packageLockSha256':checker.sha(lock_bytes),
                         'packages':[{'path':'node_modules/@scope/pkg','name':'@scope/pkg','version':'1.0.0','lockIntegrity':self.sri,'manifestSha256':checker.sha(self.manifest)}],
                         'auxiliaryPackages':[],'inputs':[{'path':'node_modules/@scope/pkg/a.js','bytes':len(self.code),'sha256':checker.sha(self.code)}],'auxiliaryInputs':[]}
        self.evidence_path = self.root/'evidence.json'

    def run_check(self):
        self.evidence_path.write_text(json.dumps(self.evidence))
        return checker.verify(self.evidence_path,self.root,self.arc)

    def test_real_archive_matches_without_execution_or_mutation(self):
        before = self.archive_path.read_bytes()
        self.evidence['auxiliaryInputs'] = copy.deepcopy(self.evidence['inputs'])
        result = self.run_check()
        self.assertEqual(result['matchedInputs'],1)
        self.assertFalse(result['complete'])
        self.assertTrue(result['packages'][0]['integrityVerified'])
        self.assertEqual(self.archive_path.read_bytes(),before)

    def test_corrupt_archive_and_lock_drift(self):
        self.archive_path.write_bytes(b'corrupt')
        with self.assertRaisesRegex(ValueError,'integrity mismatch'):self.run_check()
        (self.root/'package-lock.json').write_text('{}')
        with self.assertRaisesRegex(ValueError,'lock drift'):self.run_check()

    def test_recorded_installed_manifest_and_source_drift(self):
        self.evidence['inputs'][0]['sha256'] = '0'*64
        with self.assertRaisesRegex(ValueError,'recorded npm input'):self.run_check()
        self.evidence['inputs'][0]['sha256'] = checker.sha(self.code)
        (self.pkg/'a.js').write_bytes(b'changed')
        with self.assertRaisesRegex(ValueError,'installed npm input'):self.run_check()
        (self.pkg/'package.json').write_bytes(b'{}')
        with self.assertRaisesRegex(ValueError,'installed npm manifest'):self.run_check()

    def test_links_and_unbound_inputs(self):
        (self.pkg/'a.js').unlink()
        (self.pkg/'a.js').symlink_to('package.json')
        with self.assertRaisesRegex(ValueError,'linked source'):self.run_check()
        self.evidence['inputs'][0]['path'] = 'node_modules/other/a.js'
        with self.assertRaisesRegex(ValueError,'unbound npm input'):self.run_check()

    def test_conflicting_records_missing_member_and_wrong_manifest(self):
        self.evidence['auxiliaryInputs'] = copy.deepcopy(self.evidence['inputs'])
        self.evidence['auxiliaryInputs'][0]['bytes'] += 1
        with self.assertRaisesRegex(ValueError,'conflicting npm input'):self.run_check()
        self.evidence['auxiliaryInputs'] = []
        self.evidence['inputs'][0]['path'] = 'node_modules/@scope/pkg/missing.js'
        with self.assertRaisesRegex(ValueError,'recorded npm input'):self.run_check()
        self.evidence['packages'][0]['manifestSha256'] = '0'*64
        with self.assertRaisesRegex(ValueError,'archive manifest'):self.run_check()

    def test_unsafe_duplicate_special_and_truncated_archives(self):
        for members in [[('package/../x',b'x',tarfile.REGTYPE)], [('package/x',b'',tarfile.SYMTYPE)], [('package/x',b'x',tarfile.REGTYPE)]*2]:
            with self.assertRaises(ValueError):checker.archive_files(archive(members))
        with self.assertRaises(Exception):checker.archive_files(self.archive_path.read_bytes()[:-8])


if __name__ == '__main__':
    unittest.main()

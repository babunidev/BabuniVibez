"""Synthetic local deployment test; no network or production paths."""
import hashlib
import json
import tempfile
import unittest
from pathlib import Path
from zipfile import ZipFile
from install_release import PUBLIC, stage, activate


def fixture(path, message):
    files = {'public/' + p: b'fixture' for p in PUBLIC}
    files['public/index.html'] = message
    fingerprints = {p: hashlib.sha1(f'blob {len(files["public/"+p])}\0'.encode('ascii') + files['public/'+p]).hexdigest()
                    for p in PUBLIC if p != 'sw.js'}
    files['public/sw.js'] = ('const ASSETS = ' + json.dumps(fingerprints) + ';\n').encode()
    files['LICENSE'] = b'fixture license'
    files['release.json'] = b'{}'
    files['SHA256SUMS'] = ''.join(f'{hashlib.sha256(v).hexdigest()}  {k}\n' for k,v in sorted(files.items())).encode()
    with ZipFile(path, 'w') as z:
        for k,v in files.items():
            z.writestr(k,v)
    return files


class DeploymentTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        (self.root/'releases').mkdir()

    def test_stage_activate_and_rollback(self):
        a,b = self.root/'a.zip',self.root/'b.zip'
        fixture(a,b'first'); fixture(b,b'second')
        one=stage(self.root,a)
        self.assertEqual(stage(self.root,a),one)
        self.assertFalse((self.root/'current').exists())
        self.assertIsNone(activate(self.root,one))
        two=stage(self.root,b)
        self.assertEqual((self.root/'current/index.html').read_bytes(),b'first')
        self.assertEqual(activate(self.root,two),'releases/'+one+'/public')
        self.assertEqual((self.root/'current/index.html').read_bytes(),b'second')
        activate(self.root,one)
        self.assertEqual((self.root/'current/index.html').read_bytes(),b'first')
        self.assertFalse((self.root/'current/LICENSE').exists())

    def test_tampering_and_unlisted_members(self):
        a=self.root/'a.zip'; files=fixture(a,b'first')
        one=stage(self.root,a); activate(self.root,one)
        b=self.root/'bad.zip'
        with ZipFile(b,'w') as z:
            for k,v in files.items(): z.writestr(k,b'tampered' if k=='public/index.html' else v)
        with self.assertRaisesRegex(ValueError,'checksum mismatch'): stage(self.root,b)
        with ZipFile(b,'a') as z: z.writestr('../outside','no')
        with self.assertRaisesRegex(ValueError,'Unexpected'): stage(self.root,b)
        self.assertEqual((self.root/'current/index.html').read_bytes(),b'first')
        self.assertEqual(len(list((self.root/'releases').iterdir())),1)

    def test_unmanaged_current_preserved(self):
        a=self.root/'a.zip'; fixture(a,b'first')
        one=stage(self.root,a)
        (self.root/'current').mkdir()
        with self.assertRaises(ValueError): activate(self.root,one)
        self.assertTrue((self.root/'current').is_dir())


if __name__=='__main__': unittest.main()

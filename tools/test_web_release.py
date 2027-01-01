"""Release packaging tests using a synthetic isolated web directory."""
import hashlib
import json
import tempfile
import unittest
from pathlib import Path
from zipfile import ZipFile

from build_web_release import build, git_blob, PATHS, PUBLIC


class ReleaseTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.web = self.root / 'web'
        self.web.mkdir()
        (self.root / 'LICENSE').write_text('Synthetic license fixture\n')
        for name in PATHS:
            p = self.web / name
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_bytes(b'fixture')
        data = dict(metadata=[dict(key='content_version', value='10'),
                              dict(key='rules_version', value='4')],
                    quotes=[dict(theme='hope', versions={'en': {'text': 'x', 'source': 's'}})], sources=[{}])
        (self.web / 'wisdom-data.mjs').write_text(
            '// Generated from content/quotes by tools/export_web.py. Do not edit by hand.\n'
            'export default ' + json.dumps(data) + ';\n')
        (self.web / 'manifest.webmanifest').write_text(json.dumps({
            'scope': './', 'start_url': './',
            'icons': [{'src': './icons/icon-192.png'}]}))
        fingerprints = {p: git_blob((self.web / p).read_bytes()) for p in PATHS}
        (self.web / 'sw.js').write_text(
            'const VERSION = "fixture";\nconst ASSETS = ' + json.dumps(fingerprints) + ';\n')
        (self.web / 'private.txt').write_text('Unlisted synthetic data')

    def test_exact_package_and_reproducibility(self):
        a, b = self.root / 'a.zip', self.root / 'b.zip'
        info = build(a, self.root)
        build(b, self.root)
        self.assertEqual(a.read_bytes(), b.read_bytes())
        self.assertEqual(info['public_files'], 11)
        with ZipFile(a) as z:
            self.assertEqual(set(z.namelist()), {'public/' + p for p in PUBLIC}
                             | {'LICENSE', 'release.json', 'SHA256SUMS'})
            for line in z.read('SHA256SUMS').decode('ascii').splitlines():
                digest, path = line.split('  ', 1)
                self.assertEqual(hashlib.sha256(z.read(path)).hexdigest(), digest)
            self.assertEqual(z.read('public/index.html'), b'fixture')
        with self.assertRaises(FileExistsError):
            build(a, self.root)

    def test_changed_asset_rejected(self):
        (self.web / 'index.html').write_bytes(b'changed')
        dest = self.root / 'bad.zip'
        with self.assertRaisesRegex(ValueError, 'Stale cache'):
            build(dest, self.root)
        self.assertFalse(dest.exists())

    def test_public_archive_rejected(self):
        with self.assertRaises(ValueError):
            build(self.web / 'release.zip', self.root)


if __name__ == '__main__':
    unittest.main()

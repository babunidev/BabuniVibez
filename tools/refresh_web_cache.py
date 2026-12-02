"""Refresh release fingerprints after changing public PWA assets.

Run after exporting content and before deploying the whole web directory.
The Git blob SHA-1 fingerprints detect mixed releases, not malicious hosting.
"""
import hashlib
import json
from pathlib import Path

WEB = Path(__file__).resolve().parents[1] / 'web'
PATHS = ('index.html', 'style.css', 'app.mjs', 'engine.mjs', 'wisdom-data.mjs',
         'install.mjs', 'manifest.webmanifest', 'icons/icon-180.png',
         'icons/icon-192.png', 'icons/icon-512.png')


def fingerprint(path):
    data = path.read_bytes()
    return hashlib.sha1(f'blob {len(data)}\0'.encode('ascii') + data).hexdigest()


def main():
    worker = WEB / 'sw.js'
    old = worker.read_text(encoding='utf-8')
    marker = "const PREFIX ="
    if marker not in old:
        raise ValueError('Missing worker body')
    body = marker + old.split(marker, 1)[1]
    assets = {path: fingerprint(WEB / path) for path in PATHS}
    manifest = json.dumps(assets, indent=2)
    version = 'release-' + hashlib.sha256((manifest + '\n' + body).encode('utf-8')).hexdigest()[:16]
    output = ('// Generated asset fingerprints use Git blob SHA-1 for version consistency, not authentication.\n'
              f'const VERSION = {json.dumps(version)};\nconst ASSETS = {manifest};\n' + body)
    worker.write_text(output, encoding='utf-8')
    print(version)


if __name__ == '__main__':
    main()

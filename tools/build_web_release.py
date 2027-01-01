"""Create a reproducible ZIP containing only the public PWA and its license.

No server access, credentials, publication or content approvals.
"""
import argparse
import hashlib
import json
import re
from pathlib import Path
from zipfile import ZIP_STORED, ZipFile, ZipInfo

from refresh_web_cache import PATHS, WEB

ROOT = WEB.parent
PUBLIC = (*PATHS, 'sw.js')


def git_blob(data):
    return hashlib.sha1(f'blob {len(data)}\0'.encode('ascii') + data).hexdigest()


def read_release(root=ROOT):
    web = root / 'web'
    if any((web / name).is_symlink() for name in PUBLIC):
        raise ValueError('Public assets must not be symlinks')
    assets = {name: (web / name).read_bytes() for name in PUBLIC}
    worker = assets['sw.js'].decode('utf-8')
    match = re.search(r'^const ASSETS = (\{[\s\S]*?\});$', worker, re.M)
    version = re.search(r'^const VERSION = "([a-zA-Z0-9-]+)";$', worker, re.M)
    if not match or not version:
        raise ValueError('Missing worker manifest or release identifier')
    declared = json.loads(match.group(1))
    actual = {name: git_blob(assets[name]) for name in PATHS}
    if declared != actual:
        raise ValueError('Stale cache fingerprints; run tools/refresh_web_cache.py')
    manifest = json.loads(assets['manifest.webmanifest'])
    if manifest.get('scope') != './' or manifest.get('start_url') != './':
        raise ValueError('Unexpected PWA scope')
    if not all(icon['src'].removeprefix('./') in actual for icon in manifest['icons']):
        raise ValueError('Unbundled manifest icon')
    data_module = assets['wisdom-data.mjs'].decode('utf-8')
    prefix = '// Generated from content/quotes by tools/export_web.py. Do not edit by hand.\nexport default '
    if not data_module.startswith(prefix) or not data_module.rstrip().endswith(';'):
        raise ValueError('Unexpected data module')
    data = json.loads(data_module[len(prefix):].rstrip()[:-1])
    metadata = {row['key']: row['value'] for row in data['metadata']}
    if not data['quotes'] or 'texts' in data:
        raise ValueError('Empty or outdated content library')
    # This records the actual packaged source. It does not claim Python export parity.
    payload = {f'public/{name}': value for name, value in assets.items()}
    payload['LICENSE'] = (root / 'LICENSE').read_bytes()
    payload['release.json'] = (json.dumps({
        'cache_version': version.group(1),
        'content_version': metadata['content_version'],
        'rules_version': metadata['rules_version'],
        'public_files': len(PUBLIC),
        'quotations': len(data['quotes']),
        'ai_translations': sum('ai' in v for q in data['quotes'] for v in q['versions'].values()),
        'themes': len({q['theme'] for q in data['quotes']}),
        'sources': len(data['sources']),
    }, sort_keys=True, indent=2) + '\n').encode('utf-8')
    payload['SHA256SUMS'] = ''.join(
        f'{hashlib.sha256(value).hexdigest()}  {name}\n'
        for name, value in sorted(payload.items())
    ).encode('ascii')
    return payload


def build(output, root=ROOT):
    output = Path(output)
    if output.resolve().is_relative_to((root / 'web').resolve()):
        raise ValueError('Keep release archives outside the public directory')
    payload = read_release(root)
    with output.open('xb') as file:
        try:
            with ZipFile(file, 'w', compression=ZIP_STORED) as archive:
                for name, value in sorted(payload.items()):
                    info = ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
                    info.create_system = 3
                    info.external_attr = 0o100644 << 16
                    archive.writestr(info, value)
        except BaseException:
            file.close()
            output.unlink()
            raise
    return json.loads(payload['release.json'])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path, help='fresh ZIP path outside web/')
    args = parser.parse_args()
    print(json.dumps(build(args.output), sort_keys=True))


if __name__ == '__main__':
    main()

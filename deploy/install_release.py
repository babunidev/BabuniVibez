"""Stage or activate a checked BabuniVibez ZIP. No SSH, DNS or nginx changes."""
import argparse
import fcntl
import hashlib
import json
import os
import re
import tempfile
from pathlib import Path
from zipfile import ZipFile

PUBLIC = ('index.html', 'style.css', 'app.mjs', 'engine.mjs', 'wisdom-data.mjs',
          'install.mjs', 'manifest.webmanifest', 'icons/icon-180.png',
          'icons/icon-192.png', 'icons/icon-512.png', 'sw.js')
MEMBERS = {'public/' + p for p in PUBLIC} | {'LICENSE', 'release.json', 'SHA256SUMS'}


def verify(payload):
    if set(payload) != MEMBERS:
        raise ValueError('Unexpected release members')
    expected = {}
    for line in payload['SHA256SUMS'].decode('ascii').splitlines():
        digest, name = line.split('  ', 1)
        if name in expected or not re.fullmatch(r'[0-9a-f]{64}', digest):
            raise ValueError('Invalid checksum list')
        expected[name] = digest
    actual = {name: hashlib.sha256(data).hexdigest()
              for name, data in payload.items() if name != 'SHA256SUMS'}
    if expected != actual:
        raise ValueError('Release checksum mismatch')
    worker = payload['public/sw.js'].decode('utf-8')
    match = re.search(r'^const ASSETS = (\{[\s\S]*?\});$', worker, re.M)
    if not match:
        raise ValueError('Missing worker manifest')
    fingerprints = {}
    for name in PUBLIC:
        if name != 'sw.js':
            data = payload['public/' + name]
            fingerprints[name] = hashlib.sha1(f'blob {len(data)}\0'.encode('ascii') + data).hexdigest()
    if json.loads(match.group(1)) != fingerprints:
        raise ValueError('Stale worker fingerprints')


def read_zip(archive):
    with ZipFile(archive) as z:
        entries = z.infolist()
        if len(entries) != len(MEMBERS) or {i.filename for i in entries} != MEMBERS:
            raise ValueError('Unexpected or duplicate archive members')
        if sum(i.file_size for i in entries) > 100 * 1024 * 1024:
            raise ValueError('Release exceeds 100 MiB staging limit')
        payload = {i.filename: z.read(i) for i in entries}
    verify(payload)
    return payload


def read_staged(folder):
    if folder.is_symlink() or not folder.is_dir():
        raise ValueError('Expected a real release directory')
    paths = list(folder.rglob('*'))
    if any(p.is_symlink() for p in paths):
        raise ValueError('Unexpected symbolic link in release')
    payload = {p.relative_to(folder).as_posix(): p.read_bytes() for p in paths if p.is_file()}
    verify(payload)
    return payload


def stage(root, archive):
    payload = read_zip(archive)
    release_id = hashlib.sha256(payload['SHA256SUMS']).hexdigest()
    releases = root / 'releases'
    target = releases / release_id
    if target.exists() or target.is_symlink():
        if read_staged(target) != payload:
            raise ValueError('Existing release differs')
        return release_id
    with tempfile.TemporaryDirectory(prefix='.stage-', dir=releases) as work:
        folder = Path(work) / 'release'
        folder.mkdir(mode=0o755)
        for name, data in sorted(payload.items()):
            dest = folder / name
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(data)
            dest.chmod(0o644)
        for p in folder.rglob('*'):
            if p.is_dir():
                p.chmod(0o755)
        read_staged(folder)
        folder.rename(target)
    return release_id


def activate(root, release_id):
    if not re.fullmatch(r'[0-9a-f]{64}', release_id):
        raise ValueError('Invalid release identifier')
    folder = root / 'releases' / release_id
    payload = read_staged(folder)
    if hashlib.sha256(payload['SHA256SUMS']).hexdigest() != release_id:
        raise ValueError('Release identifier mismatch')
    current = root / 'current'
    previous = None
    if current.is_symlink():
        previous = os.readlink(current)
        if not re.fullmatch(r'releases/[0-9a-f]{64}/public', previous):
            raise ValueError('Current points outside the managed releases')
    elif current.exists():
        raise ValueError('Current must be a managed symlink')
    with tempfile.TemporaryDirectory(prefix='.activate-', dir=root) as work:
        link = Path(work) / 'current'
        link.symlink_to('releases/' + release_id + '/public')
        link.replace(current)
    return previous


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=Path('/var/www/babunivibez'))
    sub = parser.add_subparsers(dest='command', required=True)
    sub.add_parser('stage').add_argument('archive', type=Path)
    sub.add_parser('activate').add_argument('release_id')
    args = parser.parse_args()
    root = args.root.resolve(strict=True)
    releases = root / 'releases'
    if not root.is_dir() or releases.is_symlink():
        raise ValueError('Invalid dedicated release root')
    releases.mkdir(exist_ok=True, mode=0o755)
    with (root / '.deploy.lock').open('a') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        if args.command == 'stage':
            print(stage(root, args.archive))
        else:
            print(json.dumps({'active': args.release_id, 'previous': activate(root, args.release_id)}))


if __name__ == '__main__':
    main()

"""BabuniVibez daily reminder service (D015).

Stores, per opted-in device, only: the browser's push endpoint and its two public encryption
keys, the chosen reminder time (HH:MM), the IANA time zone and the local date of the last
reminder sent. No birthday, profile, seed, message text, IP address or user agent is received
or stored. At the chosen local time it sends an encrypted, content-free wake-up
({"type":"daily"}); the installed app computes and shows the message on the device itself.

Standard library plus the distribution's python3-cryptography. Listens on 127.0.0.1 only,
behind nginx. Writes no request logs.
"""
import base64
import hmac
import json
import os
import re
import sqlite3
import struct
import threading
import time
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo, available_timezones

from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.asymmetric.utils import decode_dss_signature
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF, HKDFExpand

DB = os.environ.get('VIBEZ_PUSH_DB', 'subscriptions.sqlite3')
KEY_FILE = os.environ.get('VIBEZ_PUSH_KEY', 'vapid_private.pem')
PORT = int(os.environ.get('VIBEZ_PUSH_PORT', '8790'))
ORIGIN = os.environ.get('VIBEZ_PUSH_ORIGIN', 'https://vibez.babuni.dev')
SUBJECT = os.environ.get('VIBEZ_PUSH_SUBJECT', 'https://vibez.babuni.dev/')
MAX_ROWS = 50000
MAX_BODY = 2048
CATCH_UP = timedelta(hours=3)   # a missed minute (restart) is still sent within this window
TTL = 6 * 3600                   # a phone that is off receives the reminder within six hours
PAYLOAD = b'{"type":"daily"}'
# Only the browsers' own push services. Anything else is refused, so the service cannot be
# used to send requests to arbitrary hosts.
PUSH_HOSTS = ('fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com',
              '.push.apple.com', '.notify.windows.com')
TIME = re.compile(r'^([01]\d|2[0-3]):[0-5]\d$')
ZONES = frozenset(available_timezones())


def b64u(data):
    return base64.urlsafe_b64encode(data).rstrip(b'=').decode()


def unb64u(text):
    if not isinstance(text, str) or not re.fullmatch(r'[A-Za-z0-9_-]*', text):
        raise ValueError('not base64url')
    return base64.urlsafe_b64decode(text + '=' * (-len(text) % 4))


def point(public_key):
    return public_key.public_bytes(serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint)


# --- RFC 8291 message encryption (aes128gcm, single record) ---------------------------------
def encrypt(payload, ua_public, auth_secret, as_private=None, salt=None):
    as_private = as_private or ec.generate_private_key(ec.SECP256R1())
    salt = salt or os.urandom(16)
    as_public = point(as_private.public_key())
    ua_key = ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(), ua_public)
    ecdh_secret = as_private.exchange(ec.ECDH(), ua_key)
    key_info = b'WebPush: info\0' + ua_public + as_public
    ikm = HKDF(hashes.SHA256(), 32, auth_secret, key_info).derive(ecdh_secret)
    prk = hmac.new(salt, ikm, 'sha256').digest()   # HKDF-Extract
    cek = HKDFExpand(hashes.SHA256(), 16, b'Content-Encoding: aes128gcm\0').derive(prk)
    nonce = HKDFExpand(hashes.SHA256(), 12, b'Content-Encoding: nonce\0').derive(prk)
    ciphertext = AESGCM(cek).encrypt(nonce, payload + b'\x02', None)
    return salt + struct.pack('!IB', 4096, len(as_public)) + as_public + ciphertext


# --- RFC 8292 VAPID ------------------------------------------------------------------------
def load_key(path=KEY_FILE):
    if not os.path.exists(path):
        key = ec.generate_private_key(ec.SECP256R1())
        pem = key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8,
                                serialization.NoEncryption())
        fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        with os.fdopen(fd, 'wb') as f:
            f.write(pem)
    with open(path, 'rb') as f:
        return serialization.load_pem_private_key(f.read(), None)


def vapid_header(key, endpoint, now=None):
    parts = urlsplit(endpoint)
    claims = {'aud': f'{parts.scheme}://{parts.netloc}', 'exp': int(now or time.time()) + 12 * 3600, 'sub': SUBJECT}
    signing = b64u(json.dumps({'typ': 'JWT', 'alg': 'ES256'}, separators=(',', ':')).encode()) + '.' + \
        b64u(json.dumps(claims, separators=(',', ':')).encode())
    r, s = decode_dss_signature(key.sign(signing.encode(), ec.ECDSA(hashes.SHA256())))
    token = signing + '.' + b64u(r.to_bytes(32, 'big') + s.to_bytes(32, 'big'))
    return f'vapid t={token}, k={b64u(point(key.public_key()))}'


# --- storage -------------------------------------------------------------------------------
def connect(path=DB):
    db = sqlite3.connect(path, check_same_thread=False, isolation_level=None)
    db.execute('PRAGMA journal_mode=WAL')
    db.execute('''CREATE TABLE IF NOT EXISTS subscription (
        endpoint TEXT PRIMARY KEY, p256dh TEXT NOT NULL, auth TEXT NOT NULL,
        time TEXT NOT NULL, zone TEXT NOT NULL, last_sent TEXT)''')
    return db


def valid_endpoint(endpoint):
    if not isinstance(endpoint, str) or len(endpoint) > 1024:
        return False
    parts = urlsplit(endpoint)
    host = (parts.hostname or '').lower()
    return parts.scheme == 'https' and parts.port in (None, 443) and not parts.username and \
        any(host == h or (h.startswith('.') and host.endswith(h)) for h in PUSH_HOSTS)


def parse_subscription(body):
    data = json.loads(body)
    endpoint, keys = data.get('endpoint'), data.get('keys') or {}
    when, zone = data.get('time'), data.get('zone')
    p256dh, auth = unb64u(keys.get('p256dh')), unb64u(keys.get('auth'))
    if not valid_endpoint(endpoint) or len(p256dh) != 65 or p256dh[0] != 4 or len(auth) != 16:
        raise ValueError('subscription')
    ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(), p256dh)  # must be a curve point
    if not isinstance(when, str) or not TIME.match(when) or zone not in ZONES:
        raise ValueError('time or zone')
    return endpoint, b64u(p256dh), b64u(auth), when, zone


def scheduled(when, zone, now):
    local = now.astimezone(ZoneInfo(zone))
    hour, minute = map(int, when.split(':'))
    return local, local.replace(hour=hour, minute=minute, second=0, microsecond=0)


def save(db, lock, endpoint, p256dh, auth, when, zone, now=None):
    now = now or datetime.now(timezone.utc)
    local, at = scheduled(when, zone, now)
    # A time that has already passed today starts tomorrow, not with an immediate reminder.
    skip_today = local.date().isoformat() if local >= at else None
    with lock:
        exists = db.execute('SELECT 1 FROM subscription WHERE endpoint=?', (endpoint,)).fetchone()
        if not exists and db.execute('SELECT COUNT(*) FROM subscription').fetchone()[0] >= MAX_ROWS:
            raise OverflowError('full')
        db.execute('''INSERT INTO subscription(endpoint,p256dh,auth,time,zone,last_sent) VALUES(?,?,?,?,?,?)
            ON CONFLICT(endpoint) DO UPDATE SET p256dh=excluded.p256dh, auth=excluded.auth,
            time=excluded.time, zone=excluded.zone, last_sent=excluded.last_sent''',
                   (endpoint, p256dh, auth, when, zone, skip_today))


def due(db, lock, now):
    with lock:
        rows = db.execute('SELECT endpoint,p256dh,auth,time,zone,last_sent FROM subscription').fetchall()
    for endpoint, p256dh, auth, when, zone, last_sent in rows:
        local, at = scheduled(when, zone, now)
        today = local.date().isoformat()
        if last_sent != today and at <= local < at + CATCH_UP:
            yield endpoint, p256dh, auth, today


def send(key, endpoint, p256dh, auth):
    body = encrypt(PAYLOAD, unb64u(p256dh), unb64u(auth))
    request = urllib.request.Request(endpoint, data=body, method='POST', headers={
        'Authorization': vapid_header(key, endpoint), 'Content-Encoding': 'aes128gcm',
        'Content-Type': 'application/octet-stream', 'TTL': str(TTL), 'Urgency': 'normal'})
    try:
        with urllib.request.urlopen(request, timeout=15) as response:
            return response.status
    except urllib.error.HTTPError as error:
        return error.code
    except (urllib.error.URLError, OSError):
        return 0


def tick(db, lock, key, now=None, sender=send):
    now = now or datetime.now(timezone.utc)
    for endpoint, p256dh, auth, today in list(due(db, lock, now)):
        status = sender(key, endpoint, p256dh, auth)
        with lock:
            if status in (404, 410):      # the browser dropped this subscription
                db.execute('DELETE FROM subscription WHERE endpoint=?', (endpoint,))
            elif 200 <= status < 300 or status in (400, 403, 413):  # done, or retrying cannot help today
                db.execute('UPDATE subscription SET last_sent=? WHERE endpoint=?', (today, endpoint))


def scheduler(db, lock, key):
    while True:
        try:
            tick(db, lock, key)
        except Exception:
            pass
        time.sleep(60 - time.time() % 60 + 1)


# --- HTTP API ------------------------------------------------------------------------------
def make_handler(db, lock, key):
    public = json.dumps({'key': b64u(point(key.public_key()))}).encode()

    class Handler(BaseHTTPRequestHandler):
        server_version = 'vibez-push'
        sys_version = ''

        def log_message(self, *args):  # no request logs
            pass

        def reply(self, status, body=b''):
            self.send_response(status)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(body)))
            self.send_header('Cache-Control', 'no-store')
            self.end_headers()
            self.wfile.write(body)

        def body(self):
            if self.headers.get('Origin') != ORIGIN or \
                    (self.headers.get('Content-Type') or '').split(';')[0].strip() != 'application/json':
                raise PermissionError
            length = int(self.headers.get('Content-Length') or 0)
            if not 0 < length <= MAX_BODY:
                raise ValueError('size')
            return self.rfile.read(length)

        def do_GET(self):
            if self.path == '/api/push/key':
                self.reply(200, public)
            elif self.path == '/api/push/health':
                self.reply(200, b'{"ok":true}')
            else:
                self.reply(404)

        def do_PUT(self):
            if self.path != '/api/push/subscription':
                return self.reply(404)
            try:
                save(db, lock, *parse_subscription(self.body()))
                self.reply(204)
            except PermissionError:
                self.reply(403)
            except OverflowError:
                self.reply(503)
            except (ValueError, TypeError, AttributeError, json.JSONDecodeError):
                self.reply(400)

        def do_DELETE(self):
            if self.path != '/api/push/subscription':
                return self.reply(404)
            try:
                endpoint = json.loads(self.body()).get('endpoint')
                if not valid_endpoint(endpoint):
                    raise ValueError
                with lock:
                    db.execute('DELETE FROM subscription WHERE endpoint=?', (endpoint,))
                self.reply(204)
            except PermissionError:
                self.reply(403)
            except (ValueError, TypeError, AttributeError, json.JSONDecodeError):
                self.reply(400)

    return Handler


def main():
    db, lock, key = connect(), threading.Lock(), load_key()
    threading.Thread(target=scheduler, args=(db, lock, key), daemon=True).start()
    ThreadingHTTPServer(('127.0.0.1', PORT), make_handler(db, lock, key)).serve_forever()


if __name__ == '__main__':
    main()

"""Checks for the reminder service (D015) without network access. Run: python3 tools/test_push_service.py"""
import http.client
import json
import os
import sys
import tempfile
import threading
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'server'))
import push_service as ps  # noqa: E402
from cryptography.hazmat.primitives import hashes, serialization  # noqa: E402
from cryptography.hazmat.primitives.asymmetric import ec  # noqa: E402
from cryptography.hazmat.primitives.asymmetric.utils import encode_dss_signature  # noqa: E402

# 1. RFC 8291 section 5 / appendix A test vector.
as_private = ec.derive_private_key(int.from_bytes(ps.unb64u('yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw'), 'big'), ec.SECP256R1())
result = ps.encrypt(b'When I grow up, I want to be a watermelon',
                    ps.unb64u('BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4'),
                    ps.unb64u('BTBZMqHH6r4Tts7J_aSIgg'), as_private, ps.unb64u('DGv6ra1nlYgDCS1FRnbzlw'))
expected = ps.unb64u('DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8') + \
    ps.unb64u('8pfeW0KbunFT06SuDKoJH9Ql87S1QUrdirN6GcG7sFz1y1sqLgVi1VhjVkHsUoEsbI_0LpXMuGvnzQ')  # header + ciphertext
assert len(expected) == 86 + 58 and result == expected, 'RFC 8291 vector'

# 2. VAPID header: ES256 JWT for the push service origin, verifiable with the advertised key.
tmp = tempfile.mkdtemp()
key = ps.load_key(os.path.join(tmp, 'k.pem'))
assert oct(os.stat(os.path.join(tmp, 'k.pem')).st_mode & 0o777) == '0o600'
header = ps.vapid_header(key, 'https://fcm.googleapis.com/fcm/send/abc', now=1_000_000)
token, k = header.removeprefix('vapid t=').split(', k=')
head, claims, sig = token.split('.')
assert json.loads(ps.unb64u(claims)) == {'aud': 'https://fcm.googleapis.com', 'exp': 1_000_000 + 43200, 'sub': ps.SUBJECT}
raw = ps.unb64u(sig)
public = ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(), ps.unb64u(k))
public.verify(encode_dss_signature(int.from_bytes(raw[:32], 'big'), int.from_bytes(raw[32:], 'big')),
              f'{head}.{claims}'.encode(), ec.ECDSA(hashes.SHA256()))

# 3. Input validation: only browser push services, real curve points, HH:MM and IANA zones.
ua = ec.generate_private_key(ec.SECP256R1())
good = {'endpoint': 'https://fcm.googleapis.com/fcm/send/xyz', 'time': '07:30', 'zone': 'Europe/Berlin',
        'keys': {'p256dh': ps.b64u(ps.point(ua.public_key())), 'auth': ps.b64u(os.urandom(16))}}
assert ps.parse_subscription(json.dumps(good))[3:] == ('07:30', 'Europe/Berlin')
for endpoint in ('https://web.push.apple.com/abc', 'https://wns2-par02p.notify.windows.com/w/?token=1',
                 'https://updates.push.services.mozilla.com/wpush/v2/x'):
    assert ps.valid_endpoint(endpoint), endpoint
for change in ({'endpoint': 'https://evil.example/fcm.googleapis.com'}, {'endpoint': 'http://fcm.googleapis.com/x'},
               {'endpoint': 'https://fcm.googleapis.com.evil.example/x'}, {'endpoint': 'https://user@fcm.googleapis.com/x'},
               {'endpoint': 'https://fcm.googleapis.com:8443/x'}, {'time': '24:00'}, {'time': '7:30'},
               {'zone': 'Mars/Base'}, {'keys': {'p256dh': ps.b64u(b'\x04' + bytes(64)), 'auth': good['keys']['auth']}},
               {'keys': {'p256dh': good['keys']['p256dh'], 'auth': ps.b64u(bytes(8))}}):
    try:
        ps.parse_subscription(json.dumps({**good, **change}))
        raise AssertionError(f'accepted {change}')
    except ValueError:
        pass

# 4. Scheduling: a past time starts tomorrow; due once per local day; catch-up window; DST.
db, lock = ps.connect(':memory:'), threading.Lock()
utc = lambda *a: datetime(*a, tzinfo=timezone.utc)
endpoint, p256dh, auth, _, _ = ps.parse_subscription(json.dumps(good))
ps.save(db, lock, endpoint, p256dh, auth, '07:30', 'Europe/Berlin', now=utc(2026, 12, 3, 9, 0))  # 10:00 local
assert list(ps.due(db, lock, utc(2026, 12, 3, 9, 1))) == [], 'no immediate reminder for a passed time'
assert [d[3] for d in ps.due(db, lock, utc(2026, 12, 4, 6, 30))] == ['2026-12-04'], '07:30 Berlin = 06:30 UTC'
assert list(ps.due(db, lock, utc(2026, 12, 4, 6, 29))) == []
assert list(ps.due(db, lock, utc(2026, 12, 4, 9, 31))) == [], 'outside catch-up window'
sent = []
sender = lambda key, *args: sent.append(args) or 201
ps.tick(db, lock, None, utc(2026, 12, 4, 6, 30), sender)
ps.tick(db, lock, None, utc(2026, 12, 4, 6, 31), sender)
assert len(sent) == 1, 'one reminder per day'
assert [d[3] for d in ps.due(db, lock, utc(2027, 7, 1, 5, 30))] == ['2027-07-01'], 'summer time: 07:30 = 05:30 UTC'
ps.tick(db, lock, None, utc(2027, 7, 1, 5, 30), lambda *a: 503)
assert len(list(ps.due(db, lock, utc(2027, 7, 1, 5, 31)))) == 1, 'temporary failure is retried'
ps.tick(db, lock, None, utc(2027, 7, 1, 5, 31), lambda *a: 410)
assert db.execute('SELECT COUNT(*) FROM subscription').fetchone()[0] == 0, 'gone subscription deleted'
stored = set(r[1] for r in ps.connect(':memory:').execute('PRAGMA table_info(subscription)'))
assert stored == {'endpoint', 'p256dh', 'auth', 'time', 'zone', 'last_sent'}, stored

# 5. HTTP API on a loopback port with a temporary database.
db = ps.connect(os.path.join(tmp, 's.sqlite3'))
server = ps.ThreadingHTTPServer(('127.0.0.1', 0), ps.make_handler(db, lock, key))
threading.Thread(target=server.serve_forever, daemon=True).start()


def call(method, path, body=None, origin=ps.ORIGIN, ctype='application/json'):
    c = http.client.HTTPConnection('127.0.0.1', server.server_port, timeout=5)
    headers = {'Content-Type': ctype}
    if origin:
        headers['Origin'] = origin
    c.request(method, path, body=body, headers=headers)
    r = c.getresponse()
    return r.status, r.read()


status, body = call('GET', '/api/push/key')
assert status == 200 and ps.unb64u(json.loads(body)['key']) == ps.point(key.public_key())
assert call('PUT', '/api/push/subscription', json.dumps(good))[0] == 204
assert db.execute('SELECT time, zone FROM subscription').fetchall() == [('07:30', 'Europe/Berlin')]
assert call('PUT', '/api/push/subscription', json.dumps({**good, 'time': '21:05'}))[0] == 204
assert db.execute('SELECT time FROM subscription').fetchall() == [('21:05',)], 'update in place'
assert call('PUT', '/api/push/subscription', json.dumps(good), origin='https://evil.example')[0] == 403
assert call('PUT', '/api/push/subscription', json.dumps(good), origin=None)[0] == 403
assert call('PUT', '/api/push/subscription', json.dumps(good), ctype='text/plain')[0] == 403
assert call('PUT', '/api/push/subscription', json.dumps({**good, 'pad': 'x' * 3000}))[0] == 400
assert call('PUT', '/api/push/subscription', '{"endpoint":')[0] == 400
assert call('POST', '/api/push/subscription', json.dumps(good))[0] == 501
assert call('GET', '/api/push/other')[0] == 404
assert call('DELETE', '/api/push/subscription', json.dumps({'endpoint': good['endpoint']}))[0] == 204
assert db.execute('SELECT COUNT(*) FROM subscription').fetchone()[0] == 0
server.shutdown()
print('PASS: RFC 8291 vector, VAPID ES256, input validation, local-time schedule with DST and catch-up, '
      'gone-subscription cleanup, HTTP API origin/size/method checks, six stored fields only')

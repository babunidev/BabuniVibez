"""Check the local static server contract using the current public files."""
import http.client
import threading
from serve_web import Handler, ThreadingHTTPServer, MIME, PAGE_CSP, WORKER_CSP, WEB


def main():
    with ThreadingHTTPServer(('127.0.0.1', 0), Handler) as server:
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            def request(method, path):
                conn = http.client.HTTPConnection('127.0.0.1', server.server_port, timeout=5)
                try:
                    conn.request(method, path)
                    response = conn.getresponse()
                    return response.status, dict(response.getheaders()), response.read()
                finally:
                    conn.close()

            for path, mime in MIME.items():
                status, headers, body = request('GET', '/' + path)
                assert status == 200 and body == (WEB / path).read_bytes(), path
                assert headers['Content-Type'] == mime, path
                assert headers['Content-Security-Policy'] == (WORKER_CSP if path == 'sw.js' else PAGE_CSP)
                assert headers['X-Content-Type-Options'] == 'nosniff'
                assert headers['X-Frame-Options'] == 'DENY'
                assert headers['Cache-Control'] == 'no-cache'
                assert 'Set-Cookie' not in headers
            assert request('GET', '/')[2] == (WEB / 'index.html').read_bytes()
            assert request('HEAD', '/sw.js')[2] == b''
            assert request('GET', '/README.md')[0] == 404
            assert request('GET', '/.git/config')[0] == 404
            assert request('POST', '/')[0] >= 400
            print(f'PASS: {len(MIME)} public files, exact bytes, security headers, GET/HEAD and denied nonpublic requests')
        finally:
            server.shutdown()
            thread.join()


if __name__ == '__main__':
    main()

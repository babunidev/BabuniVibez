"""Serve the static PWA on loopback with release-like headers (development only)."""
import argparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

WEB = Path(__file__).resolve().parents[1] / 'web'
MIME = {
    'index.html': 'text/html; charset=utf-8',
    'style.css': 'text/css; charset=utf-8',
    'app.mjs': 'text/javascript; charset=utf-8',
    'engine.mjs': 'text/javascript; charset=utf-8',
    'wisdom-data.mjs': 'text/javascript; charset=utf-8',
    'install.mjs': 'text/javascript; charset=utf-8',
    'manifest.webmanifest': 'application/manifest+json; charset=utf-8',
    'icons/icon-180.png': 'image/png',
    'icons/icon-192.png': 'image/png',
    'icons/icon-512.png': 'image/png',
    'sw.js': 'text/javascript; charset=utf-8',
}
PAGE_CSP = ("default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; "
            "font-src 'self'; connect-src 'self'; worker-src 'self'; manifest-src 'self'; "
            "object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'")
WORKER_CSP = "default-src 'none'; script-src 'self'; connect-src 'self'; object-src 'none'"


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass  # No request path or client address logging in this local helper.

    def do_GET(self):
        self.serve(False)

    def do_HEAD(self):
        self.serve(True)

    def serve(self, head):
        url = urlsplit(self.path)
        path = url.path.removeprefix('/') or 'index.html'
        if path not in MIME or url.scheme or url.netloc:
            self.send_error(404)
            return
        try:
            data = (WEB / path).read_bytes()
        except OSError:
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header('Content-Type', MIME[path])
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-cache')
        self.send_header('Content-Security-Policy', WORKER_CSP if path == 'sw.js' else PAGE_CSP)
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('X-Frame-Options', 'DENY')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.send_header('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()')
        self.send_header('Cross-Origin-Resource-Policy', 'same-origin')
        self.end_headers()
        if not head:
            self.wfile.write(data)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=int, default=8080)
    args = parser.parse_args()
    with ThreadingHTTPServer(('127.0.0.1', args.port), Handler) as server:
        print(f'Local PWA: http://127.0.0.1:{server.server_port}/', flush=True)
        server.serve_forever()


if __name__ == '__main__':
    main()

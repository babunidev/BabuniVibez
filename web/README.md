# Web application and PWA

W1/W2 source prototype (2026-12-02). No package manager, server API or external runtime dependencies.

From the repository root:

```sh
python3 tools/serve_web.py --port 8080
```

Open http://127.0.0.1:8080/ in a modern browser. This local server is for development only. Public hosting must use HTTPS. Web Crypto requires a secure context; localhost qualifies. Serve only the web directory, not the repository root. No deployment has occurred.

The existing 333-record library is included in wisdom-data.mjs, with its source and license information. To regenerate from the canonical source collections, run `python3 tools/export_web.py /tmp/wisdom-data-new.mjs`, then replace the web asset deliberately. The script has not been executed in this session; the current web asset was generated directly from the existing bundled JSON.

Manifest, icons, service worker and install UI are present. Open once online and wait for “Offline ready” before trying offline reload. Actual browser installation/offline reload remains unverified. After the static modules load, no network request is needed for daily calculation. Browser storage retains the birthday and a local seed; it can be cleared or evicted. No notifications in the web release.

After any public asset or worker-body change, run `python3 tools/refresh_web_cache.py` from the repository root before deployment. Deploy the exact bytes together; serve sw.js with revalidation and the correct JavaScript MIME type. See [PWA installation](../docs/PWA_INSTALLATION.md).

See [web core](../docs/WEB_CORE.md) and [PWA plan](../docs/PWA_PLAN.md).

For verification and example nginx configuration, see [web security](../docs/WEB_SECURITY.md). The development server provides release-like headers but no TLS and must not be used for production.

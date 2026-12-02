# Web application core

W1 source prototype (2026-12-02). No package manager, server API or external runtime dependencies.

From the repository root:

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory web
```

Open http://localhost:8080/ in a modern browser. This local server is for development only. Public hosting must use HTTPS. Web Crypto requires a secure context; localhost qualifies. Serve only the web directory, not the repository root. No deployment has occurred.

The existing 333-record library is included in wisdom-data.mjs, with its source and license information. To regenerate from the canonical source collections, run `python3 tools/export_web.py /tmp/wisdom-data-new.mjs`, then replace the web asset deliberately. The script has not been executed in this session; the current web asset was generated directly from the existing bundled JSON.

The core is not yet a full PWA: it has no manifest, service worker, installation UI or verified offline reload. After the static modules load, no network request is needed for daily calculation. Browser storage retains the birthday and a local seed; it can be cleared or evicted. No notifications in the web release.

See [web core](../docs/WEB_CORE.md) and [PWA plan](../docs/PWA_PLAN.md).

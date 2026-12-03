# W3 — Static hosting and verification

2026-12-02 — technical preparation, not a public release or completed browser audit.

The first publication should keep personal information on the device. ChatGPT (GPT-6.2) implemented a local static server with release-like headers, prepared an example nginx HTTPS configuration, and corrected the offline-readiness error handling and removal of old rendered content when the profile is erased or edited. The worker's ten asset fingerprints have been regenerated.

## Hosting

[nginx example](../deploy/nginx/babunivibez.conf.example) assumes a dedicated root origin at vibez.babuni.dev, TLS certificate files obtained separately, and a public directory at /var/www/babunivibez. These are proposed settings, not live infrastructure. Deploy only the eleven public assets listed in the configuration: index, style, four JavaScript modules, manifest, three icons and worker. Do not copy repository documentation, source collections, tools, credentials or other projects into the public directory.

The example redirects HTTP to HTTPS, permits TLS 1.2/1.3, uses a strict page CSP with connect-src none and a separate worker CSP allowing same-origin precache, explicit MIME types, no-cache revalidation, nosniff, frame denial, referrer policy, restricted permissions, same-origin resource policy and HSTS. It rejects unlisted paths and non-read methods. Access logging is disabled in this virtual host; upstream services and error logs may still contain request metadata. Protect DNS, certificates and deployment credentials. The CSP and Git blob fingerprints do not defend against an attacker controlling the deployment origin.

The loopback-only Python helper implements the comparable static response contract except TLS/HSTS. It is not a production server.

## Reproduce checks

From the repository root:

```sh
python3 tools/test_web_http.py
node tools/test_web_engine.mjs
python3 tools/test_web_browser.py
python3 tools/serve_web.py --port 8080
```

The Node check requires Node 22+ and native Web Crypto. The browser check requires the development-only Python Playwright package and a locally installed Chromium (or Playwright's installed browser). It attempts onboarding, actual service worker control and cache completeness, offline reload, stable daily text, source dialog, editing, erasing, mobile viewport and public-only requests. No browser dependency is included in the public app. Test with synthetic profiles only.

## Actual evidence

- The sandbox could not resolve github.com for checkout. Exact engine, HTML, CSS, manifest, app and install source files were reconstructed from connector text; Git blob hashes checked. A 38-text synthetic library and temporary PNG icons replaced the full asset locally; the original repository content and icons were not changed.
- Node v22.16.0 with real Web Crypto ran 1,000 synthetic profile/day pairs twice using the unchanged engine. All were deterministic; 592 compositions, 255 quote/reflection results and 153 complete messages. The 26 distinct fixture texts are not a measure of production-library variety.
- Local HTTP smoke test passed for all eleven fixture files, exact response bytes, MIME types, headers, no cookies, root, HEAD, rejection of nonpublic paths and POST. New JS source syntax checks passed.
- nginx -t accepted the example with temporary self-signed certificate paths and alternate ports; no production nginx was started or modified.
- Chromium 144.0.7559.96 was launched using Playwright, but navigation to the loopback server failed with ERR_BLOCKED_BY_ADMINISTRATOR before app load. No successful real-browser cache, install, rendering, storage, network trace or offline reload test is claimed.
- Staged Git blobs for local-tested scripts/configuration and patched JS matched their local hashes; all ten cache fingerprints match the actual repository assets. The full 333-text content module and real icons remain unchanged.

## Remaining

Run the committed checks on a normal checkout, verify the full production bundle in Chromium and Safari/iOS, exercise installed offline reload and actual update behavior, inspect requests and storage, and verify response headers and TLS on the eventual host. No DNS, deployment, landing page or public hosting has been changed. W3 remains in progress; W4 is not deployed.

## CI follow-up

[Web release](WEB_RELEASE.md) describes the new GitHub Actions workflow for the committed full library and Playwright Chromium, addressing the previously blocked local browser environment. The workflow is not proof of a passing run; inspect its actual outcome. No VPS credential or deployment added.

## First real browser verification

The full committed bundle passed the actual Chromium offline smoke test in [run 46884809772](https://github.com/babunidev/BabuniVibez/actions/runs/46884809772), replacing the earlier blocked local navigation as the current Chromium evidence. Node and HTTP checks also passed on the full library. See [verified release evidence](WEB_RELEASE.md#verified-first-ci-run--2026-12-02). Physical-device installation, Safari/iOS, production HTTPS and live hosting remain unverified.

## Hosting handoff

The nginx example now points at the dedicated current symlink and retains a separate ACME webroot challenge location. See [hosting setup](HOSTING.md). The earlier syntax-check evidence applies to the earlier template, not this revised live configuration.

## WebKit verification preparation

The same browser smoke test is configured for Playwright WebKit as an additional independent CI job. It covers the actual offline cache and profile lifecycle rather than just user-agent emulation. Linux WebKit is useful engine-level evidence but does not establish iOS Home Screen installation or Safari OS integration. Results pending.

## Cross-engine CI evidence (2026-12-02)

[Run 46897943577](https://github.com/babunidev/BabuniVibez/actions/runs/46897943577) passed both jobs on the v4 library: WebKit 27.2 (18 public-only requests), Chromium 159.0.8154.6 (17), actual offline reload, stable message, edit, erase, credits, headers, mobile viewport, six packaging/deployment tests and actual release staging with unchanged public bytes. Linux WebKit is not a physical iPhone/Safari installation. The v5 expansion requires its own CI result; no production deployment occurred.

## Daily reminder service (D015) — 2026-12-03

The page CSP changes from `connect-src 'none'` to `connect-src 'self'` so the installed app can reach `/api/push/` on its own origin. nginx proxies only that prefix (GET, PUT, DELETE; 4 KiB bodies; 20 requests per minute per address with a burst of 10) to a loopback-only service, which also requires the app's `Origin` and a JSON content type, accepts only the browsers' own push service hosts as endpoints and validates keys as P-256 points. The service runs under a systemd dynamic user with a read-only system, no home access and no capabilities; its VAPID private key and SQLite database live in its private state directory. See [privacy](PRIVACY.md) and `tools/test_push_service.py`.

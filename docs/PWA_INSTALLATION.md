# W2 — Installable offline PWA

2026-12-02 — installation layer implemented in source.

My first release needs to be accessible without an app store. The web app now has a standalone manifest, locally bundled icons and a service worker. It remains a static site: no backend, push subscriptions, networked reminders or account.

## Installation experience

The manifest declares the app name, standalone display, relative start URL and scope. Three local PNG icons (180, 192, 512 pixels) use an original provisional sun motif on dark olive; the 512-pixel icon keeps the design within the maskable safe area. Apple touch icon metadata is present.

An install button uses the browser's install prompt when available; otherwise it shows manual browser-menu instructions, including Safari Share / Add to Home Screen. Installed standalone windows hide the button. Actual browser and OS install availability varies. Open the installed app once online and wait for “Offline ready”; the initial browser and installed web app may not share identical storage on every platform.

## Complete offline package

[sw.js](../web/sw.js) precaches ten known public assets: HTML, CSS, three core/data modules, install module, manifest and three icons. Requests omit credentials and referrers. A release-specific cache is scoped to the registration URL. The worker verifies every downloaded asset against the staged Git blob SHA-1 fingerprint, using the same decoded bytes as Git. These fingerprints detect mixed versions, not malicious hosting; HTTPS and origin security remain essential. The page asks the controlling worker whether all ten cache entries exist before showing “Offline ready”.

An interrupted or mismatched installation deletes only the new release cache; the old active release remains. Updates wait naturally until old controlled pages close; the UI informs the user to close all app windows and reopen. No forced skipWaiting. Activation removes older BabuniVibez caches for that scope, not unrelated caches. Recognized public assets are cache-first; missing assets may be repaired online only if the response matches the expected release. Offline cache misses return a local 503 response. Unlisted requests are not intercepted or cached by this worker; app code has no such runtime requests. Browser-managed cache eviction can require reconnecting; no permanent storage promise. Some evicted files may require a fresh installation if not naturally requested on reopening.

## Development and deployment

Run the development server from [web setup](../web/README.md). After any public asset or worker-body change, run `python3 tools/refresh_web_cache.py` before deploying; this updates asset fingerprints and release identifier. The first worker fingerprints were obtained directly from the staged Git tree. The refresh script is provided for future releases and was not executed in this session. Deploy the exact public asset bytes together with the generated worker, without HTML rewriting or minification at the host. Normal HTTP compression is compatible. Serve sw.js with revalidation/no-cache headers and the correct JavaScript MIME type; W3 will finalize response headers and browser checks. CSP must permit same-origin workers and manifest; the worker's own HTTP CSP must allow the public precache fetches.

## Verification and limitations

ChatGPT (GPT-6.2) wrote the manifest, original provisional PNG icons, install UI, worker and cache-refresh utility. Staged file fingerprints matched all ten Git blobs; manifest paths/scope, install JS syntax and DOM IDs checked. The actual staged worker ran in a JavaScript isolate with mocked CacheStorage, fetch, Request/Response and digest. Simulated successful installation, interrupted download rollback, fingerprint mismatch rollback, scoped cleanup, cache-only navigation, readiness, missing-asset 503/repair and unlisted URL handling all passed. A first mock attempt failed due to the test URL shim; correcting that shim allowed the checks to pass without changing worker code. This is not a browser service-worker test or actual SHA-1 execution. Binary icon sizes were generated and Git object sizes recorded; no visual device inspection performed.

A real Chromium executable is present locally but the sandbox cannot resolve GitHub for checkout. No real-browser install, offline reload, native Web Crypto or device verification was executed. No hosting or landing-page change. W3 remains responsible for real browser verification and deployment security. No content or profile data were changed; the existing 333-record library is included in the cache.

## W3 follow-up

Offline readiness reporting now checks an existing controller even if registration/update fails. Profile reset/edit clears stale rendered content. Asset fingerprints refreshed. See [web security](WEB_SECURITY.md) for actual test evidence; browser navigation was blocked before app load.

## Update prompt (D010, 2026-12-02)

When a new release has finished installing in the background, a full-screen overlay shows **Update available** with an **Update now** button (English, German and Swedish). The tap sends `SKIP_WAITING` to the waiting worker; it activates, claims all windows, and each window reloads on `controllerchange`. Updates are never activated without that tap, and a first installation shows no overlay. Verified by Claude Code (Claude Opus 5.5) in desktop Chrome against a local two-version test server: the overlay appeared after version B was published, the tap reloaded the app, only the version-B cache remained, and the synthetic profile and daily message were unchanged. `tools/test_web_worker.mjs` checks that only `SKIP_WAITING` activates the worker.

## Daily reminder (D015)

The daily reminder is offered only in the installed app. In a browser tab the settings show a hint to install first. Turning it on asks for notification permission; on iPhone and iPad this works only from the Home Screen app (iOS/iPadOS 16.4 or later).

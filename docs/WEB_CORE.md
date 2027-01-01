# W1 — Web application core

2026-12-02. The web-first implementation uses ordinary HTML, CSS and JavaScript ES modules, with no external runtime dependencies. The earlier Flutter source remains deferred under D007.

| File | Purpose |
| --- | --- |
| [index.html](../web/index.html) | Minimal semantic page, onboarding and local settings |
| [style.css](../web/style.css) | Responsive light/dark presentation, local system fonts |
| [engine.mjs](../web/engine.mjs) | Local civil date, symbolic profile and deterministic daily selection |
| [app.mjs](../web/app.mjs) | Birthday entry, local storage, daily rendering, copy, source dialogs and reset |
| [wisdom-data.mjs](../web/wisdom-data.mjs) | Static complete data module |
| [export_web.py](../tools/export_web.py) | Future regeneration from canonical library source |

## Daily experience

A birthday is the only requested personal input. The browser generates a random 128-bit seed. Both stay in one origin-local storage record; if writing is unavailable, the current session can still operate. Settings allow a birthday change or deletion. The user sees the daily message, its source where applicable, and can copy it. All source and license credits are accessible locally; source URLs are text, not automatic external requests. A local-date change is checked while visible and on focus. English and the existing muted-green direction are provisional choices.

The daily engine preserves versions 3/4 (rules/content), ID ordering, integer theme weights, unsigned SHA-256 rejection sampling and the existing 25/60/15 nominal message mix. Birthday and current day are civil dates; UTC is used only for calendar arithmetic independent of timezone. Historical quotations remain distinct from original reflections. The current module contains the same 333 texts, 40 themes, 24 source records, 201 Chinese New Year boundaries and 10 templates as the previous mobile asset.

## Privacy and security

The core has no runtime fetch/API call or external dependencies. Static resources load from the same origin; the HTML declares a restrictive meta CSP including connect-src none and form-action none. Text is rendered as textContent, not HTML. No account, analytics, tracking, cookies, push or reminders. Full HTTP response headers and a dedicated HTTPS origin remain release work. A website cannot promise permanent storage or universally prevent OS/browser backups. This is not a verified security audit.

## Evidence

ChatGPT (GPT-6.2) ported the engine, wrote the UI and static module, and added a regeneration tool. The actual staged engine and UI files were read back by Git blob and exercised in a JavaScript isolate. Since native Web Crypto was unavailable in that isolate, an independently implemented SHA-256 test shim was injected (known abc and prior BV1 vectors matched). The browser production engine uses Web Crypto, not the shim.

1,000 synthetic profile-day outputs: 470 distinct texts, all 40 themes represented, 592 composed, 255 quote/reflection and 153 complete. Checks included invalid/future dates, leap weekday, Chinese New Year boundary, same-input stability, valid IDs and quote sources. UI syntax and referenced HTML IDs were checked. No real-browser rendering, native Web Crypto execution, Python exporter run, Python/JS full parity or device test is claimed. No manual content approval process.

W1 source is implemented. W2 installation/offline caching and W3 browser/security verification remain outstanding. Run locally using [web setup](../web/README.md).

## W2 follow-up

The historical W1 limitations above are partly superseded: [manifest and offline cache](PWA_INSTALLATION.md) are now implemented in source. Real-browser installation, Web Crypto and offline reload remain unverified.

## Daily reminder (D015)

Since D015 the core makes same-origin requests only for the opt-in reminder: `GET /api/push/key`, then `PUT`/`DELETE /api/push/subscription` with the push subscription, time and time zone. The page CSP allows `connect-src 'self'`. Daily messages are still calculated locally; the next 60 days' notification texts are kept in IndexedDB for the service worker.

## Since D017 (2027-01-01)

The engine chooses only quotations now: one weighted theme, then one quotation of it (rules version 4, content version 10, schema 3). The 25/60/15 mode mix described above is gone. See [QUOTE_LIBRARY.md](QUOTE_LIBRARY.md).

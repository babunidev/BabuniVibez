# PWA-first release plan

2026-12-02 — active plan after D007.

The first version of BabuniVibez should be available from my own website rather than through app stores. The existing library and deterministic daily-message idea remain unchanged. The native Flutter source is retained for a later funded phase.

## Distribution and architecture

Proposed public landing page: babuni.dev, in the existing portfolio/project area, with a description, privacy explanation, and link to install/open the app. Proposed separate app origin: https://vibez.babuni.dev/ (not deployed or confirmed). A dedicated origin isolates storage and service-worker scope from other projects. If a subpath is necessary, carefully scope the worker and avoid unrelated scripts; same-origin apps do not isolate local storage by path.

Static HTTPS hosting only. Proposed implementation: dependency-light TypeScript or JavaScript, HTML and CSS; a web app manifest with standalone display, app name, local 192/512 PNG icons and scope; a service worker with a versioned precache of the app shell and all wisdom data. The existing Python reference tools and canonical source collections remain in place. Reuse app/assets/wisdom.json (333 records, 40 themes, 24 sources, 201 Chinese New Year dates, 10 templates); generate a web copy from the canonical exporter, not a second hand-maintained library. Port deterministic SHA-256, integer weights and seeded rejection sampling, retaining date/content/rule versions and source attribution. Web Crypto and BigInt are suitable for the proposed port. Use local civil dates, not UTC birthdays.

```text
babuni.dev landing page --> dedicated static PWA origin
                               |
                         install / precache
                               |
             bundled app shell + complete wisdom data
                               |
                 local date + birthday + local seed
                               |
                   deterministic daily message
```

Local profile (birthday and random seed) in IndexedDB or another explicitly chosen origin-local store. No account, sync, advertising, analytics or remote API. No profile in URLs, request bodies, logs or cookies. Reset deletes the local profile without necessarily removing public cached assets. Browser or OS clearing/eviction may erase the profile/cache; explain this and request persistent storage only where supported, without promising permanent retention. Browser/OS backups and synchronization cannot be universally disabled by a website.

## Installation and updates

First visit requires connectivity. Precache every required asset successfully before displaying offline-ready status. Install through supported browser UI or offer platform instructions: iOS Share/Add to Home Screen; Android install menu/prompt where supported; desktop supported browser install. The app can also run as a normal website. Do not rely on beforeinstallprompt on iOS. Use a scoped versioned cache; do not activate a partially downloaded update. Keep old cached version usable until the new package is complete. Service worker update checks may occur automatically while online; offline daily computation never depends on them. Clearly communicate that initial HTTPS requests and browser-driven update checks are the exception to the earlier absolute no-network requirement.

## Security and privacy

- HTTPS with valid TLS; dedicated origin; static assets only, no API or writable server endpoint for profiles.
- Restrictive Content Security Policy (self-hosted script/style/assets; no third-party scripts, frames, objects or forms; connect-src limited to the exact same-origin static resources needed for precache/update or none where feasible). Worker CSP and scope must match. No external runtime fonts or CDN.
- No eval, injection of untrusted HTML, external links opening automatically or dynamic remote code. Treat all source text as textContent. Validate date/seed and data schema. Keep dependencies minimal and lock versions if used.
- Public asset allowlist for worker fetch handling; cache only known same-origin app assets, not arbitrary URLs or personal requests. Avoid network fallback for private/profile data. Serve worker and manifest with appropriate cache headers; do not expose source secrets.
- Hosting can see IP address, user-agent and requested public paths on install/update. Configure minimal/short-lived access logs and no analytics where host allows; verify actual settings. No claim of zero network traffic or absolute anonymity. An attacker controlling the origin could serve malicious future code; protect deployment credentials, enable MFA and verify artifact integrity.
- Verify offline reload after successful precache, install on real Safari/Chrome, storage deletion, update behavior, source rendering and network requests. Technical verification is not a content approval process.

## Notifications

The web platform does not reliably schedule a local notification at a chosen future time while the app is closed and offline. Service workers are event-driven, not persistent timers. iOS Home Screen web push exists, but requires a server and network delivery. Do not introduce web push, push subscriptions or misleading reminder-time UI. First release delivers the daily message on opening, and updates it when the day changes while visible. Native apps may later implement device-local reminders. A manual OS reminder is outside the app, not an automatic notification feature.

References: [Apple Web Push](https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers), [WebKit Home Screen web apps](https://webkit.org/blog/13878/), [MDN offline/background operation](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Offline_and_background_operation), [MDN service workers](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers), [WebKit storage policy](https://webkit.org/blog/14403/updates-to-storage-policy/).

## Delivery phases

1. Web core: create web/ source, port algorithm, bundle library, minimal birth-date onboarding, daily screen, source details and erase profile. No reminder control.
2. Installable offline PWA: manifest, local icons, service worker precache, update UX and installation guidance.
3. Static release preparation: responsive design, security headers, offline/online smoke checks and local profile behavior across browsers.
4. Landing page and deployment: inspect the existing babuni.dev repository before modifying it; link to the proposed app origin and provide install instructions. Configure HTTPS and static host, verify privacy/logs, publish only when authorized. No new hosting or domain has been configured.
5. Ongoing content: expand the library and languages through versioned releases under D006.
6. Funded native phase: reconsider Android and iOS, app-store costs, native local notification scheduling, private storage and OS compatibility. Reuse canonical content and deterministic contract; earlier Flutter source is available, not a tested native build.

The actual deployment platform, subdomain, visual identity and implementation language are proposals. ChatGPT (GPT-6.2) prepared this revised plan using platform documentation. No web source, landing page or live deployment is created by this planning change.

## W1 progress (2026-12-02)

Static [web core](WEB_CORE.md) source is implemented. The first implementation uses dependency-free JavaScript ES modules, a generated public data module, localStorage and native Web Crypto. It is not installable or verified offline after reload yet. W2 will add manifest, icons, precache and installation guidance. No subdomain or hosting change.

## W2 progress (2026-12-02)

The [installation layer](PWA_INSTALLATION.md) is implemented: manifest, icons, install guidance, ten-asset versioned cache and readiness reporting. Mocked worker lifecycle checks passed; actual browser installation and offline reload still require W3. No hosting or landing-page deployment.

## W3 progress (2026-12-02)

[Static hosting configuration and checks](WEB_SECURITY.md) are implemented. Local fixture HTTP/Node checks and nginx syntax passed. Actual Chromium navigation was blocked by the development environment, leaving browser and device verification open. The proposed subdomain has not been configured or deployed.

## W4 progress (2026-12-02)

The existing portfolio reader is the proposed landing page. A separate branch contains the new project and four curated modules; main is unchanged because it is automatically published daily. The app URL is not live. See [publication plan](LAUNCH.md).

## Update — daily reminder (D015), 2026-12-03

The closed-app notification gap above is now covered by a content-free push: the server sends a wake-up at the chosen local time and the service worker shows the text the app calculated on the device in advance. Reminders are offered only in the installed app (iOS requires it; on Android it keeps the experience consistent).

# Architecture

> **2026-12-02 — D007:** PWA-first supersedes the native-first release plan. Existing Flutter work is retained as a deferred prototype. The public web app requires HTTPS for initial installation and updates; daily computation and profile storage remain local. Closed-app timed notifications are deferred rather than introducing a push backend. See [PWA plan](PWA_PLAN.md).

> **Current direction (D006):** Per-entry manual approval and review-hash requirements are superseded. Use available, lawfully reusable material directly with source attribution. The active build is [DIRECT_LIBRARY.md](DIRECT_LIBRARY.md); older workflow details below are historical.

Status: proposed, not implemented.

The application should contain everything needed to produce the daily message. No server is part of the design.

```text
Local UI + OS notification adapter
               |
Daily message service / profile controller
               |
Birth rules + civil calendar + daily influences
               |
Theme weighting + deterministic selection + composer
               |
Read-only bundled wisdom database
```

## Boundaries

| Component | Responsibility |
| --- | --- |
| Profile store | Minimal private local settings; never part of content database |
| Symbolic engine | Pure date-based rules with named traditions, versions and applicability |
| Daily context | Local civil date, supported calendar and astronomical rules |
| Wisdom repository | Read-only bundled data; locale and theme queries |
| Composer | Deterministic weighted selection, compatibility and safe fallback |
| Notification adapters | Native scheduling, cancellation, permissions and time-zone handling |
| UI | Onboarding, daily message, minimal settings, accessibility |
| Build pipeline | Validate human-readable content and compile immutable versioned artifact |

Proposed stack: Flutter/Dart, SQLite, Python standard-library-first content tooling. Evaluate actual dependency permissions, licenses, SDK support and offline operation before adoption. Keep the domain engine independent of UI and SQLite adapters; inject clock, profile and content version.

## Source layout

- app/: mobile code and tests once scaffolded
- knowledge/: sources, symbolic systems, calendars and themes
- content/: editorial text, templates and translations
- tools/: offline build/validation/simulation scripts (development environment may use internet for research)
- tests/: cross-layer fixtures and acceptance checks

Content artifacts should be reproducible, schema-versioned and generated from canonical sources. No runtime downloads. Store generated database separately from editable personal settings; upgrades must handle profile migrations and preserve the already selected message for the current day where possible.

## Notification risk

Android: prototype local alarm scheduling, permission/Doze/exact-time behaviour, reboot, time-zone changes and missed alarms. Do not promise exact delivery.
iOS: prototype a bounded precomputed queue of dated local notifications; refresh on app launch. Background refresh is not guaranteed. A generic recurring reminder may be used after the queue ends, but that is a degraded mode and needs a product decision. Indefinitely personalized notifications without reopening or a server are not guaranteed. Test current OS limits on devices.

## Verification

Build and test on supported devices before asserting platform compatibility. Audit merged Android manifest, iOS entitlements, dependencies, storage and network traffic. No application exists yet.

## M1 contract prototype

See [technical contracts](TECHNICAL_CONTRACTS.md) for executable SQLite schema v1 and tested seed format, and [platform feasibility](PLATFORM_FEASIBILITY.md) for the documentation-backed mobile feasibility review. The schema is a prototype, not an installed app database. Native build and device checks remain pending.

## M2 development prototype

An executable standard-library Python CLI compiles draft JSON into an in-memory SQLite fixture, computes symbolic signals and composes one daily message. This is not the mobile runtime or production compiler. See [message prototype](MESSAGE_PROTOTYPE.md).

## M2 compilation boundary

The [reviewed-text compiler](CONTENT_COMPILER.md) now creates a local SQLite artifact from reviewed JSONL rows. It is separate from the draft demo and intentionally blocks unsupported rules and approved templates. No production mobile runtime or database exists yet.

## Mobile data bridge

`tools/export_mobile.py` exports the direct SQLite library as bundled JSON with symbolic constants. This proposed mobile transport permits an in-memory client without requiring a native SQLite plugin for the first prototype. It is not a change to the canonical library source. Export execution and mobile reader are outstanding.

## M3 implementation

The first [Flutter source prototype](MOBILE_PROTOTYPE.md) bundles the content as JSON and implements the reference selection design in Dart. SharedPreferencesAsync is the experimental local profile adapter; SQLite stays in the development toolchain. Native runner, notification and backup integration remain pending. No runtime network client added.

## W1 web implementation (2026-12-02)

The [web core](WEB_CORE.md) uses static ES modules and a bundled data module. LocalStorage holds the birthday and seed. Web Crypto and BigInt implement the deterministic selector. No runtime fetch or external service; service worker and manifest are W2 work. Native source remains deferred.

## W2 installation layer (2026-12-02)

The [PWA installation layer](PWA_INSTALLATION.md) adds a standalone manifest and scoped versioned ten-asset cache. A controlling worker reports readiness; cache updates activate naturally after old clients close. Public asset fingerprints prevent mismatched release packages. Real-browser execution remains unverified.

## W3 hosting preparation

The [static hosting example and verification tools](WEB_SECURITY.md) separate page and worker CSP and expose only known public assets. Local HTTP and Node fixture checks passed; no actual public host or real-browser execution verified.

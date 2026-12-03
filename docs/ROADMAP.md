# Roadmap

## Active roadmap — PWA first (D007, 2026-12-02)

The first release is a single installable web app distributed through babuni.dev. Native Android and iOS work is deferred until the project has funding. See [PWA plan](PWA_PLAN.md).

| Milestone | State |
| --- | --- |
| W0 — Foundation and content reference | Existing: repository, Python reference, 1,000 bundled English records |
| W1 — Web application core | Implemented; full-library Node and Chromium checks passed |
| W2 — Installable offline PWA | Implemented; Chromium offline reload passed; installed-device checks pending |
| W3 — Security and browser verification | Chromium and WebKit offline and multilingual CI passed; live HTTPS headers, exact bytes and path restrictions verified on vibez.babuni.dev; creative's installation and core interaction test reported; device/OS details and airplane-mode acceptance pending |
| W4 — babuni.dev landing page and first web publication | App live at https://vibez.babuni.dev/ (2026-12-02, see [hosting](HOSTING.md#live-deployment--2026-12-02)); linked from https://www.babuni.dev/projects/babunivibez/ (babuni.dev eb7d16b) |
| W5 — World Wisdom Library and localization | Content v9: **1,000-entry milestone reached**; 1,000 records per language (English, German, Swedish, French, Lithuanian, Spanish; 6,000 text versions), 54 source records. Lithuanian CI passed; Spanish CI and deployment pending. Continue improving diversity and quality beyond the milestone. |
| N1 — Native Android and iOS | Deferred until funding exists |

### W1–W2

Port the current deterministic engine and bundled library to the web; preserve stable IDs and versions. Build birthday setup, one daily message, copy/source details and profile deletion. Add installation and full offline precache. No push server or timed reminder control in the PWA.

### W3–W4

Verify real-browser install and offline reload, security headers, local profile deletion, update consistency and actual network requests. Provide landing page on existing portfolio and proposed isolated subdomain. No external tracking. Deployment is not performed by this planning change.

### W5

Continue direct use of reusable cultural material, improve message variety and add translations. Ship content updates as static versioned bundles.

### N1 — Future funded native release

Revisit Flutter, Android/iOS builds and native notifications when funding supports distribution. Preserve earlier source and findings. Do not spend current development effort on native runners, app store setup or native plugin verification.

---

## Historical native-first roadmap (superseded)

The project should establish a reliable foundation before building an expansive library. Milestones below are proposed work order, not dates or release commitments.

| Milestone | State |
| --- | --- |
| M0 — Repository foundation | Completed — foundation commit 6567ba1 |
| M1 — Technical and data contracts | In progress — schema and digest prototype tested; mobile spike and review pending |
| M2 — First end-to-end message prototype | Direct offline library implemented; expand cultural material and verify engine |
| M3 — Offline mobile experience | In progress — Flutter source and bundled data present; native runners/build and notifications pending |
| M4 — World Wisdom Library production | Planned |
| M5 — Composition quality and localization | Planned |
| M6 — Device verification and privacy | Planned |
| M7 — First public release | Planned |
| M8 — Content expansion | Planned |

## M1 — Technical and data contracts

- Establish supported birth date range, calendar conventions, locales, content schema and stable ID/version rules.
- Spike Flutter/SQLite integration and platform notification feasibility, particularly iOS queue exhaustion; document actual SDKs and dependencies.
- Define source/rights registry, synthetic fixtures, deterministic random algorithm and content acceptance tests.
- Exit: documented contracts, prototype findings and clear outstanding decisions.

## M2 — First end-to-end message prototype

- Implement pure domain engine: Gregorian date validation, weekday, approximate Western solar bands, documented Chinese zodiac boundary, date numerology and theme mappings.
- Create a usable original content set: at least 40 themes defined, 100 complete messages, 150 sentence fragments, 10 templates, safe fallbacks (targets subject to review).
- Implement source validation, SQLite compilation, deterministic selection and CLI simulation without mobile UI.
- Exit: reproducible build and fixed test vectors, no network dependency, coherent positive messages, known calendar ambiguities handled.

## M3 — Offline mobile experience

- Scaffold app, private profile store, onboarding, home and settings.
- Integrate bundled database and engine; schedule/cancel local notifications and handle clock changes, denied permission and deletion.
- Prototype Android and iOS independently; document degraded delivery where OS limits apply.
- Exit: airplane-mode device demonstration, stable daily text and minimal navigation. No backend.

## M4 — World Wisdom Library production

- Use [ledger](CONTENT_PRODUCTION_LEDGER.md) to research and incorporate usable sources in batches.
- Expand across traditions; document distinct calendar rules and confidence/applicability. Build translations from usable material.
- Aim for launch quantities in [content plan](CONTENT.md), prioritizing review quality over count.
- Exit: rights/provenance present, no dangling references, reproducible artifact.

## M5 — Composition quality and localization

- Expand templates, compatibility rules, semantic repetition tests and bounded fallback.
- Simulate at least 100,000 synthetic profile-day combinations as a proposed initial gate; expand toward millions as performance permits. Report collision, repetition, theme and source distributions, fallback rate and sample review.
- Review English, then proposed German/Swedish localizations; verify grammar and accessibility.
- Exit: report with accepted thresholds and human-reviewed sample; no known blocking safety or attribution defects.

## M6 — Device verification and privacy

- Test real release builds on Android and iOS: first-launch offline, local notifications across reboot/time-zone/DST, profile edits/deletion, upgrade, backup exclusions, permissions, screen reader and locale changes.
- Audit network traffic and dependency permissions. Record actual environments and failures; no guaranteed exact alarms or indefinite iOS personalized delivery.
- Exit: privacy gates in [PRIVACY.md](PRIVACY.md) pass and notification limitations explicitly accepted.

## M7 — First public release

- Finalize store disclosures, content attribution and licensing, supported devices, branding and version.
- Build signed offline packages; publish only after explicit release approval. No server.
- Exit: actual publication verified, release notes and changelog updated.

## M8 — Content expansion

New traditions, texts, calendars and languages through versioned app updates; no runtime downloads. Re-run all gates per release.

## Immediate implementation queue

1. Resolve P001–P007 as necessary for prototype; capture acceptance criteria.
2. Create schemas and small original content fixture.
3. Implement and test deterministic date/selection engine.
4. Prototype Android/iOS local notification behaviour early, in parallel if resources allow.

M1 evidence: [technical contracts](TECHNICAL_CONTRACTS.md) and [platform feasibility](PLATFORM_FEASIBILITY.md). The schema and digest contract have four passing synthetic tests; the mobile spike and review are outstanding. M2 first working draft demo is implemented: see [message prototype](MESSAGE_PROTOTYPE.md). The first [reviewed-text compiler](CONTENT_COMPILER.md) is tested. Draft quantity targets are met: 40 themes, 120 original messages, 160 fragments, 10 templates. The manual approval workflow is superseded by D006; the active direct library uses available material.

M2 rule foundation: five candidate references and seven passing standalone tests are documented in [rule review](RULE_REVIEW.md). The approval-based integration proposal is superseded by D006.

## Current implementation queue after D006

Use [DIRECT_LIBRARY.md](DIRECT_LIBRARY.md) as the active M2 implementation. Continue incorporating historical sources, calendars, traditions and translations directly. Prioritize a working offline mobile prototype and rich source content over approval infrastructure. No manual review gate for individual entries. M1 mobile SDK/device feasibility remains outstanding; no mobile release yet.

## Direct library expansion and mobile bridge

Added 26 original inspired reflections associated with 13 additional historical-work references. The direct library now expects 333 text records. A mobile JSON export script is implemented but not yet executed. Next implement the mobile-side deterministic reader and minimal interface, and verify export/runtime behavior. Continue expanding actual world wisdom in parallel; no manual content approvals.

M3 source foundation: [mobile prototype](MOBILE_PROTOTYPE.md). Bundled asset is present, and Dart/UI source is implemented. Generate native runners, verify dependency resolution and engine parity, implement offline scheduling and backup exclusions. No device build yet. Continue library growth without individual approvals.

### D009 follow-up

Minimal daily interface implemented in source after the creative's successful installed-app interaction test. New browser CI, routine release deployment and real-device checks of the updated layout remain to be verified.

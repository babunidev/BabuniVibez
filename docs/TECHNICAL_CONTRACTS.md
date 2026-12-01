# Technical and data contracts — v1 draft

> **Current direction (D006):** Per-entry manual approval and review-hash requirements are superseded. Use available, lawfully reusable material directly with source attribution. The active build is [DIRECT_LIBRARY.md](DIRECT_LIBRARY.md); older workflow details below are historical.

2026-12-01. Executable prototype contracts, not final product decisions. P001–P007 remain open for release; the following choices establish a reversible M1 development baseline. No mobile app is built.

## Civil dates and profile

Gregorian ISO YYYY-MM-DD, date-only (no UTC conversion of birthdays). Prototype domain 1901-01-01 to 2100-12-31 inclusive, with birthday no later than message day. This is a conservative test range aligned with the candidate Hong Kong Observatory tables, not a guarantee of all calendar systems or a final exclusion of older users. Future birthdays, invalid leap dates and noncanonical strings fail validation. Keep optional systems out of range inactive, not fabricated. Notification time is a local HH:mm setting, separate from message input. A private profile may hold birth date, a random 128-bit seed, notification toggle/time and locale; use OS randomness once, never use a device ID. No personal profile table in the wisdom DB.

Locale baseline en, with de and sv candidate releases; use explicit locale tags and deterministic fallback to base language then en. Fallback must not silently mix languages in a composed message. Message identity and translation policy must be tested separately.

## Calendar rule contracts

| System | Prototype convention / requirement |
| --- | --- |
| Gregorian weekday | ISO Monday=1 through Sunday=7; test leap days and centuries |
| Western solar bands | Approximate month/day classification, not a computed natal chart; cusp ambiguity must be documented |
| Chinese zodiac | Lunar New Year convention, not Start of Spring; verify dates and 60-year cycle independently. Use a rights-cleared bundled boundary table, never Gregorian Jan 1 as the boundary. Omit unsupported years and unresolved boundary cases |
| Date numerology | Sum all birth-date digits and repeatedly reduce to 1–9; master numbers are not retained in this proposed variant |
| Birth-month symbolism | Explicit cultural/edition mapping; no universal claim |
| Other calendars and astronomy | Separate declared convention, provenance, range and ambiguity; disabled until verified |

HKO candidate reference: [conversion tables](https://www.weather.gov.hk/en/gts/time/conversion.htm), [year-boundary discussion](https://www.weather.gov.hk/en/education/astronomy-and-time/time-service/00506-what-year-is-it-today.html). The source is not yet a cleared or imported dataset. Review redistribution terms before compiling any table.

## Canonical data

UTF-8 JSONL, one object per line, stable lowercase ASCII namespaced IDs (e.g. theme.patience); never reuse removed IDs. Schema, content and rule versions are positive integers advanced independently; stable sorting by ID and locale; no machine-local timestamps in reproducibility hashes. Proposed source collections: traditions, sources, themes, symbols, rules, symbol-theme edges, events, wisdom entries, translations, fragments, templates and compatibility rules. Keys mirror the SQL names. No unapproved production records in the compiled artifact. Drafts remain in source files; synthetic test records may be marked approved only inside isolated fixtures, never shipped.

Executable SQLite prototype: [schema.sql](../knowledge/schema/schema.sql). Thirteen content tables plus a metadata table (14 total) and eligible_text view; schema version 1. Source and translation provenance are distinct. All complete texts and fragments have one row per locale. Every connection must enable foreign keys. The view guards approved status and nonempty rights/review fields for original and translation source and text; it does not establish that the evidence is true. The eventual compiler must physically exclude unapproved data, enforce ID/date/locale/JSON semantics, validate all rule and template references, require evidence, detect semantic duplicates and check release notices. No compiler or JSONL corpus yet.

## Stable deterministic seed

Reference v1 payload (ASCII, no trailing newline): BV1|birth_date|message_date|seed_hex|rules_version|content_version. Seed is exactly 32 lowercase hex characters; versions are canonical positive decimal integers. Compute SHA-256, full 32 bytes. Locale and notification time are deliberately excluded. For weighted draws propose SHA-256(digest bytes || uint32 big-endian draw counter), read first 8 bytes as unsigned big-endian, rejection sample to avoid modulo bias, draw against cumulative nonnegative integer weights in sorted ID order. Counter starts at zero and advances for rejected draws too. Specify bounds and implement cross-language vectors at M2; only the initial digest is implemented and tested here.

Known vector: 2000-02-29, 2026-12-01, 32 zero hex digits, versions 1/1 -> 6c8b4e7cfe831efec891a447a3d3506f586e0310231dab7e812add87dc88c59c. Test fixture only, not a real profile or production seed.

## Verification

Run from repository root: `python3 knowledge/schema/test_contract.py`. Four contract tests passed in the development sandbox using Python 3.13.5 / SQLite 3.46.1: date/input validation, digest vector and variation, eligibility gates, foreign keys and duplicate translation rejection. No Flutter or native mobile SDK available in this environment. No source clearance, device tests, complete algorithm, production database or release.

See [platform feasibility](PLATFORM_FEASIBILITY.md) and [roadmap](ROADMAP.md). M1 remains in progress pending mobile spike and review.

## M2 follow-up

The original M1 status above is historical. The [message prototype](MESSAGE_PROTOTYPE.md) now implements a draft-only weighted selector and the separate [reviewed-text compiler](CONTENT_COMPILER.md) implements a restricted JSONL build. Neither establishes mobile readiness or editorial approval; the full rule compiler and production corpus remain pending.

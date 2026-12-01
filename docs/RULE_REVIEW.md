# Rule and template review contract (M2)

> **Current direction (D006):** Per-entry manual approval and review-hash requirements are superseded. Use available, lawfully reusable material directly with source attribution. The active build is [DIRECT_LIBRARY.md](DIRECT_LIBRARY.md); older workflow details below are historical.

2026-12-01. Implemented standalone Python validation and evaluation helpers; not yet integrated into the production compiler or mobile application. ChatGPT (GPT-6.2) prepared these reversible technical proposals and reviewed the source pages.

## Cultural research register

[Candidate source records](../knowledge/source_candidates.json) document five references. These are development research records, not approved schema-v1 source rows. Do not copy the candidate register into the production JSONL input.

- Gregorian leap-year arithmetic: [USNO](https://aa.usno.navy.mil/faq/leap_years).
- Chinese year convention: [HKO](https://www.weather.gov.hk/en/education/astronomy-and-time/time-service/00506-what-year-is-it-today.html) distinguishes the official lunar New Year boundary from the Start of Spring used in some fortune-telling traditions and documents the sixty-year cycle. Keep the existing civil-calendar choice separate from BaZi.
- Chinese date reference: [HKO tables](https://www.weather.gov.hk/en/gts/time/conversion.htm) cover 1901–2100. [HKO website terms](https://www.weather.gov.hk/en/readme/readme.htm) require review before any redistribution. Use HKO as an independent reference, not an automatically cleared corpus.
- [ChineseZodiac.com dataset](https://chinesezodiac.com/data/chinese-calendar) declares version 1.0.0 under CC BY 4.0, including commercial reuse with credit. The current 56-boundary draft subset is unchanged; no full file download or independent all-year comparison has been completed. Preserve source, attribution, license and adaptation details before any inclusion.
- Western date bands: [Farmers' Almanac](https://www.farmersalmanac.com/birthday-astrology) is a reference candidate for approximate birthday classifications. These are not exact solar longitude calculations. No birth-time-dependent claim.

Numerological reduction is a provisional product variant and still needs tradition-specific references. Weekday/month-to-theme associations and zodiac-to-theme associations are editorial proposals, not evidence about personality or canonical historical meanings.

## Rule vocabulary

[rule_contract.py](../tools/rule_contract.py) validates a closed vocabulary of five date-only predicates: ISO weekday (1–7), Gregorian month (1–12), digit sum (1–9), recurring annual month-day band and inclusive exact date interval. The annual band wraps across New Year and uses a leap-year reference; its boundary exclusion counts inward from both endpoints. It is not automatically equivalent to the existing draft zodiac algorithm; compare boundary semantics before migration. Exact intervals can represent a separately reviewed Chinese year with uncertain boundary dates omitted. No executable expressions or runtime network access.

Rule review proposal: canonical UTF-8 JSON with sorted keys, compact separators and no NaN -> SHA-256. A review record must bind the exact row hash to approved status, reviewer, evidence and source ID. A changed row no longer matches an existing approval. The helper is not authentication: the compiler must separately validate source identity, rights, reviewer authorization, dependencies, scope, date coverage, conflicting rules and evidence. The approval hash does not establish cultural validity.

## Template gate

The standalone helper checks that a proposed template has one to three distinct allowed sentence roles and a cap of 1–300 characters. It requires at least one composition of distinct entries and nonduplicate sentences sharing the requested locale and a theme, within the cap. Callers must supply independently approved fragments. This is a feasibility check, not a guarantee that every possible combination is valid or semantically coherent. The simple Cartesian search is appropriate only for bounded prototype sets; benchmark or bound it before large corpus deployment.

## Verification and next integration gate

Run from root: `python3 tools/test_rule_contract.py`. Seven tests passed in Python 3.13.5 in local staging, covering changed review hashes, weekdays, month and numerology, wrapping annual bands, exact intervals, malformed/unsupported rules, and incompatible templates. No mobile build. The current reviewed-text compiler remains unchanged and still rejects rule/event/compatibility data and approved templates. No production rules, historical quotations or content approvals were added. Remaining: independently review sources and editorial mappings, design persisted review metadata and source linkage, integrate and regression-test the compiler and runtime, compare all date boundaries, and verify attribution output. M2 remains open.

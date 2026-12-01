# M2 — first offline message prototype

> **Current direction (D006):** Per-entry manual approval and review-hash requirements are superseded. Use available, lawfully reusable material directly with source attribution. The active build is [DIRECT_LIBRARY.md](DIRECT_LIBRARY.md); older workflow details below are historical.

2026-12-01. Executable development experiment, not mobile runtime or approved content library.

## Run locally

Requires Python 3 and SQLite with JSON functions; no installed Python packages or internet. From repository root:

```sh
python3 tools/prototype.py --birth 1990-03-15 --day 2026-12-01 --seed 00000000000000000000000000000000
python3 tools/test_prototype.py
```

Use synthetic dates/seeds only. CLI inputs may appear in shell history. The in-memory database is discarded when the process exits. No personal data is saved by the code.

Example (actual local execution): "Clarity can begin with noticing what matters most. Choose one thing to give your attention to today." Theme: clarity; template: draft.template.1.

## Implemented

Gregorian validation, birth/day weekday, approximate Western solar bands (omit transition date and adjacent days), digit reduction, and a partial Chinese Lunar New Year boundary table. The Chinese animal and element follow the year cycle anchored at 1984 Wood Rat. Chinese New Year itself is omitted because birth time/location are unknown; unsupported dates yield no Chinese signal. The table has 56 boundaries (1975–2030), earliest January dates without prior covered year omitted. No complete Chinese calendar, birth charts, astronomical ephemeris or other tradition rules yet.

Chinese calendar data by chinesezodiac.com, CC BY 4.0, https://chinesezodiac.com/data/chinese-calendar, license https://creativecommons.org/licenses/by/4.0/. Adaptation: transcribed only New Year month/day values for 1975–2030 from https://chinesezodiac.com/chinese-new-year/dates; not a download of the full dataset or independently verified against all HKO dates. Source publisher reports comparison with HKO; see https://www.weather.gov.hk/en/gts/time/conversion.htm. Future calendar dates may be subject to revision. Candidate for production review, not final approved source.

Symbol-theme mappings for zodiac, weekday, month, numerology and Chinese cycle are experimental editorial mappings in Python, not source-backed claims about the traditions or people. Move into reviewed rule data before release.

SHA-256 seed contract v1 and deterministic rejection sampling; theme weight 2 universal + 4 birth relevance + 3 daily relevance. The 60/40 composition/complete split is provisional and omits the historical quotation path. Stable candidate sorting. Same-theme full-sentence templates, 300-character fallback. No advanced compatibility rules, repetition history, multilingual selection or historical quotations.

## Draft content and compiler

12 defined themes, 24 complete original draft messages, 36 sentence fragments, three templates. The Python fixture compiler creates an in-memory SQLite DB from the M1 schema and JSON, validates shape/duplicates/foreign keys and confirms eligible_text is empty. The demo deliberately queries only draft rows, always labels output draft and never generates a production artifact. No rights or human editorial approval implied; production compilation must physically exclude draft records and use the eligibility view. Full M2 targets (40 themes, 100 complete messages, 150 fragments, 10 templates), independent cultural/source review, rights registry, compatibility and production compiler remain outstanding.

## Verification

Python 3.13.5 / SQLite 3.46.1: five new tests passed, including Chinese boundary/element checks, fixed hash vector, date validation, draft exclusion and a 1,000-output synthetic simulation. Simulation covered 12 themes and all 60 possible distinct texts. The small library has only 60 outputs, so repetition is currently high; not a claim of production quality or uniqueness. Tests cover representative boundaries, not all years. No Flutter or native build, mobile device test, or release.

M1 mobile spike remains open; M2 is in progress.

## Follow-up — reviewed-text compiler

The separate [compiler](CONTENT_COMPILER.md) now implements a first fail-closed production-input text subset. The original demonstration remains unchanged and draft-only; content targets, rule and template compilation and independent reviews remain open. Five prototype tests were rerun successfully alongside nine compiler tests.

## Follow-up — expanded draft library

2026-12-01. The initial 12/24/36/3 quantities and original CLI sample above describe the historical first version. Current [expansion data](../content/prototype_expansion.psv) adds 28 themes, 96 complete messages, 124 fragments and seven template definitions (one is a short variant of an existing role pattern). The demo now has 40 themes, 120 complete messages, 160 fragments and ten template IDs. For the original 12 themes, existing text IDs are retained and new records appended. For the other themes, three original messages and four fragments per theme are defined. The 12 initial positional theme assignments remain unchanged and each can add related editorial themes; these are not historical cultural claims. Rules/content versions 2/2 are used for current messages; the v1 digest test remains stable.

Current actual CLI output for the original example arguments: "You can value quiet companionship as much as conversation." Theme: connection; template: complete.

Five prototype tests and nine compiler tests passed (Python 3.13.5 / SQLite 3.46.1, Linux). In a 10,000-output synthetic simulation, 759 distinct texts occurred, all 40 themes and ten template IDs were exercised. Tests verify counts, draft exclusion, stable original text ID, version changes and structural constraints, not semantic quality. Repetition and limited cultural coverage remain; no new cultural source review or mobile build. Draft quantity targets met; M2 acceptance requires reviewed content and production rule/template support.

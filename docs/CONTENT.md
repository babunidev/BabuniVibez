# World Wisdom Library

> **Current direction (D006):** Per-entry manual approval and review-hash requirements are superseded. Use available, lawfully reusable material directly with source attribution. The active build is [DIRECT_LIBRARY.md](DIRECT_LIBRARY.md); older workflow details below are historical.

My aim is to bring together as many documented, shareable sources of human wisdom as practical without flattening the cultures from which they come. Coverage is deliberately broad; no claim to contain every tradition or every name.

## Collections and workstreams

| Collection | Examples of research candidates |
| --- | --- |
| Birth symbolism | Western and Chinese zodiac, five elements, weekday and month symbolism, date numerology |
| Calendars | Gregorian, lunar and lunisolar traditions, Hebrew, Islamic, Indian and regional observances; only supported conventions |
| Philosophy | Stoicism, Greek philosophy, Taoism, Confucianism, Ubuntu, secular humanism |
| Religious and contemplative wisdom | Buddhist, Hindu, Christian, Jewish, Islamic/Sufi and other documented traditions |
| Literature and folklore | Rights-cleared historical poetry, proverbs, fables and regionally documented wisdom |
| Original writing | Affirmations, observations, reflections, encouragement, templates |

Research Japanese, Vietnamese, Tibetan, Persian, Norse, Egyptian, Mesoamerican, African and Indigenous traditions with specific provenance and cultural context. Public visibility alone does not grant permission to reuse sacred or restricted knowledge. Avoid generic labels or invented ancient traditions; verify claims with suitable primary and scholarly sources.

## Schema proposal

Canonical JSON or JSONL source files, stable IDs, UTF-8. SQLite tables: traditions, sources, symbols, symbol_rules, themes, symbol_themes, calendar_events, wisdom_entries, fragments, templates, translations, compatibility_rules and metadata. Explicit relational constraints, locale and rights indexes, deterministic build order.

Sources carry author/community, work, edition, translator, URL or citation, date, jurisdiction, rights basis and review state. Wisdom entries carry ID, exact text, kind, source, theme IDs, locale, tone, attribution and status. Original text explicitly marked original. Symbol rules carry version, range, input requirements, convention and source links.

## Production

Inventory source -> verify cultural context and rights -> extract/author -> classify -> translate and review -> approve -> validate -> compile -> simulate -> release. Draft, blocked and rejected entries are excluded from shipped data. See [content standard](CONTENT_STANDARD.md).

Initial proposed target: 10 documented systems, 500 symbolic mappings, 2,000 verified quotations, 1,000 proverbs/teachings, 1,000 original affirmations, 2,000 fragments, 100 templates, 40 themes, 500 observances. Long-term ambition: 50+ systems, tens of thousands of approved texts/fragments and 20+ languages. These are aspirational quantities, not achieved counts; reduce launch scope rather than weaken quality. English first for prototype, German and Swedish proposed for first public release.

Track work in [production ledger](CONTENT_PRODUCTION_LEDGER.md). New content packs arrive in application releases only.

## M1 schema

An executable, empty [SQLite schema](../knowledge/schema/schema.sql) now defines the initial relationships and eligibility view. See [technical contracts](TECHNICAL_CONTRACTS.md) for validation still required before shipping. No actual cultural content or source rights have been approved.

## M2 draft fixture

[Prototype content](../content/prototype.json) contains 12 defined themes, 24 complete original draft messages and 36 fragments. Three templates are inserted by the demo compiler. All remain draft and excluded from eligible_text; none is approved for shipping. See [message prototype](MESSAGE_PROTOTYPE.md).

## M2 reviewed-text compilation

The [compiler](CONTENT_COMPILER.md) now supports a strict reviewed-text subset of schema v1. The experimental JSON library remains draft-only and separate. No approved JSONL corpus exists yet; rule and approved-template compilation is disabled. See the production ledger for remaining work.

## M2 expanded draft library

The reference demo now loads the original JSON and [draft expansion file](../content/prototype_expansion.psv), yielding 40 theme definitions, 120 complete original messages and 160 fragments, and ten template definitions. Existing text IDs are preserved. This exceeds the draft quantity goals, not the reviewed-content acceptance gate. The pipe-separated development fixture is not a production JSONL source. No historical quotations or new cultural datasets have been imported in this stage.

## Cultural reference candidates

The [source register](../knowledge/source_candidates.json) records five references for Gregorian arithmetic, Chinese calendar conventions and approximate Western solar bands. All remain draft research records; no extra cultural data is bundled. See [rule review](RULE_REVIEW.md) for scope, rights and outstanding checks.

## Current direct-use library

The active builder includes 40 themes, 120 original complete messages, 160 fragments, 10 templates, 9 historical quote excerpts, 18 original source-inspired reflections and 201 Chinese New Year dates. No individual content approval is required.

## Since D017 (2027-01-01)

The generated content described above (prototype JSON, expansion file, world_wisdom collections, translation map) was removed. The library now holds only real quotations; see [QUOTE_LIBRARY.md](QUOTE_LIBRARY.md).

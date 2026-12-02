# Offline localization

2026-12-02 — first German and Swedish preview, implemented in source.

English remains the full library. Content version 6 has 477 English records (160 full original messages, 240 fragments, 60 inspired reflections, 17 historical excerpts). Forty new complete originals and translations of forty existing originals provide 80 complete messages in each of German and Swedish, two per theme. The 160 translations are not additional independent English records. All three languages are bundled; no runtime translation or external request.

The first multilingual preview deliberately selects complete translated originals only for German and Swedish. The same symbolic date weighting and deterministic seed remain, but the selected IDs and message can change when language changes. English retains historical excerpts and composition; the German and Swedish pools do not yet include these modes. A visible localized note explains the limitation. This is a staged implementation choice by ChatGPT (GPT-6.2), not a final product decision. Future batches should translate fragments, reflections and historical excerpts with explicit translation provenance, then extend the localized selector to those modes.

The language control is present before onboarding and stores one local preference separately from the birthday/seed profile. English is the default. All static UI labels, installation instructions and status messages are localized; source bibliographic metadata remains in its recorded language. Profile erasure removes birthday and seed, retaining the non-personal language preference. The daily date format uses the selected locale. Existing profiles are compatible.

Canonical English additions are in content/world_wisdom_w5_multilingual.json; translations in content/web_translations.json. The web exporter includes this translation map. The previous content-v5 canonical comparison failed at symbolism in CI run 46903902830, while WebKit passed. Python tuples become JSON lists, so the comparison now normalizes the canonical result through JSON serialization before comparing. The exact v6 result still needs CI evidence. The deferred native bundle remains unchanged.

The browser smoke tests now switch German and Swedish while offline, check translated readiness status and persistence through reload, and return to the original English daily text. The Node test exercises 1,000 inputs per translated language, with all themes and deterministic outputs checked. No new runtime dependency or public deployment. Source translations were written by ChatGPT (GPT-6.2); they have not received independent native-speaker review.

## Verified content v6 release — 2026-12-02

[Run 46920031587](https://github.com/babunidev/BabuniVibez/actions/runs/46920031587), revision f2a3912d4698752fe7cd9786ef14955ecc21ed26, completed successfully in both Chromium and Linux WebKit jobs. Canonical export matches all 477 English records; 1,000 English inputs produced 602 distinct texts; German and Swedish each exercised 80 IDs across 40 themes. Both browser tests included offline language switching and persistence. HTTP and actual release staging checks passed. Artifact 15625107922 expires 2026-12-16 15:53:43 UTC. The latest handoff is [developer brief](DEVELOPER_BRIEF.md). No physical-device or live-host verification.

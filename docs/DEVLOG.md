# Development journal

## 2026-12-01 — First generated messages (M2)

With the contracts in place, the next step was to see whether a birthday and a daily date could produce a coherent message entirely offline. ChatGPT (GPT-6.2) implemented the reference Python CLI, original draft texts, temporary SQLite compilation, calendar calculations and deterministic weighted selection. The Chinese New Year subset uses attributed CC BY 4.0 candidate data. The first demo generated an actual message from synthetic inputs. No content was approved or shipped.

Verification: Python 3.13.5 / SQLite 3.46.1, `python3 tools/test_prototype.py` (five tests passed; 1,000 simulated outputs, 60 distinct texts, 12 themes). Small corpus has substantial repetition; cultural mappings, source checks, full content targets, production compiler and mobile device work remain outstanding. See [message prototype](MESSAGE_PROTOTYPE.md). M1 and M2 remain open; no application release.

## 2026-12-01 — Technical contracts (M1)

With the repository structure in place, the next step was to make the data boundaries concrete. ChatGPT (GPT-6.2) reviewed Flutter, Android, Apple and Hong Kong Observatory documentation, drafted provisional date and locale conventions, created an executable SQLite schema and a reference SHA-256 seed contract, and ran synthetic tests. The schema separates source rights, review state, translation provenance, thematic mappings and composition rules.

Verification: Python 3.13.5 / SQLite 3.46.1, four passing tests (`python3 knowledge/schema/test_contract.py`, equivalent local staging files). No Flutter/Dart, Android device tooling or Xcode available; no native build or device test. The tests verify schema constraints and seed inputs, not editorial truth or the full composer. M1 remains open for platform spike and review. Details: [technical contracts](TECHNICAL_CONTRACTS.md), [platform feasibility](PLATFORM_FEASIBILITY.md). No release, no cultural source imports, no personal data. Provisional calendar range, locale and scheduling parameters are not final human decisions.

## 2026-12-01 — Establishing BabuniVibez

The starting point for this project was my wish for a single positive message every morning. Rather than building a horoscope app with dozens of controls, the idea is to bring different cultural, spiritual and philosophical traditions together behind a simple interface. The application should be completely self-contained, and personal details should never reach me as the developer.

ChatGPT (GPT-6.2) helped turn that direction into an initial architecture, content production approach and milestone plan, and prepared the repository documentation using the existing Morkahja contributor and documentation conventions. The existing MIT license was retained. Birthday-only personalization, a private installation seed, Flutter, SQLite and deterministic text composition are proposals rather than final technical decisions.

Scope: documentation and directory entry points only; no runtime implementation or content import. Evidence: GitHub repository inspection (initial root contained LICENSE), Morkahja AGENTS.md, DOCUMENTATION.md and AI_COLLABORATION.md, and the foundation commit containing this entry. No builds, runtime tests, source clearance or device tests performed. No deployment or release. Platform notification limitations, rights review and local storage details remain open.

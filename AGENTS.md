# BabuniVibez — contributor and AI rules

**Human creative:** Babuni

Read [docs/DOCUMENTATION.md](docs/DOCUMENTATION.md), [docs/DECISIONS.md](docs/DECISIONS.md), [docs/ROADMAP.md](docs/ROADMAP.md) and the relevant specifications before work. Inspect actual files and current branch history. The repository is authoritative; distinguish human decisions from AI proposals.

## Non-negotiable product boundaries

- The released app is self-contained and offline. No runtime network calls, remote APIs, backend, accounts, telemetry, analytics, ads, remote crash reporting, or developer-held user data.
- Keep the interface deliberately minimal: one daily positive message, minimal onboarding and notification settings. No engagement mechanics.
- No mandatory name, gender, location or birth time unless explicitly approved; birthday-only onboarding is the current proposal.
- Treat astrology, numerology and calendar traditions as symbolic inputs, never empirical personality assessments or predictions. Do not prescribe health, financial or religious decisions.
- Never ship unverified quotations, unknown redistribution rights, fabricated attribution or culturally restricted material. Keep sources and translations traceable.
- Use only synthetic personal profiles in fixtures; do not commit real birthdays, private conversations, credentials or user information.

## Work and documentation

Follow the shared first-person author voice and evidence rules. Keep the root documentation limited to README, AGENTS, CHANGELOG and license files; all other documentation lives in docs/. Update relevant architecture, roadmap and decision records with meaningful changes; append dated entries to docs/DEVLOG.md and factual entries to CHANGELOG.md in the same commit when practical. Name the AI tool and verified model; distinguish planned, approved, built, tested and released. Never claim tests that were not run.

Preserve prior history and third-party credits. Do not overwrite concurrent changes, force-push, reset or clean a working tree. Verify the current head before committing. Keep docs/AI_COLLABORATION.md as the shared cross-project record; only add a tool/model row where necessary, not dated entries.

Content and platform implementations must satisfy the applicable acceptance gates in [docs/ROADMAP.md](docs/ROADMAP.md). Do not introduce new dependencies, permissions or network capabilities without reviewing their impact. Proposals in the decision log are not automatic approvals.

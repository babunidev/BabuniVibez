# BabuniVibez — contributor and AI rules

**Human creative:** Babuni

Read [docs/DOCUMENTATION.md](docs/DOCUMENTATION.md), [docs/DECISIONS.md](docs/DECISIONS.md), [docs/ROADMAP.md](docs/ROADMAP.md) and the relevant specifications before work. Inspect actual files and current branch history. The repository is authoritative; distinguish human decisions from AI proposals.

## Non-negotiable product boundaries

- First release is an installable Progressive Web App (PWA), distributed through babuni.dev. Native Android/iOS development and store publication are deferred until the project has funding. See D007 and docs/PWA_PLAN.md.
- HTTPS is permitted for PWA installation, static application updates and the opt-in daily reminder (D015). Daily computation must work offline after caching. No personal data uploads, accounts, telemetry, analytics, ads or remote crash reporting. The only backend is the opt-in reminder service: it may store a push subscription (endpoint and its public keys), the chosen time, the time zone and the last-sent date — never birthday, seed, profile or message text. Reminders are content-free; the text is calculated on the device. Static hosting may see ordinary HTTP metadata; minimize logs and disclose residual limits.
- Keep the interface deliberately minimal: one daily positive message, minimal onboarding, local profile settings and the opt-in daily reminder (installed app only, D015). No engagement mechanics.
- No mandatory name, gender, location or birth time unless explicitly approved; birthday-only onboarding is the current proposal.
- Treat astrology, numerology and calendar traditions as symbolic inputs, never empirical personality assessments or predictions. Do not prescribe health, financial or religious decisions.
- Use available, reusable source material directly. Do not require manual editorial approval, reviewer records, review hashes or permission from Babuni for individual entries. Keep source, edition, attribution and applicable rights information; do not fabricate quotations or copy material without a lawful basis. The creative direction is positive daily wisdom, not a restriction to particular cultures or beliefs.
- Use only synthetic personal profiles in fixtures; do not commit real birthdays, private conversations, credentials or user information.

## Work and documentation

Follow the shared first-person author voice and evidence rules. Keep the root documentation limited to README, AGENTS, CHANGELOG and license files; all other documentation lives in docs/. Update relevant architecture, roadmap and decision records with meaningful changes; append dated entries to docs/DEVLOG.md and factual entries to CHANGELOG.md in the same commit when practical. Name the AI tool and verified model; distinguish planned, approved, built, tested and released. Never claim tests that were not run.

Preserve prior history and third-party credits. Do not overwrite concurrent changes, force-push, reset or clean a working tree. Verify the current head before committing. Keep docs/AI_COLLABORATION.md as the shared cross-project record; only add a tool/model row where necessary, not dated entries.

Follow the simplified current workflow in [docs/ROADMAP.md](docs/ROADMAP.md). Technical checks are development tools, not editorial permission gates. Historical review-gated prototypes are superseded by tools/library.py. Do not introduce new dependencies, permissions or network capabilities without reviewing their impact. Proposals in the decision log are not automatic approvals.

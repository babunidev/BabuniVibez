# Personalization and composition algorithm

> **Current direction (D006):** Per-entry manual approval and review-hash requirements are superseded. Use available, lawfully reusable material directly with source attribution. The active build is [DIRECT_LIBRARY.md](DIRECT_LIBRARY.md); older workflow details below are historical.

Status: design proposal.

## Inputs and outputs

Input: valid Gregorian birth date, local civil date, locally generated random seed, locale, explicit rule/content versions. Notification time is scheduling only. Output: one message with stable ID, text, provenance and internal theme metadata. No runtime AI, external lookup, name or gender.

## Symbolic calculation

Each rule is independent: tradition ID, source ID, convention, version, supported date range, inputs, output symbols and ambiguity policy. Start with fixed Western solar date bands (label as approximate), Chinese zodiac with correct declared calendar boundaries, weekday, birth-date numerology, and documented birth-month symbols. Add further calendar systems after research and boundary fixtures. Do not fabricate exact astrology from missing birth time/location; use reduced confidence or omit unresolved signals. For calendar conversions, explicitly document regional and sunset/observation limitations. Daily influences use the current local civil date and separately documented astronomical approximations.

Map symbols into an editorially controlled set of universal themes. Normalize per-system weights so adding a large number of traditions cannot overwhelm all others. No numerical personality score is shown to users.

## Deterministic selection

Proposed daily seed: a stable, versioned hash of canonical date, installation seed and rules/content versions (not language if semantic alignment is possible). Do not use language runtime hash codes or unstable database ordering. Fixed test vectors define reproducibility. Use a documented seeded PRNG and stable candidate order.

Provisional score: 0.40 birth relevance + 0.30 daily relevance + 0.20 universal suitability + 0.10 seeded variation. All components normalized; renormalize for missing signals. Hard filters (rights, review, locale, sensitivity, compatibility) precede ranking. Weighted sampling from suitable candidates allows variation without repeatedly selecting the top theme.

## Message construction

Proposed mix: 60% original modular compositions, 25% verified quote plus separately marked original reflection, 15% complete curated affirmations. All percentages are tunable after simulation, not approved commitments. Prefer reviewed full sentences with role (observation/reflection/encouragement), theme, tone, tense, person, metaphor family, incompatibilities and locale metadata. No arbitrary mixing of partial translations.

1. Select one or two coherent themes.
2. Select eligible message type and a compatible template.
3. Select fragments or complete text in stable order using seeded weights.
4. Reject contradictions, duplicate concepts, excessive length, unsafe themes or ungrammatical pairings.
5. On bounded retry exhaustion use a reviewed complete fallback message.
6. Keep the chosen message stable for the local day; proposed current-day cache is local only and removable.

## Diversity and tests

Use deterministic look-back or bounded local content IDs, avoiding a long personal diary. Test identical input reproducibility, different seeds, same birthday, leap days, calendar boundaries, local time changes, missing locale, missing rules, database upgrade and fallback. Measure duplicates, source balance, theme distributions, fragment collisions and grammatical coherence. Human review of stratified output samples is required; combinatorial counts alone are not quality evidence.

Do not claim universal uniqueness or any scientifically validated personality inference.

## Reference contract v1

The proposed exact ASCII serialization and SHA-256 digest are specified and tested in [technical contracts](TECHNICAL_CONTRACTS.md). Weighted sampling and the full composer are still unimplemented.

## M2 draft implementation

The reference demo implements digest v1, SHA-256 counter-based weighted rejection sampling, symbolic birth/day signals, a 2/4/3 integer theme weighting experiment, and same-theme sentence composition (60/40 composition/complete). This differs from the earlier proposed full weighting formula and omits quotes; see [message prototype](MESSAGE_PROTOTYPE.md) for limitations and verification. Production scoring and compatibility remain open.

## Expanded reference demo (M2)

The 12 initial editorial symbolic themes are supplemented by 28 related themes. The original positional mapping stays unchanged; related themes are added as an editorial association rather than a new cultural claim. The draft selector retains integer weights 2/4/3 and 60/40 composition/complete selection; the expanded demo uses rules/content versions 2/2 in the SHA-256 seed. Each theme has one observation, two reflections and one encouragement, plus three complete messages. Ten draft template definitions include one short observation/encouragement variant (120 characters, complete-message fallback); the other templates have a 300-character limit. Existing entry IDs remain stable. Advanced semantic compatibility, historical source verification, repetition avoidance and the production runtime remain pending.

## Current daily selection

The direct engine uses content/rules versions 3/3, civil month/day western bands and Chinese New Year boundaries. Proposed selection probabilities: 25% historical excerpt plus original reflection, 60% composed original text, 15% complete text or adaptation. Source attribution remains distinct. No approval records are consulted.

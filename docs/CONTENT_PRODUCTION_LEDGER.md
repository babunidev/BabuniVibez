# Content production ledger

> **Current direction (D006):** Per-entry manual approval and review-hash requirements are superseded. Use available, lawfully reusable material directly with source attribution. The active build is [DIRECT_LIBRARY.md](DIRECT_LIBRARY.md); older workflow details below are historical.

Initialized 2026-12-01. No source has been cleared for production. A candidate Chinese calendar boundary subset is present in the draft prototype. This is a work register, not a claim of completed research.

| ID | Work package | State | Acceptance |
| --- | --- | --- | --- |
| K01 | Themes and editorial vocabulary | Drafted (12/40 prototype themes) | Definitions and stable IDs reviewed |
| K02 | Western birth-date symbolism | Drafted (approximate rules; review pending) | Convention, evidence and boundary cases |
| K03 | Chinese zodiac and elements | Drafted (56 boundaries; review pending) | Calendar convention and date fixtures |
| K04 | Weekday, numerology and month symbols | Drafted (experimental mappings) | Documented variant rules |
| K05 | Daily calendars and observances | Planned | Range, regional limits and evidence |
| K06 | Cross-cultural expansion | Planned | Per-tradition research and approval |
| W01 | Source and rights inventory | Planned | Verified source/edition/redistribution record |
| W02 | Quotations and proverbs | Planned | Attribution and editorial review |
| W03 | Original affirmations and fragments | Drafted (24 messages, 36 fragments) | Compatibility and review |
| W04 | Templates and fallback library | Drafted (3 templates) | Valid composition and safe defaults |
| W05 | German and Swedish localization | Proposed | Native-quality review and rights |
| W06 | Content build and simulation | Drafted (isolated fixture; 1,000 outputs) | Reproducible artifact and quality report |

States: planned, researching, drafted, blocked, reviewed, approved, compiled, released. Only mark an entry approved with recorded evidence; never infer approval from a discussion. Maintain per-source or per-batch IDs, reviewers, rights, counts and commit evidence as production starts. No personal user data.

### 2026-12-01 — W06 update

State: in progress. Reviewed-text compiler and nine synthetic tests implemented; five existing demo tests rerun. No approved cultural or editorial corpus exists; no production content database generated. Rule approval metadata, template compatibility validation, rights notices and corpus expansion still outstanding. See [compiler](CONTENT_COMPILER.md).

### 2026-12-01 — K01 / W03 / W04 draft expansion

K01: 40 draft definitions (12 previous + 28 new). W03: 120 complete original draft messages and 160 draft fragments (96 and 124 new). W04: ten draft templates (seven added, including one length-constrained variant). Draft targets met, human editorial and independent cultural review pending. No approval or rights clearance asserted. W06: 10,000-output synthetic simulation (759 distinct texts, all themes/templates exercised), five prototype and nine compiler tests passed. Production rule/template compilation still blocked. See [message prototype](MESSAGE_PROTOTYPE.md).

### 2026-12-01 — K02 / K03 / K04 / W06 rule foundation

K02, K03, K04: researching; five candidate references recorded, no source approved and no additional boundary data imported. W06: in progress; seven standalone rule/template contract tests passed. Compiler integration and independent review remain pending. See [rule review](RULE_REVIEW.md).

### 2026-12-01 — Direct library

Incorporated in the new builder: existing 280 original text records, nine historical excerpts from nine sources, eighteen original reflections and 201 Chinese New Year dates. No manual approval stage. Continue expanding actual material.

### 2026-12-01 — Expansion batch 2

13 additional historical-work references, 26 original inspired reflections, no additional verbatim quotes. Total expected 333 text records. References are bibliographic pointers, not independently verified editions. Direct builder includes the new collection without manual approvals.

### 2026-12-02 — W5 batch 3 (content v5)

Added `content/world_wisdom_w5.json`: eight historical quote entries from Bacon, Emerson, Thoreau, Tagore, Montaigne, Aristotle, Laozi and Okakura, sixteen original associated reflections and eighty original fragments (one observation and one encouragement per theme). Named source editions and locators in the collection; retrieved historical wording checked. Total web records: 437 = 120 full original + 240 fragments + 60 adaptations + 17 quotes. Source records: 32 (30 historical work/edition records plus original writing and calendar provenance). Not 30 distinct traditions. Rules version 3 unchanged. No individual review state; canonical exporter comparison configured in CI. Native asset deferred at v4. German/Swedish localization not yet added.

### 2026-12-02 — W5 multilingual batch (content v6)

Forty new original messages, one per theme, and German/Swedish translations of these plus forty previous originals. English totals 477 records: 160 full originals, 240 fragments, 60 adaptations, 17 quotes. Translation map has 80 entries per language; not 160 new source records. Same 32 sources, 40 themes, rules v3. Localized complete-message selection and interface added. No quote or fragment translations yet. Static IDs and counts checked; CI pending. See [localization](LOCALIZATION.md).

### 2026-12-02 — Complete three-language coverage

Existing 477 English IDs preserved. Added 397 German and 397 Swedish translations to the previous 80 per language; coverage now 477/477 in each, 1,431 text versions total. All 160 complete originals, 240 fragments, 60 adaptations and 17 excerpts are translated. ChatGPT (GPT-6.2) translated quotes from the recorded English editions and the app labels this provenance. Independent linguistic review not performed. All modes enabled in the web selector; CI and deployment pending. No new historical source or English text records.

### 2026-12-02 — Content v7: everyday imagery and historical voices

The existing 477-record library was expanded by 178 records: one new complete original and three independent fragments (observation, reflection, encouragement) for each of the 40 themes, plus six historical quotations and twelve original accompanying reflections. Four new bibliographic source records: Gibran, *The Prophet* (1923); Tagore, *Stray Birds* (1916) and *Sadhana: The Realisation of Life* (1913); Mill, *On Liberty* (1859 work). One additional excerpt from the existing Okakura edition. Exact historical wording checked against the Project Gutenberg texts and locators recorded; new German and Swedish translations of those English sources are explicitly identified by the existing UI. ChatGPT (GPT-6.2) wrote all new originals and both translations, preserving the previous record IDs and text. New totals: 200 complete originals, 360 fragments, 72 adaptations, 23 quotations, 36 source records, 655 records per language and 1,965 text versions. Static checks confirmed unique IDs and English texts, valid themes and sources, matching quote/reflection pools and 100% translation coverage. Content version 7; rules version 3. New CI and publication are pending; no independent linguistic review. No manual editorial approval requirement.

### 2026-12-02 — Content v8: traditional sayings

Added 116 records: 40 original messages and 40 independent fragments across all forty themes, plus 12 historical sayings/maxims and 24 original accompanying reflections. Nine new bibliographic records document the collections by Appleton, Hulme, Franklin, Kelly, Bohn, Preston, The Atlantic Monthly, Dennys and Wright. English excerpts were checked against indexed Project Gutenberg passages; historical collections record transmission rather than prove the origin of a saying. The Chinese and Yoruba sayings are explicitly attributed to the historical recorder. German and Swedish are new project translations. Traditional sayings use the existing quote kind and quote/reflection mode; no new generation rule. Totals: 240 originals, 400 fragments, 96 adaptations, 35 quotes including 12 new proverbs/maxims; 45 source records, 771 entries per language, 2,313 text versions. Static checks: unique IDs and English texts, valid themes and sources, complete translation maps and quote-reflection pairing. Full edition retrieval was unavailable for some sources; indexed passages were used. Independent linguistic and bibliographic review remains open. Content version 8, rules version 3. CI and deployment pending.

### 2026-12-02 — Content v9: one thousand records per language

Added 229 records: 80 complete originals, 120 fragments (one observation, reflection and encouragement per theme), five historical excerpts and 24 original source-inspired reflections. All 40 themes receive five original additions. New bibliographic records: Inazo Nitobe, Booker T. Washington, Olive Schreiner, Kabir (Tagore translation), Tibetan folk tales collected and translated by W. F. O’Connor, José Rizal, Saadi (Rehatsek translation), Helen Keller and W. E. B. Du Bois. The last four works are inspiration-only; no passages reproduced. Recorded excerpts checked against accessible indexed Project Gutenberg passages; full edition retrieval unavailable for some sources. Original texts and translations by ChatGPT (GPT-6.2). Totals: 320 originals, 520 fragments, 120 adaptations, 40 quotes; 54 source records; 1,000 entries per language (3,000 text versions). Unique IDs, no new duplicate English texts, valid source/theme references, exact translation coverage and quote/reflection pairing checked. Independent linguistic and bibliographic review, runtime CI and publication remain pending. Content/rules 9/3.

### 2026-12-03 — Complete French localization

Translated all 1,000 existing English records into French: 320 complete originals, 520 fragments, 120 adaptations and 40 quotation records. Total: 4,000 text versions across four languages, with 1,000 canonical IDs and 54 sources unchanged. ChatGPT (GPT-6.2) also localized the interface and source descriptors. No new historical source or English content was added. Static checks confirmed full nonempty French ID coverage and preservation of the prior translation maps. Independent linguistic review and runtime verification remain pending.

### 2026-12-03 — Complete Lithuanian localization

Translated all 1,000 existing English records into Lithuanian: 320 complete originals, 520 fragments, 120 adaptations and 40 quotation records. Total: 5,000 text versions across five languages, with 1,000 canonical IDs and 54 sources unchanged. ChatGPT (GPT-6.2) also localized the interface and source descriptors. No new historical source or English content was added. Static checks confirmed full nonempty Lithuanian ID coverage and preservation of the prior translation maps. Independent linguistic review and runtime verification remain pending.

### 2026-12-03 — Complete Spanish localization

Translated all 1,000 existing English records into Spanish: 320 complete originals, 520 fragments, 120 adaptations and 40 quotation records. Total: 6,000 text versions across six languages, with 1,000 canonical IDs and 54 sources unchanged. ChatGPT (GPT-6.2) also localized the interface and source descriptors. No new historical source or English content was added. Static checks confirmed full nonempty Spanish ID coverage and preservation of the prior translation maps. Independent linguistic review and runtime verification remain pending.

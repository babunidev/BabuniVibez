# Changelog

## Unreleased — 2026-12-01

### Changed
- 2027-01-01: at Babuni's request, rewrite passages that describe their own server setup as general descriptions. Dates, decisions, results and attribution are unchanged; the original details are kept in the git-ignored `docs/private/OPERATIONS.md`. Claude Code (Claude Opus 5.6).

### Added
- Repository documentation, contributor rules, shared documentation standard and human–AI collaboration record.
- Initial product concept, proposed architecture, design, algorithm, privacy requirements and content standard.
- Milestone roadmap, decision register, development journal and directory entry points for the proposed app, knowledge, content, tools and tests.

Documentation foundation drafted by ChatGPT (GPT-6.2) following Babuni's creative direction. No application implementation, runtime test, content clearance or release is claimed.

### Technical contract prototype (M1)
- Added executable SQLite schema v1, eligibility view and synthetic contract checks.
- Specified provisional date range, locale conventions, canonical IDs, deterministic digest and remaining validation requirements.
- Added source-backed mobile platform feasibility review and updated milestone status.

ChatGPT (GPT-6.2): four synthetic Python/SQLite tests passed; mobile SDK and device verification pending. No runtime application or content library released.

### Offline message prototype (M2)
- Added draft-only Python CLI, in-memory fixture compiler, deterministic weighted selection and representative calendar rules.
- Added 12 themes, 24 complete draft messages, 36 fragments and three templates.
- Added five automated tests including a 1,000-output simulation, and documented source attribution and limitations.

ChatGPT (GPT-6.2): five tests passed in Python 3.13.5 / SQLite 3.46.1. No content approval, production artifact, mobile build or release.

### Reviewed content compiler (M2)
- Added JSONL-to-SQLite reviewed-text builder with fail-closed eligibility, source/translation filtering, canonical content hash and non-overwriting publication.
- Added nine synthetic compiler tests; five existing prototype tests also passed. Rule and approved-template compilation remains blocked until review/compatibility contracts are implemented.
- No production content approvals, database release or mobile build.

Implemented, documented and tested by ChatGPT (GPT-6.2).

### Expanded message library (M2)
- Added 28 draft themes, 96 complete original messages and 124 sentence fragments; totals 40 themes, 120 complete messages and 160 fragments.
- Added seven draft templates (one length-constrained variant), related-theme mappings, and explicit rules/content version 2/2 for the expanded demo while retaining the v1 digest test and existing text IDs.
- Five prototype tests and nine reviewed-text compiler tests passed; 10,000 synthetic outputs yielded 759 distinct texts, covered all 40 themes and exercised all ten templates. No content promoted to approved status.

Implemented, drafted and tested by ChatGPT (GPT-6.2).

### Rule and template review foundation (M2)
- Recorded five candidate cultural/calendar references, including source scope and redistribution limitations. No new dataset imported.
- Added standalone typed date predicates, exact-row review hash matching and structural template feasibility checks.
- Seven synthetic rule-contract tests passed in Python 3.13.5. Production compiler integration, source approvals and full regression remain pending.

Research, code, tests and documentation by ChatGPT (GPT-6.2).

### Direct use of world wisdom (D006)
- Removed manual content approval from the active workflow; historical compiler retained for reproducibility only.
- Added direct SQLite schema-2 builder and deterministic daily selector, nine historical excerpts, eighteen original source-inspired reflections and 201 Chinese New Year boundaries.
- Recorded provenance and licenses, updated repository instructions and roadmap. Static calendar validation: 201 entries and all 56 old dates match. No new Python runtime or mobile device test claimed.

Research, implementation and documentation by ChatGPT (GPT-6.2).

### World wisdom expansion and mobile export
- Added 13 historical-work references and 26 original inspired reflections; no new verbatim quotations.
- Direct builder loads multiple world_wisdom JSON collections; content version 4, rules version 3.
- Added local JSON export of the complete library and symbolic constants for a future mobile client.
- Static source counts checked; Python export and mobile build not executed in this session.

### Mobile source foundation (M3)
- Added Flutter package, local Dart daily selector and minimal birthday/message/settings UI.
- Bundled 333 text records, 40 themes, 24 sources, 201 calendar dates and 10 templates as JSON.
- Added local profile preference, reminder-time preference, copy and deletion; no native notification delivery yet.
- Static asset checks passed in connector; Flutter SDK unavailable, no Dart analysis, mobile build or runtime verification.

Source and documentation by ChatGPT (GPT-6.2).

### PWA-first project direction — 2026-12-02
- Replaced native-first release roadmap with an installable, offline-capable web app distributed through babuni.dev.
- Deferred native Android/iOS development until funded; preserved existing Flutter prototype and content.
- Documented first-load/update HTTPS exceptions, offline notification limitations and proposed hosting/security architecture. Planning only; no web deployment.

### W1 — Web application core — 2026-12-02
- Added static HTML/CSS/JavaScript core, deterministic daily engine, local birthday/seed storage, reset, source details and copy.
- Included the existing 333 text records and complete symbolic data as a static module; added canonical export tool.
- Added restrictive meta CSP and responsive light/dark layout; no API, runtime fetch, backend or external dependencies.
- Staged JavaScript engine exercised on 1,000 synthetic inputs with a SHA-256 test shim; UI syntax and HTML IDs checked. Browser execution, installation, service worker and public hosting pending.

### W2 — Offline PWA installation layer — 2026-12-02
- Added standalone manifest, local 180/192/512 PNG icons and browser install/help UI.
- Added scoped versioned service worker cache, ten-asset release fingerprint checks, readiness reporting and natural update activation.
- Added cache fingerprint refresh tool. Staged worker simulation passed with mocked browser APIs; real browser/device verification and deployment pending.

### W3 — Static hosting and verification preparation — 2026-12-02
- Added loopback static server, nginx HTTPS configuration example and local HTTP, Node and Chromium smoke-test tools.
- Improved offline status handling when update registration fails; clear stale rendered message/source content on profile reset/edit.
- Refreshed all ten public asset fingerprints. Node native Web Crypto and HTTP checks passed with a synthetic fixture; nginx syntax passed with temporary certificate paths. Chromium navigation blocked by environment policy; no browser verification or deployment claimed.

### W4 — Portfolio landing-page preparation — 2026-12-02
- Prepared project tile and four curated reader modules on babuni.dev branch babunivibez-landing, commit 8936d36.
- Recorded proposed public addresses, deferred live install link, snapshot transfer limitation and publication sequence. Portfolio main and its existing snapshot unchanged; no deployment or Astro build.

### W3/W4 — Reproducible web release
- Added exact-asset ZIP builder with cache fingerprint validation, license and SHA-256 manifest; added isolated packaging tests.
- Added GitHub Actions workflow for full committed library, HTTP, packaging and actual Chromium offline checks; uploads a release artifact only after successful checks. No deployment.
- Added explicit Playwright bundled-browser option. CI outcome not yet verified by this change.

### Verification — first web release build (2026-12-02)
- CI run 46884809772 passed the complete 333-record Node/HTTP checks, three release packaging tests and actual Chromium offline reload/profile smoke test. Release artifact 15605695430 uploaded. No public deployment.

### W4 — Dedicated deployment handoff (2026-12-02)
- Added checked ZIP staging, atomic current-link activation and rollback; three isolated deployment tests passed locally.
- Added HTTP ACME bootstrap template and updated the separate HTTPS site example to use current/ and preserve ACME renewals.
- Added deployment tests to CI and documented VPS handoff. No live infrastructure changes.

### Cross-engine and release transfer checks (2026-12-02)
- Extended the browser smoke test to Playwright WebKit and added a separate CI job.
- Added actual generated-release staging, activation, checksum and source-byte comparison in the Chromium release job. No deployment. New CI results pending.

### W5 — World wisdom expansion, content v5 (2026-12-02)
- Added eight historical excerpts from specified editions, sixteen original accompanying reflections and eighty original observation/encouragement fragments across all forty themes.
- Direct loader accepts fragment roles from the new collection; bundled web content updated to 437 records and 32 sources, with refreshed cache fingerprints. Rules unchanged at v3; deferred Flutter asset remains at v4.
- Added canonical export comparison to web CI. Prior v4 Chromium and WebKit CI and actual release staging passed in run 46897943577. New content v5 runtime checks pending.

### W5 — Multilingual preview, content v6 (2026-12-02)
- Added forty complete original messages and eighty translations per language (German and Swedish), covering all forty themes.
- Added local language selection, translated UI and offline status, deterministic translated complete-message pools; English retains full quote/composition modes.
- Included translation map in canonical web exporter; normalized tuple/list comparison after the v5 symbolism mismatch. Updated cache fingerprints and multilingual Node/Chromium/WebKit checks; new CI results pending.

### Developer handoff — 2026-12-02
- Consolidated outstanding VPS/DNS/TLS setup, live security checks, real-device acceptance, portfolio synchronization and publication into docs/DEVELOPER_BRIEF.md.
- Recorded successful content v6 CI and release artifact. No production changes.

### W3 — Offline worker fixes (2026-12-02)
- Service worker: navigations to the start page or index.html with a query string or fragment (e.g. shared links with `?utm_source=`) now open the cached app offline (#2).
- Service worker: reinstalling a worker whose cache name already exists reuses fingerprint-matching entries and never deletes that cache on failure, so a failed update cannot remove the active version's offline files (#3). A failed install of a new cache still removes its partial cache.
- Added `tools/test_web_worker.mjs` (in-memory CacheStorage lifecycle and navigation checks) to CI, and an offline query-string navigation step to the browser smoke test. Worker VERSION regenerated with `tools/refresh_web_cache.py`.

Claude Code (Claude Opus 5.5): new worker test passed locally and fails against the previous worker; release, HTTP, content, engine and deployment tests passed under Python 3.13 / Node 24.18. The browser smoke test was not run locally (Playwright not installed); CI result pending.

### W4 — First live deployment (2026-12-02)
- Added `deploy/setup_vibez_site.sh`: one-time sudo setup of the dedicated directory, nginx site, certificate and renewal check, with baseline checks of other sites and rollback when `nginx -t` fails.
- Deployed the CI-verified release (commit 769a68c, content v6) to https://vibez.babuni.dev/; live security headers, exact bytes and path restrictions verified. Details in docs/HOSTING.md.

### Full English, German and Swedish library — 2026-12-02
- Translated the remaining 397 records into German and Swedish: all 477 entries now have all three language versions (1,431 text versions).
- Shared the unchanged English daily selection across locales; all three modes now render locally in each language. Localized source details, quotation translation provenance and copy attribution; removed preview notice.
- Preserved English content/rule versions; refreshed offline cache, extended release metadata and automated coverage/identity tests. New CI result pending; no deployment.

### Verification — full multilingual release
- CI run 46933342565 passed canonical export, cross-language deterministic identity, Chromium/WebKit offline checks and release staging. Verified release artifact available; production deployment not confirmed.

### D009 — Minimal daily interface
- Moved date above the star, reduced copy/source actions to accessible icons, and moved settings to a bottom-right toggle.
- Moved branding, language, credits, offline and installation information into the expanded settings state; linked the project credit to the portfolio.
- Kept source dialog close control visible independently of its scrolling content; exposed original-message source records. Added browser regression assertions and recorded creative's installation feedback. New CI/deployment pending.

### Content v7 — multilingual library expansion
- Added 40 complete originals, 120 fragments, six historical quotations and twelve associated original reflections, fully translated into German and Swedish.
- Increased the library from 477 to 655 records per language, added four bibliographic source records and localized their metadata and new locators.
- Advanced content version to 7, preserved rules version 3, previous content IDs, offline design and UI. Refreshed cache fingerprints. Static consistency checks passed; new CI and deployment pending.

### D010 — Update prompt (2026-12-02)
- Full-screen **Update available** overlay with **Update now**, replacing the footer button hidden in the settings area. Translated into German and Swedish.
- The tap activates the waiting service worker (`SKIP_WAITING`); all open windows reload on `controllerchange`. No activation without the tap; no overlay on first install.
- Worker test covers user-initiated activation; browser smoke test asserts no overlay on a first visit. Manual two-version update test in desktop Chrome passed. Claude Code (Claude Opus 5.5).

### Content v8 — traditional sayings and multilingual expansion
- Added 12 sourced proverbs/maxims, 24 original accompanying reflections, 40 complete originals and 40 independent fragments, all in English, German and Swedish.
- Increased the library from 655 to 771 records per language and source records from 36 to 45. Localized new source metadata.
- Retained all previous entries, rules v3 and D010 update behavior; advanced content version to 8 and refreshed offline asset fingerprints. Static checks passed; CI and deployment pending.

### Content v9 — 1,000-entry multilingual milestone
- Added 80 original complete messages, 120 independent fragments, five historical excerpts and 24 original source-inspired reflections.
- Added nine bibliographic sources and localized source descriptors, locators and rights text. Expanded all 40 themes evenly with five original records each.
- Increased the library from 771 to 1,000 records per language (3,000 text versions); 54 source records.
- Preserved existing IDs, English text and German/Swedish translations, rules v3, local profile and update behavior. Advanced content version to 9 and refreshed cache fingerprints.
- Added automated milestone, source-reference and quotation/reflection assertions. Static consistency checks passed; new CI and deployment pending.

### French localization — 2026-12-03
- Added French translations for all 1,000 wisdom records, including 40 historical quotations translated from the recorded English editions, and localized interface, source descriptions, locators, rights text and quotation typography.
- Added Français to local language selection; expanded bundle to four languages (4,000 text versions).
- Preserved English, German and Swedish data, source records, content/rules versions 9/3 and existing deterministic daily IDs. Refreshed offline asset fingerprints.
- Extended canonical export, cross-language selection and Chromium/WebKit offline switching, profile preservation and reload tests. Static coverage checked; new CI and deployment pending.

### Lithuanian localization — 2026-12-03
- Added Lithuanian translations of all 1,000 wisdom records, including 40 historical quotations translated from the recorded English editions, and 259 localized interface and source labels.
- Added Lietuvių to local language selection, Lithuanian date formatting and quotation marks. Expanded the bundle to five languages (5,000 text versions).
- Preserved all existing content IDs, translations, source records, content/rules versions 9/3 and deterministic daily selection. Refreshed offline cache fingerprints.
- Extended canonical export, deterministic selection and Chromium/WebKit offline switching, profile preservation and reload tests. Static coverage checked; new CI and deployment pending.

### Spanish localization — 2026-12-03
- Added Spanish translations of all 1,000 wisdom records, including 40 historical quotations translated from the recorded English editions, and 258 localized interface and source labels.
- Added Español to local language selection, Spanish date formatting and quotation marks. Expanded the bundle to six languages (6,000 text versions).
- Preserved all existing content IDs, translations, source records, content/rules versions 9/3 and deterministic daily selection. Refreshed offline cache fingerprints.
- Extended canonical export, deterministic selection and Chromium/WebKit offline switching, profile preservation and reload tests. Static coverage checked; new CI and deployment pending.

### Language arrows and gentle motion (D014) — 2026-12-03
- Added a language stepper below Copy and Source: previous/next arrows around a globe, cycling through all six languages and saving the choice like the settings menu. Arrow labels are localized in all languages.
- Added soft transitions: the daily view rises in on start, message text crossfades on a language change or a new day, the settings panel and dialogs fade in and out, and the loading note appears only when loading is slow. Reduced-motion settings disable all animation. Touch screens no longer keep a hover ring after a tap.
- Browser test waits for the crossfade and covers the arrows, including wrap-around. Refreshed offline cache fingerprints.

### Daily reminder (D015) — 2026-12-03
- Added an opt-in daily reminder for the installed app: after the birthday, onboarding asks once (Yes → choose a time, No → skip); settings can switch it on or off and change the time. In a browser tab the settings ask to install the app first. All new interface text is localized in six languages.
- The notification shows the day's whole message (quote with author and reflection) as far as the phone displays it and opens the app when tapped. The next 60 days' texts are calculated on the device and stored in local IndexedDB; the service worker shows today's text or a short fallback line.
- Added `server/push_service.py`: a loopback-only reminder service (Python standard library and python3-cryptography) storing only push endpoint and keys, time, time zone and last-sent date, sending encrypted content-free wake-ups (RFC 8291 aes128gcm, RFC 8292 VAPID) at the chosen local time, deleting gone subscriptions, without request logs. Added its systemd unit, `deploy/setup_vibez_push.sh` and the nginx `/api/push/` route with rate limiting; page CSP now allows `connect-src 'self'`.
- Updated AGENTS.md boundaries, privacy, security, web core, PWA plan and installation documentation.
- Tests: RFC 8291 test vector, VAPID signature, input validation, DST-aware schedule, cleanup and HTTP checks (`tools/test_push_service.py`, now in CI); worker push/notification-click tests; Chromium flow with simulated push service for onboarding, settings, time change, language change, turning off and erase. Real-device delivery not yet verified.

### Share and how it works (D016) — 2026-12-03
- Replaced the copy button with a share button: shares the message, its attribution and a link to https://vibez.babuni.dev/ through the system share sheet, with a locally drawn 1080×1350 PNG card in the app's look where images are accepted; copies message and link where sharing is unavailable.
- Added a question-mark button next to the app name in the settings that explains how the daily message is chosen. All new text is localized in six languages.
- Browser test covers the share data (text ending in the app link, PNG card) and the explanation dialog.

### Changed — reminder shows quote and author only (2026-12-03)
- For quotations, the daily notification now shows only the quoted words and their author; the accompanying reflection stays in the app. Other messages are unchanged. Devices refresh their stored notification texts the next time the app opens.

### Changed — About & sources begins with the app (2026-12-03)
- The About & sources dialog now opens with a short description of BabuniVibez and the "How it works" explanation, followed by a "Sources" heading and the full source list. New text is localized in six languages. Browser test checks the order and that every source is still listed.

### Changed — only real quotations (D017) — 2027-01-01
- Removed all 960 generated records (reflections, complete messages, fragments), the composition templates, the compose/complete modes and `content/web_translations.json`. No text in the library is written by BabuniVibez or generated by AI.
- Added `content/quotes/` with 103 quotations: 36 earlier quotations rechecked against their editions and 67 aphorisms from Tagore's *Stray Birds* (1916). Each language has sourced wording or a marked AI translation (Claude Opus 5.5) that names the wording it was made from; Montaigne appears in French in the 1595 wording.
- Added `tools/quotes.py` (`check`, `verify`): `verify` found all 104 sourced wordings word for word in the 32 downloaded edition texts.
- The daily choice weighs themes as before and then picks one quotation of the drawn theme; content version 10, rules version 4, schema 3, so today's message changes once for everyone. The screen shows the quotation, "— Author" and, where needed, a small "AI translation" note; the source dialog, share text, card and notification follow. Help and About texts rewritten in six languages; unused interface strings removed.
- Removed the draft-text prototypes (`prototype.compile_fixture`, `build_database.py`, `export_mobile.py`, their tests) and the deferred native prototype's generated asset.
- Tests rewritten for the new library: content bundle, engine determinism across six languages, agreement with the Python reference, worker, HTTP, release and Chromium browser flows passed locally; WebKit runs in CI.

### Added — proverbs from Bohn's Polyglot (2027-01-01)
- Added 64 French, German and Spanish proverbs from Henry G. Bohn's *A Polyglot of Foreign Proverbs* (1857), each with the original and Bohn's English wording from the edition; the other languages are marked AI translations (Claude Opus 5.5) from the original. The library now holds 167 quotations in 39 themes; `verify` found all 232 sourced wordings.
- Fixed the release packager for the new data module (it still expected the removed text records) and its test; `release.json` now reports quotations, AI translations and themes.

### Changed — Aristotle back, as a whole sentence (2027-01-01)
- Restored Aristotle's sentence on habits from the *Nicomachean Ethics* (Book II, chapter 1, D. P. Chase translation, 1847), now quoted as the whole sentence instead of the earlier cut piece; the other five languages are marked AI translations (Claude Opus 5.5) from the English. `verify` found all 233 sourced wordings; 168 quotations. Content version 11, so today's message changes once.
- Content standard: quote whole sentences and give no explanation; difficult or old wording is no reason to leave a passage out.

### Added — Dhammapada, Marcus Aurelius, Laozi (2027-01-01)
- Added 71 quotations: 31 verses of the *Dhammapada* (F. Max Müller, 1881), 28 passages of Marcus Aurelius's *Meditations* (George Long, 1862; book and section recorded) and 12 passages of the *Tao Te Ching* (James Legge, 1891). Each is a whole verse or whole sentences, with the translator's brackets kept; the other five languages are marked AI translations (Claude Opus 5.5) from the English.
- Completed five earlier quotations that had been cut mid-sentence: Emerson ("Trust thyself: every heart vibrates to that iron string.", now checked against the plain 1841 text, Gutenberg 2944), Gibran on marriage, Kabir's river (Poem XIV), Booker T. Washington and Laozi chapter 64.
- 239 quotations in 39 themes; `verify` found all 304 sourced wordings word for word. Content version 12, so today's message changes once.

### Added — Epictetus and Confucius (2027-01-01)
- Added 59 quotations: 28 sayings and fragments from *The Golden Sayings of Epictetus* (Hastings Crossley, 1909; new source) and 31 sayings of the Master from *The Sayings of Confucius* (Leonard A. Lyall, 1909), each whole, with the book's numbering as locator; the other five languages are marked AI translations (Claude Opus 5.5) from the English.
- The opening saying of the *Analects* now has all three of its sentences instead of the first only.
- 298 quotations in 39 themes; `verify` found all 363 sourced wordings word for word. Content version 13.

### Added — La Rochefoucauld and more Tagore (2027-01-01)
- Added 33 maxims of La Rochefoucauld: the French from the 1678 text (Gutenberg 14913) and the English from J. W. Willis Bund and J. Hain Friswell's 1871 translation (Gutenberg 9105), both checked word for word; German, Swedish, Lithuanian and Spanish are marked AI translations (Claude Opus 5.5) from the French. I chose maxims that make one think rather than the purely cynical ones.
- Added 41 more aphorisms from Tagore's *Stray Birds* (1916).
- 372 quotations in 39 themes; `verify` found all 470 sourced wordings. Content version 14.

### Added — country of origin and coverage (D018, 2027-01-01)
- Every quotation now records its `origin` (ISO country codes from the new `content/countries.json`, 195 countries); `tools/quotes.py check` requires it and `tools/quotes.py coverage` lists covered and missing countries. 16 of 195 countries are covered so far. The app and its data bundle are unchanged.

### Added — quotations from Asia and the Pacific (D018, 2027-01-01)
- 34 quotations from 28 countries of Asia and the Pacific, each from a public-domain edition checked word for word: among them Rumi (Redhouse), Omar Khayyam (FitzGerald, first edition), Rustaveli (Wardrop), Abu'l-Ala al-Ma'arri (Rihani), Zeno of Citium, Rudaki, Babur, Rizal (the Spanish of 1891 and Derbyshire's English), Adam Lindsay Gordon, and proverbs recorded in Afghanistan, Pakistan, Palestine, Bengal, Sri Lanka, Korea, Burma, Siam, Malaya, Java, New Zealand, Fiji, Samoa and Yap. The other languages are marked AI translations (Claude Opus 5.5).
- The Dhammapada's origin now also lists Nepal, where the Buddha was born.
- 44 of 195 countries are covered. Content version 15.

### Fixed — verse lines (2027-01-01)
- Quotations in verse keep their line breaks on screen; in the reminder notification the lines are joined with " / ".

### Added — quotations from Africa (D018, 2027-01-01)
- 43 quotations from 32 African countries, each from a public-domain edition checked word for word: Ptah-hotep (Gunn), Augustine (Pusey), Terence (Colman), Aristippus of Cyrene (Yonge), the Kebra Nagast (Budge), Edward Wilmot Blyden, Mungo Park's record of the song of the women near Ségou, and proverbs collected by Burton, Burckhardt, Westermarck, Parsons, Ellis, Gaden (in his French), Rattray, Taylor, Roscoe, Swayne, Chatelain, Casalis, Junod, Werner, Brown, Hall, Sibree, Hearn and Weeks. The other languages are marked AI translations (Claude Opus 5.5).
- 76 of 195 countries are covered. Content version 16.

### Changed — source checks (2027-01-01)
- `tools/quotes.py verify` retries a download when an archive answers with a server error, and also accepts a wording when the scan splits one of its words across a line break with a hyphen.

### Added — quotations from Europe (D018, 2027-01-01)
- 41 quotations from 35 European countries, each checked word for word in a public-domain edition: the Hávamál (Thorpe), Amiel (French and Mrs Humphry Ward's English), Maeterlinck (French and Sutro's English), Marie von Ebner-Eschenbach (German), Simonas Daukantas (Lithuanian), Taras Shevchenko (Hunter), Bjørnstjerne Bjørnson (Palmer), Carmen Sylva (French), the Triads of Ireland (Kuno Meyer), Prešeren's Zdravljica (Slovene), Bahuševič (Belarusian), and proverbs collected by Bohn, Kelly (with the Swedish original), Eliot, Kirby, Christy, Jackson, Dozon, Slaveykov, Hrubý, Záturecký and Karadžić. Other languages are marked AI translations (Claude Opus 5.5).
- A quotation may now carry its verified original in a language the app does not show (`original_text`); its six versions are then marked AI translations of that original, and the source dialog shows the original wording.
- 105 of 195 countries are covered. Content version 17.

### Changed — cleaner daily view (2027-01-02)
- The "AI translation" note no longer appears under the quotation; as Babuni asked, it is shown only in the source dialog (with the model and the wording it was translated from). Shared text and the share card still carry it.
- The share, source and language buttons of the daily view are slightly larger (50 px instead of 44 px).

### Added — 1,000 quotations (D017, 2027-01-02)
- 309 quotations, each checked word for word: European classics in their own languages, many with a pre-1931 English translation also sourced (Goethe, Nietzsche, Chamfort, Gracián, La Bruyère, Pascal, Cervantes, Antonio Machado, Joubert, Vauvenargues, Tegnér, Ebner-Eschenbach, Maironis, Victor Hugo, Concepción Arenal, Bécquer, Samuel Johnson; Swedish and Lithuanian proverbs); English-language and classical writers (Emerson, Thoreau, Whitman, Dickinson, Twain, Shakespeare, the Brontës, Ruskin, Stevenson, Wilde, Chesterton, Douglass, Heraclitus, Aesop, Sappho, Seneca, Cicero, Zhuangzi, Mencius, the Upanishads, the Panchatantra, Saadi, Hafiz); 85 traditional proverbs in 25 languages from Wikiquote (Japanese, Persian, Yiddish, Welsh, Greek, Turkish, Vietnamese, Basque, Tamil, Swahili, Georgian, Hawaiian and others); and more for the 23 countries that had only one (Maeterlinck and Amiel in French, Lawson, Paterson, Rizal in Spanish, Uzbek, Sudanese and Ndebele proverbs). All other app languages are marked AI translations (Claude Opus 5.5). 1,009 quotations in all; every country except Burundi has two or more.

### Added — every country (D018, 2027-01-01)
- 81 quotations, each checked word for word: the last four countries, Bhutan (Dzongkha sayings), Brunei (Pengiran Muhammad Salleh’s Syair Rakis), Timor-Leste (Tetum proverbs) and Nauru (Proverbs 16:32 in Delaporte’s 1918 Nauruan Bible), so all 195 countries now have quotations; and 74 more quotations for countries that had only one (among them the Gilgamesh epic, Rudaki, al-Maʿarri, the Quran in Pickthall’s English, Augustine, Callimachus, Hávamál, Bahuševič, Alecu Russo, Montalvo, Rodó, González Prada, Hamilton, and traditional sayings from Arabic, Korean and Kyrgyz Wikiquote). 700 quotations in all.
- `tools/quotes.py verify` ignores the ":" that indents verse lines in Wikisource wikitext.

### Added — Africa and the last gaps (D019, 2027-01-01)
- 58 quotations, each checked word for word, for 34 more countries: African proverbs from Irle (Herero), van der Burgt (Rundi), Classe (Rwanda), Grébert (Fang), Nekes (Ewondo), Reinisch (Saho), Schlenker (Temne), Arnaud (Zenaga), Gaden (Bagirmi), Schuchardt (Forro), Melland (Kaonde) and the Latuka chief Commoro (Baker); traditional sayings in their own languages (Baoulé, Mooré, Guinea-Bissau Kriol, Gbaya, Bubi, siSwati, Seychellois Creole, Shimaore, Sudanese, Kuwaiti, Bahraini and Omani Arabic, Maltese, Dhivehi, Tok Pisin, Bislama, Antiguan, Belizean, Grenadian, Vincentian and Guyanese Creole, Dominican and Saint Lucian Kwéyòl); Alberto Masferrer. All app languages of the traditional sayings are marked AI translations (Claude Opus 5.5). 191 of 195 countries.
- `tools/quotes.py verify` reads PDF editions (with `pdftotext`, in layout and raw order) and Latin-1 web pages.

### Changed — looser source rules (D019, 2027-01-01)
- Babuni loosened the source rules for full world coverage: traditional sayings may come from any edition in their original language, obvious scan errors may be corrected openly (`corrections`), people born before 1860 or published before 1880 count as having died before 1956, and weaker finds are acceptable where a country has nothing better.
- Restored with corrections: Imam Ahmad bin Said (Oman), Saint Marinus (San Marino), a Vietnamese song (Dumoutier); 157 of 195 countries.

### Added — quotations for 29 more countries (D018, 2027-01-01)
- 33 quotations, each checked word for word, for countries the library did not yet cover: Palgrave's record of the pearl merchants of Qatar, Ibn Majid in Ferrand's French, Nimr ibn ʻAdwan, Tawus of Yemen (Ibn Khallikan), Kazakh, Kyrgyz and Turkmen verse in Radloff's and Vámbéry's German, Genghis Khan in d'Ohsson's French, Vietnamese, Cambodian and Lao sayings in the French of the École française d'Extrême-Orient; Herzegovinian and Luxembourgish proverbs, Cantemir on Moldavia, Peter Kaiser on Liechtenstein, the Andorrans (Eyre), Albert I of Monaco, Leo XIII; a Sranan proverb, Adela Zamudio, the Popol Vuh (Brasseur), M. J. Chapman of Barbados, Alexander Hamilton of Nevis; Finau of Tonga (Mariner), Marshallese, Lau and Funafuti sayings, Kiribati (Stevenson) and Abba Thulle of Palau (Keate). Other languages are marked AI translations (Claude Opus 5.5).
- `tools/quotes.py verify` now ignores quote marks and reads old print forms (long s, the small e above a vowel as an umlaut).

### Added — quotations from the Americas (D018, 2027-01-01)
- 35 quotations from 21 countries of the Americas, each checked word for word: in their own Spanish José Hernández, José Martí, Rubén Darío, José Enrique Rodó, Simón Bolívar, Andrés Bello, Amado Nervo, Rafael Barrett, Ricardo Miró, Manuel González Prada, Juan Ramón Molina, José Asunción Silva, Juan León Mera, Lisímaco Chavarría and Dominican proverbs (Andrade); L. M. Montgomery; Machado de Assis (Goldberg); Haitian and Trinidad Creole proverbs (Hearn), Jamaican (Anderson and Cundall) and Bahamian (Parsons) proverbs. Other languages are marked AI translations (Claude Opus 5.5).
- `tools/quotes.py verify` ignores Wikisource markup such as line-break tags.
- 126 of 195 countries are covered. Content version 18.

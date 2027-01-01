# Decision record

## Confirmed creative direction — 2026-12-01

| ID | Decision | Rationale |
| --- | --- | --- |
| D001 | Project identity BabuniVibez | User selected the project name and supplied its repository |
| D002 | Offline, self-contained runtime; no developer collection of user data | Explicit product requirement |
| D003 | One personalized positive daily message, configurable delivery time, minimal interface | Explicit product requirement |
| D004 | Broad cultural, philosophical, religious and symbolic knowledge library | Explicit product requirement |
| D005 | Establish repository documentation following other Babuni projects | Explicit instruction; existing MIT license preserved |

## Proposals requiring review

| ID | Proposal | Status / open issue |
| --- | --- | --- |
| P001 | Birth date only; no name or gender | Proposed; name-based traditions excluded unless later approved |
| P002 | Private local profile and random seed | Proposed interpretation of no developer data storage; collisions possible |
| P003 | Flutter/Dart + SQLite + Python build tools | Proposed; validate platform/dependency feasibility |
| P004 | Deterministic modular composer, theme scoring and curated fallback | Proposed; weights and quality thresholds tunable |
| P005 | Android-first prototype, iOS feasibility spike early | Proposed order, not an exclusion of iOS |
| P006 | English prototype; German and Swedish launch candidates | Proposed |
| P007 | iOS bounded notification queue plus generic fallback | Proposed; assess user experience and offline constraints |
| P008 | No networked ads, purchases or subscription dependencies | No networked runtime already required; commercial model not decided |
| P009 | Content targets and source review stages | Proposed; legal/cultural review required |
| P010 | Supported dates, locale policy, visual identity and distribution | Open |
| P011 | Explicit local copy/share and current-day cache | Proposed; verify privacy impact |

Proposals originate in the concept discussion and ChatGPT (GPT-6.2) planning. Recording them does not constitute explicit approval. Keep accepted, rejected and superseded decisions with dates and reasons.

## M1 development baseline — 2026-12-01

The continuation of M1 authorizes technical exploration, not final approval of all proposals. P001–P007 remain pending product/device review. For the reversible prototype, use birth-date-only input, a synthetic 128-bit seed, Gregorian 1901–2100 test range, en locale, Lunar New Year convention, reduced 1–9 date numerology, schema v1 and SHA-256 digest v1. A 30-message iOS queue is an experimental parameter. These are ChatGPT (GPT-6.2) implementation proposals; see [contracts](TECHNICAL_CONTRACTS.md) and [platform feasibility](PLATFORM_FEASIBILITY.md). No OS support or production content is certified.

## M2 draft experiment — 2026-12-01

Continue with a standard-library Python reference CLI, isolated draft-only SQLite compilation, a 1975–2030 Chinese New Year subset, provisional editorial theme mappings, 2/4/3 integer weighting and 60/40 composition/complete split. These are reversible ChatGPT (GPT-6.2) prototype choices, not approval of cultural mappings, final release algorithms, source rights or a reduced content target. M1 mobile feasibility and product decisions remain open.

## M2 compiler baseline — 2026-12-01

For this reversible development stage, ChatGPT (GPT-6.2) chose a strict text-only compiler with an English original fallback candidate, deterministic sorted serialization, atomic no-overwrite publication, and rejection of rule/event/compatibility data and approved templates until their review contracts exist. No final release or human approval of content is implied. See [compiler](CONTENT_COMPILER.md).

## M2 expanded demo — 2026-12-01

ChatGPT (GPT-6.2) used three complete messages and four sentence fragments per theme (one observation, two reflections, one encouragement), extending the editorial mappings with related themes. Added seven template definitions, including a short observation/encouragement variant with a 120-character cap; other compositions retain the 300-character cap. Expanded demo rules/content version 2/2. These are reversible prototype decisions, not final approved product or cultural rules. Historical source and editorial approval remain separate.

## M2 rule review baseline — 2026-12-01

ChatGPT (GPT-6.2) proposed five whitelisted date predicates, exact-row SHA-256 review binding and a same-theme/same-locale template feasibility gate. These are tested standalone prototype choices. Annual-band boundary exclusion semantics require comparison with the existing demo before migration. Review authorization, source linkage, conflict checks, production compiler integration and final cultural decisions remain open. No source or content is approved by this entry.

## D006 — Direct use of available material — 2026-12-01

The creative explicitly rejects per-entry manual approvals, review bureaucracy and artificial content restrictions. Use available, lawfully reusable cultural material directly and integrate it into the message engine. No human approval flag, review hash or review sign-off is a requirement for using a source. Maintain accurate attribution and applicable license notices; choose positive daily wisdom as requested from the beginning. This supersedes approval-related portions of earlier M1/M2 proposals and the old review-gated compiler. Existing source and text work is usable directly. Lightweight technical verification remains ordinary development, not a permission barrier. ChatGPT (GPT-6.2) implemented the direct library approach in tools/library.py, using schema 2 and content/rules versions 3/3; these versioning and selection details are implementation choices, not separate creative requirements.

## Mobile transport experiment — 2026-12-01

ChatGPT (GPT-6.2) added an optional bundled JSON export for the first mobile reader to reduce native dependency complexity. SQLite remains the reference builder. This is a reversible implementation choice; no final mobile storage decision or device verification implied. Content version 4 and rules version 3.

## M3 source experiment — 2026-12-01

ChatGPT (GPT-6.2) implemented a Flutter source prototype using bundled JSON, crypto 3.0.6, SharedPreferencesAsync via shared_preferences 2.5.3, a muted green Material 3 palette and English UI. This is a reversible implementation choice. Native notification delivery and backup exclusion are pending; the preferred time is stored only. No final visual identity or privacy verification implied.

## D007 — PWA first; native apps only with funding — 2026-12-02

My first publication should be a web app available directly through babuni.dev, avoiding store fees and separate native distribution. The same installed experience must support Android, iOS and desktop browsers where available. Native iOS and Android publication is deferred until the project has money to support it. This supersedes the native-first priorities in P003/P005/P007 and the initial timed-delivery scope of D003 for the first release. D002 local processing and D006 direct content use remain in effect. Initial static HTTPS downloads and code/content updates are unavoidable for a PWA; no user profile or daily message is transmitted. Closed-app scheduled notifications are not a reliable offline web capability and are deferred, not replaced with server push. ChatGPT (GPT-6.2) proposed vanilla TypeScript/JavaScript, a static origin at vibez.babuni.dev, a separate portfolio landing page, IndexedDB and a versioned cache. These are implementation proposals, not a deployed URL or confirmed hosting change. See [PWA plan](PWA_PLAN.md).

## W1 implementation choices — 2026-12-02

ChatGPT (GPT-6.2) chose dependency-free JavaScript ES modules, one localStorage profile record, a static data module, and the previous English/muted-green visual direction. No API or runtime fetch. This replaces the proposed IndexedDB approach for the small first profile; future storage changes are possible. W2 will add the PWA installation layer. No deployment or final visual identity decision.

## W2 implementation choices — 2026-12-02

ChatGPT (GPT-6.2) used an original provisional sun icon, relative manifest scope/start URL, scoped release-specific caches, Git blob SHA-1 version consistency checks, browser install guidance and natural worker activation rather than forcing updates. These are implementation choices; SHA-1 fingerprints are not authentication and real browser compatibility remains unverified. No new dependencies or remote APIs.

## W3 hosting preparation — 2026-12-02

ChatGPT (GPT-6.2) chose an nginx example for the proposed dedicated app origin and a loopback-only Python development server, with optional Node and Playwright development checks. These are implementation tools, not a final hosting choice. The example assumes separately provisioned DNS/TLS and is not deployed. No new runtime dependency or content approval gate.

## W4 integration choices — 2026-12-02

ChatGPT (GPT-6.2) chose the existing babuni.dev reader route, semantic project ID babunivibez, a provisional olive tint and a separate preparation branch to avoid unintended automatic publication. The app origin remains proposed and no live install link is exposed. Automatic source snapshot setup is technically pending; no new content approval procedure. See [publication plan](LAUNCH.md).

## W4 deployment implementation choices — 2026-12-02

ChatGPT (GPT-6.2) chose a separate versioned release root, checksum-derived release identifiers, atomic symlink activation, a 100 MiB archive staging cap and ACME webroot bootstrap. These choices preserve the existing portfolio deployment and its credentials. The new site still requires administrator setup; no production access or actual hosting change is implied.

## W5 content expansion — 2026-12-02

ChatGPT (GPT-6.2) chose to expand every existing theme evenly with observation and encouragement fragments, and to add eight historical excerpt editions with two original reflections each. Content version 5, rules version 3. Existing sources and IDs preserved, including separate bibliographic records where editions differ. No manual editorial approval. Localization remains a separate development step.

## W5 localization implementation choice — 2026-12-02

ChatGPT (GPT-6.2) chose English as default, a separate local language preference and a first complete-message-only preview in German and Swedish. The language can change selected message IDs; birthday and seed remain unchanged. This reversible choice avoids mixed-language messages until quote and fragment translations are available. No translation service or separate locale download.

## D008 — Complete English, German and Swedish content — 2026-12-02

My direction is to make all existing application content available in English, German and Swedish. The limited localization preview is superseded. ChatGPT (GPT-6.2) implemented equal translation coverage and a single language-independent daily selection, retaining English as the reference for deterministic selection and template length checks. The locale changes wording, not IDs, theme or source. New project translations of recorded English quotations retain their provenance. Developer documentation, native apps and publication of this new release are separate from this decision.

## D009 — Minimal daily interface — 2026-12-02

My installed-app test showed that the core experience works and that the ordinary screen should contain less application information. The date belongs above the star, followed by the message and small copy/source icons. Settings belongs at bottom right; only opening settings reveals the brand, language controls, source library, installation information and linked project credit. The source library must be closable without scrolling to its end. ChatGPT (GPT-6.2) implemented a toggled inline settings area, sticky bottom controls and a separate scrolling source-dialog body. Source attribution remains accessible through the source icon and copy text. This is a UI-only update; message selection, translations and stored profile remain unchanged.

## D010 — Full-screen update prompt with one-tap activation — 2026-12-02

After deploying an update, my installed app kept showing the old version: the update waited until every window was fully closed, and the "Update available" button sat inside the hidden settings area. My decision: when an update is ready, a full-screen overlay in the middle of the screen covers everything else and says **Update available** with one button. Claude Code (Claude Opus 5.5) proposed and implemented that the button activates the waiting service worker (`SKIP_WAITING`, sent only on that tap) and that every open window then reloads on `controllerchange`, so no window keeps running the old release. This replaces the earlier "close all windows, then reopen" rule. The first installation shows no overlay. The local profile is kept.

## Content expansion — 2026-12-02

My direction is to expand the entire wisdom library beyond the initial 477 entries while maintaining equal language coverage. ChatGPT (GPT-6.2) chose a batch of 178 additions: all forty themes receive four original records each, with more concrete everyday imagery, and six historical excerpts receive two accompanying reflections each. Every addition is translated immediately. The content version advances to 7; rules and the minimalist interface remain unchanged. This batch size and mix are implementation choices, not a final size limit.

## Library expansion, content v8 — 2026-12-02

My direction remains a substantially larger library. ChatGPT (GPT-6.2) chose 12 documented sayings/maxims and 24 associated reflections plus two original records for each of the 40 existing themes. All additions are available in the three languages; proverbs use the existing quotation mode. The proposed next milestone remains 1,000 records per language, not a final limit. The current D010 update feature, interface and rules are preserved.

## Library milestone, content v9 — 2026-12-02

My direction is to reach the proposed 1,000-entry milestone in all three languages while maintaining cultural diversity. ChatGPT (GPT-6.2) chose two complete messages and three fragments for each of the existing forty themes, five historical excerpts and twenty-four original source-inspired reflections. Nine new bibliographic records include four inspiration-only sources, with no copied passages from those works. Content version advances to 9; rules version 3, local profile, minimal interface and D010 are unchanged. The batch mix is an implementation choice, not a final library limit.

## D011 — Complete French localization — 2026-12-03

My direction is to add French to the existing English, German and Swedish experience. ChatGPT (GPT-6.2) chose to translate all 1,000 records and localize the interface and source metadata together, using the existing local language preference, informal singular address, French guillemets with narrow nonbreaking spaces, and project translations of recorded English quotations. Content version 9 and rules version 3 stay unchanged because the canonical library and selection are unchanged. French must work offline and preserve the same daily IDs. Native apps remain deferred.

## D012 — Complete Lithuanian localization — 2026-12-03

My direction is to add Lithuanian to the existing English, German, Swedish and French experience. ChatGPT (GPT-6.2) chose to translate all 1,000 records and localize the interface and source metadata together, using the existing local language preference, informal singular address and Lithuanian quotation marks. Historical quotations are project translations of the recorded English wording. Content version 9 and rules version 3 remain unchanged; the same daily IDs must be selected regardless of language. Native apps remain deferred.

## D013 — Complete Spanish localization — 2026-12-03

Spanish joins the existing English, German, Swedish, French and Lithuanian experience at my direction. ChatGPT (GPT-6.2) chose to translate all 1,000 records and localize the interface and source metadata together, using the existing local language preference, broadly understandable Spanish, informal singular address and Spanish quotation marks. Historical quotations are project translations of the recorded English wording. Content version 9 and rules version 3 remain unchanged; the same daily IDs must be selected regardless of language. Native apps remain deferred.

## D014 — Language arrows and gentle motion — 2026-12-03

To browse the six languages playfully, I want a small stepper below Copy and Source: a globe in the middle with one arrow on each side, without a label naming the current language (the settings menu still shows it). Opening the app, a new day's message, menus and dialogs should feel soft, with fades instead of pop-ins, and a language change should crossfade. Claude Code (Claude Opus 5.5) implemented the arrows in menu order with wrap-around (English → Deutsch → Svenska → Français → Lietuvių → Español), saved like a menu choice. Implementation choices: views rise in, the settings panel and dialogs fade in and out, message text crossfades for a language change or a new day, and the loading note appears only if loading takes noticeably long. With the system setting for reduced motion, everything changes instantly. No network capability, permission or stored data is added.

## D015 — Opt-in daily reminder with content-free push — 2026-12-03

I want a daily notification at a time I choose, which opens the app when tapped and shows the day's whole message where the phone allows it. After the birthday, onboarding asks once whether to be reminded every day: **Yes** asks for the time, **No** skips. The settings can turn the reminder on or off and change the time. Reminders require the installed app on every phone. This replaces the earlier boundary of no push subscriptions and no backend: the privacy promise is now that only the settings someone makes for this feature are stored, and only if they use it.

Claude Code (Claude Opus 5.5) designed and implemented it so that the server never learns the birthday or the text. A small service at `vibez.babuni.dev/api/push/` stores the browser's push endpoint and its two public encryption keys, the chosen time, the IANA time zone and the local date of the last reminder sent. At that local time it sends an encrypted wake-up without content (RFC 8291/8292, VAPID). The app calculates the messages for the next 60 days on the device and keeps them in local IndexedDB; the service worker shows the day's text from there, or a short generic line if the app has not been opened for longer. Turning the reminder off or erasing the profile deletes the subscription on the server and unsubscribes on the device; addresses the push service reports as gone are deleted automatically. Implementation choices: Python standard library plus the distribution's python3-cryptography (no new third-party package), loopback-only systemd service with a dynamic user, no request logs, nginx rate limit, only the browsers' own push services accepted as endpoints, at most 50,000 subscriptions. The page CSP now allows same-origin connections (`connect-src 'self'`).

## D016 — Share instead of copy, and an explanation of how it works — 2026-12-03

Instead of copying, I want to share the day's message so it looks good wherever it lands and carries a link, so whoever receives it can open the app and get their own message with their own birthday. I also want a small question-mark button in the settings that explains how the app makes its decision. Claude Code (Claude Opus 5.5) implemented the share button with the system share sheet: the text is the message, its attribution as before when copying, and the line "Your own daily thought: https://vibez.babuni.dev/"; where the target accepts images, a 1080×1350 PNG card in the app's colours and type is attached. The card is drawn locally on a canvas and contains only the message, date and link; nothing is uploaded. Without a share sheet, message and link are copied. The question mark next to the app name in the settings opens a localized seven-paragraph explanation of the symbolic reading, theme weighting, reproducible chance, the three message forms and local calculation.

## D017 — Only real quotations, no generated texts — 2027-01-01

I no longer want BabuniVibez to write its own texts. The accompanying reflections under quotations felt soulless to me, and the library should contain no texts generated by ChatGPT or any other AI. From now on every daily message is a real quotation from literature, philosophy or a recorded collection of sayings, shown with its author, and the library should grow to 1,000 quotations. Where no published translation into a language exists, an AI translation is acceptable if it is marked as one.

Claude Code (Claude Opus 5.5) implemented it this way. All 960 generated records (120 reflections, 320 complete messages, 520 fragments), the composition templates, the "compose" and "complete" message modes and the old translation map were removed. Each quotation now lives in `content/quotes/*.json` with a version for every app language. A version is either wording from a named edition or a marked AI translation that names its model and the verified wording it was made from. `tools/quotes.py verify` downloads each edition's text and finds every sourced wording in it word for word; only typography (quote marks, dash style, spacing, a trailing punctuation mark) may differ. The daily choice keeps the symbolic reading and the reproducible chance: it weighs the themes that have quotations (2 + 4 for a birthday theme + 3 for a day theme), picks one, then picks one quotation of that theme. The screen shows only the quotation and "— Author", plus a small "AI translation" note where that applies; the source dialog names the model and shows the wording it was translated from. Content version 10, rules version 4, schema 3: everyone's daily message changes once. The first stage contains 103 quotations: 36 of the 40 earlier verified quotations, rechecked against their sources, and 67 aphorisms from Tagore's *Stray Birds*. Dropped were one fragment that did not read on its own, one duplicate, one passage that made no sense out of context, and one edition whose rights could not be confirmed. The historical Python prototypes that loaded the generated drafts (`prototype.compile_fixture`, `build_database.py`, `export_mobile.py` and their tests) and the generated asset of the deferred native prototype were removed; Git history keeps them.

## D018 — Quotations from every country — 2027-01-01

The library should cover the whole world: at least one quotation from every country. Whole sentences, no explanations, and the quotation should make one think (see CONTENT_STANDARD.md).

Claude Code (Claude Opus 5.5) implemented it this way. `content/countries.json` lists the 195 countries (193 UN member states and the two observer states, ISO 3166-1 alpha-2). Every quotation has an `origin`: the modern countries where its author lived or where the recording edition says the saying comes from; for ancient authors the places they were born or taught (Epictetus: Türkiye and Greece). The origin is never guessed: a saying recorded only for a region or people spanning several countries gets exactly the countries the edition names or implies by that people's homeland. `python3 tools/quotes.py coverage` lists which countries have quotations and which do not. The field is content data only; the app does not show it. Countries for which no lawful, checkable source can be found stay listed as gaps rather than being filled with doubtful material. On 2027-01-01, 16 of 195 countries were covered.

## D019 — Looser source rules for full world coverage — 2027-01-01

**Decided by Babuni:** loosen the rules so that every country can be covered ("I would just take whatever we find"). **The limits below were proposed by Claude Code (Claude Opus 5.5)**, because a non-profit project with attribution still needs a lawful basis (AGENTS.md); there is no fair use for showing whole quotations as content, and the EU quotation right only covers quoting for discussion.

1. **Traditional sayings from any source.** An anonymous traditional proverb or saying is not protected; only a modern translation or arrangement is. Its wording in the original language may come from any edition, modern ones included, with the source recorded; the app languages are marked AI translations.
2. **Open corrections.** An obvious misprint or scan error may be corrected, recorded as `corrections` (`printed` / `reads`) so the check still compares with the edition.
3. **Unknown death dates.** A person born before 1860, or who published before 1880, is treated as having died before 1956.
4. **Weaker finds** are acceptable where a country has nothing better.

Modern authors' own words and modern translations still need the author's death more than 70 years ago (and, for the US, publication before 1931) or a free licence.

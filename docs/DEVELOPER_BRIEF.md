# Developer brief — first public BabuniVibez release

**Prepared:** 2026-12-02  
**Scope:** Remaining infrastructure, real-device verification and portfolio publication.  
**Status:** Implementation and automated checks complete for the identified release; production work not performed.

The goal for my first release is a freely installable, offline-first web app distributed through babuni.dev without app-store fees or additional backend infrastructure. ChatGPT (GPT-6.2) prepared this handoff from the existing repository, successful CI evidence and the outstanding access limitations. An authorized developer or administrator with access to the existing VPS, DNS provider, normal Git checkout and physical test devices can complete the following work.

## 1. Starting point and acceptance boundaries

| Item | Reference |
| --- | --- |
| App repository | https://github.com/babunidev/BabuniVibez |
| Verified application revision | f2a3912d4698752fe7cd9786ef14955ecc21ed26 |
| Successful CI run | https://github.com/babunidev/BabuniVibez/actions/runs/46920031587 |
| Release artifact | babunivibez-web, ID 15625107922 |
| Artifact expiry | 2026-12-16 15:53:43 UTC |
| Content | v6; 477 English records, 80 German translations, 80 Swedish translations, 40 themes |
| Portfolio repository | https://github.com/babunidev/babuni.dev |
| Prepared portfolio branch | babunivibez-landing, 8936d3649885e2abaef56a4dd91f7f462bacac6d |
| Portfolio main observed at handoff | 979e98f7d1289438d2f726867e78c8aaeb7b18e4 (recheck before editing) |
| Proposed app address | https://vibez.babuni.dev/ |
| Intended reader page | https://www.babuni.dev/projects/babunivibez/ |

The identified CI run passed the canonical SQLite/web export comparison, 1,000 English profile/day combinations (602 distinct results), 1,000 inputs per translated language (all 40 themes, all 80 translated IDs), Chromium and Linux WebKit offline/profile tests, HTTP checks, release and deployment tests, and actual staging/activation with byte-for-byte asset comparison. The app has not been tested on physical Android or iOS devices. No live app hosting, DNS, certificate or portfolio merge is verified. The older v4 artifact in historical documentation is not the recommended release; use v6 or a newer revision with an independently verified successful CI run.

Read AGENTS.md, docs/DOCUMENTATION.md, docs/DECISIONS.md (D007), docs/HOSTING.md, docs/WEB_RELEASE.md and docs/LAUNCH.md in the app repository. Read the portfolio's own instructions and deployment guide before changing it.

**Preserve:** offline computation; local-only birthday, seed and language preference; no tracking, account, push, backend or external runtime dependencies. No native app or store registration. Preserve all unrelated services, DNS records, certificates, portfolio projects, deployment credentials and existing data. Initial installation and updates use HTTPS; browser eviction and ordinary connection metadata are disclosed. Full German/Swedish historical and composed messages are not necessary for the first beta, but their current preview limits must be visible.

## 2. Task A — Acquire and verify the release

**Owner:** release developer. **Dependencies:** GitHub access and a normal checkout.

Download the artifact from the successful run linked above. GitHub provides an outer archive containing babunivibez-web.zip; use the inner ZIP with the installer. Outer artifact SHA-256 reported by GitHub: 4a35b41d4aa7f85829642e6515eb6f2d27457a07dca2b666b6514506db65953e. Do not compare this value directly to the inner ZIP.

If the artifact expires, obtain the exact verified revision or a newer successful revision and rebuild from that checkout:

    python3 tools/test_web_content.py
    node tools/test_web_engine.mjs
    python3 tools/test_web_http.py
    python3 tools/test_web_release.py
    python3 deploy/test_install_release.py
    python3 tools/build_web_release.py /tmp/babunivibez-web.zip

Use Node 22+ and Python 3.13 as in the repository checks; use a fresh output path. For a changed revision, confirm successful browser jobs, not just the build. Do not regenerate the web cache or alter assets after packaging unless all affected checks are rerun. Extract into a fresh temporary directory and verify SHA256SUMS with sha256sum -c SHA256SUMS. Keep LICENSE, release.json and checksums outside the served root. Only public/ (eleven files) is served.

**Done when:** revision, successful CI URL, release metadata and artifact identity are recorded; archive checksums pass.

## 3. Task B — DNS, isolated server site and TLS

**Owner:** VPS/DNS administrator. **Dependencies:** Task A; explicit authorization to modify this hostname and its new site only.

Follow docs/HOSTING.md. Check existing configuration and baseline responses of www.babuni.dev, www.babuni.dev/Morkahja/ and its /Morkahja/api/health endpoint, plus any other services sharing the server. Confirm the trusted VPS address through existing administrator records. Do not guess its IP or reuse the portfolio deployment key.

- Configure only the vibez.babuni.dev A record. Add AAAA only for a verified reachable IPv6 listener; preserve all other records, including mail.
- Create the dedicated root /var/www/babunivibez and ACME directory. Stage and activate the verified inner ZIP with deploy/install_release.py. A normal update uses the same stage/activate procedure; preserve previous releases.
- Install a new isolated Nginx site using deploy/nginx/babunivibez-bootstrap.conf.example. Confirm include paths, absence of conflicting server names, permissions and existing Certbot conventions. Bootstrap exposes only the HTTP challenge, not the app.
- Issue a dedicated certificate using Certbot webroot, then replace only this new site's bootstrap config with deploy/nginx/babunivibez.conf.example. Verify certificate paths and renewal hook. Use nginx -t before every reload. Do not restart the VPS or overwrite another site's configuration.

Example commands (after confirming local paths and authorization; run on the intended VPS):

    sudo install -d -m 755 /var/www/babunivibez /var/www/babunivibez/acme
    id=$(sudo python3 deploy/install_release.py stage /path/to/babunivibez-web.zip)
    sudo python3 deploy/install_release.py activate "$id"
    # Enable the dedicated bootstrap site first.
    sudo nginx -t && sudo systemctl reload nginx
    sudo certbot certonly --webroot -w /var/www/babunivibez/acme -d vibez.babuni.dev
    # Install the final HTTPS site template, with verified certificate paths.
    sudo nginx -t && sudo systemctl reload nginx
    sudo certbot renew --cert-name vibez.babuni.dev --dry-run

Record the current release ID, previous target (if present), certificate expiry and renewal result. Use the existing trusted administrative channel for credentials; never commit them or include them in the report.

**Done when:** public DNS resolves to the intended VPS, the new site responds over HTTPS with a valid certificate, HTTP redirects except ACME, renewal works, and existing sites/services remain healthy. If setup fails, revert only the new site configuration or activate the prior Vibez release; never roll back unrelated services. On first installation there is no previous Vibez version: disable the new site if necessary.

## 4. Task C — Live security and exact release verification

**Owner:** developer/administrator. **Dependencies:** Task B.

Check HTTPS root, /sw.js, manifest, all modules, icons and CSS. Compare decoded response bodies with the public file entries of SHA256SUMS. Use ordinary GET requests; server compression must not change decoded bytes. Verify JavaScript and manifest MIME types, Cache-Control revalidation, nosniff, frame denial, referrer policy, permission restrictions and HSTS. Verify the page CSP forbids runtime connections while the worker CSP permits the same-origin precache. Confirm unlisted paths such as /.git/config, /README.md and /release.json return 404 and non-read methods are denied. Confirm no cookies or third-party requests. Review actual host/upstream log settings; do not claim zero connection metadata. Recheck other production services against the baseline. Protect deployment credentials and origin integrity.

**Done when:** exact release served, expected security headers and path restrictions pass, no personal data leaves the browser, and other services are unchanged. Record sanitized output; no secrets, real birthdays or seeds.

## 5. Task D — Real Android and iPhone acceptance

**Owner:** device tester. **Dependencies:** Task C; physical Android with Chrome and physical iPhone with Safari. Record device/OS/browser versions, use synthetic birthdays only, e.g. 1990-03-15.

Run the following on each platform (desktop Chromium is a supplementary check):

- Visit the live HTTPS app in a clean browser context. Verify the install guidance, install using browser UI (Safari Share > Add to Home Screen on iPhone), then open the installed app once online. Wait for Offline ready / Offline bereit / Redo offline. Confirm standalone display and app icon.
- Enter the synthetic birthday; record the selected message privately without logging the seed. Close the app, enable airplane mode and verify both Wi-Fi and cellular are disconnected. Reopen from the icon; the same date must yield the same message. Repeat after OS app termination; verify day change with an appropriate test date or controlled test device, restoring its time settings afterwards.
- While offline, switch English, German and Swedish; verify localized UI, same-language daily stability, language persistence, source/credits display and copy where OS permissions allow. The translated preview uses complete original messages only and may choose a different ID than English.
- Change the birthday, reload, erase the profile, reopen and confirm onboarding returns and birthday/seed no longer exist in local storage. Language preference may remain. Public cached files may remain. Verify normal operation after reconnecting.
- Test update behavior using two distinct verified bundles on a separate staging origin, or an authorized controlled update: old open clients continue on their old version; failed/incomplete download does not activate; successful update activates after clients close and preserves the local profile. Record storage eviction limitations rather than promising indefinite offline storage.
- Inspect actual requests on an authorized test environment. No profile value, daily text or identifiers may be transmitted. Check mobile layout, readable text, browser accessibility and installation help.

**Done when:** each test has pass/fail/not-tested evidence per physical device. Report actual failures; fix and retest reproducible defects before advertising the affected feature. Linux WebKit is not a substitute for iOS Home Screen testing. No automatic closed-app reminders are expected or promised.

## 6. Task E — Finish and publish the portfolio integration

**Owner:** portfolio developer. **Dependencies:** live app verified; publish authorization. The old branch is prepared, not current main. Main advanced since the branch was created.

Fetch both branches and inspect current rules, differences and workflow. Integrate the prepared BabuniVibez changes into a fresh branch based on current main (or merge/rebase in accordance with repository practice); resolve conflicts without discarding other projects. Do not blindly replace the catalog, snapshots or hardcoded project counts with old files. Existing changes cover src/lib/demo-projects.ts, src/lib/project-topics.ts, src/content/project-repositories.json and src/content/project-modules.json, plus documentation.

- Complete the normal automatic repository connection: use the existing connected mapping shape for the public babunidev/BabuniVibez repository and main branch, then run npm run content:sync in a normal checkout. The previous connector could not transfer the large shared snapshot; preserve all existing snapshots and validate the new mapping and snapshot together. If sync fails, keep the known curated fallback and document the limitation rather than committing a broken mapping.
- Add the existing reader's play resources module (id play) with an explicit Open / install BabuniVibez link to the verified HTTPS origin. Update the overview and install instructions to match actual availability and device support. Preserve the privacy and translation limitations. Custom portal artwork is optional and not a launch dependency; the provisional olive tint is not final branding.
- Install dependencies using the repository lockfile and documented Node version. Run npm run content:check, npm run test:grid, npm run build; the build has prebuild activity/content steps. Inspect the built project reader, tile, live link, responsive view and generated routes. Follow the normal portfolio publication workflow and retain rollback. Main is automatically published daily, so merge only when authorized to go live.

**Done when:** build/checks pass and the served reader page links to the verified app; project tile and all unrelated portfolio content remain functional. Record the merged commit, publish run, live page URL and actual deployed revision. Do not assume a merge is deployment.

## 7. Additional work that is not required for the initial beta

- Independent native-speaker review of German and Swedish wording, UI and source attribution. Existing previews were written by AI; complete translation of fragments, historical quotations and inspired reflections is ongoing development, not an infrastructure blocker or per-entry permission process.
- Confirm actual hosting provider data retention, error logs, and applicable publication/rights obligations. Historical source editions are recorded but the whole library has not received an independent rights audit. Preserve attribution and original license notices; do not claim legal guarantees.
- If ongoing automated VPS deployment is wanted, establish a separate least-privilege site-scoped deployment identity with administrator authorization. Do not reuse the existing portfolio key or add secrets to code. The current manual installation is sufficient.
- Native Android/iOS applications, app stores and background offline notifications are explicitly deferred until funding. Do not implement them as part of this handoff.

## 8. Required completion report

Return a single report listing each task A–E, its status (done, blocked or failed), exact deployed app and portfolio revisions, CI and deployment evidence, device/browser versions and results, live URLs, certificate/renewal verification, privacy checks, rollback reference and unresolved issues. Update the application roadmap, launch/hosting/security/release evidence and development journal; update the portfolio documentation for the actual integration. Use the repository documentation conventions and distinguish observed tests from proposals. No credentials or real profile data.

The scope of this handoff is a first hosted beta, not completion of the long-term World Wisdom Library. No infrastructure changes, physical-device tests, snapshot synchronization or production publication were executed by preparation of this brief.

## Updated handoff — 2026-12-02, after first deployment and full localization

Tasks A–C for the initial beta were completed by Babuni and Claude Code (Claude Opus 5.5) as recorded in [HOSTING.md](HOSTING.md#live-deployment--2026-12-02); do not repeat first-time DNS, certificate or site setup. The obsolete arcanitebrothers.com service is retired; preserve and check www.babuni.dev/Morkahja/ and its existing infrastructure instead. Task E publication is recorded in [LAUNCH.md](LAUNCH.md): portfolio eb7d16bc06031f780807cc69e669c4b69a815de3, publish run 46932531205, project page HTTP 200 and live app link. Physical Android/iPhone acceptance remains open. This ChatGPT session could not independently open the two live URLs through its web tool.

The subsequent full-localization source update supplies 477 texts in each of en/de/sv (1,431 versions), replacing the preview. The app now uses the same IDs in all languages and all three message modes. Once its CI completes successfully, obtain the new artifact from that exact verified revision. Stage/activate as the existing authorized deployment user according to HOSTING.md; no DNS/TLS reconfiguration or sudo is needed for routine releases. Check live asset bytes, header/URL restrictions, offline update and all three languages. Refresh the portfolio reader copy to remove the preview wording and obsolete fixed download size only after the multilingual release is actually live. Run the existing portfolio build and publication process. Complete physical-device tests from Task D, including identity-preserving language switches and source/quote provenance; independently review translated wording if feasible, without creating an approval gate for individual entries. Record results and exact live revisions. Do not claim this new release is deployed just because its source is on main.

## Multilingual release ready for administrator — 2026-12-02

The full-language update passed [CI run 46933342565](https://github.com/babunidev/BabuniVibez/actions/runs/46933342565). Use the inner ZIP from artifact 15636725470 (revision 7070caa4a0fc3a3d65e1d85d1f3d66491231468a, expires 2026-12-16T17:27:39Z). Stage and activate with the deployment account using the existing site, verify live release bytes and all three languages, then refresh portfolio wording and publish. No first-time infrastructure setup needed. Physical-device checks remain open. See [release evidence](WEB_RELEASE.md).

## D009 interface follow-up — 2026-12-02

The creative reported successful installation, icon, repeat daily message, date, copy, source details, profile controls and Offline ready on the existing public app. Device/OS/browser and revision were not specified, and actual disconnected use was not reported. Do not mark the entire Android/iPhone acceptance matrix complete. The requested quiet interface is implemented: date above star, icon actions, bottom-right settings toggle, settings-only branding/language/credits/offline status, explicit portfolio link, and a persistent close control for source details. After CI passes on the new revision, deploy the latest release through the existing stage/activate procedure (includes full translations). Verify the updated view and source scrolling on installed phones, plus the outstanding actual offline tests. No infrastructure reconfiguration is needed.

## D009 — verified update ready for deployment

Both browser CI jobs passed in [run 46934604261](https://github.com/babunidev/BabuniVibez/actions/runs/46934604261) for revision 5fac6db3d4d4746cbfbb1e3f21e7471c4ee336bd. Download the inner babunivibez-web.zip from artifact 15635042475 (expires 2026-12-16T17:49:17Z), which includes complete translations and the minimal interface. Use the existing authorized VPS deployment identity and stage/activate procedure in HOSTING.md; no DNS/TLS changes. Verify live public bytes, settings toggle, source close control, portfolio link and multilingual operation. Record deployed revision and release ID. Once deployed, open the installed PWA online, open settings to check the update indicator, close all app windows/tabs, and reopen online; do not erase the local profile or site storage. Existing worker activation may require a second reopen. Actual live update could not be verified from this session.

## Content v7 — next routine update

The content expansion adds 178 records in each language (655 records per language, 1,965 text versions), 36 source records and the same 40 themes. No UI, infrastructure, profile format or selection-rule change. After successful CI on the content-v7 revision, deploy its inner ZIP using the existing authorized stage/activate procedure. Verify exact live bytes and language switching; update portfolio library counts after live verification. Content version 7 can change the daily selection on the update day, but does not erase the profile. No first-time DNS/TLS changes are necessary.

## Content v8 — routine release

Content v8 expands the library to 771 records per language (2,313 versions), 45 source records and the same 40 themes. It preserves D010: a ready update prompts for one-tap activation once the new worker is installed. Deploy only the successful v8 artifact using the existing authorized staging/activation procedure, verify served bytes, language switching and the update experience, and update the portfolio counts after live verification. Content version changes can change that day's selection without erasing the profile. No DNS/TLS changes are needed.

## Content v9 — 1,000-entry milestone

The current source reaches 1,000 records in each language (3,000 text versions) and 54 sources. Previous content-v8 verification passed in [run 46950286124](https://github.com/babunidev/BabuniVibez/actions/runs/46950286124); v9 requires its own successful CI artifact. Deploy the verified inner ZIP via the existing authorized staging/activation procedure, confirm live bytes, offline readiness, language switching and the D010 update prompt, and update the portfolio counts after verification. Content/rules 9/3; local profiles preserved. No DNS/TLS changes or native builds needed.

## French localization — routine release

French has full 1,000-record coverage alongside the existing three languages. Use the new French CI artifact only after successful verification; preserve the existing HTTPS origin and local profile. Verify French language selection, source details, offline readiness, reload, one-tap update and unchanged daily IDs across languages. Update portfolio wording after production verification. Content/rules 9/3; no hosting or native build changes.

## Lithuanian localization — routine release

Lithuanian has full 1,000-record coverage alongside the existing four languages. Use the new Lithuanian CI artifact only after successful verification; preserve the existing HTTPS origin and local profile. Verify Lithuanian language selection, source details, offline readiness, reload, one-tap update and unchanged daily IDs across languages. Update portfolio wording after production verification. Content/rules 9/3; no hosting or native build changes.

## Spanish localization — routine release

Spanish has full 1,000-record coverage alongside the existing five languages. Use the new Spanish CI artifact only after successful verification; preserve the existing HTTPS origin and local profile. Verify Spanish language selection, source details, offline readiness, reload, one-tap update and unchanged daily IDs across languages. Update portfolio wording after production verification. Content/rules 9/3; no hosting or native build changes.

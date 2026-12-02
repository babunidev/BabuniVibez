# W4 — Portfolio landing page and first publication

2026-12-02 — preparation only.

The first release should be accessible from my portfolio, without app-store distribution. The existing babuni.dev reader provides an appropriate landing page. ChatGPT (GPT-6.2) inspected the actual portfolio catalog and prepared a new project identity in [babunidev/babuni.dev](https://github.com/babunidev/babuni.dev), on branch [babunivibez-landing](https://github.com/babunidev/babuni.dev/tree/babunivibez-landing), commit [8936d36](https://github.com/babunidev/babuni.dev/commit/8936d3649885e2abaef56a4dd91f7f462bacac6d). The project page is intended to be at `https://www.babuni.dev/projects/babunivibez/`; the separate application origin remains proposed as `https://vibez.babuni.dev/`.

## Reader integration

The branch adds the semantic ID babunivibez, a provisional olive tint, nine topic keywords and four curated modules (overview, installation, privacy, source/development links). No grid behavior changes or custom artwork. The curated content links to the public source revision 8b13ce8e4c35dfec1fd43d45233b85ab83fc73d2. The install instructions state that public installation is not available yet. No broken or unverified live install link.

The portfolio has a daily automatic publication workflow on main. Its main branch was verified unchanged at 2b6eec12b45f112c65d192c00888edb8599a4c5b after the preparation branch was created. The attempted expansion of the 4.3 MB shared repository snapshot failed with a connector transfer error; the existing snapshot remains byte-for-byte unchanged. The curated modules are the working fallback; the connection is marked needs-confirmation for technical snapshot setup, not an unknown source. A later normal checkout can switch it to connected and run the existing content:sync command, updating mapping and snapshot together. Static identity and JSON checks passed (27 unique IDs, matching mapping entries and four new modules). No Astro build, CI run or browser test was performed for this branch.

## Publication sequence

1. On a normal checkout of BabuniVibez, run the checks in [web security](WEB_SECURITY.md) with the full library. Verify actual offline reload, profile deletion and update behavior in Chromium and Safari/iOS.
2. Provision only the separate app origin with HTTPS. Use the existing static hosting infrastructure if authorized and suitable; no new paid service is required by the app design. The [nginx example](../deploy/nginx/babunivibez.conf.example) is not deployed. Adapt its root to a versioned release directory or current symlink and preserve unrelated sites and their services.
3. Upload only the eleven public assets listed in the nginx example, byte-for-byte. Verify DNS, certificate renewal, response headers, MIME types, exact asset fingerprints and local offline use on the deployed host. Minimize logging and do not add analytics or backend.
4. After the app URL works, add a resources module with id play and a single explicit Open / install BabuniVibez link in the portfolio catalog. The existing project reader already renders the first play resource link as a page-level call to action. Update the installation copy to reflect actual availability. Complete standard document snapshot synchronization if desired.
5. Run npm run content:check, npm run test:grid and npm run build on the portfolio branch. Merge only for authorized publication; the daily publication job otherwise remains unchanged. Verify the served project page and app link after the actual deployment.

No DNS changes, VPS access, certificate provisioning, CI publication, main merge or public app hosting were performed. W3 browser checks remain open and W4 landing-page source preparation is complete, not publication.

## Release artifact preparation

The [web release tool and CI workflow](WEB_RELEASE.md) package the eleven exact public files after technical checks. The workflow does not use a production credential or deploy. Extract a successful artifact into a fresh release directory, verify SHA256SUMS, and use only its public/ directory as the site root. The CI result and physical-device verification remain to be established.

## First verified artifact

The release workflow completed successfully in [run 46884809772](https://github.com/babunidev/BabuniVibez/actions/runs/46884809772), including actual full-library Chromium offline reload. Artifact 15605695430 is available from the run until 2026-12-16. See [release evidence](WEB_RELEASE.md#verified-first-ci-run--2026-12-02). Physical-device/Safari checks and actual host provisioning remain outstanding; the portfolio branch is unchanged.

## VPS handoff

The existing hosting documentation confirms an independent Nginx release-root model. The [dedicated hosting instructions](HOSTING.md) and tested staging/activation script now prepare a separate Vibez site with rollback and ACME webroot bootstrap. The current tool access does not provide SSH or DNS administration; no host configuration has changed.

## External developer handoff

The latest verified v6 release, administrator tasks, physical-device tests and portfolio integration requirements are consolidated in [DEVELOPER_BRIEF.md](DEVELOPER_BRIEF.md). Use that brief for the current release rather than the older historical artifact references. The portfolio main has advanced since the preparation branch; integrate against the current head. No production change.

## Published — 2026-12-02

The app is live at https://vibez.babuni.dev/ (see [hosting](HOSTING.md#live-deployment--2026-12-02)). Claude Code (Claude Opus 5.5) brought the prepared landing commit onto current portfolio main, added the `play` resources module with **Open / install BabuniVibez**, updated the overview, installation and privacy copy for the live beta and added a tile colour. Portfolio checks passed (content check, 242 grid tests, build of 335 pages) and babuni.dev commit eb7d16b was published by the Daily publish workflow (run 46932531205). https://www.babuni.dev/projects/babunivibez/ returns 200 and links to the app. Physical-device checks remain open.

# Reproducible web release

2026-12-02 — release preparation, not publication.

The public application is deliberately small. A release must contain the complete existing library and application shell, without repository documents, development scripts or personal data in the served directory. ChatGPT (GPT-6.2) implemented a packaging tool and GitHub Actions workflow so the project can run the full-library checks and Chromium smoke test outside the previously blocked local environment.

## Build locally

From the repository root:

```sh
python3 tools/test_web_release.py
python3 tools/test_web_http.py
node tools/test_web_engine.mjs
python3 tools/build_web_release.py /tmp/babunivibez-web.zip
```

The output path must not already exist. The ZIP contains eleven files under public/, plus LICENSE, release.json and SHA256SUMS at archive root. Only public/ belongs on the web server; retain the license and manifest with the release record. SHA256SUMS lists every other archive member. The script checks the worker's existing cache fingerprints against the exact asset bytes, relative manifest scope and referenced icons, and reports the bundled library counts and content/rule versions. It does not silently rebuild content, require individual content approval or assert Python export parity. Stable ordering, fixed timestamps, permissions and uncompressed ZIP entries make repeated packaging of identical inputs byte-identical in the same runtime. Checksums identify file corruption/mismatch, not publisher authentication.

Extract to a fresh directory, run `sha256sum -c SHA256SUMS` from its root, and upload only public/ once the target host is ready. Do not serve the ZIP itself as an installation method; visitors install the PWA through the browser.

## Automated checks

[Web checks workflow](../.github/workflows/web-checks.yml) is configured for main pushes, pull requests and manual runs. It uses read-only repository permission, no persisted checkout credential and no VPS secrets. Node executes the real Web Crypto selector with the full checked-in content. Python checks the public HTTP responses and release packaging. Playwright 1.65.3 (development only, https://pypi.org/project/playwright/1.65.3/) installs Chromium and exercises offline reload and local profile operations using the existing browser smoke test. The --bundled flag explicitly selects the browser downloaded by Playwright rather than a system Chromium. If all steps succeed, the public release ZIP is uploaded as a GitHub Actions artifact for fourteen days. Nothing is deployed or published by this workflow.

CI source is implemented; its actual run outcome must be read from GitHub Actions. Chromium automation is not physical Android/iPhone acceptance or Safari verification. DNS, live TLS, log settings, installed-device behavior and portfolio publication remain outstanding.

## Verified first CI run — 2026-12-02

[GitHub Actions run 46884809772](https://github.com/babunidev/BabuniVibez/actions/runs/46884809772), commit 8a21b60ebf183f58fc250eb1c34a1ed24f8436b1, completed successfully. Job logs were read directly:

- Node v24.22.3: 333 records, 1,000 deterministic synthetic profile/day pairs, 470 distinct texts; 592 compositions, 255 quote/reflection results and 153 complete messages.
- HTTP contract: all eleven public files, exact bytes, security headers, GET/HEAD and denied nonpublic requests passed.
- Three release packaging tests passed, including byte-identical repeated ZIP builds, manifest checksums, rejection of stale assets and exclusion of unlisted files. The locally reconstructed packager and test source also matched the committed Git blob hashes and all three tests passed under Python 3.13.5.
- Chromium 159.0.8154.6: actual offline reload, stable message, edit, erase, credits, headers, public-only requests (17) and mobile viewport passed with the full committed library.
- Release artifact babunivibez-web (ID 15605695430) uploaded successfully; 31,024 bytes (outer Actions artifact ZIP), expires 2026-12-16 12:48:56 UTC. Cache version w3-2c8757ba864e, content version 4, rules version 3, 333 texts, 40 themes, 24 sources, eleven public files. Artifact SHA-256: faa7a0f7d45709b0524bb3fca3526a1be9567b4d02e6eebaf0735b55e7c3ae1f.

This is evidence for the tested application revision, not a physical-device installation, Safari/iOS test or production security audit. No DNS, HTTPS host, public app, or portfolio merge has been changed.

## Staging on the VPS

The checked inner ZIP can now be staged and activated using [the dedicated installer](HOSTING.md). Three local synthetic staging/rollback tests passed. No server activation has occurred.

## Cross-engine and release transfer checks

The existing browser smoke test now accepts `--engine webkit --bundled` in addition to Chromium. A separate CI job exercises WebKit on Linux; this is not Safari on a physical iPhone. The Chromium release job now stages and activates the actual generated ZIP in a temporary directory, validates the extracted manifest and compares the public files with the checked-in source. No network transfer or production activation occurs. The two jobs are independent so the already supported Chromium release path remains available if a WebKit-specific issue needs investigation. Actual results will be recorded from CI, not inferred from the workflow definition.

## Cross-engine CI evidence (2026-12-02)

[Run 46897943577](https://github.com/babunidev/BabuniVibez/actions/runs/46897943577) passed both jobs on the v4 library: WebKit 27.2 (18 public-only requests), Chromium 159.0.8154.6 (17), actual offline reload, stable message, edit, erase, credits, headers, mobile viewport, six packaging/deployment tests and actual release staging with unchanged public bytes. Linux WebKit is not a physical iPhone/Safari installation. The v5 expansion requires its own CI result; no production deployment occurred.

## Content v5 and v6 verification

Run 46903902830 passed WebKit but the web job failed at the canonical export symbolism comparison. Content v6 normalizes the canonical structure through JSON to account for tuple/list differences and includes multilingual selection tests. The new CI outcome remains to be verified; do not treat v5 as an uploaded successful release artifact.

## Verified content v6 release — 2026-12-02

[Run 46920031587](https://github.com/babunidev/BabuniVibez/actions/runs/46920031587), revision f2a3912d4698752fe7cd9786ef14955ecc21ed26, completed successfully in both Chromium and Linux WebKit jobs. Canonical export matches all 477 English records; 1,000 English inputs produced 602 distinct texts; German and Swedish each exercised 80 IDs across 40 themes. Both browser tests included offline language switching and persistence. HTTP and actual release staging checks passed. Artifact 15625107922 expires 2026-12-16 15:53:43 UTC. The latest handoff is [developer brief](DEVELOPER_BRIEF.md). No physical-device or live-host verification.

## Complete multilingual update — 2026-12-02

The next release has all 477 entries in English, German and Swedish. The release manifest now reports language record counts. The reference content/rule versions remain 6/3; the changed asset fingerprints and cache identifier distinguish the release. New CI results and live deployment must be verified. Follow the [developer brief](DEVELOPER_BRIEF.md) update rather than using older artifacts.

## Full-language release verification — 2026-12-02

[CI run 46933342565](https://github.com/babunidev/BabuniVibez/actions/runs/46933342565) passed both Chromium and WebKit jobs on revision 7070caa4a0fc3a3d65e1d85d1f3d66491231468a. Canonical export matched all 477 records. English selection over 1,000 synthetic profiles yielded 602 distinct results (596 composed, 261 quote, 143 complete); 1,000 inputs per translated language confirmed full coverage, identical daily IDs, all three modes and 374 distinct exercised IDs per locale. Both browsers passed offline/profile/language checks. HTTP, worker and actual release staging checks passed. Release artifact 15636725470, babunivibez-web, expires 2026-12-16T17:27:39Z; outer artifact digest sha256:eea98860426a3a20a8887d08c2e3bb1f25cbfe495b813666b3a25d14a87cbfcf. Cache locale-full-980219002ce7, content/rules 6/3, 477 entries per language. Production update and physical-device verification remain unconfirmed.

## Content v8 verification

[Run 46950286124](https://github.com/babunidev/BabuniVibez/actions/runs/46950286124) passed the web and WebKit jobs on revision b594a2f78cc8f078f0effbeed80395b047af23b5, including full-library checks, HTTP responses, both browser offline/profile checks, release packaging and staging/activation in a temporary directory. Live deployment was not independently verified. Content v9 requires a new successful run.

## French localization release

The four-language bundle contains 1,000 records per language. The cache identifier is `locale-fr-1d85d6bce596`; content/rules versions remain 9/3. The canonical export, deterministic engine, and Chromium/WebKit browser tests now include French. The prior v9 run [46956636096](https://github.com/babunidev/BabuniVibez/actions/runs/46956636096) and later run [46962771418](https://github.com/babunidev/BabuniVibez/actions/runs/46962771418) passed; French requires its own CI result. No production deployment is claimed.

## Lithuanian localization release

The five-language bundle contains 1,000 records per language. The cache identifier is `locale-lt-729ad34def4f`; content/rules versions remain 9/3. The canonical export, deterministic engine, and Chromium/WebKit browser tests now include Lithuanian. The preceding French run [47043068044](https://github.com/babunidev/BabuniVibez/actions/runs/47043068044) passed; Lithuanian requires its own CI result. No production deployment is claimed.

## Spanish localization release

The six-language bundle contains 1,000 records per language. The cache identifier is `locale-es-3da801e1a475`; content/rules versions remain 9/3. The canonical export, deterministic engine, and Chromium/WebKit browser tests now include Spanish. The preceding Lithuanian run [47045370488](https://github.com/babunidev/BabuniVibez/actions/runs/47045370488) passed; Spanish requires its own CI result. No production deployment is claimed.

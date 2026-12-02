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

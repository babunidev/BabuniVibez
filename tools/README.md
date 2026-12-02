# Development tools

Planned deterministic database builder, schema/source validators and simulation tools. Development research is separate from the offline released app. Run `python3 tools/prototype.py --help` for the draft-only CLI; `python3 tools/test_prototype.py` runs its five tests. See [message prototype](../docs/MESSAGE_PROTOTYPE.md). Production compiler remains planned.

## Reviewed-text builder

`python3 tools/build_database.py --help` documents the strict reviewed JSONL build. See [compiler](../docs/CONTENT_COMPILER.md) for accepted inputs and restrictions. `python3 tools/test_build_database.py` runs synthetic tests. The draft demo is not a production source.

## Expanded demo

The draft reference CLI now combines the base JSON and pipe-separated expansion data. Run `python3 tools/test_prototype.py` for the 10,000-output simulation. All outputs remain marked draft; never use the fixture as reviewed JSONL input.

## Rule contract

`python3 tools/test_rule_contract.py` runs the new standalone date rule, review hash and template feasibility tests. See [rule review](../docs/RULE_REVIEW.md). Not yet wired into the production compiler.

## Current direction (D006)

The review-gated workflow is historical. The active local builder and reference runtime are `tools/library.py`; see [direct library](../docs/DIRECT_LIBRARY.md). Technical checks are not editorial permission gates. No new Python runtime test was executed for this commit.

Mobile asset preparation: `python3 tools/export_mobile.py app/assets/wisdom.json` (fresh output path). The script exports content and symbolic constants only, no user data. Not executed in the current development session.

## Web data export

`python3 tools/export_web.py /tmp/wisdom-data-new.mjs` generates the public static module from the canonical reference export. It refuses to overwrite an existing destination. The initial web asset was generated directly from the existing bundled JSON; the Python exporter has not yet been executed for it.

## PWA cache refresh

Run `python3 tools/refresh_web_cache.py` after public web asset or worker-body changes. It computes the Git blob fingerprints and updates the versioned worker header. Not executed in the W2 session; the initial fingerprints came from staged Git objects.

## Static web verification

Run `python3 tools/test_web_http.py` and `node tools/test_web_engine.mjs` (Node 22+). Optional `python3 tools/test_web_browser.py` requires Playwright and Chromium as development-only tools. Local server: `python3 tools/serve_web.py --port 8080`. See [web security](../docs/WEB_SECURITY.md) for tested scope and limitations.

## Web release

`python3 tools/test_web_release.py` checks isolated packaging fixtures. `python3 tools/build_web_release.py /tmp/babunivibez-web.zip` creates a fresh exact-asset ZIP; only its public/ directory is intended for hosting. `python3 tools/test_web_browser.py --bundled` selects Playwright's installed Chromium. See [release documentation](../docs/WEB_RELEASE.md).

WebKit engine smoke test: `python -m playwright install --with-deps webkit` followed by `python tools/test_web_browser.py --engine webkit --bundled` in a development environment with the pinned Playwright version. The CI job is independent of the Chromium release job. Neither test represents a physical iPhone.

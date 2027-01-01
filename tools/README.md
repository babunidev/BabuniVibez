# Development tools

## Quotation library (D017)

- `python3 tools/quotes.py check` checks `content/quotes/*.json` offline; `python3 tools/quotes.py verify` downloads each edition's text and finds every sourced wording in it word for word. See [quotation library](../docs/QUOTE_LIBRARY.md).
- `python3 tools/library.py --birth 1990-03-15 --day 2027-01-01 --seed <32 hex> [--locale de]` is the Python reference for the daily choice (synthetic profiles only).
- `python3 tools/export_web.py <fresh path>` writes the public data module; replace `web/wisdom-data.mjs` with it. It refuses to overwrite an existing file.
- `python3 tools/test_web_content.py` and `node tools/test_web_engine.mjs` check the bundle and the engine (both in CI).

`tools/prototype.py` keeps only the symbolic constants and the seeded draw shared by the reference. The draft-text prototypes, the reviewed-text builder and the mobile exporter were removed in D017; Git history keeps them.

## Rule contract

`python3 tools/test_rule_contract.py` (run from `tools/`) runs the standalone date rule, review hash and template feasibility tests. See [rule review](../docs/RULE_REVIEW.md). Historical; not used by the app.

## PWA cache refresh

Run `python3 tools/refresh_web_cache.py` after any change to a public web file. It computes the Git blob fingerprints and updates the versioned worker header.

# Verification

Planned synthetic calendar fixtures, content validation, deterministic composition, privacy and notification acceptance tests. Never use real user data. See [roadmap](../docs/ROADMAP.md). Initial schema and digest checks are colocated with the schema: `python3 knowledge/schema/test_contract.py`. Four synthetic tests passed; see [technical contracts](../docs/TECHNICAL_CONTRACTS.md). No mobile tests yet.

M2: `python3 tools/test_prototype.py` runs five synthetic tests including a 1,000-output simulation. All five passed locally. No production or device tests yet.

## M2 compiler checks

`python3 tools/test_build_database.py`: nine passing synthetic tests in Python 3.13.5 / SQLite 3.46.1. `python3 tools/test_prototype.py`: five passing tests rerun, including 1,000 outputs. See [compiler](../docs/CONTENT_COMPILER.md). No mobile or human editorial review is claimed.

## M2 expanded library regression

Five prototype tests and nine compiler tests passed on Python 3.13.5 / SQLite 3.46.1. The updated simulation generated 10,000 outputs (759 distinct, 40 themes, ten template IDs). Counts and stable original ID are tested; the v1 digest vector remains covered. No semantic or human editorial approval claimed.

## M2 rule contract checks

Seven standalone tests passed under Python 3.13.5, with exact tested Git blob matches. Earlier prototype/compiler suites were not rerun in this stage. No cultural review or mobile verification implied. See [rule review](../docs/RULE_REVIEW.md).

## Current direction (D006)

The review-gated workflow is historical. The active local builder and reference runtime are `tools/library.py`; see [direct library](../docs/DIRECT_LIBRARY.md). Technical checks are not editorial permission gates. No new Python runtime test was executed for this commit.

## W3 web checks

Local HTTP and Node native Web Crypto smoke tests passed with a reconstructed source checkout and 38-text synthetic fixture. nginx example syntax passed with temporary TLS files. Chromium navigation was blocked before app load, not a passing browser test. The complete production asset remains to be exercised in a normal checkout. See [web security](../docs/WEB_SECURITY.md).

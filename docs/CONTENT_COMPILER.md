# Reviewed content compiler — first stage

> **Current direction (D006):** Per-entry manual approval and review-hash requirements are superseded. Use available, lawfully reusable material directly with source attribution. The active build is [DIRECT_LIBRARY.md](DIRECT_LIBRARY.md); older workflow details below are historical.

2026-12-01. Executable text-only build pipeline, not a complete release compiler. ChatGPT (GPT-6.2) implemented and tested this stage.

## Inputs

A dedicated directory of UTF-8 JSONL files, one object per line, one file per table name in [schema v1](../knowledge/schema/schema.sql). Missing collections are empty; unknown JSONL names and duplicate JSON object keys fail. Fields must match SQL columns exactly. IDs are lowercase ASCII namespaced identifiers; dates are canonical ISO dates; locale tags are restricted to lowercase two/three-letter language with optional uppercase two-letter region. JSON-valued columns contain serialized JSON. Schema, content and rules versions remain independent.

Source, entry and translation approval are separate. Approved records must carry nonempty review evidence; approved sources must carry a rights basis. These fields are mechanical requirements, not proof of actual rights or genuine review. Never invent approvals. The current draft prototype JSON is deliberately a different format and must not be reclassified as approved.

## Build behaviour

1. Load and validate all relational input in an isolated in-memory SQLite database.
2. Select only approved entries whose original and translation sources are approved, with approved translations. Exclude unused sources, unrelated themes and all draft/blocked text physically from the artifact.
3. Require a reviewed English original message as a candidate fallback and at least one theme for every included entry. Reject duplicate normalized texts in each locale, missing fragment metadata and dangling references.
4. Sort records deterministically, hash canonical serialized selected rows with SHA-256, write metadata and validate foreign keys, integrity and eligibility count in a temporary SQLite file.
5. Publish through a same-filesystem hard link only after successful validation. Refuse existing destination files. Filesystems without hard-link support will reject publication.

The schema lacks an independent approval record for symbols, calendar events, rule mappings and compatibility rules. The compiler deliberately rejects any input in these collections and approved templates until a safe schema and compatibility contract are developed. It does not silently drop such rules. Approved fragments may be stored but are not yet composed by a production runtime. No production source records have been approved; no production artifact is present.

## Usage (after reviewed input exists)

```sh
python3 tools/build_database.py --source content/reviewed --output wisdom.sqlite --content-version 1 --rules-version 1
python3 tools/test_build_database.py
python3 tools/test_prototype.py
```

The example source path is reserved for future reviewed JSONL data; it does not exist yet. Use a fresh output filename and an existing parent directory. No Python packages or internet required. Do not copy fixture output into mobile assets.

## Evidence and limits

Python 3.13.5 / SQLite 3.46.1 in the Linux development sandbox: nine new compiler tests passed (physical exclusion, byte-identical builds with reversed input order on the same runtime, missing fallback, missing rights, orphan, unsupported rules, no overwrite, duplicate text, duplicate JSON key); five existing prototype tests passed, including 1,000 synthetic outputs with 60 distinct texts. Exact tested code, schema and prototype inputs matched committed Git blob hashes. Reproducibility across different SQLite versions/platforms is not established.

Still required: source and cultural verification; real reviewed JSONL corpus; independent rule approval metadata; semantic compatibility and locale fallback validation; legal attribution notices; reviewed content quotas; mobile runtime and device verification. M2 remains in progress.

## Rule contract follow-up

Standalone typed validation and review-binding helpers now exist; see [rule review](RULE_REVIEW.md). They have not yet been integrated into this compiler. The text-only gate and existing rejection of rule/event/compatibility data and approved templates remain in force.

# Development tools

Planned deterministic database builder, schema/source validators and simulation tools. Development research is separate from the offline released app. Run `python3 tools/prototype.py --help` for the draft-only CLI; `python3 tools/test_prototype.py` runs its five tests. See [message prototype](../docs/MESSAGE_PROTOTYPE.md). Production compiler remains planned.

## Reviewed-text builder

`python3 tools/build_database.py --help` documents the strict reviewed JSONL build. See [compiler](../docs/CONTENT_COMPILER.md) for accepted inputs and restrictions. `python3 tools/test_build_database.py` runs synthetic tests. The draft demo is not a production source.

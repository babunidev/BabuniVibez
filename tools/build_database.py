"""Compile reviewed JSONL content into a local SQLite artifact; fail closed.

No network, no profile data. This is a development tool, not a rights reviewer.
"""
import argparse
import hashlib
import json
import re
import sqlite3
import tempfile
from contextlib import closing
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TABLES = ('traditions', 'sources', 'themes', 'symbols', 'symbol_rules',
          'symbol_themes', 'calendar_events', 'wisdom_entries', 'translations',
          'entry_themes', 'fragments', 'templates', 'compatibility_rules')
ID = re.compile(r'[a-z][a-z0-9_]*(?:\.[a-z0-9_]+)+\Z')
LOCALE = re.compile(r'[a-z]{2,3}(?:-[A-Z]{2})?\Z')
ROLES = {'observation', 'reflection', 'encouragement'}


def require(condition, detail):
    if not condition:
        raise ValueError(detail)


def unique_object(pairs):
    result = {}
    for key, value in pairs:
        require(key not in result, 'duplicate JSON key: ' + key)
        result[key] = value
    return result


def load(directory):
    result = {}
    require(directory.is_dir(), 'missing source directory')
    unexpected = {p.name for p in directory.glob('*.jsonl')} - {t+'.jsonl' for t in TABLES}
    require(not unexpected, 'unknown collections: ' + ', '.join(sorted(unexpected)))
    for table in TABLES:
        path = directory / (table + '.jsonl')
        rows = []
        if path.exists():
            for i, line in enumerate(path.read_text(encoding='utf-8').splitlines(), 1):
                if line.strip():
                    row = json.loads(line, object_pairs_hook=unique_object)
                    require(isinstance(row, dict), f'{path.name}:{i}: expected object')
                    rows.append(row)
        result[table] = rows
    return result


def validate_row(table, row, columns):
    require(set(row) == set(columns), f'{table}: unexpected or missing columns')
    for key, value in row.items():
        if value is None:
            require(table == 'sources' and key == 'tradition_id', f'{table}: null {key}')
        elif key == 'id' or key.endswith('_id'):
            require(isinstance(value, str) and ID.fullmatch(value), f'{table}: invalid ID {key}')
        elif key in ('version', 'weight'):
            require(type(value) is int and value > 0, f'{table}: invalid {key}')
        else:
            require(isinstance(value, str), f'{table}: expected text {key}')
            if key not in ('review_evidence', 'rights_basis'):
                require(bool(value.strip()), f'{table}: empty {key}')
            if key in ('date', 'start_date', 'end_date'):
                require(date.fromisoformat(value).isoformat() == value, f'{table}: noncanonical date')
            if key == 'locale':
                require(LOCALE.fullmatch(value), f'{table}: unsupported locale syntax')
            if key.endswith('_json'):
                obj = json.loads(value, object_pairs_hook=unique_object)
                if key == 'roles_json':
                    require(isinstance(obj, list) and 1 <= len(obj) <= 3 and all(isinstance(r,str) and r in ROLES for r in obj) and len(set(obj)) == len(obj), 'invalid template roles')
                else:
                    require(isinstance(obj, dict), f'{table}: expected JSON object')
    if row.get('status') == 'approved':
        require(bool(row['review_evidence'].strip()), f'{table}: missing approval evidence')
        if table == 'sources':
            require(bool(row['rights_basis'].strip()), 'approved source missing rights basis')


def insert(db, table, row, columns):
    db.execute(f'INSERT INTO {table} ({",".join(columns)}) VALUES ({",".join("?" for _ in columns)})',
               [row[k] for k in columns])


def compile_database(directory, output, content_version, rules_version):
    require(type(content_version) is int and content_version > 0 and type(rules_version) is int and rules_version > 0, 'positive integer versions required')
    data = load(directory)
    schema = (ROOT / 'knowledge/schema/schema.sql').read_text(encoding='utf-8')
    with closing(sqlite3.connect(':memory:')) as check:
        check.executescript(schema)
        columns = {t: [r[1] for r in check.execute(f'PRAGMA table_info({t})')] for t in TABLES}
        # Validate all rows, even those later excluded; require complete relational data.
        for table in TABLES:
            for row in data[table]:
                validate_row(table, row, columns[table])
                insert(check, table, row, columns[table])
        require(not check.execute('PRAGMA foreign_key_check').fetchall(), 'orphaned records')
    # Only reviewed textual records and reviewed sources may be emitted.
    approved_sources = {r['id'] for r in data['sources'] if r['status'] == 'approved'}
    approved_entries = {r['id'] for r in data['wisdom_entries'] if r['status'] == 'approved' and r['source_id'] in approved_sources}
    translations = [r for r in data['translations'] if r['status'] == 'approved' and r['entry_id'] in approved_entries and r['source_id'] in approved_sources]
    entry_ids = {r['entry_id'] for r in translations}
    entries = [r for r in data['wisdom_entries'] if r['id'] in entry_ids]
    kinds = {r['id']: r['kind'] for r in entries}
    # Require a full reviewed original fallback in English, with a theme.
    edges = [r for r in data['entry_themes'] if r['entry_id'] in entry_ids]
    themed = {r['entry_id'] for r in edges}
    require(entry_ids <= themed, 'eligible entry lacks theme')
    require(any(r['locale'] == 'en' and kinds[r['entry_id']] == 'original' for r in translations), 'no approved English original fallback')
    fragments = [r for r in data['fragments'] if r['entry_id'] in entry_ids]
    require({r['entry_id'] for r in fragments} == {k for k,v in kinds.items() if v == 'fragment'}, 'fragment metadata mismatch')
    seen = set()
    for r in translations:
        key = (r['locale'], ' '.join(r['text'].casefold().split()))
        require(key not in seen, 'duplicate eligible text')
        seen.add(key)
    # Symbol rules/events and compatibility rules have no independent approval column in v1.
    # Fail closed: defer all such tables until a reviewed rule contract exists.
    require(not any(data[t] for t in ('symbols','symbol_rules','symbol_themes','calendar_events','compatibility_rules')), 'rule/event compilation disabled pending review schema')
    require(not any(r['status']=='approved' for r in data['templates']), 'template compilation disabled pending compatibility validation')
    used_sources = {r['source_id'] for r in entries+translations}
    sources = [r for r in data['sources'] if r['id'] in used_sources]
    tradition_ids = {r['tradition_id'] for r in sources if r['tradition_id'] is not None}
    theme_ids = {r['theme_id'] for r in edges}
    selected = {t: [] for t in TABLES}
    selected.update(traditions=[r for r in data['traditions'] if r['id'] in tradition_ids], sources=sources,
                    themes=[r for r in data['themes'] if r['id'] in theme_ids], wisdom_entries=entries,
                    translations=translations, entry_themes=edges, fragments=fragments)
    for table in TABLES:
        selected[table].sort(key=lambda r: json.dumps(r, sort_keys=True, ensure_ascii=False))
    canonical = json.dumps(selected, sort_keys=True, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    content_hash = hashlib.sha256(canonical).hexdigest()
    output = Path(output)
    require(not output.exists(), 'refusing to overwrite existing artifact')
    require(output.parent.is_dir(), 'output parent must exist')
    # Stage in the output directory; publish only after validation.
    with tempfile.TemporaryDirectory(dir=output.parent) as temp:
        staged = Path(temp) / 'wisdom.sqlite'
        with closing(sqlite3.connect(staged)) as db:
            db.executescript(schema)
            for table in TABLES:
                for row in selected[table]:
                    insert(db, table, row, columns[table])
            db.executemany('INSERT INTO metadata VALUES (?,?)', sorted({'schema_version':'1','content_version':str(content_version),'rules_version':str(rules_version),'content_sha256':content_hash,'artifact_scope':'reviewed-text-only'}.items()))
            require(not db.execute('PRAGMA foreign_key_check').fetchall(), 'artifact foreign key failure')
            require(db.execute('SELECT count(*) FROM eligible_text').fetchone()[0] == len(translations), 'artifact eligibility mismatch')
            db.commit()
            require(db.execute('PRAGMA integrity_check').fetchone()[0] == 'ok', 'artifact integrity failure')
        # Hard link atomically fails if another process already created the destination.
        output.hardlink_to(staged)
    return {'content_sha256':content_hash,'entries':len(entries),'translations':len(translations),'scope':'reviewed-text-only'}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--content-version', type=int, required=True)
    parser.add_argument('--rules-version', type=int, required=True)
    args = parser.parse_args()
    try:
        print(json.dumps(compile_database(args.source, args.output, args.content_version, args.rules_version), sort_keys=True))
    except (ValueError, sqlite3.Error, OSError) as exc:
        parser.exit(1, f'Build rejected: {exc}\n')


if __name__ == '__main__':
    main()

"""Verify the bundled web data against the direct library exporter."""
import json
from export_web import export_web_data
from prototype import ROOT


def normalize(data):
    for row in data['templates']:
        row['roles_json'] = json.loads(row['roles_json'])
    for key in ('sources', 'themes', 'texts', 'templates'):
        data[key].sort(key=lambda row: row['id'])
    data['metadata'].sort(key=lambda row: row['key'])
    data['chinese_new_year'].sort(key=lambda row: row['year'])
    return data


def main():
    module = (ROOT / 'web/wisdom-data.mjs').read_text(encoding='utf-8')
    prefix = '// Generated from the canonical bundled library. Do not edit by hand.\nexport default '
    assert module.startswith(prefix)
    bundle = normalize(json.loads(module[len(prefix):].strip().removesuffix(';')))
    canonical = normalize(json.loads(json.dumps(export_web_data())))
    ids = {row['id'] for row in bundle['texts']}
    assert len(ids) == len(bundle['texts'])
    assert len(ids) >= 1000, 'Multilingual milestone regressed'
    sources = {row['id'] for row in bundle['sources']}
    themes = {row['id'] for row in bundle['themes']}
    assert len(themes) == 40
    assert all(row['source_id'] in sources and row['theme'] in themes
               and row['text'].strip() for row in bundle['texts'])
    reflection_pools = {(row['source_id'], row['theme'])
                        for row in bundle['texts'] if row['kind'] == 'adaptation'}
    assert all((row['source_id'], row['theme']) in reflection_pools
               for row in bundle['texts'] if row['kind'] == 'quote')
    assert set(bundle['translations']) == {'de', 'sv', 'fr', 'lt', 'es'}
    for locale in ('de', 'sv', 'fr', 'lt', 'es'):
        assert set(bundle['translations'][locale]) == ids
        assert all(isinstance(v, str) and v.strip() for v in bundle['translations'][locale].values())
    for key in canonical:
        assert canonical[key] == bundle[key], f'Web content differs from canonical export: {key}'
    print(f"PASS: canonical SQLite export matches bundled web data ({len(bundle['texts'])} texts)")


if __name__ == '__main__':
    main()

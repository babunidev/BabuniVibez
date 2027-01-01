"""Verify the bundled web data against the quotation library (D017)."""
import json
from export_web import PREFIX, module
from library import build
from prototype import ROOT, ALL_THEMES
from quotes import LOCALES


def main():
    text = (ROOT / 'web/wisdom-data.mjs').read_text(encoding='utf-8')
    assert text == module(), 'web/wisdom-data.mjs is stale: regenerate it with tools/export_web.py'
    bundle = json.loads(text[len(PREFIX):].strip().removesuffix(';'))
    assert bundle == json.loads(json.dumps(build()))
    sources = {s['id']: s for s in bundle['sources']}
    quotes = bundle['quotes']
    assert quotes and len({q['id'] for q in quotes}) == len(quotes)
    assert {'texts', 'templates', 'translations'}.isdisjoint(bundle), 'generated-text structures are gone'
    for q in quotes:
        assert q['theme'] in ALL_THEMES and q['work'] in sources and set(q['versions']) == set(LOCALES)
        sourced = {loc for loc, v in q['versions'].items() if 'source' in v}
        if 'original_text' in q:  # a verified original in a language the app does not show
            o = q['original_text']
            assert q['original'] not in LOCALES and o['text'].strip() and sources[o['source']]['language'] == q['original'], q['id']
            sourced.add(q['original'])
        assert sourced, q['id']
        for loc, v in q['versions'].items():
            assert v['text'].strip()
            assert ('source' in v and sources[v['source']]['language'] == loc) or \
                (v.get('ai') and v.get('from') in sourced), (q['id'], loc)
    blob = json.dumps(bundle, ensure_ascii=False)
    assert 'ChatGPT' not in blob and 'original.babunivibez' not in blob
    ai = sum('ai' in v for q in quotes for v in q['versions'].values())
    print(f'PASS: bundled web data matches the quotation library ({len(quotes)} quotations, '
          f'{len({q["theme"] for q in quotes})} themes, {len(sources)} sources, {ai} marked AI translations)')


if __name__ == '__main__':
    main()

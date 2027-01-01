"""Offline quotation library and the Python reference for the daily choice (D017).

The library holds only quotations taken word for word from recorded public-domain editions
(content/quotes/, checked by tools/quotes.py). The web engine (web/engine.mjs) mirrors daily().
"""
import argparse
import json
from datetime import date
from prototype import ROOT, THEMES, ALL_THEMES, RELATED, WEST, ANIMALS, ELEMENTS, Draw, digest
from quotes import LOCALES, load, check

CONTENT_VERSION = '18'
RULES_VERSION = '4'
SCHEMA_VERSION = '3'


def build():
    """Return the complete library as plain data, in a stable order."""
    sources, quotes = load()
    errors = check(sources, quotes, set(ALL_THEMES))
    if errors:
        raise ValueError('invalid quotation library: ' + '; '.join(errors[:5]))
    calendar = json.loads((ROOT/'knowledge/chinese_new_year.json').read_text(encoding='utf-8'))
    used = {q['work'] for q in quotes} | {v['source'] for q in quotes for v in q['versions'].values() if 'source' in v} | \
        {q['original_text']['source'] for q in quotes if q.get('original_text')}
    return {
        'metadata': [{'key': 'schema_version', 'value': SCHEMA_VERSION},
                     {'key': 'content_version', 'value': CONTENT_VERSION},
                     {'key': 'rules_version', 'value': RULES_VERSION}],
        'sources': [{k: sources[i][k] for k in ('id', 'author', 'title', 'tradition', 'edition', 'language', 'url', 'rights', 'i18n')
                     if k in sources[i]} for i in sorted(used)] + [{
            'id': calendar['source'], 'author': 'ChineseZodiac.com', 'title': 'Chinese New Year dates',
            'tradition': 'Chinese lunisolar calendar', 'edition': '1901–2100 plus 1900 context', 'language': 'en',
            'url': calendar['reference'], 'rights': ' '.join(calendar[k] for k in ('attribution', 'license', 'adaptation'))}],
        'quotes': [{k: q[k] for k in ('id', 'theme', 'work', 'locator', 'original', 'original_text', 'versions') if k in q}
                   for q in sorted(quotes, key=lambda q: q['id'])],
        'chinese_new_year': [{'year': int(y), 'month_day': d} for y, d in sorted(calendar['dates'].items())],
        'symbolism': dict(base_themes=THEMES, all_themes=ALL_THEMES, related=RELATED,
                          western=WEST, animals=ANIMALS, elements=ELEMENTS),
    }


def profile(library, day):
    n = day.month*100+day.day
    sign, theme = 'capricorn', 'patience'
    for boundary, name, topic in WEST:
        if n >= boundary:
            sign, theme = name, topic
    number = 1+(sum(int(c) for c in day.isoformat() if c.isdigit())-1) % 9
    topics = [THEMES[day.weekday()], THEMES[number-1], THEMES[day.month-1], theme]
    boundary = {r['year']: r['month_day'] for r in library['chinese_new_year']}.get(day.year)
    animal = element = None
    if boundary:
        year = day.year-(day.strftime('%m-%d') < boundary)
        animal = ANIMALS[(year-1984) % 12]
        element = ELEMENTS[((year-1984) % 10)//2]
        topics.extend([THEMES[(year-1984) % 12], THEMES[((year-1984) % 10)//2+7]])
    return {'western': sign, 'chinese': animal, 'element': element, 'weekday': day.isoweekday(),
            'number': number, 'themes': sorted(set(topics) | {t for topic in topics for t in RELATED[topic]})}


def daily(library, birth, day, seed, locale='en'):
    """Choose a theme (birthday and day themes weigh more), then one quotation of that theme."""
    if locale not in LOCALES:
        locale = 'en'
    meta = {r['key']: r['value'] for r in library['metadata']}
    rng = Draw(digest(birth, day, seed, int(meta['rules_version']), int(meta['content_version'])))
    b, d = profile(library, date.fromisoformat(birth)), profile(library, date.fromisoformat(day))
    themes = sorted({q['theme'] for q in library['quotes']})
    theme = rng.choose(themes, [2+4*(t in b['themes'])+3*(t in d['themes']) for t in themes])
    quote = rng.choose([q for q in library['quotes'] if q['theme'] == theme])
    version = quote['versions'][locale]
    return {'id': quote['id'], 'theme': theme, 'locale': locale, 'quote': version['text'],
            'work': quote['work'], 'locator': quote['locator'],
            'wording': version.get('source'), 'ai': version.get('ai'), 'from': version.get('from')}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--birth', required=True, help='synthetic ISO birth date')
    parser.add_argument('--day', required=True)
    parser.add_argument('--seed', required=True)
    parser.add_argument('--locale', default='en', choices=LOCALES)
    args = parser.parse_args()
    print(json.dumps(daily(build(), args.birth, args.day, args.seed, args.locale), ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()

"""M2 offline development prototype; draft content, never a release builder."""
import argparse
import hashlib
import json
import sqlite3
from collections import Counter
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
# Factual boundary subset adapted from ChineseZodiac.com, CC BY 4.0.
# https://chinesezodiac.com/data/chinese-calendar (see docs/MESSAGE_PROTOTYPE.md)
NEW_YEAR = dict(zip(range(1975, 2031), (
    '0211 0131 0218 0207 0128 0216 0205 0125 0213 0202 0220 0209 0129 0217 0206 '
    '0127 0215 0204 0123 0210 0131 0219 0207 0128 0216 0205 0124 0212 0201 0122 '
    '0209 0129 0218 0207 0126 0214 0203 0123 0210 0131 0219 0208 0128 0216 0205 '
    '0125 0212 0201 0122 0210 0129 0217 0206 0126 0213 0203').split()))
ANIMALS = 'rat ox tiger rabbit dragon snake horse goat monkey rooster dog pig'.split()
ELEMENTS = 'wood fire earth metal water'.split()
THEMES = 'courage patience kindness balance curiosity renewal rest gratitude creativity hope clarity connection'.split()
RELATED = dict(zip(THEMES, (
    'resilience confidence perseverance', 'acceptance moderation humility',
    'compassion forgiveness generosity', 'harmony simplicity self_respect',
    'wonder learning', 'change growth', 'peace presence', 'joy optimism',
    'freedom flexibility', 'purpose trust', 'integrity understanding', 'friendship belonging')))
RELATED = {k: v.split() for k,v in RELATED.items()}
ALL_THEMES = sorted(set(THEMES) | {t for group in RELATED.values() for t in group})
TEMPLATES = [
    ['observation','encouragement'], ['reflection','encouragement'],
    ['observation','reflection','encouragement'], ['reflection'],
    ['encouragement'], ['observation','reflection'], ['encouragement','reflection'],
    ['reflection','observation','encouragement'], ['encouragement','observation','reflection'],
    ['observation','encouragement'],  # short variant: 120-character cap
]
WEST = [(120,'aquarius','curiosity'),(219,'pisces','kindness'),(321,'aries','courage'),(420,'taurus','patience'),(521,'gemini','creativity'),(621,'cancer','connection'),(723,'leo','hope'),(823,'virgo','clarity'),(923,'libra','balance'),(1023,'scorpio','renewal'),(1122,'sagittarius','curiosity'),(1222,'capricorn','patience')]


def profile(value):
    n = value.month * 100 + value.day
    sign, theme = 'capricorn', 'patience'
    for boundary, name, topic in WEST:
        if n >= boundary:
            sign, theme = name, topic
    # Omit approximate sign on the transition date and its adjacent dates.
    if any(abs((value - date(value.year, b//100, b%100)).days) <= 1 for b, _, _ in WEST):
        sign, theme = None, None
    digits = sum(int(c) for c in value.isoformat() if c.isdigit())
    number = 1 + (digits - 1) % 9
    topics = [THEMES[value.weekday()], THEMES[number-1], THEMES[(value.month-1) % len(THEMES)]]
    if theme:
        topics.append(theme)
    animal = element = None
    if value.year in NEW_YEAR:
        boundary = NEW_YEAR[value.year]
        if value.strftime('%m%d') != boundary:
            year = value.year - (value.strftime('%m%d') < boundary)
            if year in NEW_YEAR:
                animal = ANIMALS[(year-1984) % 12]
                element = ELEMENTS[((year-1984) % 10)//2]
                topics.extend([THEMES[(year-1984) % 12], THEMES[((year-1984) % 10)//2 + 7]])
    return {'western': sign, 'chinese': animal, 'element': element, 'weekday': value.isoweekday(), 'number': number, 'themes': sorted(set(topics) | {t for topic in topics for t in RELATED[topic]})}


def digest(birth, day, seed, rules=1, content=1):
    if len(seed) != 32 or any(c not in '0123456789abcdef' for c in seed):
        raise ValueError('seed must be 32 lowercase hexadecimal characters')
    b, d = date.fromisoformat(birth), date.fromisoformat(day)
    if b.isoformat() != birth or d.isoformat() != day or not date(1901,1,1) <= b <= d <= date(2100,12,31):
        raise ValueError('invalid or unsupported date')
    if any(type(v) is not int or v < 1 for v in (rules, content)):
        raise ValueError('positive integer versions required')
    return hashlib.sha256(f'BV1|{birth}|{day}|{seed}|{rules}|{content}'.encode('ascii')).digest()


class Draw:
    def __init__(self, value):
        self.value, self.counter = value, 0

    def choose(self, items, weights=None):
        weights = [1]*len(items) if weights is None else weights
        total = sum(weights)
        if not 0 < total <= 2**64 or len(items) != len(weights) or min(weights) < 0:
            raise ValueError('invalid weights')
        limit = 2**64 - 2**64 % total
        while True:
            n = int.from_bytes(hashlib.sha256(self.value + self.counter.to_bytes(4,'big')).digest()[:8], 'big')
            self.counter += 1
            if n < limit:
                break
        n %= total
        for item, weight in zip(items, weights):
            if n < weight:
                return item
            n -= weight
        raise AssertionError('unreachable')


def compile_fixture():
    """Compile draft-only text into an ephemeral DB; never mark it approved."""
    db = sqlite3.connect(':memory:')
    db.executescript((ROOT/'knowledge/schema/schema.sql').read_text(encoding='utf-8'))
    db.execute("INSERT INTO sources VALUES ('draft.original',NULL,'M2 draft text','1','BabuniVibez / ChatGPT','content/prototype.json; content/prototype_expansion.psv','original draft; review pending','','draft')")
    data = json.loads((ROOT/'content/prototype.json').read_text(encoding='utf-8'))
    if sorted(data) != sorted(THEMES):
        raise ValueError('base theme mismatch')
    for group in data.values():
        for role in ('observation','reflection','encouragement'):
            group[role] = [group[role]]
    expanded = set()
    for line in (ROOT/'content/prototype_expansion.psv').read_text(encoding='utf-8').splitlines():
        if not line or line.startswith('#'):
            continue
        theme, *values = line.split('|')
        if theme in expanded:
            raise ValueError('duplicate expansion theme')
        expanded.add(theme)
        if theme in THEMES and len(values) == 2:
            data[theme]['messages'].append(values[0])
            data[theme]['reflection'].append(values[1])
        elif theme not in data and len(values) == 8:
            definition, m1, m2, m3, obs, ref, enc, extra = values
            data[theme] = dict(definition=definition, messages=[m1,m2,m3],
                               observation=[obs], reflection=[ref,extra], encouragement=[enc])
        else:
            raise ValueError('invalid expansion row')
    if sorted(data) != ALL_THEMES or expanded != set(ALL_THEMES):
        raise ValueError('expanded theme mismatch')
    seen = set()
    for theme, group in sorted(data.items()):
        if set(group) != {'definition','messages','observation','reflection','encouragement'} or [len(group[r]) for r in ('messages','observation','reflection','encouragement')] != [3,1,2,1]:
            raise ValueError('invalid content group')
        db.execute('INSERT INTO themes VALUES (?,?)', ('theme.'+theme,group['definition']))
        for role in ('messages','observation','reflection','encouragement'):
            texts = group[role]
            for i, text in enumerate(texts):
                if not isinstance(text,str) or not text.strip() or text != text.strip() or not text.endswith('.') or text.casefold() in seen:
                    raise ValueError('invalid or duplicate draft text')
                seen.add(text.casefold())
                key = f'draft.{theme}.{role}.{i}'
                kind = 'original' if role == 'messages' else 'fragment'
                db.execute('INSERT INTO wisdom_entries VALUES (?,?,?,?,?,?,?)',(key,'draft.original',kind,'draft','','gentle',1))
                db.execute('INSERT INTO translations VALUES (?,?,?,?,?,?)',(key,'en',text,'draft.original','draft',''))
                db.execute('INSERT INTO entry_themes VALUES (?,?)',(key,'theme.'+theme))
                if kind == 'fragment':
                    db.execute('INSERT INTO fragments VALUES (?,?,?,?)',(key,role,'{"unit":"sentence"}',theme))
    for i, roles in enumerate(TEMPLATES):
        db.execute('INSERT INTO templates VALUES (?,?,?,?,?)',(f'draft.template.{i}','en',json.dumps(roles),'draft',''))
    db.commit()
    assert not db.execute('PRAGMA foreign_key_check').fetchall()
    assert db.execute('SELECT count(*) FROM eligible_text').fetchone()[0] == 0
    return db


def message(db,birth,day,seed):
    random = Draw(digest(birth,day,seed,2,2))
    b, d = profile(date.fromisoformat(birth)), profile(date.fromisoformat(day))
    themes = ALL_THEMES
    # Editorial experimental weights, not a claim about personality.
    theme = random.choose(themes,[2+4*(t in b['themes'])+3*(t in d['themes']) for t in themes])
    rows = db.execute("SELECT e.id,t.text,f.role FROM wisdom_entries e JOIN translations t ON t.entry_id=e.id JOIN entry_themes et ON et.entry_id=e.id LEFT JOIN fragments f ON f.entry_id=e.id WHERE et.theme_id=? AND e.status='draft' AND t.status='draft' AND t.locale='en' ORDER BY e.id",('theme.'+theme,)).fetchall()
    complete = [r for r in rows if r[2] is None]
    templates = db.execute("SELECT id,roles_json FROM templates WHERE status='draft' AND locale='en' ORDER BY id").fetchall()
    if random.choose(['compose','complete'],[60,40]) == 'compose':
        template, roles = random.choose(templates)
        selected = [random.choose([r for r in rows if r[2]==role]) for role in json.loads(roles)]
        text = ' '.join(r[1] for r in selected)
        if len(text) > (120 if template == 'draft.template.9' else 300):
            selected = [random.choose(complete)]
            template = 'fallback'
    else:
        selected = [random.choose(complete)]
        template = 'complete'
    return {'draft':True,'theme':theme,'template':template,'ids':[r[0] for r in selected],'text':' '.join(r[1] for r in selected)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--birth',required=True,help='synthetic ISO birth date')
    parser.add_argument('--day',required=True,help='ISO message date')
    parser.add_argument('--seed',required=True,help='synthetic 128-bit seed in lowercase hex')
    args = parser.parse_args()
    with compile_fixture() as db:
        print(json.dumps(message(db,args.birth,args.day,args.seed),ensure_ascii=False,indent=2))


if __name__ == '__main__':
    main()

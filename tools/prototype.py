"""Symbolic constants and the deterministic draw shared by the Python reference (tools/library.py)."""
import hashlib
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

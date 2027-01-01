"""Quotation library (D017): load, check and verify content/quotes/*.json.

Every daily message is a quotation taken word for word from a recorded, public-domain edition.
Each quotation has a version in every app language. A version is either
  {"text": ..., "source": <source id>}   wording found verbatim in that source's text_url, or
  {"text": ..., "ai": <model>, "from": <locale>}   a marked AI translation of a verified version.
A quotation whose original language is not an app language may carry that verified original as
  "original_text": {"text": ..., "source": <source id in that language>}
and its versions may then be AI translations "from" the original language.
An obvious misprint or scan error in the edition may be corrected openly (D019):
  "corrections": [{"printed": <as in the edition>, "reads": <as in the quotation>}]
verify then looks for the wording with each reading put back as printed.

  python3 tools/quotes.py check    structure only, offline (CI)
  python3 tools/quotes.py verify   also finds every sourced wording in its downloaded text
  python3 tools/quotes.py coverage lists the countries (content/countries.json) with and without quotations
Downloads are cached in ~/.cache/babunivibez/sources/.
"""
import hashlib
import html
import json
import re
import subprocess
import sys
import time
import unicodedata
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LOCALES = ('en', 'de', 'sv', 'fr', 'lt', 'es')
CACHE = Path.home() / '.cache' / 'babunivibez' / 'sources'
COUNTRIES = json.loads((ROOT / 'content' / 'countries.json').read_text(encoding='utf-8'))['countries']
SOURCE_KEYS = ('id', 'author', 'title', 'tradition', 'edition', 'language', 'url', 'text_url', 'rights')


def load():
    sources, quotes = {}, []
    for path in sorted((ROOT / 'content' / 'quotes').glob('*.json')):
        data = json.loads(path.read_text(encoding='utf-8'))
        for s in data['sources']:
            if s['id'] in sources:
                raise ValueError(f'{path.name}: duplicate source {s["id"]}')
            sources[s['id']] = s
        quotes.extend(dict(q, file=path.name) for q in data['quotes'])
    return sources, quotes


def check(sources, quotes, themes):
    errors = []
    for s in sources.values():
        missing = [k for k in SOURCE_KEYS if not isinstance(s.get(k), str) or not s[k].strip()]
        if missing:
            errors.append(f'source {s.get("id")}: missing {missing}')
        for loc, fields in (s.get('i18n') or {}).items():
            if loc not in LOCALES[1:] or not set(fields) <= {'author', 'title', 'tradition', 'edition', 'rights'} or \
                    not all(isinstance(v, str) and v.strip() for v in fields.values()):
                errors.append(f'source {s.get("id")}: invalid i18n for {loc}')
    seen = set()
    for q in quotes:
        where = f'{q.get("file")}:{q.get("id")}'
        if q.get('id') in seen:
            errors.append(f'{where}: duplicate id')
        seen.add(q.get('id'))
        if q.get('theme') not in themes:
            errors.append(f'{where}: unknown theme {q.get("theme")}')
        if q.get('work') not in sources:
            errors.append(f'{where}: unknown work {q.get("work")}')
        if not isinstance(q.get('locator'), str) or not q['locator'].strip():
            errors.append(f'{where}: missing locator')
        if not isinstance(q.get('original'), str) or not q['original']:
            errors.append(f'{where}: missing original language')
        origin = q.get('origin')
        if not isinstance(origin, list) or not origin or not all(c in COUNTRIES for c in origin):
            errors.append(f'{where}: origin must list country codes from content/countries.json')
        versions = q.get('versions') or {}
        if set(versions) != set(LOCALES):
            errors.append(f'{where}: versions must be exactly {LOCALES}, got {sorted(versions)}')
            continue
        sourced = {loc for loc, v in versions.items() if 'source' in v}
        original = q.get('original_text')
        if original is not None:
            s = sources.get(original.get('source')) if isinstance(original, dict) else None
            if q.get('original') in LOCALES or not s or s.get('language') != q.get('original') or \
                    not isinstance(original.get('text'), str) or not original['text'].strip():
                errors.append(f'{where}: original_text needs text and a source in the original language {q.get("original")}')
            else:
                sourced = sourced | {q['original']}
        if not sourced:
            errors.append(f'{where}: no verified wording')
        if q.get('original') in LOCALES and q['original'] not in sourced:
            errors.append(f'{where}: original {q["original"]} wording must come from a source')
        fixes = q.get('corrections')
        if fixes is not None:
            texts = [v.get('text') or '' for v in versions.values() if 'source' in v] + [(original or {}).get('text') or '']
            if not isinstance(fixes, list) or not fixes or not all(
                    isinstance(f, dict) and set(f) == {'printed', 'reads'} and all(isinstance(f[k], str) and f[k].strip() for k in f)
                    and f['printed'] != f['reads'] and any(f['reads'] in t for t in texts) for f in fixes):
                errors.append(f'{where}: corrections must be a list of {{"printed", "reads"}} whose reading occurs in a sourced wording')
        for loc, v in versions.items():
            if not isinstance(v.get('text'), str) or not v['text'].strip():
                errors.append(f'{where}.{loc}: empty text')
            if ('source' in v) == ('ai' in v):
                errors.append(f'{where}.{loc}: needs exactly one of source or ai')
            elif 'source' in v:
                s = sources.get(v['source'])
                if not s:
                    errors.append(f'{where}.{loc}: unknown source {v["source"]}')
                elif s.get('language') != loc:
                    errors.append(f'{where}.{loc}: source {s["id"]} is in {s.get("language")}')
            elif not v.get('ai') or v.get('from') not in sourced:
                errors.append(f'{where}.{loc}: AI translation must name its model and a verified "from" version')
    return errors


def normalize(text):
    text = unicodedata.normalize('NFKC', html.unescape(text)).replace('\u00ad', '')
    # Old German print: a small e above a vowel (oͤ) is the umlaut (ö); NFKC already turns ſ into s.
    text = unicodedata.normalize('NFC', re.sub(r'([aouAOU])\u0364', '\\1\u0308', text))
    # Typography only: quote marks, dash styles, italics underscores and spacing may differ from the edition.
    # Quote marks are dropped altogether: old prints repeat them at the start of every quoted line.
    text = re.sub(r"[\u2018\u2019\u201a\u201b\u2032`´\u201c\u201d\u201e\u201f\u00ab\u00bb\u2033\u2039\u203a\"']", '', text)
    text = re.sub(r'\s*(?:[\u2012-\u2015]|--+)\s*', ' - ', text)
    text = re.sub(r'[\u2010\u2011\u2212]', '-', text)
    text = text.replace('_', '')
    text = re.sub(r'\s+([,;:.!?])', r'\1', text)
    return re.sub(r'\s+', ' ', text).strip().casefold()


def fetch(url):
    CACHE.mkdir(parents=True, exist_ok=True)
    path = CACHE / (hashlib.sha256(url.encode()).hexdigest()[:24] + '.txt')
    if not path.exists():
        request = urllib.request.Request(url, headers={'User-Agent': 'BabuniVibez source check'})
        for attempt in range(4):  # archives sometimes answer 5xx for a moment
            try:
                with urllib.request.urlopen(request, timeout=90) as response:
                    raw = response.read()
                break
            except urllib.error.HTTPError as error:
                if error.code < 500 or attempt == 3:
                    raise
                time.sleep(10 * (attempt + 1))
        if raw.startswith(b'%PDF'):  # modern editions (D019) are often PDFs; needs poppler's pdftotext
            # Both the layout order and the raw order: tables otherwise interleave their columns.
            raw = b'\n'.join(subprocess.run(['pdftotext', *mode, '-enc', 'UTF-8', '-', '-'], input=raw, capture_output=True,
                                             check=True).stdout for mode in ([], ['-raw']))
        try:
            text = raw.decode('utf-8')
        except UnicodeDecodeError:  # older web pages in Latin-1
            text = raw.decode('cp1252', errors='replace')
        if '<html' in text[:2000].lower():
            text = re.sub(r'(?is)<(script|style)\b.*?</\1>', ' ', text)
            text = re.sub(r'(?s)<[^>]+>', ' ', text)
        path.write_text(text, encoding='utf-8')
    raw = path.read_text(encoding='utf-8')
    if 'wikisource.org/' in url:  # wikitext and rendered pages keep <br>, <i> and similar markup
        raw = re.sub(r'(?s)<[^>]+>', ' ', raw)
        raw = re.sub(r'(?m)^[ \t]*:+', '', raw)  # wikitext indents verse lines with ":"
    # Scans break words across lines ("predeces-\nsors"); the rejoined text is checked as well.
    joined = re.sub(r'(?<=[^\W\d_])-[ \t]*\r?\n\s*(?=[^\W\d_])', '', raw)
    return normalize(raw) + ('\n' + normalize(joined) if joined != raw else '')


def verify(sources, quotes):
    texts, errors, checked = {}, [], 0
    for q in quotes:
        items = list(q['versions'].items())
        if q.get('original_text'):
            items.append((q['original'], q['original_text']))
        for loc, v in items:
            if 'source' not in v:
                continue
            url = sources[v['source']]['text_url']
            if url not in texts:
                texts[url] = fetch(url)
            text = v['text']
            for fix in q.get('corrections') or []:  # D019: an obvious misprint or scan error, corrected openly
                text = text.replace(fix['reads'], fix['printed'])
            wording = normalize(text).strip(" .,;:!?-")
            checked += 1
            if wording not in texts[url]:
                errors.append(f'{q["file"]}:{q["id"]}.{loc}: not found verbatim in {url}: {v["text"][:80]}')
    return checked, errors


def coverage(quotes):
    counts = {c: 0 for c in COUNTRIES}
    for q in quotes:
        for c in q['origin']:
            counts[c] += 1
    covered = {c: n for c, n in counts.items() if n}
    missing = sorted((c for c, n in counts.items() if not n), key=COUNTRIES.get)
    lines = [f'{len(covered)} of {len(COUNTRIES)} countries have quotations:']
    lines += [f'  {COUNTRIES[c]} ({c}): {n}' for c, n in sorted(covered.items(), key=lambda x: COUNTRIES[x[0]])]
    lines.append(f'{len(missing)} without: ' + ', '.join(COUNTRIES[c] for c in missing))
    return '\n'.join(lines)


def main():
    sys.path.insert(0, str(ROOT / 'tools'))
    from prototype import ALL_THEMES
    command = sys.argv[1] if len(sys.argv) > 1 else 'check'
    sources, quotes = load()
    errors = check(sources, quotes, set(ALL_THEMES))
    if command == 'coverage' and not errors:
        print(coverage(quotes))
        return
    if command == 'verify' and not errors:
        checked, errors = verify(sources, quotes)
        summary = f'{checked} sourced wordings found verbatim in {len({sources[v["source"]]["text_url"] for q in quotes for v in [*q["versions"].values(), q.get("original_text") or {}] if "source" in v})} texts'
    else:
        summary = 'structure'
    for error in errors:
        print('FAIL', error)
    if errors:
        sys.exit(1)
    ai = sum('ai' in v for q in quotes for v in q['versions'].values())
    print(f'PASS: {len(quotes)} quotations, {len(sources)} sources, {ai} marked AI translations; {summary}')


if __name__ == '__main__':
    main()

"""M2 declarative rule and template contract. No network or personal storage."""
import hashlib
import json
from datetime import date
from itertools import product

ROLES = ('observation', 'reflection', 'encouragement')


def require(ok, message):
    if not ok:
        raise ValueError(message)


def row_digest(row):
    payload = json.dumps(row, sort_keys=True, ensure_ascii=False,
                         separators=(',', ':'), allow_nan=False)
    return hashlib.sha256(payload.encode('utf-8')).hexdigest()


def review_matches(row, review):
    """An approval is bound to the exact reviewed row, not just its ID."""
    return (review.get('status') == 'approved'
            and review.get('sha256') == row_digest(row)
            and all(isinstance(review.get(k), str) and review[k].strip()
                    for k in ('reviewer', 'evidence', 'source_id')))


def iso(value):
    require(isinstance(value, str), 'expected ISO date')
    parsed = date.fromisoformat(value)
    require(parsed.isoformat() == value, 'noncanonical date')
    return parsed


def validate_rule(rule):
    """Whitelist typed, date-only rules. No executable expressions."""
    kind = rule.get('kind')
    if kind == 'weekday':
        require(set(rule) == {'kind', 'value'} and type(rule['value']) is int
                and 1 <= rule['value'] <= 7, 'invalid weekday')
    elif kind == 'digit_sum':
        require(set(rule) == {'kind', 'value'} and type(rule['value']) is int
                and 1 <= rule['value'] <= 9, 'invalid digit sum')
    elif kind == 'month':
        require(set(rule) == {'kind', 'value'} and type(rule['value']) is int
                and 1 <= rule['value'] <= 12, 'invalid month')
    elif kind == 'annual_band':
        require(set(rule) == {'kind', 'start', 'end', 'omit_boundary_days'}, 'invalid annual band fields')
        for key in ('start', 'end'):
            require(isinstance(rule[key], str), 'invalid month-day')
            iso('2000-' + rule[key])
        require(rule['start'] != rule['end'] and type(rule['omit_boundary_days']) is int
                and 0 <= rule['omit_boundary_days'] <= 3, 'invalid annual band')
    elif kind == 'date_interval':
        require(set(rule) == {'kind', 'start', 'end'}, 'invalid interval fields')
        require(iso(rule['start']) <= iso(rule['end']), 'reversed interval')
    else:
        raise ValueError('unsupported rule kind')
    return rule


def matches(rule, day):
    validate_rule(rule)
    if not isinstance(day, date):
        day = iso(day)
    kind = rule['kind']
    if kind == 'weekday':
        return day.isoweekday() == rule['value']
    if kind == 'digit_sum':
        return 1 + (sum(int(c) for c in day.isoformat() if c.isdigit()) - 1) % 9 == rule['value']
    if kind == 'month':
        return day.month == rule['value']
    if kind == 'date_interval':
        return iso(rule['start']) <= day <= iso(rule['end'])
    # Leap-year reference gives a cyclic month-day coordinate independent of birth year.
    ref = date(2000, day.month, day.day).timetuple().tm_yday
    start = iso('2000-' + rule['start']).timetuple().tm_yday
    end = iso('2000-' + rule['end']).timetuple().tm_yday
    width, pos = (end - start) % 366, (ref - start) % 366
    return pos <= width and min(pos, width-pos) >= rule['omit_boundary_days']


def validate_template(template, fragments):
    """Require at least one same-theme, same-locale compatible composition.

    Call with independently approved fragment records only. This mechanical
    check cannot establish literary quality or authenticity of approval.
    """
    roles = template.get('roles')
    cap = template.get('max_chars')
    locale = template.get('locale')
    require(isinstance(roles, list) and 1 <= len(roles) <= 3
            and all(r in ROLES for r in roles) and len(set(roles)) == len(roles), 'invalid roles')
    require(type(cap) is int and 1 <= cap <= 300, 'invalid character limit')
    require(isinstance(locale, str) and bool(locale), 'invalid locale')
    candidates = [f for f in fragments if f.get('locale') == locale]
    for f in candidates:
        require(f.get('role') in ROLES and isinstance(f.get('text'), str)
                and bool(f['text'].strip()) and isinstance(f.get('theme'), str)
                and bool(f['theme']) and f.get('unit') == 'sentence', 'invalid fragment')
    themes = sorted({f['theme'] for f in candidates})
    for theme in themes:
        pools = [[f for f in candidates if f['theme'] == theme and f['role'] == role] for role in roles]
        # Distinct role pools imply distinct entries when IDs are unique.
        for combo in product(*pools):
            if len({f['id'] for f in combo}) != len(combo):
                continue
            if len({f['text'].strip().casefold() for f in combo}) != len(combo):
                continue
            if len(' '.join(f['text'] for f in combo)) <= cap:
                return True
    raise ValueError('no compatible same-theme composition')

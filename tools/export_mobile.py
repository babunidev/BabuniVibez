"""Export the complete local library and symbolic constants for a mobile client."""
import argparse
import json
from contextlib import closing
from pathlib import Path
from library import build
from prototype import THEMES, ALL_THEMES, RELATED, WEST, ANIMALS, ELEMENTS


def export():
    with closing(build()) as db:
        db.row_factory = __import__('sqlite3').Row
        result = {table: [dict(row) for row in db.execute(f'SELECT * FROM {table} ORDER BY {key}')]
                  for table,key in [('sources','id'),('themes','id'),('texts','id'),
                                    ('templates','id'),('chinese_new_year','year'),('metadata','key')]}
    result['symbolism'] = dict(base_themes=THEMES, all_themes=ALL_THEMES,
                              related=RELATED, western=WEST, animals=ANIMALS, elements=ELEMENTS)
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with args.output.open('x', encoding='utf-8') as out:
        json.dump(export(), out, ensure_ascii=False, sort_keys=True, separators=(',', ':'))
        out.write('\n')

"""Build the public web data module from the quotation library, without user data."""
import argparse
import json
from pathlib import Path
from library import build

PREFIX = '// Generated from content/quotes by tools/export_web.py. Do not edit by hand.\nexport default '


def module():
    return PREFIX + json.dumps(build(), ensure_ascii=False, separators=(',', ':')) + ';\n'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path, help='fresh destination path')
    args = parser.parse_args()
    with args.output.open('x', encoding='utf-8') as out:
        out.write(module())


if __name__ == '__main__':
    main()

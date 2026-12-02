"""Build the public web data module from the canonical library, without user data."""
import argparse
import json
from pathlib import Path
from export_mobile import export
from prototype import ROOT


def export_web_data():
    data = export()
    data['translations'] = json.loads((ROOT / 'content/web_translations.json').read_text(encoding='utf-8'))
    return data


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path, help='fresh destination path')
    args = parser.parse_args()
    data = export_web_data()
    module = ('// Generated from the canonical bundled library. Do not edit by hand.\n'
              'export default ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
    with args.output.open('x', encoding='utf-8') as out:
        out.write(module)


if __name__ == '__main__':
    main()

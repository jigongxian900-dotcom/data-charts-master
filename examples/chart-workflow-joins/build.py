"""Build the offline chart and workflow composition examples."""

import argparse
from base64 import b64encode
import json
from pathlib import Path
import re
import sys


HERE = Path(__file__).resolve().parent
ASSETS = HERE.parents[1] / 'assets'
sys.path.insert(0, str(HERE.parents[1] / 'scripts'))
from chart_html import theme_css


def build(theme='tidal'):
    source = json.loads((HERE / 'source.json').read_text(encoding='utf-8'))
    data = json.dumps(source, ensure_ascii=False, allow_nan=False)
    replacements = {
        'DATA': data.replace('<', '\\u003c'),
        'THEME': theme_css(theme),
        'URL': 'data:application/json;base64,' + b64encode(data.encode()).decode(),
        'MOTION': (ASSETS / 'chart-motion.js').read_text(encoding='utf-8'),
        'SCRIPT': (HERE / 'view.js').read_text(encoding='utf-8'),
    }
    template = (HERE / 'template.html').read_text(encoding='utf-8')
    return re.sub(r'@@([A-Z]+)@@', lambda match: replacements[match[1]], template)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', type=Path, default=HERE / 'index.html')
    parser.add_argument('--theme', default='tidal')
    args = parser.parse_args()
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(build(args.theme), encoding='utf-8', newline='\n')

"""Build the single-file decision atlas from its source and shared theme registry."""
from html import escape
import json
from pathlib import Path

here = Path(__file__).resolve().parent
assets = here.parents[1] / 'assets'
registry = json.loads((assets / 'color-system.json').read_text(encoding='utf-8'))
lookup = {theme['id']: theme for theme in registry['themes']}
themes = {name: lookup[name] for name in registry['featured_theme_ids']}
source_text = (here / 'source.json').read_text(encoding='utf-8')
source = json.loads(source_text)


def raw_table(headers, rows):
    def label(value):
        return escape(str(value))

    head = ''.join(f'<th scope="col">{label(value)}</th>' for value in headers)
    body = ''.join('<tr><th scope="row">' + label(row[0]) + '</th>' +
                   ''.join(f'<td>{label(value)}</td>' for value in row[1:]) + '</tr>' for row in rows)
    return f'<table><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table>'


cap = source['capacity']
values = {
    'STYLES': (here / 'page.css').read_text(encoding='utf-8'),
    'RUNTIME': (here / 'atlas.js').read_text(encoding='utf-8'),
    'THEMES': json.dumps(themes, ensure_ascii=False).replace('<', '\\u003c'),
    'SOURCE': source_text.replace('<', '\\u003c'),
    'OPTIONS': ''.join(f'<option value="{name}">{escape(theme["name"])}</option>' for name, theme in themes.items()),
    'CAPACITY_TABLE': raw_table(['周次','负荷（%）','P90 等待（分钟）'], [
        (p, l, w if w is not None else '未上报') for p,l,w in zip(cap['periods'], cap['load'], cap['wait'])
    ]),
    'COHORT_TABLE': raw_table(['加入批次','M0','M1','M2','M3'], [
        (row['month'], *(n if n is not None else '未成熟' for n in row['counts'])) for row in source['cohorts']
    ]),
    'ROUTE_TABLE': raw_table(['路径','入口','核验','期末状态','件数'], [
        (row['id'], *row['steps'], row['n']) for row in source['routes']
    ]),
    'RESEARCH_TABLE': raw_table(['材料','独立配对数','差值（百分点）','95% 区间下限','95% 区间上限'], [
        (row['material'],row['pairs'],row['effect'],row['low'],row['high']) for row in source['research']
    ])
}
page = (here / 'template.html').read_text(encoding='utf-8')
for key, value in values.items():
    page = page.replace('%%' + key + '%%', value)
(here / 'index.html').write_text(page, encoding='utf-8', newline='\n')

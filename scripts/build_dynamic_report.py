"""Build an offline, linked HTML operating review from the standard operating case."""

import argparse
from pathlib import Path
import json
import re

from build_operating_story import derive, display, percentage
from chart_html import esc
from compose_html import data_url, safe_json

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'assets'


def linked_data(raw):
    data = derive(raw)
    first = next((r for r in data['gaps'] if r['gap'] is not None and r['gap'] > 0), None)
    first = first or data['rows'][0]
    display_share = data['gap'] is not None and data['gap'] > 0 and all(
        r['gap'] is not None and r['gap'] >= 0 for r in data['rows'])
    raw_metric = raw.get('same_store_metric', '同店指标')
    return data, first, display_share, raw_metric


def split_figure(data, lead, unit):
    fraction = lead['gap']/data['gap']
    segments = ''.join(
        f'<i style="--share:{r["gap"]/data["gap"]:.8%}" title="{esc(r["name"])} {display(r["gap"])} {esc(unit)}"></i>'
        for r in data['gaps'] if r['gap'] > 0
    )
    return f'''<figure class="split-figure" id="hero-run">
      <div class="split-value"><strong>{fraction:.0%}</strong><span>{esc(lead['name'])}占全区缺口</span></div>
      <div class="split-track" role="img" aria-label="{esc(lead['name'])} {display(lead['gap'])}，其他市场 {display(data['gap']-lead['gap'])} {esc(unit)}">
        <div>{segments}</div></div>
      <figcaption><span>{esc(lead['name'])} <b>{display(lead['gap'])}</b></span><span>其余市场 <b>{display(data['gap']-lead['gap'])}</b> {esc(unit)}</span></figcaption>
    </figure>'''


def source_table(data, unit, metric):
    cells = []
    for r in data['gaps']:
        values = [display(r[key]) for key in ('prior', 'revenue', 'target', 'gap')]
        values += [display(r[key], '%', signed=True) for key in ('growth','sameStoreGrowth')]
        cells.append(f'<tr><th scope="row">{esc(r["name"])}</th>' +
                     ''.join(f'<td>{esc(value)}</td>' for value in values) + '</tr>')
    return (f'<table><caption>金额单位为{esc(unit)}</caption>'
            f'<thead><tr><th>市场</th><th>上年同期</th><th>本期</th><th>目标</th><th>差额</th><th>营业额同比</th>'
            f'<th>{esc(metric)}同比</th></tr></thead><tbody>{"".join(cells)}</tbody></table>')


def growth_section(data, unit):
    if data['change'] is None:
        chart = ''
        note = f'有成对营业额记录的市场为 {data["growth_n"]}/{data["n"]}。单市场增量见<a href="#markets">各市场差额与同比</a>。'
    else:
        top = data['top']
        names = '、'.join(r['name'] for r in top)
        share = data['top_share']
        note = f'{esc(names)}合计贡献 {display(data["top_value"])} {esc(unit)}。' if top else ''
        if share is not None:
            note += f'占全区净增量的 {share:.1f}%。' if share <= 100 else '其他市场的下降抵消了部分增量。'
        chart = ('<div class="growth-wrap" role="region" tabindex="0" aria-label="各市场净增量图">'
                 '<svg id="growth-plot" viewBox="0 0 1180 292" role="group" aria-label="选择市场查看增量"></svg></div>'
                 '<p id="growth-reading" aria-live="polite"></p>')
    end = (f'净增 {display(data["change"])} {esc(unit)}' if data['change'] > 0 else
           f'净减 {display(-data["change"])} {esc(unit)}' if data['change'] < 0 else '净变化为零') if data['change'] is not None else '净增量待核'
    return (f'<section class="section growth-section" id="growth"><header class="section-head"><div>'
            f'<h2>各市场增减合计，{end}</h2><p>{note}</p></div></header>{chart}</section>')


def evidence(data, lead):
    negatives=sorted((r for r in data['rows'] if r['sameStoreGrowth'] is not None and r['sameStoreGrowth'] < 0),
                     key=lambda row:row['sameStoreGrowth'])
    watch = '、'.join(esc(r['name']) for r in negatives)
    watch_line = f'另核对{watch}的同店名册及降幅。' if watch else '结合已报同店数据复核可比门店。'
    owner = f'{esc(lead["name"])}营运' if lead['gap'] is not None and lead['gap'] > 0 else '各市场营运'
    return (f'<section class="follow" id="review"><div><h2>下次复盘带回什么</h2></div>'
            f'<dl><div><dt>{owner}</dt><dd>核对门店目标与实绩，列主要差额。另报下期改善估算与依据。</dd></div>'
            f'<div><dt>区域分析</dt><dd>按同店、新开、退出门店拆分区域增量，注明覆盖变化。{watch_line}</dd></div></dl></section>')


def build(raw, *, audience='audit'):
    d, lead, share, metric = linked_data(raw)
    unit = raw['unit']
    date = raw['period'].split('对比',1)[0]
    if share:
        heading = f'目标还差 <strong>{display(d["gap"])}</strong><small>{esc(unit)}</small><br>先查{esc(lead["name"])}'
        blurb = f'全区营业额 {display(d["actual"])} / {display(d["target"])} {esc(unit)}，达成 {percentage(d["actual"],d["target"]):.1f}%。'
        hero = split_figure(d, lead, unit)
    else:
        heading = '目标与实际'
        blurb = (f'已有 {d["gap_n"]}/{d["n"]} 个市场可核对目标差额。' if d['gap'] is None else
                 f'本期营业额 {display(d["actual"])} {esc(unit)}，净目标差额 {display(d["gap"],signed=True)} {esc(unit)}。')
        hero = (f'<dl class="coverage"><div><dt>营业额</dt><dd>{display(d["actual"])}</dd></div>'
                f'<div><dt>营业额目标</dt><dd>{display(d["target"])}</dd></div></dl>')
    model={'rows':d['rows'],'initial':lead['id'],'unit':unit,'sameStoreMetric':metric,'change':d['change']}
    source='示例数据' if raw['synthetic'] else raw['source']
    scope = '目标缺口＝目标－实际。营业额同比对比上年同期。' + esc(raw['scope'])
    if audience == 'audit':
        file_url = data_url(safe_json(raw), 'application/json;charset=utf-8')
        materials = (f'<details id="data"><summary>数据与口径</summary><p>{scope}</p>'
                     f'<div class="table-scroll">{source_table(d, unit, metric)}</div>'
                     f'<div class="exports"><a href="{file_url}" download="operating-source.json">下载原始数据</a>'
                     '<button id="export" type="button">下载当前市场图 SVG</button></div></details>'
                     '<noscript>原始数据可在上方查看。市场对照与图形动效需要 JavaScript。</noscript>')
    else:
        materials = f'<p>{esc(raw["scope"])}</p>'
    template=(ASSETS/'dynamic-report.html').read_text(encoding='utf-8')
    values={
        'STYLE':(ASSETS/'dynamic-report.css').read_text(encoding='utf-8'),
        'SCRIPT':(ASSETS/'dynamic-report.js').read_text(encoding='utf-8'),
        'MOTION':(ASSETS/'chart-motion.js').read_text(encoding='utf-8'),
        'DATA':safe_json(model), 'DATE':esc(date), 'HEADING':heading, 'BLURB':blurb, 'HERO':hero,
        'MATERIALS':materials, 'ACTIONS':evidence(d,lead),
        'SOURCE':esc(source), 'PERIOD':esc(raw['period']),
        'GROWTH':growth_section(d,unit), 'METRIC':esc('纵轴为'+metric+'同比'),
        'STORES':f'{len(d["risk"])} 个市场全量增长、同店下滑' if d['risk'] else '全量与同店的走势对照',
        'RISKNAMES':esc('、'.join(r['name'] for r in d['risk'])+'落在右下象限。') if d['risk'] else '',
    }
    return re.sub(r'@@([A-Z]+)@@',lambda m:values[m[1]],template)


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--input',type=Path)
    cli.add_argument('--audience', choices=['formal','audit'], default='audit')
    cli.add_argument('--out',type=Path,default=ROOT/'examples'/'report-layouts'/'dynamic.html')
    args=cli.parse_args()
    origin=args.input or ROOT/'examples'/'operating-story'/'input.json'
    raw=json.loads(origin.read_text(encoding='utf-8-sig'))
    if args.input is None:
        raw['same_store_metric']='同店营业额'
    args.out.parent.mkdir(parents=True,exist_ok=True)
    args.out.write_text(build(raw, audience=args.audience),encoding='utf-8',newline='\n')


if __name__=='__main__':
    main()

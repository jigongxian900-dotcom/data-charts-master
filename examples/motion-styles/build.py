"""Build the offline style and chart playback examples from their fixed source."""
import argparse
from html import escape
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent


def escaped(value):
    return escape(str(value), quote=True)


def signed(number):
    return f'{number:+g}'


def svg(title, width, height, content, extra=''):
    return (f'<svg viewBox="0 0 {width} {height}" role="img" {extra} '
            f'aria-label="{escaped(title)}">{"".join(content)}</svg>')


def sales_chart(data):
    scale = lambda value: 145 + value * 4.15
    content = []
    for tick in range(0, 121, 30):
        x = scale(tick)
        content.append(f'<path class="axis-line" d="M{x} 247v5"/><text class="minor" x="{x}" y="270" text-anchor="middle">{tick}</text>')
    content.append('<text x="708" y="17" text-anchor="end" class="minor">一季度 → 二季度</text>')
    for i, row in enumerate(data['rows']):
        y = 47 + i * 57
        before, after, target = (row[k] for k in ('before', 'after', 'target'))
        a, b, t = map(scale, (before, after, target))
        content += [
            f'<text x="6" y="{y + 5}" class="figure-name">{escaped(row["name"])}</text>',
            f'<path class="axis-line" d="M145 {y}H643"/>',
            f'<path class="connection" d="M{a} {y}H{b}"/>',
            f'<path class="target-mark" d="M{t} {y - 15}V{y + 15}"/>',
            f'<circle class="observed-before" cx="{a}" cy="{y}" r="5.5"/>',
            f'<circle class="observed-after" cx="{b}" cy="{y}" r="6.5"/>',
            f'<circle class="play-mark sales-marker" data-index="{i}" cx="{a}" cy="{y}" r="9"/>',
            f'<text x="708" y="{y+5}" text-anchor="end" class="figure-number">{before} → {after}</text>',
        ]
    return svg('四个渠道的收入对照与季度目标，单位万元', 722, 283, content)


def expense_chart(data):
    rows = [(data['periods'][0], 0, data['start'], 'total')]
    current = data['start']
    for row in data['changes']:
        following = current + row['value']
        rows.append((row['name'], current, following, 'rise' if following >= current else 'fall'))
        current = following
    rows.append((data['periods'][1], 0, current, 'total'))
    y = lambda value: 268 - value * 1.36
    content = []
    for tick in (0, 40, 80, 120, 160):
        at = y(tick)
        content.append(f'<path class="axis-line" d="M40 {at}H46"/><text class="minor" x="35" y="{at+4}" text-anchor="end">{tick}</text>')
    for i, (label, low, high, role) in enumerate(rows):
        x = 70 + i * 135
        top, height = min(y(low), y(high)), abs(y(low) - y(high))
        if i < len(rows) - 1:
            content.append(f'<path class="axis-line" d="M{x+62} {y(high)}H{x+135}"/>')
        content += [
            f'<rect x="{x}" y="{top}" width="62" height="{height}" class="{role}"/>',
            f'<text class="figure-number" x="{x+31}" y="{top-10}" text-anchor="middle">{high if role=="total" else signed(high-low)}</text>',
            f'<text class="figure-name" x="{x+31}" y="297" text-anchor="middle">{escaped(label)}</text>',
        ]
        if 0 < i < len(rows) - 1:
            content.append(f'<rect class="play-mark bridge-marker" data-index="{i-1}" x="{x+4}" y="{y(low)}" width="54" height="0"/>')
    return svg('费用从四月到五月的算术增减，单位万元', 870, 308, content), current


def orders_charts(data):
    charts = []
    for i, lane in enumerate(data['lanes']):
        values = lane['values']
        x = lambda index: 28 + index * 46
        y = lambda value: 138 - value * 8
        content = [
            f'<path class="axis-line" d="M24 {y(tick)}H28"/><text class="minor" x="20" y="{y(tick)+4}" text-anchor="end">{tick}</text>'
            for tick in (0, 7, 14)
        ]
        points = ' '.join(f'{x(day)},{y(value)}' for day, value in enumerate(values))
        content.append(f'<polyline class="trend" points="{points}"/>')
        for day, value in enumerate(values):
            content.append(f'<circle class="observed" cx="{x(day)}" cy="{y(value)}" r="2.5"/>')
        content += [
            '<text class="minor" x="28" y="162">1 日</text><text class="minor" x="258" y="162" text-anchor="end">6 日</text>',
            f'<line class="play-mark trend-guide" data-index="{i}" x1="28" x2="28" y1="19" y2="138"/>',
            f'<circle class="play-mark trend-marker" data-index="{i}" cx="28" cy="{y(values[0])}" r="6"/>',
        ]
        chart = svg(f'{lane["name"]}日末未结订单，单位单，六天，共用 0 到 14 的坐标', 275, 174, content)
        charts.append(f'<figure><figcaption>{escaped(lane["name"])} <strong>{values[0]} → {values[-1]}</strong></figcaption>{chart}</figure>')
    return ''.join(charts)


def mix_chart(data):
    a, b = data['rows']
    group_rates = [[p / n for p, n in zip(row['passed'], row['sample'])] for row in (a, b)]
    actual = [sum(row['passed']) / sum(row['sample']) for row in (a, b)]
    common = [sum(rates) / len(rates) for rates in group_rates]
    rate_rows = [
        ('各站实际权重', actual),
        *((group, [rates[i] for rates in group_rates]) for i, group in enumerate(data['groups'])),
        ('统一 50／50 权重', common)
    ]
    scale = lambda value: 155 + value * 510
    content = []
    for tick in range(0, 101, 20):
        x = scale(tick / 100)
        content.append(f'<path class="axis-line" d="M{x} 230v5"/><text class="minor" x="{x}" y="249" text-anchor="middle">{tick}%</text>')
    for i, (label, rates) in enumerate(rate_rows):
        y = 36 + i * 45
        x1, x2 = map(scale, rates)
        content += [
            f'<text x="0" y="{y+5}" class="figure-name">{escaped(label)}</text>',
            f'<path d="M{x1} {y}H{x2}" class="mix-link"/>',
            f'<circle cx="{x1}" cy="{y}" r="5.5" class="site-a"/>',
            f'<rect x="{x2-5.5}" y="{y-5.5}" width="11" height="11" class="site-b"/>',
            f'<text x="698" y="{y+5}" class="figure-number">{rates[0]:.0%}／{rates[1]:.0%}</text>',
        ]
    content.append('<text class="play-mark minor" x="0" y="214">权重调整示意</text>'
                   '<path class="play-mark axis-line" d="M155 209H665"/>')
    content.append(f'<circle class="play-mark mix-marker mix-play-a" cx="{scale(actual[0])}" cy="209" r="7"/>')
    content.append(f'<rect class="play-mark mix-marker mix-play-b" x="{scale(actual[1])-7}" y="202" width="14" height="14"/>')
    return svg('总体、分层与统一权重后的通过率对照，右侧为甲站与乙站精确读数', 800, 258, content)


def mix_weights(data):
    rows = []
    for i, row in enumerate(data['rows']):
        percent = 100 * row['sample'][0] / sum(row['sample'])
        rows.append(
            f'<div class="mix-weight"><p><b>{escaped(row["name"])}</b>　{percent:.0f}% 常规 · {100-percent:.0f}% 疑难</p>'
            f'<div class="mix-bar" aria-hidden="true"><span style="width:{percent:g}%"></span>'
            f'<i class="play-mark mix-weight-marker" data-index="{i}" style="width:{percent:g}%"></i></div></div>'
        )
    return ''.join(rows)


def data_table(headers, rows):
    head = ''.join(f'<th scope="col">{escaped(value)}</th>' for value in headers)
    body = ''.join('<tr>' + f'<th scope="row">{escaped(row[0])}</th>' +
                   ''.join(f'<td>{escaped(value)}</td>' for value in row[1:]) + '</tr>' for row in rows)
    return f'<table><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table>'


def controls(key, maximum, label):
    return (f'<div class="controls" data-controls="{key}" hidden>'
            f'<button type="button" class="play">▶ {label}</button>'
            '<button type="button" class="reverse">倒放</button>'
            '<button type="button" class="pause" disabled>暂停</button>'
            f'<input type="range" min="0" max="{maximum}" value="0" step="0.01" aria-label="{label}的播放位置">'
            '<button type="button" class="reset">复位</button>'
            '<span class="status" aria-hidden="true">静态对照</span>'
            '<span class="announcement" role="status"></span></div>')


def build():
    data = json.loads((HERE / 'source.json').read_text(encoding='utf-8'))
    sales, expenses, orders, mix = (data[k] for k in ('sales', 'expenses', 'orders', 'mix'))
    sales_rows = sales['rows']
    bridge, expense_end = expense_chart(expenses)
    latest = sum(row['values'][-1] for row in orders['lanes'])
    first = sum(row['values'][0] for row in orders['lanes'])
    east = orders['lanes'][-1]['values'][-1]
    transport = expenses['changes'][0]['value']
    chart_css = (HERE / 'page.css').read_text(encoding='utf-8')
    assets = HERE.parents[1] / 'assets'
    runtime = '\n'.join((assets / name).read_text(encoding='utf-8')
                        for name in ('chart-motion.js', 'chart-playback.js'))
    source = json.dumps(data, ensure_ascii=False, indent=2).replace('<', '\\u003c')
    stamps = {
        'CSS': chart_css,
        'RUNTIME': runtime,
        'SOURCE': source,
        'PLAYER': (HERE / 'player.js').read_text(encoding='utf-8'),
        'SALES_CHART': sales_chart(sales),
        'SALES_CONTROLS': controls('sales', 1, '看渠道变化'),
        'SALES_TABLE': data_table(['渠道', *sales['periods'], '每季目标'], [
            (r['name'], r['before'], r['after'], r['target']) for r in sales_rows
        ]),
        'EXP_CHART': bridge,
        'EXP_CONTROLS': controls('expenses', len(expenses['changes']), '拆解费用'),
        'EXP_START': str(expenses['start']),
        'EXP_END': str(expense_end),
        'EXP_DIFF': str(expense_end - expenses['start']),
        'EXP_TRANSPORT': str(transport),
        'EXP_TABLE': data_table(['项目', '金额（万元）'], [
            (expenses['periods'][0], expenses['start']),
            *((r['name'], signed(r['value'])) for r in expenses['changes']),
            (expenses['periods'][1], expense_end)
        ]),
        'ORDERS_CHARTS': orders_charts(orders),
        'ORDERS_CONTROLS': controls('orders', len(orders['days']) - 1, '追踪六天'),
        'ORDERS_FIRST': str(first),
        'ORDERS_LAST': str(latest),
        'ORDERS_EAST': str(east),
        'ORDERS_TABLE': data_table(['仓库', *orders['days']], [
            (r['name'], *r['values']) for r in orders['lanes']
        ]),
        'MIX_CHART': mix_chart(mix),
        'MIX_WEIGHTS': mix_weights(mix),
        'MIX_CONTROLS': controls('mix', 1, '统一权重'),
        'MIX_TABLE': data_table(['站点', *mix['groups']], [
            (r['name'], *(f'{p}／{n}' for p, n in zip(r['passed'], r['sample']))) for r in mix['rows']
        ]),
    }
    page = (HERE / 'template.html').read_text(encoding='utf-8')
    for name, value in stamps.items():
        page = page.replace('%%' + name + '%%', value)
    return page


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', type=Path, default=HERE / 'index.html')
    args = parser.parse_args()
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(build(), encoding='utf-8', newline='\n')

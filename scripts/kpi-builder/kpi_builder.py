"""Bounded KPI cards: validated input -> offline HTML. No business aggregation."""
import argparse
import json
import math
import re
from datetime import date
from pathlib import Path


ASSETS = Path(__file__).resolve().parents[2] / 'assets'
COLOR_ROLES = ('paper', 'surface', 'ink', 'muted', 'grid', 'accent', 'neutral', 'positive', 'negative')


def trend_coordinate(label):
    """Return a comparable period kind/coordinate, or None for custom labels."""
    try:
        if re.fullmatch(r'\d{4}-\d{2}-\d{2}', label):
            return 'day', date.fromisoformat(label).toordinal()
        if re.fullmatch(r'\d{4}-\d{2}', label):
            year, month = map(int, label.split('-'))
            date(year, month, 1)
            return 'month', year * 12 + month
        match = re.fullmatch(r'(\d{4})-Q([1-4])', label)
        if match:
            year, quarter = map(int, match.groups())
            date(year, 1, 1)
            return 'quarter', year * 4 + quarter
        if re.fullmatch(r'\d{4}-W\d{2}', label):
            year, week = int(label[:4]), int(label[-2:])
            return 'week', date.fromisocalendar(year, week, 1).toordinal()
        if re.fullmatch(r'\d{1,6}', label):
            return 'ordinal', int(label)
        # Strings that resemble ISO dates/quarters/weeks must not silently fall
        # through to a custom, explicitly sequenced period.
        if re.match(r'^\d{4}-(?:\d|Q|W)', label):
            raise ValueError(f'invalid trend date: {label}')
    except ValueError as exc:
        raise ValueError(f'invalid trend date: {label}') from exc
    return None


def validate_trend_periods(trend):
    if not trend:
        return
    parsed = [trend_coordinate(p['date']) for p in trend]
    orders = [p.get('order') for p in trend]
    has_order = any('order' in p for p in trend)
    if has_order:
        if any(isinstance(v, bool) or not isinstance(v, (int, float)) or abs(v) > 1e9 or not math.isfinite(v) for v in orders):
            raise ValueError('trend order must be finite numeric for every point, magnitude <=1e9')
        if any(a >= b for a, b in zip(orders, orders[1:])):
            raise ValueError('trend order must be strictly increasing')
    if len(trend) == 1:
        return
    if all(p is None for p in parsed):
        if not has_order:
            raise ValueError('custom trend dates require explicit numeric order on every point')
        return
    if any(p is None for p in parsed) or len({p[0] for p in parsed}) != 1:
        raise ValueError('trend dates must use one comparable period format; do not mix granularities')
    if any(a[1] >= b[1] for a, b in zip(parsed, parsed[1:])):
        raise ValueError('trend dates must be strictly increasing; sort the source data chronologically')


def validate(data):
    def text(value, path):
        if not isinstance(value, str) or not value.strip() or len(value) > 500:
            raise ValueError(f'{path}: expected nonempty string <=500 chars')
    def number(value, path):
        if value is not None and (isinstance(value, bool) or not isinstance(value, (int, float)) or abs(value)>1e15 or not math.isfinite(value)):
            raise ValueError(f'{path}: expected finite number/null, magnitude <=1e15')
    if not isinstance(data, dict):
        raise ValueError('input must be an object')
    for key in ('title', 'scope', 'source'):
        text(data.get(key), key)
    if 'primaryMetric' in data:
        text(data['primaryMetric'], 'primaryMetric')
    states=data.get('states')
    if not isinstance(states,list) or not 1<=len(states)<=50:
        raise ValueError('states: expected 1..50 entries')
    baseline=None; state_ids=set()
    for state in states:
        if not isinstance(state,dict): raise ValueError('state must be object')
        for key in ('id','label'): text(state.get(key),key)
        if state['id'] in state_ids: raise ValueError('duplicate state id')
        state_ids.add(state['id'])
        metrics=state.get('metrics')
        if not isinstance(metrics,list) or not 1<=len(metrics)<=8: raise ValueError('metrics: expected 1..8 entries')
        identities=[]
        for m in metrics:
            if not isinstance(m,dict): raise ValueError('metric must be object')
            for key in ('id','label','unit','period','definition'): text(m.get(key), key)
            if m.get('kind') not in ('number','percent'): raise ValueError('kind must be number or percent')
            if m.get('polarity') not in ('higher','lower','neutral'): raise ValueError('polarity must be higher/lower/neutral')
            if m.get('precision',1) not in range(0,7) or isinstance(m.get('precision',1),bool): raise ValueError('precision must be 0..6')
            if 'value' not in m: raise ValueError('value is required, null for missing')
            number(m['value'],'value')
            if m['kind']=='percent' and m['unit']!='%': raise ValueError('percent kind uses unit %, value in percentage points e.g.5.1')
            if 'comparison' in m:
                c=m['comparison']
                if not isinstance(c,dict) or 'value' not in c: raise ValueError('comparison requires value')
                text(c.get('label'),'comparison label'); number(c['value'],'comparison value')
            if 'comparisons' in m:
                comparisons = m['comparisons']
                if 'comparison' in m or not isinstance(comparisons, list) or not 1 <= len(comparisons) <= 2:
                    raise ValueError('comparisons requires 1..2 entries and replaces comparison')
                labels = set()
                for c in comparisons:
                    if not isinstance(c, dict) or 'value' not in c:
                        raise ValueError('comparisons entry requires value')
                    text(c.get('label'), 'comparison label')
                    number(c['value'], 'comparison value')
                    if c['label'] in labels:
                        raise ValueError('duplicate comparison label')
                    labels.add(c['label'])
            if 'target' in m:
                number(m['target'],'target'); text(m.get('targetPeriod'),'targetPeriod')
                if m['targetPeriod']!=m['period']: raise ValueError('targetPeriod must equal period')
                if m['target'] is not None and m['target']<0: raise ValueError('negative targets are not supported')
            trend=m.get('trend',[])
            if not isinstance(trend,list) or len(trend)>120: raise ValueError('trend expected 0..120 observations')
            dates=set()
            for p in trend:
                if not isinstance(p,dict) or 'value' not in p: raise ValueError('trend point requires date/value')
                text(p.get('date'),'trend date'); number(p['value'],'trend value')
                if p['date'] in dates: raise ValueError('duplicate trend date')
                dates.add(p['date'])
            if trend:
                text(m.get('trendLabel'),'trendLabel')
                validate_trend_periods(trend)
            identities.append((m['id'],m['label'],m['unit'],m['kind'],m['polarity']))
        if len(set(m['id'] for m in metrics))!=len(metrics): raise ValueError('duplicate metric id')
        if baseline is None: baseline=identities
        elif identities!=baseline: raise ValueError('states must retain metric identity, order, unit, kind and polarity')
        if 'primaryMetric' in data and data['primaryMetric'] not in {m['id'] for m in metrics}:
            raise ValueError('primaryMetric must be a metric id')
    return data


def build(data, layout=None):
    validate(data)
    layout = layout or data.get('layout', 'brief')
    if layout not in ('brief', 'overview'):
        raise ValueError('KPI layout must be brief or overview')
    themes = json.loads((ASSETS / 'color-system.json').read_text(encoding='utf-8-sig'))['themes']
    theme_id = data.get('theme', 'ruby')
    theme = next((item for item in themes if item['id'] == theme_id), None)
    if theme is None:
        raise ValueError('unknown KPI theme')
    tokens = ''.join(f'--{role}:{theme[role]};' for role in COLOR_ROLES)
    viewport = (ASSETS / 'chart-viewport-motion.js').read_text(encoding='utf-8')
    raw=json.dumps(data,ensure_ascii=False,allow_nan=False).replace('<','\\u003c').replace('>','\\u003e').replace('&','\\u0026')
    return (Path(__file__).with_name('template.html').read_text(encoding='utf-8')
            .replace('__THEME__', tokens).replace('__VIEWPORT__', viewport)
            .replace('__LAYOUT__', layout).replace('__DATA__', raw))


if __name__=='__main__':
    p=argparse.ArgumentParser(); p.add_argument('input'); p.add_argument('output')
    p.add_argument('--layout', choices=['brief', 'overview']); a=p.parse_args()
    data=json.loads(Path(a.input).read_text(encoding='utf-8-sig'))
    Path(a.output).write_text(build(data, a.layout),encoding='utf-8')

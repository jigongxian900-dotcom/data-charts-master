'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { themes } = require('../assets/color-system.json');
const { themeVars } = require('./build_editorial_report.cjs');

const assets = path.resolve(__dirname, '../assets');
const readAsset = name => fs.readFileSync(path.join(assets, name), 'utf8');
const escapeHtml = value => String(value).replace(/[&<>"']/g,
  char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]));
const markerSlots = ['lead','second','context-a','context-b','context-c','context-d','context-e'];

function prepare(input) {
  const { series, compareOrder, fields, totalFields, divisor } = input;
  assert.ok(input.title.length >= 1 && input.title.every(part => typeof part === 'string'), 'Provide title phrases');
  assert.ok(divisor > 0 && Number.isFinite(divisor), 'Provide a positive unit divisor');
  assert.ok(input.precision === undefined || (Number.isInteger(input.precision) && input.precision >= 0 && input.precision <= 6),
    'Use zero to six decimal places');
  assert.ok(series.length >= 2 && series.length <= 7, 'Use two to seven additive groups');
  const ids = series.map(item => item.id);
  assert.equal(new Set(ids).size, series.length, 'Use unique group IDs');
  assert.ok(series.every(item => typeof item.label === 'string' && markerSlots.includes(item.slot)), 'Give each group a label and a supported color role');
  assert.ok(fields.includes('year') && totalFields.length > 0 && totalFields.every(field => fields.includes(field)), 'Provide the period and total fields');
  assert.ok(ids.every(id => fields.includes(id) || id === 'other'), 'Provide exact additive group fields or an other balance');
  assert.ok(compareOrder.length === ids.length && ids.every(id => compareOrder.includes(id)), 'Compare every group once');
  assert.ok(ids.includes(input.focus), 'Select an existing opening series');
  assert.ok(input.themes.includes(input.theme) && new Set(input.themes).size === input.themes.length, 'Choose distinct themes and a default');
  assert.ok(input.rows.length >= 2 && input.rows.length <= 25, 'Use two to twenty-five consecutive yearly observations');
  const rows = input.rows.map(record => {
    assert.ok(record.length === fields.length && record.every(Number.isSafeInteger), 'Use exact integer source values');
    const raw = Object.fromEntries(fields.map((field, i) => [field, record[i]]));
    const total = totalFields.reduce((sum, field) => sum + raw[field], 0);
    const grouped = ids.filter(id => id !== 'other').reduce((sum, id) => sum + raw[id], 0);
    const values = Object.fromEntries(ids.map(id => [id, id === 'other' ? total - grouped : raw[id]]));
    assert.ok(Object.values(values).every(value => value >= 0) && total > 0, 'The stacked overview needs nonnegative reconciled groups');
    assert.equal(Object.values(values).reduce((sum, value) => sum + value, 0), total, 'Groups must add to overall total');
    return { year: raw.year, total, values };
  });
  assert.ok(rows.every((row, i) => !i || row.year === rows[i-1].year + 1), 'Compare consecutive periods without gaps');
  const compareYears = input.compareYears || [rows.at(-1).year];
  assert.ok(compareYears.length > 0 && new Set(compareYears).size === compareYears.length &&
    compareYears.every(year => rows.slice(1).some(row => row.year === year)) && compareYears.includes(rows.at(-1).year),
    'Provide allowed comparison years including the latest observation');
  return {...input, rows, compareYears};
}

function build(input) {
  const data = prepare(input);
  const title = data.title.join('');
  const themeList = data.themes.map(id => {
    const theme = themes.find(candidate => candidate.id === id);
    assert.ok(theme, 'Unknown theme ' + id);
    return theme;
  });
  const rules = themeList.map(theme =>
    '[data-theme="'+theme.id+'"]{'+themeVars(theme.id)+';color-scheme:'+
    (Number.parseInt(theme.paper.slice(1,3),16) < 105 ? 'dark' : 'light')+'}'
  ).join('\n');
  const h = escapeHtml;
  const yearStart = data.rows[0].year;
  const yearEnd = data.rows.at(-1).year;
  const shortSeries = data.rows.length <= 3;
  const caption = shortSeries ? '各年共用零起点。柱体各段高度对应分项原值。' : data.heroCaption;
  const lineLength = Math.max(1,...data.title.map(line => [...line].reduce((sum,char) =>
    sum + (/^[\x20-\x7e]$/.test(char) ? .57 : 1),0)));
  const safeData = JSON.stringify(data).replace(/</g,'\\u003c');

  return `<!doctype html>
<html lang="zh-CN" data-theme="${h(data.theme)}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${h(title)} · 见数</title>
<style>${rules}
${readAsset('source-change.css')}</style>
</head>
<body>
<header class="mast wrap">
  <a class="wordmark" href="#top">见<span>数</span> <i>Jee Charts</i></a>
  <div class="theme-list" role="group" aria-label="选择配色">${themeList.map(theme =>
    `<button type="button" data-palette="${h(theme.id)}" aria-pressed="${theme.id === data.theme}" style="--swatch:${theme.accent}">${h(theme.name)}</button>`
  ).join('')}</div>
</header>
<main id="top">
  <section class="hero wrap" data-overview="${shortSeries ? 'columns' : 'ribbon'}" aria-labelledby="title">
    <div class="lead">
      <p class="eyebrow">${h(data.subject)} <span>／</span> ${yearStart}—${yearEnd}</p>
      <h1 id="title" style="--line-length:${lineLength}">${data.title.map(part => '<span>'+h(part)+'</span>').join('')}</h1>
      <div class="headline-kpi"><strong id="hero-number"></strong> <span>${h(data.unit || '')}</span></div>
      <p class="hero-context" id="hero-context"></p>
      <p class="hero-pair" id="hero-pair"></p>
      <p class="intro">${h(data.intro)}</p>
      <a class="read-next" href="#compare">查看分项变化 <span aria-hidden="true">↘</span></a>
    </div>
    <figure class="hero-visual">
      <div class="figure-title"><span id="overview-heading">年度${h(data.valueLabel)}${shortSeries ? ' · '+h(data.unit) : ''}</span>${shortSeries ? '<div class="overview-controls" role="group" aria-label="封面图读法"><button type="button" data-overview-mode="amount" aria-pressed="true">原值</button><button type="button" data-overview-mode="share" aria-pressed="false">构成</button></div>' : '<span>'+h(data.unit)+'</span>'}</div>
      <svg id="overview" viewBox="0 0 700 414" role="img" aria-labelledby="overview-title overview-desc">
        <title id="overview-title">各分项年度${h(data.valueLabel)}</title>
        <desc id="overview-desc">${h(caption)}</desc>
      </svg>
      <figcaption><div id="hero-legend" class="legend" role="group" aria-label="查看分项走势"></div><p id="overview-caption">${h(caption)}</p></figcaption>
    </figure>
    <aside class="hero-evidence" aria-label="最近两期主要分项变化">
      <div class="hero-evidence-caption"><span>分项变化</span><span>${data.rows.at(-2).year} → ${yearEnd} · ${h(data.unit)}</span></div>
      <div id="hero-evidence-items"></div>
    </aside>
  </section>
  <section id="compare" class="chapter wrap" aria-labelledby="compare-title">
    <div class="chapter-head">
      <div>
        <p class="eyebrow chapter-tag"><span>01</span> 两期对读</p>
        <h2 id="compare-title">${h(data.compareTitle)}</h2>
        <p id="compare-note" class="chapter-note"></p>
      </div>
      <div class="chapter-kpi" aria-live="polite"><strong id="compare-number"></strong> <span>${h(data.unit)}</span><div id="compare-period"></div></div>
    </div>
    <div class="chart-tools">
      <div class="compare-control" role="group" aria-label="切换读图方式">
        <button type="button" data-mode="amount" aria-pressed="false">${h(data.valueLabel)}</button>
        <button type="button" data-mode="delta" aria-pressed="true">${h(data.deltaLabel)}</button>
      </div>
      <label class="period-select">对比期间 <select id="period"></select></label>
    </div>
    <div class="comparison-meta" id="compare-key"></div>
    <div class="chart-scroll" tabindex="0" aria-label="分项对比图">
      <svg id="comparison" role="img" aria-labelledby="comparison-title comparison-desc">
        <title id="comparison-title">各分项两期对照</title>
        <desc id="comparison-desc"></desc>
      </svg>
    </div>
  </section>
  <section id="history" class="chapter trend wrap" aria-labelledby="trend-title">
    <div class="chapter-head trend-head">
      <div>
        <p class="eyebrow chapter-tag"><span>02</span> ${shortSeries ? '历年对照' : '长期变化'}</p>
        <h2 id="trend-title">${h(data.trendTitle)}</h2>
      </div>
      <p class="chapter-note trend-note">${h(data.trendHint || '选择分项，对照共同尺度上的起点和终点。')}</p>
    </div>
    <div id="series-picker" class="series-picker" role="group" aria-label="选择比较对象"></div>
    <div class="trend-report">
      <div id="trend-data" class="trend-data" aria-live="polite"></div>
      <div class="chart-scroll" tabindex="0" aria-label="历年走势">
        <svg id="trend-chart" viewBox="0 0 780 322" role="img" aria-labelledby="trend-chart-title trend-chart-desc">
          <title id="trend-chart-title">各分项历年走势</title>
          <desc id="trend-chart-desc"></desc>
        </svg>
      </div>
    </div>
  </section>
  <section class="closing wrap">
    <h2>${h(data.closeTitle)}</h2><p>${h(data.closeText)}</p>
  </section>
</main>
<footer class="wrap">
  <p>${h(data.unitNote)}</p>
  <div>${data.sources.map(source => {
    const url = new URL(source.url);
    assert.equal(url.protocol, 'https:', 'Source links need HTTPS');
    return '<a href="'+h(url.href)+'" target="_blank" rel="noopener">'+h(source.label)+'</a>';
  }).join('')}</div>
</footer>
<script type="application/json" id="story-data">${safeData}</script>
<script>${readAsset('source-change.js')}</script>
</body>
</html>\n`;
}

if (require.main === module) {
  const [inputPath, outputPath] = process.argv.slice(2);
  assert.ok(inputPath && outputPath, 'node build_source_change_story.cjs input.json output.html');
  const story = build(JSON.parse(fs.readFileSync(inputPath, 'utf8').replace(/^\uFEFF/, '')));
  fs.writeFileSync(outputPath, story, 'utf8');
}

module.exports = { build, prepare };

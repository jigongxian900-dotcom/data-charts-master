'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const [input, output] = process.argv.slice(2);
if (!input || !output) throw Error('Usage: node build_chart_studio.cjs penguins.csv index.html');
const raw = fs.readFileSync(input, 'utf8');
const [header, ...lines] = raw.trim().split(/\r?\n/);
const fields = 'species,island,bill_length_mm,bill_depth_mm,flipper_length_mm,body_mass_g,sex,year';
if (header !== fields) throw Error('Unexpected Palmer Penguins CSV fields');
function measurement(cell) {
  if (cell === 'NA') return null;
  if (!cell || !Number.isFinite(Number(cell))) throw Error('Invalid measurement: ' + cell);
  return Number(cell);
}
const records = lines.map((line, i) => {
  const columns = line.split(',');
  if (columns.length !== 8) throw Error('Malformed input row ' + (i + 2));
  const [species, island, bill, depth, flipper, mass, sex, year] = columns;
  if (!['Adelie', 'Chinstrap', 'Gentoo'].includes(species) ||
      !['Biscoe', 'Dream', 'Torgersen'].includes(island) ||
      !['2007', '2008', '2009'].includes(year)) throw Error('Unknown sample group');
  return {id:'P'+String(i+1).padStart(3,'0'),species,island,bill:measurement(bill),
    depth:measurement(depth),flipper:measurement(flipper),mass:measurement(mass),
    sex:sex==='NA'?null:sex,year:Number(year)};
});
const data = {records,csv:raw,sha256:crypto.createHash('sha256').update(raw).digest('hex')};
const asset = name => fs.readFileSync(path.join(root, 'assets', name), 'utf8');
const html = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>企鹅的尺度 · 见数图形工作室</title><style>${asset('chart-studio.css')}</style></head>
<body><header class="mast"><a href="#charts" class="wordmark">见数 <span>JEE CHARTS</span></a><nav aria-label="选样入口">
<a href="#charts" data-view="charts">图形</a><a href="#reports" data-view="reports">报告</a><a href="#references" data-view="references">Lieflat 原作</a>
</nav></header><main id="studio"></main><footer class="credit"><a href="https://allisonhorst.github.io/palmerpenguins/">Palmer Penguins</a> · Horst、Hill、Gorman · CC0 · 2007–2009 年观测
<span>数据和样例随本页离线使用</span></footer>
<script type="application/json" id="observations">${JSON.stringify(data).replaceAll('<','\\u003c')}</script>
<script>${asset('chart-studio.js')}</script></body></html>
`;
fs.mkdirSync(path.dirname(path.resolve(output)), {recursive:true});
fs.writeFileSync(output, html);
console.log(JSON.stringify({records:records.length,paired:records.filter(r=>r.flipper!==null&&r.mass!==null).length,sha256:data.sha256,output}));

'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const [input, output] = process.argv.slice(2);
if (!input || !output) throw Error('Usage: node build_retail_kpi.cjs retail-weeks.json index.html');
const data = JSON.parse(fs.readFileSync(input, 'utf8'));
assert.equal(data.weeks.length, 12);
const fields = ['amount','orders','units','unknown'];
const markets = ['United Kingdom','Germany','France','Other'];
for (const [i, week] of data.weeks.entries()) {
  assert.equal(week.days.length, 7);
  assert.equal(week.days[0].date, week.start);
  assert.equal(week.days.at(-1).date, week.end);
  const start = Date.parse(week.start);
  assert.ok(Number.isFinite(start));
  assert.ok(!i || start-Date.parse(data.weeks[i-1].start)===7*86400000);
  assert.ok(fields.every(field => Number.isSafeInteger(week[field]) && week[field]>=0));
  assert.ok(markets.every(market => Number.isSafeInteger(week.markets[market]) && week.markets[market]>=0));
  assert.ok(week.amount>0 && week.orders>0 && week.unknown<=week.amount);
  assert.equal(markets.reduce((n, market)=>n+week.markets[market],0),week.amount);
  for (const key of fields) assert.equal(week.days.reduce((n,row)=>n+(row[key]??0),0),week[key]);
}
const base = path.resolve(__dirname,'../assets');
const asset = name => fs.readFileSync(path.join(base,name),'utf8');
const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>旺季运转 · 见数经营图集</title><style>${asset('retail-kpi.css')}</style></head>
<body data-design="brief"><header class="shell top"><a href="#top" class="wordmark">见数 <small>JEE CHARTS</small></a><nav aria-label="页面导航">
<a href="#trend">单图</a><a href="#compare">多趋势</a><a href="#drivers">增量拆解</a></nav></header>
<main id="top" class="shell"></main><footer class="shell foot"><a href="https://doi.org/10.24432/C5BW33">Daqing Chen · UCI Online Retail</a><span>公开历史数据 · CC BY 4.0</span></footer>
<script type="application/json" id="retail-source">${JSON.stringify(data).replaceAll('<','\\u003c')}</script><script>${asset('retail-kpi.js')}</script></body></html>\n`;
fs.mkdirSync(path.dirname(path.resolve(output)),{recursive:true});
fs.writeFileSync(output,html);
console.log(JSON.stringify({weeks:data.weeks.length,observedDays:data.weeks.flatMap(w=>w.days).filter(x=>x.amount!==null).length,output}));

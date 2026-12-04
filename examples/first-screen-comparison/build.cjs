'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const skill = path.resolve(__dirname, '../..');
const { identityTokens, render } = require(path.join(skill, 'scripts/jee-identity.cjs'));
const identityCss = fs.readFileSync(path.join(skill, 'assets/jee-identity.css'), 'utf8');
const get = name => JSON.parse(fs.readFileSync(path.join(__dirname, name + '.json'), 'utf8'));
const n = new Intl.NumberFormat('zh-CN').format;
const sign = value => (value < 0 ? '−' : '+') + n(Math.abs(value));
const pct = (value, digits = 1) => value.toFixed(digits) + '%';
const h = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const link = ([label, url]) => '<li><a href="' + h(url) + '">' + h(label) + '</a></li>';
const css = `
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;line-height:1.66;font-family:"Microsoft YaHei","PingFang SC",sans-serif}
body[data-identity]{${identityTokens};--rule:#d6cdc0;color:var(--ink);background:var(--paper)}
body.lexus{--accent:#7d402d;--accent2:#325c60;--jee-loss-tone:#325c60;--neutral:#7b7973;--muted:#635d55;--ink:#262521}
body.rail{--paper:#f3f5f3;--surface:#e8ece9;--ink:#142724;--muted:#485b56;--accent:#1b654e;--accent2:#7a4530;--neutral:#6b837a;--grid:#bccbc3;--rule:#c9d2cb}
main{max-width:1120px;margin:auto;padding:0 58px}.mast{display:flex;align-items:center;justify-content:space-between;padding:22px 0 13px;border-bottom:1px solid var(--rule);font-size:13px;letter-spacing:.10em;color:var(--muted)}
.mast strong{color:var(--ink);font-weight:750}.mast nav{display:flex;gap:22px;letter-spacing:0}a{color:inherit;text-underline-offset:4px}
.hero{padding:43px 0 40px;border-bottom:1px solid var(--rule)}.eyebrow{font-size:13px;font-weight:750;letter-spacing:.13em;margin:0 0 13px;color:var(--accent)}
h1,h2,p,figure{margin:0}h1{font-family:"Source Han Serif SC","Noto Serif CJK SC","SimSun",serif;font-size:clamp(36px,4.4vw,50px);line-height:1.20;letter-spacing:-.035em;font-weight:900}
h2{font-size:29px;line-height:1.3;letter-spacing:-.035em}h3{font-size:16px;margin:0 0 12px}.lead{font-size:16px;line-height:1.8;color:var(--muted);margin:18px 0 0}.rail h1,.lexus h1{font-size:clamp(35px,4.0vw,45px)}
.duo{display:grid;grid-template-columns:.9fr 1.1fr;gap:56px;align-items:center}.duo>*{min-width:0}.metric{margin:27px 0 0}
.display,.measure b,.big,.time,.number{font-variant-numeric:lining-nums tabular-nums}.display,.big{font:700 clamp(54px,7vw,78px)/.97 Georgia,serif;letter-spacing:-.07em;color:var(--accent)}.display small{font:700 .40em/1 "Microsoft YaHei",sans-serif;letter-spacing:0;margin-left:5px}
.metric p{font-size:14px;margin:8px 0 0}.fine{font-size:12px;color:var(--muted);line-height:1.65}.tone{color:var(--accent);font-weight:700}
.herochart{padding:20px 0 0}.herofig-title{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin-bottom:22px}.herofig-title strong{font-size:17px}.scale-bars{display:grid;gap:18px}.measure{display:grid;grid-template-columns:42px 1fr 95px;gap:12px;align-items:center}.measure b{text-align:right;font:700 25px/1 Georgia,serif}.measure>span:first-child{font-size:13px;font-weight:750;color:var(--muted)}
.bar-track{position:relative;background:var(--surface);width:100%;height:23px}.bar-total{height:100%;display:flex;position:relative;background:#cdc6b9}.bar-seg{height:100%;display:block;background:var(--accent);opacity:.86}.bar-total::after{content:"";position:absolute;top:-2px;bottom:-2px;right:0;width:1px;background:var(--ink)}
.measure.previous .bar-seg{opacity:.55}.scale-axis{display:flex;justify-content:space-between;color:var(--muted);font-size:11px;margin:4px 107px 0 54px}.legend{display:flex;flex-wrap:wrap;gap:16px;font-size:12px;color:var(--muted);margin:17px 0 0}.legend i{display:inline-block;width:11px;height:9px;margin-right:5px;background:var(--accent)}.legend i.rest{background:#cdc6b9}
.hero-note{border-top:1px solid var(--rule);margin:19px 0 0;padding:12px 0 0;font-size:14px}.section{padding:35px 0 38px;border-bottom:1px solid var(--rule)}.section-head{display:grid;grid-template-columns:1fr .85fr;gap:32px;align-items:end;margin-bottom:24px}.section-head p{font-size:14px;color:var(--muted)}
.evidence{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(0,1fr);gap:36px;align-items:center}.evidence article{border-left:1px solid var(--rule);padding:12px 0 12px 27px}.evidence article p{font-size:14px;margin-top:7px}.evidence .big{font-size:40px;color:var(--accent2);letter-spacing:-.06em}.evidence article small{font-size:15px;font-family:"Microsoft YaHei",sans-serif;letter-spacing:0}
table{width:100%;border-collapse:collapse;font-size:13px}caption{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}th,td{padding:10px 9px;border-bottom:1px solid var(--rule);text-align:left}thead th{font-size:12px;color:var(--muted);font-weight:700;background:var(--surface)}.number{text-align:right;white-space:nowrap}tbody th{font-weight:650}.focus-row{color:var(--accent);background:color-mix(in srgb,var(--accent) 6%,transparent)}.down-row .delta{color:var(--accent2);font-weight:700}.total-row{background:var(--surface);font-weight:750}
.details-note{margin-top:15px;font-size:13px;color:var(--muted)}.source{padding:25px 0 36px;color:var(--muted);font-size:13px}.source p{margin-bottom:8px}.source ul{padding-left:20px;margin:0}.source a{text-decoration-thickness:1px}
.rail .hero{display:grid;grid-template-columns:.78fr 1.22fr;gap:54px;align-items:center}.rail .hero .lead{max-width:360px}.rail .metric{margin-top:22px}.rail .display{font-size:clamp(49px,7vw,76px)}.rail .display small{font-size:.29em}.rail .herochart{padding:5px 0 0}
.timeline{display:grid;grid-template-columns:1fr 1fr;gap:34px}.time-panel{border-top:2px solid var(--accent);padding-top:12px}.time-panel.eve{border-color:var(--neutral)}.panel-title{display:flex;justify-content:space-between;gap:10px;align-items:baseline;font-size:14px}.panel-title .big{font-size:36px;letter-spacing:-.03em}.panel-title .big small{font:600 13px "Microsoft YaHei",sans-serif;margin-left:4px}.time-panel svg{width:100%;display:block;margin-top:10px}.time-panel svg text{font:11px "Microsoft YaHei",sans-serif;fill:var(--muted)}.time-panel svg .event-read{font-size:12px;font-weight:750;fill:var(--ink)}.timeline-caption{margin-top:13px;font-size:13px;color:var(--muted)}
.rail td,.rail tbody th{padding-top:11px;padding-bottom:11px}.rail th:first-child{width:48px}.train-route{font-weight:700}.train-operator{font-size:12px;color:var(--muted);margin-top:1px}.table-key{font-size:21px;font-weight:700;font-family:Georgia,serif}.rail .section-head p{max-width:420px}
@media(max-width:800px){main{padding:0 26px}.duo,.rail .hero{grid-template-columns:1fr;gap:20px}.section-head,.evidence{grid-template-columns:1fr;gap:16px}.evidence article{border-left:none;border-top:1px solid var(--rule);padding:18px 0}.hero{padding-top:32px}.herochart{max-width:620px}.timeline{gap:20px}}
@media(max-width:540px){main{padding:0 16px}.mast{letter-spacing:0}.mast nav{gap:10px}.timeline{grid-template-columns:1fr}.measure{grid-template-columns:37px 1fr 80px;gap:8px}.measure b{font-size:21px}.scale-axis{margin-left:45px;margin-right:88px}th,td{padding:7px 4px}.rail table{font-size:11px}.rail th:first-child{width:auto}.train-operator{font-size:10px}.train-route{overflow-wrap:anywhere}.table-key{font-size:16px}.section{padding:28px 0}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
.hero{padding-top:29px;padding-bottom:27px}.eyebrow{letter-spacing:.06em}.duo{gap:39px}
.metric-pair{display:flex;gap:18px;align-items:baseline;margin-top:12px;font-size:13px;color:var(--muted)}
.metric-pair span{display:grid;gap:3px}
.metric-pair b{font:700 21px/1.05 "Segoe UI",sans-serif;color:var(--ink);font-variant-numeric:tabular-nums}
.lexus .hero .metric p{font-weight:650;color:var(--ink)}
.lexus .hero .herochart{padding-top:4px}.lexus .herochart svg{display:block;width:100%;height:auto}
.lexus .evidence{align-items:start}.lexus .evidence > figure{padding-top:2px}
.rail .hero{display:block}.rail-opening{display:grid;grid-template-columns:minmax(0,1.18fr) minmax(0,1fr);align-items:end;gap:25px}
.rail .hero .lead{max-width:520px}.rail .hero .timeline{margin-top:23px}
.rail .time-panel{padding-top:6px}.rail .time-panel svg{margin-top:0}
.rail-initial{margin:0;border-block:1px solid var(--rule);display:grid;grid-template-columns:1fr 1fr 1.08fr}
.rail-initial div{padding:11px 8px;min-width:0}.rail-initial div:first-child{padding-left:0}
.rail-initial div+div{border-left:1px solid var(--rule);padding-left:12px}
.rail-initial dt{font-size:12px;color:var(--muted)}.rail-initial dd{margin:4px 0 0;white-space:nowrap;font:700 33px/1 Georgia,serif;color:var(--ink)}.rail-initial dd small{font:700 13px/1 "Microsoft YaHei",sans-serif}
.rail-initial div:last-child dd{color:var(--accent)}.rail .timeline-caption{margin-top:6px}
.rail-hero-kpi{display:flex;align-items:baseline;gap:13px;margin:0 0 12px;padding:0;color:var(--muted)}
.rail-hero-kpi strong{font:700 60px/1 Georgia,serif;letter-spacing:-.07em;white-space:nowrap;color:var(--accent)}
.rail-hero-kpi strong small{font:700 22px/1 Georgia,serif;letter-spacing:-.035em;color:var(--ink)}
.rail-hero-kpi span{font-size:13px}
.load-reference{display:grid;grid-template-columns:160px minmax(0,1fr);align-items:center;gap:14px;border-top:1px solid var(--rule);margin-top:14px;padding:5px 0 0}
.load-reference figcaption{font-size:13px;font-weight:730}.load-track{height:44px;position:relative;margin-inline:8px}
.load-track::before{content:"";position:absolute;top:21px;left:0;right:0;border-top:1px solid var(--neutral)}
.load-reference .load-marker{position:absolute;left:var(--position);transform:translateX(-50%);top:16px;height:10px;border-left:1px solid var(--neutral)}
.load-reference .load-marker.peak{border-left-width:2px;border-left-color:var(--accent)}
.load-reference .load-marker span{position:absolute;left:0;top:-15px;transform:translateX(-50%);font-size:11px;white-space:nowrap}
.load-reference .load-marker:nth-child(even) span{top:11px}
@media(max-width:800px){.rail-opening{grid-template-columns:1fr;gap:18px}.duo{gap:20px}}
@media(max-width:540px){.rail-initial dd{font-size:28px}.rail-initial dd small{font-size:11px}.rail-initial div+div{padding-left:6px}.rail .hero .timeline{margin-top:17px}.load-reference{grid-template-columns:1fr;gap:3px}}
`;
function wrap(name, topic, nav, content, source, data) {
  return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' + h(topic) + '</title><style>' + identityCss + css + '</style></head><body class="' + name + '" data-identity="jee"><main><header class="mast"><strong>' + h(topic) + '</strong><nav aria-label="目录">' + nav + '</nav></header>' + content + '<footer id="source" class="source"><p><b>数据来源</b></p><ul>' + source.map(link).join('') + '</ul></footer></main><script type="application/json" id="source-data">' + JSON.stringify(data).replace(/</g, '\\u003c') + '</script></body></html>';
}
function lexus() {
  const data = get('lexus');
  const [before, after] = data.world;
  const increase = after - before;
  const [na, eu] = ['北美', '欧洲'].map(label => data.regions.find(row => row[0] === label));
  const diff = row => row[2] - row[1];
  const growth = row => diff(row) / row[1] * 100;
  const other = increase - diff(na) - diff(eu);
  const record = ['全球', before, after];
  const share = pct(diff(na) / increase * 100);
  for (let year = 0; year < 2; year++) {
    assert.equal(data.regions.reduce((sum, row) => sum + row[year + 1], 0), data.world[year]);
  }
  const line = (year, total, north, previous) => '<div class="measure ' + (previous?'previous':'') + '"><span>' + year + '</span><div class="bar-track"><div class="bar-total" style="width:' + total/9000 + '%"><i class="bar-seg" style="width:' + north/total*100 + '%"></i></div></div><b>' + n(total) + '</b></div>';
  const row = (r, className = '') => '<tr class="' + className + '"><th scope="row">' + h(r[0]) + '</th><td class="number">' + n(r[1]) + '</td><td class="number">' + n(r[2]) + '</td><td class="number delta">' + sign(diff(r)) + '</td><td class="number">' + (growth(r) < 0 ? '−' : '+') + pct(Math.abs(growth(r)),2) + '</td></tr>';
  const contribution = render({kind:'bar',title:'各部分对全球销量净增的贡献（辆）', data:[[na[0],diff(na)],['其余六个地区',other],[eu[0],diff(eu)]], signed:true, scaleMin:-3800, scaleMax:31000, ordered:true,highlight:[na[0]]});
  const content = `
<section class="hero duo">
  <div><p class="eyebrow">2025 年 · 全球销量</p><h1>雷克萨斯多卖的车，<br>九成来自北美</h1>
  <p class="lead">北美卖了 ${n(na[2])} 辆，比上一年多卖 ${n(diff(na))} 辆。欧洲少卖 ${n(Math.abs(diff(eu)))} 辆，是八个地区中唯一销量下降的。</p>
  <div class="metric"><div class="display">${share}</div><p>全球销量净增中，北美贡献的比例</p><div class="metric-pair"><span><b>+${n(diff(na))} 辆</b>北美净增</span><span><b>+${n(increase)} 辆</b>全球净增</span></div></div></div>
  <figure class="herochart"><figcaption class="herofig-title"><strong>北美推高全球销量</strong><span class="fine">2025 年比 2024 年 · 辆</span></figcaption>${contribution}</figure>
</section>
<section class="section" id="changes">
  <div class="section-head"><h2>北美卖了全球近一半的车</h2><p>全球销量从 ${n(before)} 辆增至 ${n(after)} 辆，增长 ${pct(growth(record),2)}。北美以外，合计多卖 ${n(increase-diff(na))} 辆。</p></div>
  <div class="evidence">
  <figure class="herochart" aria-label="2024 年全球 851,214 辆，2025 年全球 882,231 辆。北美分别售出 379,589 和 408,070 辆。">
  <figcaption class="herofig-title"><strong>两年卖了多少辆</strong><span class="fine">销量 · 辆</span></figcaption>
  <div class="scale-bars">${line(2024,before,na[1],true)}${line(2025,after,na[2],false)}</div>
  <div class="scale-axis"><span>0</span><span>45 万</span><span>90 万</span></div>
  <div class="legend"><span><i></i>北美</span><span><i class="rest"></i>其余地区</span></div>
  <p class="hero-note">北美 2025 年售出 <b class="tone">${n(na[2])} 辆</b>，占全球 ${pct(na[2]/after*100)}，同比增长 ${pct(growth(na),2)}。</p></figure>
  <article><h3>欧洲销量</h3><div class="big">−${pct(Math.abs(growth(eu)),2)}</div><p>${n(eu[1])} 辆 → ${n(eu[2])} 辆</p><p class="fine">欧洲少卖 ${n(Math.abs(diff(eu)))} 辆，抵消了其余六个地区增量的四成多。</p></article></div>
</section>
<section class="section" id="detail">
  <div class="section-head"><h2>各地区销量和同比</h2><p>按净增量排序。同比以该地区 2024 年销量为分母。</p></div>
  <table><caption>雷克萨斯全球及各地区销量</caption><thead><tr><th scope="col">地区</th><th scope="col" class="number">2024 年 · 辆</th><th scope="col" class="number">2025 年 · 辆</th><th scope="col" class="number">增减 · 辆</th><th scope="col" class="number">同比</th></tr></thead><tbody>${data.regions.slice().sort((a,b)=>diff(b)-diff(a)).map(r=>row(r,r===na?'focus-row':r===eu?'down-row':'')).join('')}${row(record,'total-row')}</tbody></table>
  <p class="details-note">日本与大洋洲在公告中单列。中国与东亚是亚洲分项，已计入亚洲总量。同比和贡献均由公告的精确销量计算。</p>
  <details class="details-note"><summary>查看亚洲分项</summary><table><caption>亚洲明细</caption><thead><tr><th scope="col">亚洲分项</th><th scope="col" class="number">2024 年 · 辆</th><th scope="col" class="number">2025 年 · 辆</th><th scope="col" class="number">增减 · 辆</th><th scope="col" class="number">同比</th></tr></thead><tbody>${data.asiaDetails.map(r=>row(r)).join('')}</tbody></table></details>
</section>`;
  return wrap('lexus','雷克萨斯全球销量', '<a href="#changes">两年销量</a><a href="#detail">明细</a><a href="#source">来源</a>', content, data.sources, data);
}
const minute = time => time.split(':').map(Number).reduce((hour,min)=>hour*60+min);
function rail() {
  const data = get('rail');
  const trains = data.services.map(([operator, route, station, time, load],i)=>({operator,route,station,time,load,rank:i+1}));
  const [first, second] = trains;
  const gap = first.load - second.load;
  const avg = data.overallPeakLoad;
  const morning = trains.filter(r=>minute(r.time)<minute('10:00'));
  const evening = trains.filter(r=>minute(r.time)>=minute('16:00'));
  assert.equal(morning.length + evening.length, trains.length);
  const timePanel = (which, records, window, highlightStart) => {
    const [start,end]=window;
    const sorted=records.slice().sort((a,b)=>minute(a.time)-minute(b.time));
    const from=minute(start);
    const x = str => 42 + (minute(str) - from) / 180 * 362;
    const y = load => 154-(load-140)*3.1;
    const nextHour = offset => String(Number(start.slice(0,2))+offset).padStart(2,'0') + ':00';
    const ticks = [start, nextHour(1), nextHour(2), end];
    const highlighted=sorted.filter(r=>r.time>=highlightStart);
    const bandLeft=x(highlighted[0].time)-4;
    const bandWidth=x(highlighted.at(-1).time)-x(highlighted[0].time)+8;
    const shapes = sorted.map(r=>{
      const px=x(r.time);
      return `<circle data-rank="${r.rank}" cx="${px}" cy="${y(r.load)}" r="${r.rank<=2?4.3:2.35}" fill="${r.rank<=2?'var(--accent)':'var(--paper)'}" stroke="var(--accent)" stroke-width="1.45"><title>第 ${r.rank} 名 · ${r.time} · ${r.load}%</title></circle>${r.rank<=2?`<text x="${px+10}" y="${y(r.load)-4}" class="event-read">${r.load}%</text>`:''}`;
    }).join('');
    return `<figure class="time-panel ${which==='晚高峰'?'eve':''}"><figcaption class="panel-title"><b>${which} <span class="fine">${start}–${end}</span></b><span class="big">${records.length}<small>班</small></span></figcaption><svg viewBox="0 0 426 183" role="img" aria-label="${which}${records.length}班，时刻和负载率 ${sorted.map(r=>r.time+' '+r.load+'%').join('、')}">
      <rect class="time-band" x="${bandLeft}" y="26" width="${bandWidth}" height="128" fill="var(--surface)"/>
      <path d="M42 154 H404" stroke="var(--neutral)"/>
      ${[140,160,180].map(load=>`<path d="M37 ${y(load)} h5" stroke="var(--neutral)"/><text x="33" y="${y(load)+4}" text-anchor="end">${load}%</text>`).join('')}
      ${ticks.map(t=>`<path d="M${x(t)} 154 v5" stroke="var(--neutral)"/><text x="${x(t)}" y="174" text-anchor="middle">${t}</text>`).join('')}${shapes}</svg></figure>`;
  };
  const loadTrack=[[avg,'高峰平均'],[100,'总运力'],[second.load,''],[first.load,'']].map(([value,label])=>
    `<div class="load-marker ${value>100?'peak':''}" data-load="${value}" style="--position:${value/2}%"><span>${value}% ${label}</span></div>`).join('');
  const tableRows=trains.map(r=>`<tr class="${r.rank<=2?'focus-row':''}"><th scope="row">${r.rank}</th><td><div class="train-route">${h(r.route)}</div><div class="train-operator">${h(r.operator)}</div></td><td>${h(r.station)}</td><td class="number time">${r.time}</td><td class="number table-key">${r.load}%</td></tr>`).join('');
  const content = `
<section class="hero" id="times">
  <div class="rail-opening">
    <div><p class="eyebrow">英格兰和威尔士 · 2025 年秋季典型工作日</p><h1>最挤的十班车，<br>六班集中在早上 19 分钟内</h1><p class="lead">08:09 到圣潘克拉斯国际站的列车负载率最高，为 ${first.load}%。17:46 到尤斯顿站的列车排第二，为 ${second.load}%，两班相差 ${gap} 个百分点。</p></div>
    <div class="rail-side">
      <p class="rail-hero-kpi"><strong>${morning.length}<small> / ${trains.length} 班</small></strong><span>08:09–08:28 到达最挤站点</span></p>
      <dl class="rail-initial" aria-label="榜单前两班的负载率及差距">
      <div><dt>08:09 · 圣潘克拉斯</dt><dd>${first.load}<small>%</small></dd></div>
      <div><dt>17:46 · 尤斯顿</dt><dd>${second.load}<small>%</small></dd></div>
      <div><dt>前两班相差</dt><dd>${gap} <small>个百分点</small></dd></div>
      </dl>
    </div>
  </div>
  <div class="timeline">${timePanel('早高峰',morning,data.windows.morning,'08:09')}${timePanel('晚高峰',evening,data.windows.evening,'17:46')}</div>
  <p class="timeline-caption">早高峰的六班集中在 08:09–08:28。晚高峰有一班在 16:45，另外三班在 17:46–17:56。图中时刻是每班车到达最挤站点的时间。</p>
  <figure class="load-reference"><figcaption>前两班与参照比较</figcaption><div class="load-track" aria-label="从 0% 到 200% 的负载率刻度">${loadTrack}</div></figure>
  <p class="timeline-caption">高峰平均仅指报告覆盖的主要城市。总运力在适用时计入站位。</p>
</section>
<section id="detail" class="section">
  <div class="section-head"><h2>十班列车分别在哪里最挤</h2><p>按负载率从高到低排列。始发站和终到站用箭头相连。</p></div>
  <table><caption>2025 年高峰时段负载率最高的十班列车</caption><thead><tr><th scope="col">排名</th><th scope="col">线路及运营商</th><th scope="col">最大负载点</th><th scope="col" class="number">到达时刻</th><th scope="col" class="number">负载率</th></tr></thead><tbody>${tableRows}</tbody></table>
  <p class="details-note">负载率为标准车厢乘客数除以标准车厢总运力，适用时计入站位。100% 表示达到总运力。统计采用 2025 年秋季典型工作日的观测，个别车次样本较小，精度低于站点或城市汇总。六早四晚仅描述这十班。</p>
</section>`;
  return wrap('rail','高峰列车拥挤度', '<a href="#times">时刻</a><a href="#detail">十班明细</a><a href="#source">来源</a>', content, data.sources, data);
}
fs.writeFileSync(path.join(__dirname, 'lexus.html'), lexus());
fs.writeFileSync(path.join(__dirname, 'rail.html'), rail());

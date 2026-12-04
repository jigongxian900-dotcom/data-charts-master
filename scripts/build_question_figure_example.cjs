'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {chooseFigure} = require('./question-figure.cjs');
const {plate} = require('./build_editorial_report.cjs');
const {h} = require('./editorial-charts.cjs');

const root = path.resolve(__dirname, '..');
const source = {
  labels:['2024','2025'], unit:'百万欧元', whole:[6677,7146], partition:true,
  data:[['汽车及零部件',5728,6005],['赞助、商业及品牌',670,820],['其他业务',279,321]]
};
const citation = 'https://www.sec.gov/Archives/edgar/data/1648416/000164841626000018/fnvfy2025results.htm';
const views = {
  level:['谁收入最大？','2025 财年收入','三项业务共用一个零点，条越长，本期收入越高。'],
  change:['谁增收最多？','各项收入的同比增量','用本年收入减去上年收入。条尾是增量，业务名称下方保留两期原值。'],
  rate:['谁涨得最快？','各项收入的同比增速','每项增量除以该业务的上年收入。上年规模较小的业务也可能增长最快。'],
  contribution:['新增收入从哪来？','集团净增收入的构成','三项增量之和等于集团新增净营收，每段宽度表示该项占合计的比例。']
};
const colors = ['#a73a2c','#24665d','#765b39'];
const fmt = new Intl.NumberFormat('zh-CN',{maximumFractionDigits:1});
const n = v => fmt.format(v);
const change = (a,b) => b-a;
const rank = {};
function answer(intent,chosen){
  const {label,value}=chosen.ranking[0];
  const [,a,b]=source.data.find(row=>row[0]===label);
  const net=change(...source.whole), amount=change(a,b);
  const read=n(value);
  switch(intent){
    case 'level': return [label,read,source.unit,'本期收入最高',`${chosen.ranking.map(row=>n(row.value)).join(' ＞ ')} 百万欧元`];
    case 'change': return [label,'+'+read,source.unit,'同比增收最多',`${n(b)} − ${n(a)} ＝ ${n(amount)} 百万欧元`];
    case 'rate': return [label,'+'+read,'%','同比增速最快',`(${n(b)} − ${n(a)}) ÷ ${n(a)} ≈ ${read}%`];
    case 'contribution': return [label,read,'%','占集团新增净营收',`${n(amount)} ÷ (${n(source.whole[1])} − ${n(source.whole[0])}) ≈ ${read}%`];
  }
}
const panels = Object.entries(views).map(([intent,[,title,caption]])=>{
  const choice=chooseFigure(source,intent);
  const [label,number,unit,what,formula]=answer(intent,choice);
  const fig={...choice.figure,id:'chart-'+intent,title,visualIdentity:'jee',wideGrowthComparison:true};
  // Keep the business-category ink with its row, including when ranking order changes.
  rank[intent]=fig.data.map(r=>source.data.findIndex(s=>s[0]===r[0]));
  let material=plate(fig);
  if(intent==='rate')material=material.replace('<p class="figure-unit">'+h(source.unit)+'</p>','<p class="figure-unit">同比增速（%）</p>');
  const from=source.data.findIndex(s=>s[0]===label);
  return `<section role="tabpanel" id="view-${intent}" data-intent="${intent}" style="--accent:${colors[from]}" aria-labelledby="tab-${intent}" ${intent==='level'?'':'hidden'}>
    <div class="answer" style="--subject:${colors[from]}"><p class="business">${h(label)}</p><p class="number">${h(number)}<small>${h(unit)}</small></p>
    <h2>${h(what)}</h2><p class="formula">${h(formula)}</p></div>
    <div class="evidence">${material}<p class="how">${h(caption)}</p></div>
   </section>`;
}).join('');
const tabs=Object.entries(views).map(([id,[label]],i)=>`<button type="button" role="tab" id="tab-${id}" aria-controls="view-${id}" aria-selected="${!i}" tabindex="${i?-1:0}" data-key="${id}">${h(label)}</button>`).join('');
const table=source.data.concat([['集团净营收',...source.whole]]).map(r=>`<tr><th>${h(r[0])}</th><td>${n(r[1])}</td><td>${n(r[2])}</td><td>+${n(change(r[1],r[2]))}</td></tr>`).join('');
const css=['editorial-canvas.css','jee-identity.css'].map(name=>fs.readFileSync(path.join(root,'assets',name),'utf8')).join('\n');
const ownCSS=`
:root{--paper:#f7f4ed;--ink:#252721;--muted:#605f56;--accent:#a73a2c;--accent2:#24665d;--grid:#bebbb0;--line:#c6c2b6;--quiet:#8e8b7e;--neutral:#817d70;--sans:"Microsoft YaHei","PingFang SC",sans-serif;--serif:Georgia,"Songti SC",SimSun,serif;--number:Georgia,serif}
[hidden]{display:none!important}body{min-height:100vh}main.reader{width:min(1256px,calc(100% - 64px));margin:auto;padding:24px 0 48px}
.top,.end{display:flex;align-items:center;justify-content:space-between;gap:20px;color:var(--muted);font-size:14px}.top{border-bottom:1px solid var(--ink);padding-bottom:15px}.top a,.end a{text-underline-offset:4px}.top strong{color:var(--ink)}
.intro{display:flex;align-items:end;justify-content:space-between;gap:20px;padding:37px 0 26px}.intro h1{font:660 clamp(33px,4.3vw,67px)/1.12 var(--sans);letter-spacing:-.065em}.intro p{color:var(--muted);margin-top:12px;font-size:17px}
.period{white-space:nowrap;font:italic clamp(21px,2.2vw,34px) Georgia,serif;color:var(--muted)}
[role=tablist]{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border-block:1px solid var(--line)}
[role=tab]{cursor:pointer;border:0;border-inline-end:1px solid var(--line);background:transparent;padding:16px 9px;font-size:clamp(14px,1.35vw,19px);font-weight:600}[role=tab]:last-child{border-inline-end:0}[role=tab]:hover{background:#e8e4d9}[role=tab][aria-selected=true]{background:var(--ink);color:#fff}
[role=tabpanel]{display:grid;grid-template-columns:minmax(242px,.65fr) minmax(0,1.65fr);margin:30px 0 20px;min-height:320px;gap:clamp(20px,3vw,50px)}
.answer{border-top:5px solid var(--subject);padding:14px 0}.business{font:650 24px/1.45 var(--sans);color:var(--subject)}.answer h2{font:600 18px/1.45 var(--sans);margin:5px 0 24px}.number{margin:20px 0 0;white-space:nowrap;letter-spacing:-.07em;font:500 clamp(52px,5.5vw,88px)/1.05 Georgia,serif;color:var(--subject)}.number small{letter-spacing:0;margin-inline-start:7px;font:500 19px var(--sans);color:var(--ink)}
.formula{border-top:1px solid var(--line);padding-top:13px;font:500 16px/1.6 var(--sans);font-variant-numeric:tabular-nums}
.evidence{min-width:0;border-top:1px solid var(--line);padding-top:16px}.evidence .ed-figure{padding:0;border:0;margin:0;max-width:none;min-width:0}.evidence figcaption{padding:0;margin:0}.evidence .ed-figure h2{font:650 24px/1.3 var(--sans)}.evidence .figure-unit,.evidence .figure-note{font-size:14px;color:var(--muted)}.evidence .figure-unit{margin-block:6px 14px}.how{margin-top:16px;padding-top:12px;border-top:1px solid var(--line);color:var(--muted);font-size:14px;line-height:1.6}
.evidence .growth-compare .ed-bar{font-size:16px;min-height:43px}.evidence .ed-bar .track{height:16px}.growth-originals{display:block;color:var(--muted);font:400 13px/1.6 var(--sans)}
.evidence rect[data-ink]{fill:var(--category-ink)!important;fill-opacity:1!important}
.evidence .ed-bar[data-ink] .bar{background:var(--category-ink)!important}.evidence .ed-bar[data-ink] b{color:var(--category-ink)!important}
.evidence .part-band-label.inside{color:white!important}.evidence .part-band-label.inside>*{background:transparent}
.evidence .jee-figure .plate{width:100%;height:auto}.evidence .ed-bar>span,.evidence .part-band-label{letter-spacing:0}
.raw{border-top:1px solid var(--ink);padding-top:14px}summary{cursor:pointer;font-weight:650;width:fit-content}table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums;font-size:15px;margin:12px 0}th,td{text-align:right;padding:8px;border-bottom:1px solid var(--line)}th:first-child{text-align:left;padding-left:0}tbody th{font-weight:500}
.end{align-items:baseline;flex-wrap:wrap;margin-top:20px}
@media(max-width:800px){main.reader{width:calc(100% - 36px)}[role=tabpanel]{grid-template-columns:minmax(170px,.58fr) minmax(0,1.42fr);gap:20px}.intro{padding:26px 0 18px}.answer .number{font-size:48px}.number small{font-size:14px}.evidence .ed-bar{grid-template-columns:minmax(90px,1fr) 1.6fr}}
@media(max-width:650px){.intro{display:block}.period{display:none}[role=tablist]{grid-template-columns:repeat(2,minmax(0,1fr))}[role=tab]:nth-child(-n+2){border-bottom:1px solid var(--line)}[role=tab]:nth-child(2){border-right:0}[role=tabpanel]{display:block;margin:18px 0}.answer{display:grid;grid-template-columns:1fr auto;column-gap:10px}.answer .business{font-size:19px}.answer .number{grid-column:2;grid-row:1 / span 2;align-self:center;margin:0}.answer h2{margin:2px 0 6px;font-size:15px}.formula{grid-column:1/-1;margin-top:9px;padding-top:6px;font-size:14px}.evidence .ed-figure h2{font-size:20px}.top,.end{font-size:12px}.evidence .growth-compare .ed-bar{font-size:14px}.evidence .growth-periods{font-size:12px}}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
`;
const html=`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>同一份数据，换个问法 · 法拉利收入</title><style>${css}\n${ownCSS}</style></head>
<body data-identity="jee"><main class="reader"><header class="top"><a href="../../catalog.html">← 图表目录</a><strong>法拉利 · 年度业绩</strong></header>
<div class="intro"><div><h1>同一份数据，换个问法</h1><p>法拉利的三项业务各贡献了多少收入？选一个问题，直接比较。</p></div><span class="period">2024 — 2025</span></div>
<nav aria-label="选择收入问题" role="tablist">${tabs}</nav>${panels}
<details class="raw"><summary>核对两年原值 · 百万欧元</summary><table><thead><tr><th>业务</th><th>2024</th><th>2025</th><th>同比增量</th></tr></thead><tbody>${table}</tbody></table></details>
<footer class="end"><span>来源为法拉利截至 12 月 31 日的两个完整财年。<a href="${citation}" target="_blank" rel="noopener">2025 全年业绩原表 ↗</a></span><a href="../../references/chart-choice.md">查看选图依据 ↗</a></footer></main>
<script id="source-data" type="application/json">${JSON.stringify(source)}</script>
<script>
const rank=${JSON.stringify(rank)},colors=${JSON.stringify(colors)},tabs=[...document.querySelectorAll('[role=tab]')];
const panels=[...document.querySelectorAll('[role=tabpanel]')];
for(const panel of panels){
 const indexes=rank[panel.dataset.intent],marks=panel.querySelectorAll('.jee-measure-body,.ed-bar,.jee-growth-shape rect,.part-band-segments [data-part]');
 marks.forEach((m,i)=>{const color=colors[indexes[i]];m.setAttribute('data-ink','');m.style.setProperty('--category-ink',color)});
 indexes.forEach((index,i)=>panel.style.setProperty('--cat-'+i,colors[index]));
}
function select(key){
 const b=tabs.find(t=>t.dataset.key===key)||tabs[0];
 for(const t of tabs){const selected=t===b;t.setAttribute('aria-selected',String(selected));t.tabIndex=selected?0:-1}
 for(const p of panels){const on=p.dataset.intent===b.dataset.key;p.hidden=!on;p.classList.toggle('playing',on&&!matchMedia('(prefers-reduced-motion: reduce)').matches)}
}
function selectFrom(tab){select(tab.dataset.key);if(location.hash.slice(1)!==tab.dataset.key)history.pushState(null,'','#'+tab.dataset.key)}
tabs.forEach((tab,i)=>{tab.addEventListener('click',()=>selectFrom(tab));tab.addEventListener('keydown',e=>{
 const keys={ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1};
 if(Object.hasOwn(keys,e.key)){e.preventDefault();const next=tabs[keys[e.key]];selectFrom(next);next.focus()}
})});
window.addEventListener('hashchange',()=>select(location.hash.slice(1)));select(location.hash.slice(1));
</script></body></html>`;
const out=path.join(root,'examples/question-figure/index.html');
fs.mkdirSync(path.dirname(out),{recursive:true});
fs.writeFileSync(out,html);
console.log(path.relative(root,out));

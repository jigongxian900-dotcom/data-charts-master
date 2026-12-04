'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const assets = name => fs.readFileSync(path.join(__dirname, '../assets', name), 'utf8');
const html = value => String(value).replace(/[&<>"']/g, ch => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[ch]);
const num = (value, digits = 1) => value.toLocaleString('zh-CN', {minimumFractionDigits: digits, maximumFractionDigits: digits});
const signed = (value, digits = 1) => (value > 0 ? '+' : value < 0 ? '−' : '') + num(Math.abs(value), digits);
const percent = ([plan,, gap]) => signed(100 * gap / plan) + '%';
const out = r => r[2];
const label = (value, unit) => signed(value * 100) + ' ' + unit;
const svg = (width, height, name, content) => `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${html(name)}">${content}</svg>`;
const write = (x, y, txt, css, anchor = 'start') => `<text text-anchor="${anchor}" x="${x}" y="${y}" class="${css}">${html(txt)}</text>`;

const entries = [
  ['01','证据简报','按交通方式看差额，把定义留在证据旁','research'],
  ['02','阶段里程碑','沿时间回看客运量与无障碍接送','milestone'],
  ['03','阶段数据海报','同屏并读两项累计结果','poster'],
  ['04','运营月报','先看当月，再回看已核验月度记录','monthly'],
  ['05','无障碍接送专题','让容易被总量淹没的一项有自己的版心','story'],
  ['06','经营长篇复盘','先看反差，再追到月份和业务分项','review'],
  ['07','经营数据拼贴','一张散点、一张份额图和两项直标值','collage'],
  ['08','每百人次的构成','把报告口径变成能数得清的份额','population'],
  ['09','经营总览','切换当月和累计，读数与图同步','dashboard'],
  ['10','经营记录手记','把三份正式发布接成有出处的时间线','journal'],
  ['11','决策一页简报','一个大数字，一张差额图，一个复核动作','brief'],
  ['12','经营速览','两个指标并排扫读，差额贴在图旁','glance'],
];

function model(data) {
  assert.ok(Number.isInteger(data.year) && Number.isInteger(data.month) && data.month > 0 && data.month < 13);
  assert.ok(Array.isArray(data.groups) && new Set(data.groups).size === data.groups.length && data.groups.length >= 2);
  assert.match(data.source, /^https:\/\//);
  for (const period of [data.monthly, data.ytd]) {
    for (const metric of [period.rides, period.fares]) {
      assert.equal(metric.items.length, data.groups.length);
      for (const row of [metric.total, ...metric.items]) {
        assert.ok(row.length === 3 && row.every(Number.isFinite) && row[0] > 0 && row[1] >= 0);
        assert.ok(Math.abs(row[1] - row[0] - row[2]) <= .00101, 'Published variance exceeds tolerance');
      }
    }
  }
  let last = 0;
  for (const item of data.observations) {
    assert.ok(item.month > last && item.month <= data.month && [item.count,item.fares,item.access].every(value => Number.isFinite(value) && value > 0));
    assert.match(item.source, /^https:\/\//);
    last = item.month;
  }
  assert.ok(data.observations.length >= 3 && last === data.month);
  assert.equal(data.observations.at(-1).count, data.monthly.rides.total[1]);
  assert.equal(data.observations.at(-1).fares, data.monthly.fares.total[1]);
  const worst = data.monthly.fares.items.reduce((a, b, i, rows) => out(b) < out(rows[a]) ? i : a, 0);
  const main = data.groups[worst];
  return {...data, worst, main, current: data.month + ' 月', window: '1–' + data.month + ' 月'};
}

function intervals(groups, metric, unit, worst, multiplier = 1, digits = 3) {
  const bound = Math.max(...metric.items.map(row => Math.abs(row[2])), .001);
  return `<div class="intervals" aria-label="各项预测差额，单位${unit}">${metric.items.map((row, i) => {
    const v = out(row);
    const stop = v === 0 ? 'zero' : v < 0 ? 'negative' : 'positive';
    return `<div class="interval ${i===worst?'key':''}" data-evidence="${i}"><span>${html(groups[i])}</span><span class="track" aria-hidden="true"><i class="${stop}" style="--size:${Math.abs(v)/bound*48}%"></i></span><b>${signed(v*multiplier, digits)}</b></div>`;
  }).join('')}<div class="axis-note">低于预测 <span>0</span> 高于预测 <em>${unit}</em></div></div>`;
}

function paired(groups, metric, unit) {
  const max = Math.max(...metric.items.flatMap(row => row.slice(0, 2)), 1);
  return `<div class="paired"><div class="legend"><i></i>年中预测 <i></i>实绩 <span>${unit}</span></div>${metric.items.map((row,i) =>
    `<div class="pair" data-evidence="${i}"><b>${html(groups[i])}</b><div><p><span class="forecast" style="--size:${100*row[0]/max}%"></span><strong>${num(row[0],3)}</strong></p><p><span class="actual" style="--size:${100*row[1]/max}%"></span><strong>${num(row[1],3)}</strong></p></div></div>`
  ).join('')}</div>`;
}

function sequence(data, metric, axis, line = true) {
  const rows = data.observations;
  const values = rows.map(row => row[metric]);
  const step = metric === 'access' ? .2 : metric === 'fares' ? 40 : 20;
  const lo = Math.floor(Math.min(...values)/step)*step;
  const hi = Math.ceil(Math.max(...values)/step)*step;
  const x = month => 61 + (month - 1) * 503 / Math.max(1,data.month - 1);
  const y = value => 172 - 135 * (value - lo) / Math.max(step, hi - lo);
  let previous;
  let linePath = '';
  const dots = rows.map(row => {
    linePath += `${previous === row.month-1?' L':' M'}${x(row.month)} ${y(row[metric])}`;
    previous = row.month;
    const focus = row.month === data.month;
    return `<g ${focus?'data-evidence="1" class="last"':''}><title>${row.month} 月 · ${num(row[metric],3)} ${axis}</title>${line?'':`<path class="stem" d="M${x(row.month)} 172V${y(row[metric])}"/>`}<circle cx="${x(row.month)}" cy="${y(row[metric])}" r="${focus?6:4}"/>${focus?write(x(row.month),y(row[metric])-13,num(row[metric],3),'point','end'):''}</g>`;
  }).join('');
  const days = Array.from({length:data.month}, (_,i) => write(x(i+1),203,(i+1)+'月',rows.some(row=>row.month===i+1)?'ticks':'absent','middle')).join('');
  return svg(590,218,axis+'，横轴为月份，留空月份未纳入本图',
    `<path class="base" d="M61 172H564"/>`+write(7,43,num(hi,metric==='access'?1:0),'ticks')+write(7,174,num(lo,metric==='access'?1:0),'ticks')+
    (line?`<path class="line" d="${linePath}"/><path class="tracer" pathLength="1" d="${linePath}" data-evidence="0"/>`:'')+dots+days);
}

function bridge(data) {
  const final = out(data.ytd.fares.total);
  const month = out(data.monthly.fares.total);
  const start = final - month;
  const lo = Math.min(0, final, start), hi = Math.max(0, final, start);
  const y = value => 39 + 131*(hi-value)/Math.max(.001,hi-lo);
  const names = ['此前累计',data.current + '单月',data.window+'累计'];
  const values = [[0,start],[start,final],[0,final]];
  const bars = values.map(([from,to],i) => {
    const x = 61+i*196;
    const negative = to<from;
    const entry=i===1?start:final;
    const join=i===0?'':`<path class="tracer handoff" pathLength="1" d="M${x-108} ${y(entry)}H${x}"/>`;
    return `<g data-evidence="${i}">${join}<rect x="${x}" y="${Math.min(y(from),y(to))}" width="88" height="${Math.abs(y(from)-y(to))}" class="${negative?'loss':'gain'}"/>${write(x+44,Math.min(y(from),y(to))-13,signed([start,month,final][i],3),'point','middle')}${write(x+44,210,names[i],'ticks','middle')}</g>`;
  }).join('');
  return svg(590,225,'票款相对预测的累计差额，单位百万美元',
    `<path class="base" d="M22 ${y(0)}H552"/>`+write(7,y(0)+5,'0','ticks')+
    `<path class="connector" d="M149 ${y(start)}H257M345 ${y(final)}H453"/>`+bars);
}

function rankShares(data) {
  const values = data.monthly.rides.items.map(row=>row[1]);
  const total = values.reduce((a,b)=>a+b,0);
  const raw = values.map(v=>v/total*100);
  const count = raw.map(Math.floor);
  const order = raw.map((v,i)=>[v-count[i],i]).sort((a,b)=>b[0]-a[0]);
  const remainder=100-count.reduce((a,b)=>a+b,0);
  for(const [,index] of order.slice(0,remainder)) count[index]++;
  const dots=count.flatMap((n,i)=>Array(n).fill(i)).map((i,j)=>`<circle class="share-${i%4}" cx="${18+(j%20)*29}" cy="${18+Math.floor(j/20)*27}" r="7"/>`).join('');
  return `<div data-evidence="0">${svg(590,144,'每百人次构成，点数按最大余数法近似',dots)}</div><ul class="split-key">${data.groups.map((s,i)=>`<li data-evidence="${i+1}"><span class="swatch share-${i%4}"></span>${html(s)} <b>${num(raw[i])}%</b></li>`).join('')}</ul>`;
}

function scatter(data) {
  const rows=data.observations;
  const x=r=>53+(r.count-110)/Math.max(40,Math.max(...rows.map(r=>r.count))-110)*485;
  const y=r=>152-(r.fares-250)/Math.max(80,Math.max(...rows.map(r=>r.fares))-250)*118;
  return svg(590,215,'已核验月份的客运量与票款，各点代表一个月份',
    '<path class="base" d="M53 18V152H550"/>'+
    write(12,24,'票款','ticks')+write(556,190,'客运量','ticks','end')+
    rows.map((r,i)=>`<g data-evidence="${i}" class="${r.month===data.month?'last':''}"><title>${r.month} 月 · ${num(r.count,3)} 百万人次 · ${num(r.fares,3)} 百万美元</title><circle cx="${x(r)}" cy="${y(r)}" r="5"/>${write(x(r)+10,y(r)+3,r.month+'月','ticks')}</g>`).join(''));
}

function figure(title, scene, note = '', cls = '') {
  return `<figure class="${cls}" data-play><figcaption><h2>${html(title)}</h2><button type="button" class="play" aria-label="重播 ${html(title)}">重播</button></figcaption>${scene}${note?`<p class="caption">${html(note)}</p>`:''}</figure>`;
}

const headline = (title, sub = '') => `<div class="headline"><h1>${title}</h1>${sub?`<p>${sub}</p>`:''}</div>`;
const stat = (value, title, unit = '') => `<div class="stat"><span>${title}</span><strong>${value}</strong>${unit?`<small>${unit}</small>`:''}</div>`;
const note = (title, value) => `<section class="text-note"><h2>${title}</h2><p>${value}</p></section>`;

function composition(id, d) {
  const {monthly:m,ytd:t,window:w,current:c,main,worst,groups}=d;
  const money='百万美元', rides='百万人次';
  const gap=out(m.fares.items[worst]);
  const share=out(m.fares.total)<0 && gap<0 ? num(100*gap/out(m.fares.total))+'%' : '';
  const lead=`优先核对${html(main)}票款差额`;
  const scope=`${c}及${w}累计使用同一${html(d.plan)}。单位为百万。官方分项、总数和差额各自取整。`;
  const rfig=(period,title)=>figure(title,intervals(groups,period.rides,'百万人次',worst));
  const ffig=(period,title,copy='')=>figure(title,intervals(groups,period.fares,money,worst),copy);
  const chart=figure('各月客运量实绩',sequence(d,'count',rides),'只连相邻的已核验月份，留空表示本报告未纳入记录。','wide-figure');
  const rate=stat(percent(m.rides.total),c+'客运量对预测');
  const cash=stat(percent(m.fares.total),c+'票款对预测');
  const cumulative=`<div class="stats">${stat(percent(t.rides.total),w+'累计客运量')}${stat(percent(t.fares.total),w+'累计票款')}</div>`;
  const monthRead=`<strong>${num(m.rides.total[1],3)}</strong> 百万人次 · 票款 <strong>${num(m.fares.total[1],3)}</strong> 百万美元`;
  const outcome=`到 ${w}，累计客运量预测差额为 ${label(out(t.rides.total),'万人次')}，累计票款预测差额为 ${label(out(t.fares.total),'万美元')}。`;
  const evidence=ffig(m,c+'各方式票款差额',share?`${html(main)}占当月票款净缺口的 ${share}。`:'以各方式相对预测的差额排序核对。');
  const bothBelow=out(m.rides.total)<0 && out(m.fares.total)<0;
  const splitDirection=out(t.rides.total)>0 && out(t.fares.total)<0;
  const reversed=out(t.fares.total)<0 && out(t.fares.total)-out(m.fares.total)>0;
  const largestCumulative=t.rides.items.reduce((winner,row,i,rows)=>out(row)>out(rows[winner])?i:winner,0);
  const cumulativeEvidence=`${w}，${html(groups[largestCumulative])}客运量的预测差额为 ${label(out(t.rides.items[largestCumulative]),'万人次')}，该项的累计票款预测差额为 ${label(out(t.fares.items[largestCumulative]),'万美元')}。`;
  switch(id) {
    case '01':return headline('客运与票款的差额<br>分别落在哪里？',`${c}实绩与年中预测`)+`<div class="rail"><div>${rfig(m,'客运少在哪里')}${evidence}</div><aside>${note('比较口径',scope)}${note('读完这两张图',`${html(main)}是当月最大的票款缺口项。相对预测的差额与各方式业务规模要分开读。`)}</aside></div>`;
    case '02':return headline(`从年初走到 ${c}`,`${html(d.shortName)} · 已核验月度里程碑`)+
      `<ol class="milestones">${[d.observations[0],d.observations[Math.floor(d.observations.length/2)],d.observations.at(-1)].map(r=>`<li><sup>${r.month} 月</sup><b>${num(r.count,3)}</b><span>百万人次</span></li>`).join('')}</ol>`+chart+note('回到累计',outcome);
    case '03':return headline('累计经营的两面',`${html(d.shortName)} · ${w} 同期预测对照`)+`<div class="poster-grid">${cumulative}${rfig(t,'客运量差额')}${ffig(t,'票款差额')}</div>`+note('两项结果各用自己的尺度','客运量使用百万人次，票款使用百万美元。正负表示相对各自预测的方向。');
    case '04':return headline(bothBelow?`${c}客运、票款均低于预测`:`${c}客运与票款实绩`,monthRead)+`<div class="month-layout"><div class="stats">${rate}${cash}</div>${figure('实际客运量与预测',paired(groups,m.rides,rides))}</div>`+chart+note('下月跟进',`${lead}。按路线比较付费人次和实际票价，先复核客运与票款的口径。`);
    case '05':return headline('总量之外，看看无障碍接送',`${html(d.shortName)} · ${w}`)+
      `<div class="story-lead">${stat(num(d.observations.at(-1).access,3),c+'无障碍接送','百万人次')}</div>`+
      figure('无障碍接送的月度记录',sequence(d,'access',rides),'留空月份未在本报告纳入；纵轴为百万人次。')+
      note('累计量与预测',`${num(t.rides.items.at(-1)[1],3)} 百万人次，较预测 ${label(out(t.rides.items.at(-1)),'万人次')}。`);
    case '06':return headline(splitDirection?'累计客运超预测，<br>票款缺口出在哪？':'累计客运与票款，<br>差额出在哪？',`${html(d.shortName)} · ${w}经营复盘`)+
      `<nav class="chapters" aria-label="章节"><a href="#overview">累计</a><a href="#bridge">转折</a><a href="#rhythm">月度</a><a href="#modes">方式</a><a href="#next">复查</a></nav>`+
      `<section id="overview" class="review-open">${cumulative}<p>${outcome}</p></section>`+
      `<section id="bridge">${figure(reversed?`${c}把累计票款差额拉到零线下方`:`${c}如何改变累计票款差额`,bridge(d),`单位为百万美元。此前累计差额由同一份报表的累计差额减去 ${c} 单月差额。`)}</section>`+
      `<section id="rhythm"><h2>先把当月量级放回月度记录</h2><div class="side-evidence">${chart}${figure('各月票款实绩',sequence(d,'fares',money),'两张图共享月份，各用自己的单位和纵轴。')}</div></section>`+
      `<section id="modes"><h2>累计客运与票款各由谁拉动</h2><p class="section-dek">${cumulativeEvidence}</p><div class="side-evidence">${rfig(t,'累计各方式客运差额')}${ffig(t,'累计各方式票款差额')}</div><div class="local-evidence">${evidence}</div></section>`+
      `<section id="next">${note('下一期优先核对什么',`${lead}。建议按业务明细核对付费人次、平均实收票价与票务调整。复查该方式票款相对同版预测的差额，以及两项拆解能否与财务汇总对上。`)}</section>`;
    case '07':return headline('人次、票款与出行构成',`${html(d.shortName)} · 运营数据图版`)+
      `<div class="collage">${stat(num(m.rides.total[1],3),c+'百万人次')}${figure('每个点是一个已核验月份',scatter(d),'横轴客运量（百万人次），纵轴票款（百万美元）。点位用于比较，不用来推断因果。')}${figure(c+'人次构成',rankShares(d),'100 个点按实际占比近似分配。')}${cash}</div>`;
    case '08':return headline('每一百次乘车，分布在哪里？',`${c}共 ${num(m.rides.total[1],3)} 百万人次`)+figure(c+'三项人次构成',rankShares(d),'每点约代表 1% 人次。人次可重复计量；分母为三项公布实绩之和。')+
      `<div class="side-evidence">${note('构成',`占比回答不同方式各承担多少人次。读数采用实际分项，不把百点图反推为精确总量。`)}${note('差额',`${html(main)}票款相对预测差额为 ${label(gap,'万美元')}，与人次份额是两种读法。`)}</div>`;
    case '09':return headline('客运与票款总览',`${html(d.shortName)} · 年中预测对照`)+
      `<div class="segments" role="group" aria-label="比较期间"><button aria-pressed="true" data-scope="month">${c}</button><button aria-pressed="false" data-scope="ytd">${w}</button></div>`+
      [['month',m],['ytd',t]].map(([key,period])=>`<section class="dash-content" data-view="${key}" ${key==='ytd'?'hidden':''}><div class="stats">${stat(percent(period.rides.total),'客运量对预测')}${stat(percent(period.fares.total),'票款对预测')}</div><div class="side-evidence">${rfig(period,'各方式客运差额')}${ffig(period,'各方式票款差额')}</div></section>`).join('');
    case '10':return headline('三份月报，三次核对',`${html(d.shortName)} · 运营记录`)+
      `<ol class="journal">${[d.observations[0],d.observations[Math.floor(d.observations.length/2)],d.observations.at(-1)].map(r=>`<li><time>${r.month} 月</time><div><h2>${num(r.count,3)} 百万人次</h2><p>票款 ${num(r.fares,3)} 百万美元 · 无障碍接送 ${num(r.access,3)} 百万人次</p><a href="${html(r.source)}">查阅该期发布</a></div></li>`).join('')}</ol>`+
      figure('公开记录中的客运量',sequence(d,'count',rides,false),'纵轴下限见图，各点比较实绩。');
    case '11':return headline(lead,`${c} · ${html(d.plan)}`)+
      `<div class="brief-hero"><div><strong>${signed(gap*100)}</strong><span>万美元</span></div><p>${html(main)}票款 ${num(m.fares.items[worst][0]*100)} → ${num(m.fares.items[worst][1]*100)} 万美元${share?`。占当月票款净缺口 ${share}`:''}。</p></div>`+figure(c+'各方式票款差额',intervals(groups,m.fares,'万美元',worst,100,1))+
      note('下一步','先拉路线级付费人次和实收票价，对账后再判断票款缺口来自哪里。');
    case '12':return headline('本期两件事',`${c}经营速览 · ${html(d.shortName)}`)+
      `<div class="glance-grid"><div>${rate}${rfig(m,'看客运差额')}</div><div>${cash}${evidence}</div></div>`+note('累计方向',outcome);
    default:throw new Error('Unknown report '+id);
  }
}

function page(entry, data) {
  const [id,title,,kind]=entry;
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · ${html(data.shortName)}</title>
    <style>${assets('operating-report-set.css')}</style><body data-layout="${kind}"><main>
    <header><span>${html(data.name)} <b>${html(data.shortName)}</b></span><span>${data.year} 年 · ${html(data.window)}</span></header>
    ${composition(id, data)}
    <footer><a href="${html(data.source)}">MTA · NYCT 财务与客运报告</a><span>${html(data.plan)} · 百万数值按发布精度</span></footer>
    </main><script type="application/json" id="source-data">${JSON.stringify(data).replaceAll('<','\\u003c')}</script>
    <script>${assets('evidence-timeline.js')}\n${assets('operating-report-set.js')}</script></body></html>`;
}

function build(input, target) {
  const data=model(input);
  fs.mkdirSync(target,{recursive:true});
  for(const entry of entries)fs.writeFileSync(path.join(target,entry[0]+'.html'),page(entry,data));
  const index=assets('operating-report-index.html');
  fs.writeFileSync(path.join(target,'index.html'),index.replace('@@CARDS@@',entries.map(([id,title,desc])=>
    `<a class="catalog-entry" href="${id}.html"><b>${id}</b><span><strong>${title}</strong><small>${desc}</small></span><i aria-hidden="true">↗</i></a>`).join('')));
  fs.writeFileSync(path.join(target,'数据.json'),JSON.stringify(input,null,2)+'\n');
}

if (require.main===module) {
  const [input,target]=process.argv.slice(2);
  assert.ok(input && target,'node build_operating_report_set.cjs data.json output-directory');
  build(JSON.parse(fs.readFileSync(input,'utf8').replace(/^\uFEFF/,'')),target);
}

module.exports={build};

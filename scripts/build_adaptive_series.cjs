'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {contrast}=require('./chart-palette.cjs');
const assets=path.resolve(__dirname,'../assets');
const themes=JSON.parse(fs.readFileSync(path.join(assets,'color-system.json'),'utf8').replace(/^\uFEFF/,'')).themes;
const esc=(s)=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const day=86400000;
const format=new Intl.NumberFormat('zh-CN',{maximumFractionDigits:2});
const formatDate=date=>Number(date.slice(5,7))+'月'+Number(date.slice(8,10))+'日';
const across=(p)=>p.at(-1)-p[0];
const revealTime=1.28;
const peakHold=.34;

function validate(input){
  assert.ok(input.title&&input.unit&&Array.isArray(input.dates)&&Array.isArray(input.series));
  assert.ok(input.dates.length>=2&&input.dates.length<=366&&input.series.length>=1&&input.series.length<=6);
  assert.ok(input.dates.every((v,i)=>{
    const d=Date.parse(v);
    return /^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(d)&&new Date(d).toISOString().slice(0,10)===v&&(!i||d-Date.parse(input.dates[i-1])===day);
  }),'Align daily values, keeping null as a gap.');
  const ids=new Set();
  for(const series of input.series){
    assert.ok(typeof series.id==='string'&&series.id&&series.label&&!ids.has(series.id));
    ids.add(series.id);
    assert.ok(series.values?.length===input.dates.length&&series.values.some(Number.isFinite));
    assert.ok(series.values.every(x=>x===null||Number.isFinite(x)&&x>=0));
    assert.match(series.url,/^https:\/\//);
  }
}

function choose(input,brief){
  validate(input);
  assert.ok(['monitor','compare'].includes(brief.task)&&['screen','print'].includes(brief.medium));
  if(brief.focus!==undefined)assert.ok(input.series.some(s=>s.id===brief.focus),'Focus series must exist.');
  const chart=brief.task==='compare'&&input.series.length>1?'small-multiples':'annotated-line';
  const dim=brief.medium==='screen'&&brief.viewing==='dim';
  const themeId=dim?'nocturne':brief.tone==='field'?'ink-research':'graphite';
  const theme=themes.find(t=>t.id===themeId);
  const brand=String(brief.brandAccent??'');
  const validBrand=/^#[\da-f]{6}$/i.test(brand)&&contrast(brand,theme.surface)>=4.5&&contrast(brand,theme.paper)>=4.5;
  return {
    chart,layout:chart==='small-multiples'?'field-notes':'reading-rail',
    themeId,theme,accent:validBrand?brand:theme.accent,brandApplied:validBrand,
    selected:chart==='small-multiples'?input.series:[input.series.find(s=>s.id===brief.focus)||input.series[0]],
    motion:chart==='small-multiples'?'aligned-time':'trace-to-evidence',
  };
}

const text=(x,y,label,css='',anchor='start')=>`<text x="${x}" y="${y}" class="${css}" text-anchor="${anchor}">${esc(label)}</text>`;
const line=(x1,y1,x2,y2,css)=>`<line class="${css}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
function peak(s){
  const value=Math.max(...s.values.filter(Number.isFinite));
  const first=s.values.indexOf(value);
  return {value,first,ties:s.values.filter(v=>v===value).length};
}
function drawSeries(item,input,top,main,color,index,holdAt){
  const values=item.values;
  const y0=main?280:155;
  const x=i=>45+i*895/(values.length-1);
  const y=v=>y0-v*(y0-46)/top;
  const p=peak(item);
  const d=values.map((v,i)=>v===null?'':((i&&values[i-1]!==null?'L':'M')+x(i)+' '+y(v))).join(' ');
  const ticks=[0,Math.floor((values.length-1)/2),values.length-1];
  const px=x(p.first),py=y(p.value);
  const labelAnchor=px>670?'end':'start';
  const unit=input.unit;
  const end=values.findLastIndex(Number.isFinite);
  const markers=values.map((v,i)=>v===null?'':`<circle class="sample-dot" data-i="${i}" cx="${x(i)}" cy="${y(v)}" r="${i===p.first?5:1.7}"/>`).join('');
  const clipId='series-window-'+index;
  const arrival=i=>(revealTime*i/(values.length-1)+(i>holdAt?peakHold:0)).toFixed(3)+'s';
  return `<svg class="plot" style="--series:${color}" viewBox="0 0 1015 ${y0+52}" role="img" aria-label="${esc(item.label+'，逐日读数，单位 '+unit)}">
    <defs><clipPath id="${clipId}"><rect class="reveal-window" x="38" y="0" width="910" height="${y0+10}"/></clipPath></defs>
    ${line(45,y0,940,y0,'axis')}${line(45,46,45,52,'tick')}${text(44,33,format.format(top),'scale','end')}${text(29,y0+4,'0','scale','end')}
    <g clip-path="url(#${clipId})"><path class="trace" d="${d}"/><g class="points">${markers}</g></g>
    <g class="peak evidence" style="--at:${arrival(p.first)}">${line(px,py-6,px,py-16,'leader')}
      ${text(px+(labelAnchor==='end'?-7:7),py-21,formatDate(input.dates[p.first])+' · '+format.format(p.value),'peak-label',labelAnchor)}</g>
    ${end!==p.first?`<g class="evidence" style="--at:${arrival(end)}">${text(x(end)+13,y(values[end])+5,format.format(values[end]),'tail')}</g>`:''}
    <circle class="cursor-dot" r="5.5" visibility="hidden"/>
    ${ticks.map(i=>text(x(i),y0+28,formatDate(input.dates[i]),'scale',i===0?'start':i===values.length-1?'end':'middle')).join('')}
    </svg>`;
}

function build(input,brief){
  const plan=choose(input,brief);
  const {selected,theme,chart,accent}=plan;
  const overview=chart==='small-multiples';
  const css=fs.readFileSync(path.join(assets,'adaptive-series.css'),'utf8');
  const top=Math.max(...selected.flatMap(s=>s.values.filter(Number.isFinite)));
  const step=10**Math.floor(Math.log10(top));
  const rounded=step>0?Math.ceil(top/step)*step:top;
  const domain=top===0?1:Number.isFinite(rounded)?rounded:top;
  const peaks=selected.map(s=>peak(s));
  const indexes=peaks.map(p=>p.first).sort((a,b)=>a-b);
  const holdAt=indexes.at(-1);
  const atFraction=holdAt/(input.dates.length-1);
  const duration=revealTime+peakHold;
  const stopStart=100*revealTime*atFraction/duration;
  const stopEnd=100*(revealTime*atFraction+peakHold)/duration;
  const stopWidth=12+895*atFraction;
  const reveal=`@keyframes reveal{from{width:0px}${stopStart.toFixed(3)}%,${stopEnd.toFixed(3)}%{width:${stopWidth.toFixed(3)}px}to{width:910px}}`;
  const gap=across(indexes);
  const main=selected[0],tail=main.values.findLastIndex(Number.isFinite);
  const timeRange=input.dates[0]+' 至 '+input.dates.at(-1);
  const hasTie=peaks.some(p=>p.ties>1);
  const entity=input.entity||'组';
  const claim=overview?(hasTie?`各${entity}第一次达到窗口最高值`:gap===0?`各${entity}同日达到窗口峰值`:selected.length===2?`两${entity}先后达到峰值`:`各${entity}的窗口峰值`):main.label+'的逐日变化';
  const stamp=overview?formatDate(input.dates[indexes[0]])+' — '+formatDate(input.dates[indexes.at(-1)]):formatDate(input.dates[tail])+' · 窗口末次观测';
  const missing=selected.reduce((sum,s)=>sum+s.values.filter(v=>v===null).length,0);
  const detail=overview?`每${entity} ${input.dates.length} 日同窗比较，共用日期和纵轴标尺。`:`观测窗口共 ${input.dates.length} 天。`;
  const source=selected.map(s=>`<a href="${esc(s.url)}">${esc(s.label)} · ${esc(s.id)}</a>`).join('<span class="dot-divider"> · </span>');
  const planSummary={chart:plan.chart,layout:plan.layout,theme:plan.themeId,accent:plan.accent,brandApplied:plan.brandApplied,motion:plan.motion};
  const tokens=`--paper:${theme.paper};--card:${theme.surface};--ink:${theme.ink};--muted:${theme.muted};--accent:${accent};--rule:${theme.neutral}`;
  const options=input.dates.map((d,i)=>`<option value="${i}"${i===(overview?indexes[0]:tail)?' selected':''}>${formatDate(d)}</option>`).join('');
  const cards=selected.map((item,i)=>{
    const their=theme.categorical[(i+1)%theme.categorical.length],color=i===0?accent:contrast(their,theme.surface)>=3?their:theme.ink;
    return `<section class="station"><header><h2>${esc(item.label)}</h2><p class="narrow-peak">${formatDate(input.dates[peaks[i].first])} <span>峰值${peaks[i].ties>1?' · 首次':''}</span><strong>${format.format(peaks[i].value)}</strong></p></header>
    ${drawSeries(item,input,domain,!overview,color,i,holdAt)}</section>`;
  }).join('');
  const runtime=`
const data=JSON.parse(document.getElementById('series').textContent);
const selector=document.getElementById('cursor');
const output=document.getElementById('readout');
const plots=document.querySelector('.plots');
const fmt=new Intl.NumberFormat('zh-CN',{maximumFractionDigits:2});
function update(){
  const index=Number(selector.value);
  for(const plot of plots.querySelectorAll('.plot')){
    const cursor=plot.querySelector('.cursor-dot');
    const dot=plot.querySelector('[data-i="'+index+'"]');
    cursor.setAttribute('visibility',dot?'visible':'hidden');
    if(dot){
      cursor.setAttribute('cx',dot.getAttribute('cx'));
      cursor.setAttribute('cy',dot.getAttribute('cy'));
    }
  }
  output.replaceChildren(...data.selected.map(series=>{
    const row=document.createElement('span');
    const value=series.values[index];
    row.textContent=series.label+' '+(value===null?'缺测':fmt.format(value)+' '+data.unit);
    return row;
  }));
}
selector.addEventListener('change',update);
update();
document.querySelector('[data-play]').addEventListener('click',()=>{
  plots.classList.remove('playing');
  void plots.offsetWidth;
  plots.classList.add('playing');
});`;
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(input.title)} · ${esc(claim)}</title><style>${css}\n${reveal}</style><body style="${tokens};--reveal-time:${duration}s" data-layout="${plan.layout}" data-medium="${brief.medium}">
  <header class="top"><strong>见数</strong><span>${esc(input.title)} · ${esc(timeRange)}</span></header>
  <main class="sheet"><header class="heading"><div><p class="unit">${esc(input.measure||'日度观测')} · ${esc(input.unit)}</p><h1>${esc(claim)}</h1><p class="summary">${esc(detail)}${missing?` ${missing} 个日读数缺测。`:''}</p></div>
  <aside class="read"><strong>${esc(overview?(hasTie?'首次':gap===0?'同日':selected.length===2?gap+' 天':gap+1+' 天内'):format.format(main.values[tail]))}</strong><p>${esc(stamp)}${overview?'':' · '+esc(input.unit)}</p></aside></header>
  <div class="work"><section class="plots" aria-label="站点观察">${cards}</section>
    <footer class="controls"><label for="cursor">核对日期</label><select id="cursor">${options}</select><output id="readout" aria-live="polite"></output>
      <button type="button" data-play>播放证据</button></footer></div>
  ${input.sourceNote?`<p class="method">${esc(input.sourceNote)}</p>`:''}
  <footer class="credits">${source}<span>${esc(input.source)}</span></footer></main>
  <script type="application/json" id="series">${JSON.stringify({selected,unit:input.unit}).replaceAll('<','\\u003c')}</script>
  <script type="application/json" id="design">${JSON.stringify(planSummary)}</script><script>${runtime}</script></body></html>\n`;
}
if(require.main===module){
  const [data,brief,output]=process.argv.slice(2);
  assert.ok(data&&brief&&output,'node build_adaptive_series.cjs source.json brief.json index.html');
  const json=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
  fs.mkdirSync(path.dirname(path.resolve(output)),{recursive:true});
  fs.writeFileSync(output,build(json(data),json(brief)));
}
module.exports={choose,build};

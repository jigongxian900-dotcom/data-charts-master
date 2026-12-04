'use strict';

const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {h,line,tx}=require('./editorial-charts.cjs');
const {intervals,rail,segment,stroke}=require('../assets/composed-evidence-geometry.js');
const assets=entry=>fs.readFileSync(path.join(__dirname,'../assets',entry),'utf8');
const digits=new Intl.NumberFormat('zh-CN',{maximumFractionDigits:2});
const number=value=>digits.format(value);
const colors=['#943c29','#2c5763','#826842','#5b6b49','#b7a993','#77616a'];

function validate(d){
  const text=value=>typeof value==='string'&&Boolean(value.trim());
  assert.ok(['title','intro','scope','unit','source','sourceLabel','differenceTitle'].every(key=>text(d[key])),'Name the comparison and its source');
  assert.equal(new URL(d.source).protocol,'https:');
  assert.ok(Array.isArray(d.groups)&&d.groups.length>=2&&d.groups.length<=4&&d.groups.every(text)&&
    new Set(d.groups).size===d.groups.length,'Supply 2–4 distinct groups');
  assert.ok(Array.isArray(d.categories)&&d.categories.length>=2&&d.categories.length<=6&&
    d.categories.every(row=>text(row.id)&&text(row.name)&&Array.isArray(row.values)&&row.values.length===d.groups.length&&
      row.values.every(v=>Number.isFinite(v)&&v>=0))&&new Set(d.categories.map(row=>row.id)).size===d.categories.length,
    'Supply 2–6 keyed, exhaustive categories with nonnegative values');
  const totals=d.groups.map((_,i)=>d.categories.reduce((sum,row)=>sum+row.values[i],0));
  assert.ok(totals.every(total=>Number.isFinite(total)&&total>0),'Each composition needs a positive total');
  if(d.clock)assert.ok(totals.every(total=>Math.abs(total-24)<1e-8),'Use a 24-hour clock only for an exhaustive day');
  assert.ok(Array.isArray(d.pair)&&d.pair.length===2&&new Set(d.pair).size===2&&
    d.pair.every(i=>Number.isInteger(i)&&i>=0&&i<d.groups.length),'Set the two sides of the comparison');
  assert.ok(Number.isInteger(d.focusCount)&&d.focusCount>=1&&d.focusCount<d.categories.length&&text(d.focusLabel));
  assert.ok(Array.isArray(d.notes)&&d.notes.every(text));
  return totals;
}

function comparison(d){
  const [a,b]=d.pair;
  const rows=d.categories.map(row=>({...row,net:row.values[a]-row.values[b]}))
    .sort((left,right)=>Math.abs(right.net)-Math.abs(left.net));
  const max=Math.max(.0001,...rows.map(row=>Math.abs(row.net)));
  const center=425;
  const height=84+rows.length*45;
  const axis=line(center,48,center,height-22,'net-axis');
  const names=tx(217,32,d.groups[b]+'更多','weak','middle')+tx(632,32,d.groups[a]+'更多','weak','middle');
  const marks=rows.map((row,i)=>{
    const y=70+i*45, x=center+row.net/max*182;
    const directed=row.net===0?'':row.net>0?'+':'−';
    return '<g class="net-row" style="--delay:'+i*.08+'s">'+
      tx(148,y+5,row.name,'net-name','end')+
      '<path d="M'+center+' '+y+'H'+x+'" class="net-proof '+(row.net<0?'reverse':'')+'"/>'+
      '<circle cx="'+x+'" cy="'+y+'" r="3.8" class="net-stop"/>'+
      tx(x+(row.net<0?-10:10),y+6,directed+number(Math.abs(row.net)),'net-value',row.net<0?'end':'start')+
      tx(735,y+5,number(row.values[b])+' / '+number(row.values[a]),'weak','middle')+'</g>';
  }).join('');
  return '<svg class="net-chart" viewBox="0 0 860 '+height+'" role="img" aria-label="'+
    h(d.groups[a]+'减'+d.groups[b]+'，单位'+d.unit)+'">'+axis+names+
    tx(735,32,d.groups[b]+' / '+d.groups[a],'weak','middle')+marks+
    tx(center,height-5,'0 '+d.unit,'weak','middle')+'</svg>';
}

function render(d){
  const totals=validate(d);
  const [a,b]=d.pair;
  const values=d.categories.map(row=>row.values[0]);
  const bounds=intervals(values);
  const focus=values.slice(0,d.focusCount).reduce((sum,value)=>sum+value,0);
  const circle=rail(1);
  const rim=d.clock?Array.from({length:24},(_,i)=>{
    const longer=i%6===0;
    return line(...circle.point(i/24,longer?34:44),...circle.point(i/24,51),i===12?'half-tick':'rim-tick')+
      (longer?tx(...circle.point(i/24,64).map((v,k)=>v+(k?4:0)),i===0?'0 / 24':i,'axis-digit','middle'):'');
  }).join(''):'';
  const spans=bounds.map(([from,to],i)=>'<path data-piece="'+h(d.categories[i].id)+'" class="part" style="--part:'+
    colors[i]+'" d="'+segment(from,to,1,27)+'"><title>'+h(d.categories[i].name)+' '+number(values[i])+' '+h(d.unit)+'</title></path>').join('');
  const names=d.categories.map((row,i)=>'<li style="--part:'+colors[i]+'"><span>'+h(row.name)+
    '</span><b data-amount="'+h(row.id)+'">'+number(values[i])+'</b></li>').join('');
  const groupButtons=d.groups.map((label,i)=>'<button type="button" data-group="'+i+'" aria-pressed="'+String(i===0)+'">'+h(label)+'</button>').join('');
  const markup=`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${h(d.title)} · 见数</title><style>${assets('jee-identity.css')}\n${assets('composed-evidence.css')}</style></head>
<body data-identity="jee"><header class="mast shell"><b>见数</b><span>${h(d.scope)}</span><a href="#source">数据来源</a></header>
<main class="shell">
<header class="editorial"><div><h1>${h(d.title)}</h1><p>${h(d.intro)}</p></div></header>
<section class="spread" aria-label="数据的三种读法">
  <aside class="reading">
    <div id="composition-reading">
      <p class="label">${h(d.focusLabel)}</p>
      <p class="big"><b id="focus-value">${number(focus)}</b><span>${h(d.unit)}</span></p>
      <div class="groups" aria-label="选择数据组" role="group">${groupButtons}</div>
      <ul class="detail">${names}</ul>
    </div>
    <div id="difference-reading" hidden><p class="label">同一活动，两组相差多少</p><h2>${h(d.differenceTitle)}</h2><p class="hint">${h(d.groups[a]+'减'+d.groups[b])}。沿同一条零线读方向和差值，右侧并列原数。</p></div>
  </aside>
  <figure class="primary">
    <nav class="views" aria-label="选择图形"><button type="button" data-view="dial" aria-pressed="true">${d.clock?'看一天':'看构成'}</button>
    <button type="button" data-view="strip" aria-pressed="false">展开共尺</button><button type="button" data-view="difference" aria-pressed="false">比较差额</button></nav>
    <div id="composition-stage">
      <svg class="composition-chart" viewBox="0 0 860 424" role="img" aria-labelledby="composition-description">
        <title id="composition-description">${h(d.groups[0]+'的构成，单位'+d.unit)}</title>
        ${spans}
        <path id="focus-bracket" d="${stroke(0,focus/totals[0],1,-39)}"/>
        <g id="dial-guides" aria-hidden="true">${rim}<text x="430" y="211" id="dial-total" text-anchor="middle">${number(totals[0])}</text><text x="430" y="237" class="axis-unit" text-anchor="middle">${h(d.unit)} · 合计</text></g>
        <g id="strip-guides" aria-hidden="true" opacity="0">
          ${tx(58,143,d.groups[0],'strip-group').replace('<text ','<text id="strip-group" ')}
          ${tx(802,143,d.clock?'累计用时':'当前组总量','weak','end')}
          ${tx(58,263,'0','axis-digit','start')}${tx(802,263,number(totals[0])+' '+d.unit,'axis-digit','end').replace('<text ','<text id="strip-total" ')}
          ${d.clock?[6,12,18].map(hour=>tx(58+744*hour/24,263,hour,hour===12?'axis-digit strip-half':'axis-digit','middle')).join(''):''}
          <g id="strip-readings"></g><g id="aligned-groups"></g>
        </g>
      </svg>
      <figcaption class="hint" id="reading-hint">${d.clock?'一圈就是 24 小时。每段表示累计用时。':'一圈是该组的整体，每段表示一个分项。'}</figcaption>
    </div>
    <div id="difference-stage" hidden>${comparison(d)}</div>
  </figure>
</section>
<footer id="source" class="source"><div>${d.notes.map(note=>'<p>'+h(note)+'</p>').join('')}</div><a href="${h(d.source)}">${h(d.sourceLabel)}</a></footer>
</main>
<script type="application/json" id="model">${JSON.stringify({...d,totals}).replace(/</g,'\\u003c')}</script>
<script>${['evidence-timeline.js','composed-evidence-geometry.js','composed-evidence.js'].map(assets).join('\n')}</script></body></html>`;
  return markup;
}

if(require.main===module){
  const [source,output]=process.argv.slice(2);
  assert.ok(source&&output,'node scripts/build_composed_evidence.cjs input.json report.html');
  fs.writeFileSync(output,render(JSON.parse(fs.readFileSync(source))));
}
module.exports={render};

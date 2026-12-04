'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {h} = require('./editorial-charts.cjs');
const {cost} = require('../assets/model-report.js');
const {themes} = require('../assets/color-system.json');

const assets = path.join(__dirname,'../assets');
const asciiId = value => typeof value==='string' && /^[a-z0-9][a-z0-9-]*$/i.test(value);
const finite = Number.isFinite;
const labelText = value => typeof value==='string' && value.trim()!=='';
const numeric = new Intl.NumberFormat('zh-CN',{maximumFractionDigits:3});
const num = value => value===null ? '—' : numeric.format(value);
const money = value => '$'+value.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:3});
const serial = value => JSON.stringify(value).replaceAll('<','\\u003c');
const text = (x,y,value,cls,anchor='start') => '<text x="'+x+'" y="'+y+'" class="'+cls+'" text-anchor="'+anchor+'">'+h(value)+'</text>';
const line = (x1,y1,x2,y2) => '<line class="axis" x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'"/>';
const sourceLink = source => '<a href="#source-'+h(source)+'">来源</a>';

function groups(test, sourceIds) {
  assert.ok(asciiId(test.id)&&labelText(test.title)&&Array.isArray(test.rows)&&test.rows.length,'Give each test an id, title and records');
  const items = new Map();
  for (const row of test.rows) {
    assert.ok(labelText(row.label)&&(row.value===null||finite(row.value)),'Use numeric or null readings with a label');
    const condition={...test.condition,...row.condition};
    const unit=row.unit??test.unit;
    const source=row.source??test.source;
    assert.ok(labelText(unit)&&sourceIds.has(source)&&['task','protocol','setup'].every(key=>labelText(condition[key])),
      'Name the unit, source, task, protocol and setup for each comparison');
    assert.ok(Object.values(condition).every(labelText),'Use text for the recorded test conditions');
    assert.ok(row.x===undefined||finite(row.x),'An x coordinate must be a measured number');
    assert.ok(row.y===undefined||finite(row.y)&&finite(row.x),'A matrix cell needs two numeric coordinates');
    const key=serial([unit,source,Object.entries(condition).sort(([a],[b])=>a.localeCompare(b))]);
    if(!items.has(key))items.set(key,{...test,unit,source,condition,rows:[]});
    items.get(key).rows.push(row);
  }
  return [...items.values()].map((item,i)=>({...item,id:test.id+'-'+(i+1),split:items.size>1}));
}

function method(group) {
  const readings=group.rows.filter(row=>finite(row.value));
  if(!readings.length)return 'values';
  if(group.rows.every(row=>finite(row.x)&&finite(row.y)))return 'matrix';
  if(readings.length===1)return 'point';
  if(group.ordinal===true){
    if(group.rows.length>12)return 'values';
    const shortLabels=group.rows.every(row=>row.label.length<=9);
    return group.rows.length<=6&&shortLabels&&readings.every(row=>row.value>=0)?'columns':'bar';
  }
  if(labelText(group.xLabel)&&labelText(group.xUnit)&&group.rows.every(row=>finite(row.x)))
    return readings.length>=3?'curve':'endpoints';
  if(group.rows.length>12)return 'values';
  const numbers=readings.map(row=>row.value);
  return Math.min(...numbers)>0&&Math.min(...numbers)>=Math.max(...numbers)*.65?'dot':'bar';
}

function reading(row,group) {
  return row.label+' · '+num(row.value)+' '+group.unit;
}

function mark(content,row,group,focus=false,delay=0) {
  const copy=reading(row,group);
  return '<g role="button" tabindex="0" aria-pressed="false" aria-label="'+h(copy)+'" data-reading="'+h(copy)+'"'+
    (focus?' class="strong"':'')+(delay?' style="--beat:'+Math.round(delay)+'ms"':'')+'>'+content+'</g>';
}

function frame(kind,w,z,content) {
  return '<div class="plot-wrap"><svg class="plot" data-geometry="'+kind+'" viewBox="0 0 '+w+' '+z+'" role="group">'+content+'</svg></div>';
}

function rankPlot(group,kind,subject,paired) {
  const rows=group.ordinal||group.order==='given' ? group.rows : [...group.rows].sort((a,b)=>(b.value??-Infinity)-(a.value??-Infinity));
  const values=rows.map(row=>row.value).filter(finite);
  const max=Math.max(...values),min=Math.min(...values);
  const pad=Math.max((max-min)*.1,Math.abs(max)*.025,.01);
  const fixed=group.axisMax;
  assert.ok(fixed===undefined||(kind==='bar'&&finite(fixed)&&fixed>0&&fixed>=max),'Use a common valid maximum for paired bars');
  const rawLo=kind==='dot'?min-pad:Math.min(0,min),rawHi=fixed??Math.max(0,max)+pad;
  const scale=10**Math.floor(Math.log10((rawHi-rawLo)/4));
  const step=[1,2,2.5,5,10].map(x=>x*scale).find(x=>x>=(rawHi-rawLo)/4);
  const lo=Math.floor(rawLo/step)*step,hi=fixed??Math.ceil(rawHi/step)*step;
  const width=paired?540:900,left=paired?112:256,right=paired?467:783;
  const x=v=>left+(right-left)*(v-lo)/(hi-lo),z=rows.length*30+42;
  const barX=Math.min(x(0),x(max));
  const data=rows.map((row,i)=>{
    const y=20+i*30;
    const name=text(0,y+5,row.label,'row-label');
    if(row.value===null)return name+text(left,y+5,'—','axis-label');
    const end=x(row.value);
    const shape=kind==='bar'
      ? '<rect class="mark" x="'+Math.min(end,x(0))+'" y="'+(y-7)+'" width="'+Math.abs(end-x(0))+'" height="14"/>'
      : '<circle class="mark" cx="'+end+'" cy="'+y+'" r="5"/>';
    const value=text(end+(row.value<0&&kind==='bar'?-10:10),y+5,num(row.value),'value',row.value<0&&kind==='bar'?'end':'start');
    return name+mark(shape+value,row,group,row.label===subject||row.label===group.rows.at(-1).label&&group.order==='given',i*30);
  }).join('');
  const xStart=kind==='bar'&&lo===0?barX:left;
  const axis=line(xStart,z-27,right,z-27)+Array.from({length:Math.floor((hi-lo)/step+1e-9)+1},(_,i)=>{
    const tick=lo+i*step,xx=x(tick);
    return line(xx,z-27,xx,z-22)+text(xx,z-5,num(tick),'axis-label','middle');
  }).join('');
  return frame(kind,width,z,data+axis);
}

function roundBoundary(value) {
  if(value===0)return 0;
  const step=10**Math.floor(Math.log10(Math.abs(value)))/2;
  return (value>0?Math.ceil(value/step):Math.floor(value/step))*step;
}

function columnsPlot(group,subject,count) {
  const rows=group.rows;
  const compact=count===3;
  const width=compact?376:count===2?540:800,left=compact?48:62,right=width-18,base=199;
  const step=(right-left)/rows.length,bar=Math.min(74,step*.55);
  const highest=Math.max(...rows.map(row=>row.value).filter(finite));
  const ceiling=group.axisMax??roundBoundary(Math.max(1,highest)*1.13);
  assert.ok(finite(ceiling)&&ceiling>0&&ceiling>=highest,'Column axis maximum must cover all measurements');
  const axis=(compact?line(left,base-150,left,base):'')+line(left,base,right,base)+text(left-11,base+4,'0','axis-label','end')+
    text(left-11,48,num(ceiling),'axis-label','end');
  const data=rows.map((row,i)=>{
    const x=left+(i+.5)*step;
    const label=text(x,base+24,row.label,'row-label','middle');
    if(row.value===null)return label+text(x,base-12,'—','axis-label','middle');
    const height=row.value/ceiling*150;
    const top=base-height;
    const column='<rect class="mark" x="'+(x-bar/2)+'" y="'+top+'" width="'+bar+'" height="'+height+'"/>';
    const value=text(x,top-9,num(row.value),'value','middle');
    return label+mark(column+value,row,group,row.label===subject||!group.focus&&i===rows.length-1,i*45);
  }).join('');
  return frame('columns',width,242,axis+data);
}

function curvePlot(group,kind,paired) {
  const rows=[...group.rows].sort((a,b)=>a.x-b.x);
  assert.equal(new Set(rows.map(row=>row.x)).size,rows.length,'A condition may only have one reading at a numeric x');
  const lo=rows[0].x,hi=rows.at(-1).x;
  const values=rows.map(row=>row.value).filter(finite);
  const min=Math.min(0,...values),max=Math.max(0,...values);
  const padding=(max-min||1)*.12;
  const base=roundBoundary(min<0?min-padding:0),ceiling=roundBoundary(max>0?max+padding:padding);
  const width=paired?540:800,right=width-35;
  const x=v=>74+(v-lo)*(width-130)/(hi-lo||1),y=v=>202-(v-base)*166/(ceiling-base);
  const ticks=rows.length<=7?rows:rows.filter((row,i)=>i===0||i===rows.length-1||row.value===Math.max(...values));
  let data=line(73,36,73,202)+line(73,202,right,202)+text(59,206,num(base),'axis-label','end')+
    text(59,41,num(ceiling),'axis-label','end')+text(right,255,[group.xLabel,group.xUnit].filter(Boolean).join(' · '),'axis-label','end');
  const tickGap=70;
  let prev=-Infinity;
  for(const row of ticks) {
    const px=x(row.x);
    if((px-prev>=tickGap&&px<=x(hi)-tickGap)||row===ticks.at(-1)){
      data+=line(px,202,px,208)+text(px,230,row.label,'axis-label','middle');
      prev=px;
    }
  }
  let distance=0;
  const lengths=new Map();
  if(kind==='curve'){
    let previous=null;
    const trace=rows.map(row=>{
      if(!finite(row.value)){
        previous=null;
        return '';
      }
      const xx=x(row.x),yy=y(row.value);
      if(previous)distance+=Math.hypot(xx-previous.x,yy-previous.y);
      lengths.set(row,distance);
      const step=(previous?'L':'M')+xx+','+yy;
      previous={x:xx,y:yy};
      return step;
    }).join(' ');
    data+='<path class="curve" pathLength="1" d="'+trace+'"/>';
  }
  let lastLabel=-100;
  data+=rows.map((row,i)=>{
    if(row.value===null)return text(x(row.x),188,'—','axis-label','middle');
    const xx=x(row.x),yy=y(row.value);
    const show=(xx-lastLabel>=78&&xx<=x(hi)-78)||i===rows.length-1;
    if(show)lastLabel=xx;
    const dot='<circle class="mark" cx="'+xx+'" cy="'+yy+'" r="6"/>';
    const delay=kind==='curve'&&distance?650*lengths.get(row)/distance:0;
    const label=i===0?text(xx+10,yy-12,num(row.value),'value'):
      text(xx,yy-13,num(row.value),'value','middle');
    return mark(dot+(show?label:''),row,group,true,delay);
  }).join('');
  return frame(kind,width,265,data);
}

function table(headers,rows,numericColumns=[]) {
  const column=i=>numericColumns.includes(i)?' class="numeric"':'';
  return '<div class="table-wrap"><table><thead><tr>'+headers.map((value,i)=>'<th scope="col"'+column(i)+'>'+h(value)+'</th>').join('')+
    '</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map((value,i)=>i===0?'<th scope="row">'+h(value)+'</th>':
    '<td'+column(i)+'>'+h(value)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}

function matrix(group) {
  const rows=group.rows;
  const xs=[...new Set(rows.map(row=>row.x))].sort((a,b)=>a-b);
  const ys=[...new Set(rows.map(row=>row.y))].sort((a,b)=>a-b);
  const lookup=new Map(rows.map(row=>[row.x+'/'+row.y,row]));
  assert.equal(lookup.size,rows.length,'A case may only have one reading per X and Y');
  const values=rows.map(row=>row.value).filter(finite),min=Math.min(...values),max=Math.max(...values);
  return '<div class="table-wrap"><table class="matrix" data-geometry="matrix"><thead><tr><th scope="col">'+h(group.yLabel||'对象')+
    '</th>'+xs.map(x=>'<th scope="col">'+h(x+' '+(group.xUnit||''))+'</th>').join('')+'</tr></thead><tbody>'+
    ys.map(y=>'<tr><th scope="row">'+h(y+(group.yUnit||''))+'</th>'+xs.map(x=>{
      const row=lookup.get(x+'/'+y);
      if(!row||row.value===null)return '<td aria-label="未报告">—</td>';
      const tint=5+22*(row.value-min)/(max-min||1);
      const detail=y+(group.yUnit||'')+' · '+x+' '+(group.xLabel||'')+' · '+num(row.value)+' '+group.unit;
      return '<td><button type="button" aria-pressed="false" data-reading="'+h(detail)+'" aria-label="'+h(detail)+
        '" style="background:color-mix(in srgb,var(--accent) '+tint+'%,var(--surface))">'+h(num(row.value))+'</button></td>';
    }).join('')+'</tr>').join('')+'</tbody></table></div>';
}

function view(group,subject,selected,cite=sourceLink,count=1) {
  subject=group.focus??subject;
  const kind=method(group);
  const values=group.rows.filter(row=>finite(row.value));
  const first=values.find(row=>row.label===subject)||values[0];
  let chart;
  if(kind==='point'){
    chart='<div class="solo-point" data-geometry="point"><div><strong>'+h(num(first.value))+'</strong>'+h(group.unit)+
      '</div><div class="condition">'+h(group.condition.task)+'<br>'+h(group.condition.setup)+'</div></div>';
  } else if(kind==='matrix')chart=matrix(group);
  else if(kind==='curve'||kind==='endpoints')chart=curvePlot(group,kind,count>1);
  else if(kind==='columns')chart=columnsPlot(group,subject,count);
  else if(kind==='values')chart=table(['对象',group.unit],group.rows.map(row=>[row.label,num(row.value)]),[1]);
  else chart=rankPlot(group,kind,subject,count>1&&group.rows.every(row=>row.label.length<=10));
  const anchor=group.anchor&&values.find(row=>row.x===group.anchor[0]&&row.y===group.anchor[1]);
  const focus=anchor?anchor.y+(group.yUnit||'')+' · '+anchor.x+' '+group.xLabel+' · '+num(anchor.value)+' '+group.unit:first&&reading(first,group);
  const detail=kind==='point'||kind==='values'?'':'<output class="readout" data-point-reading aria-live="polite">'+h(count===3?'':focus||'')+'</output>';
  const unavailable=kind==='point'&&group.rows.length>1?table(['对象',group.unit],group.rows.map(row=>[row.label,num(row.value)]),[1]):'';
  const context=[...new Set(Object.values(group.condition))].join(' · ');
  const note=group.note?'<p class="plot-note">'+h(group.note)+'</p>':'';
  const scope='<p class="chart-note">'+h(context)+' · '+cite(group.source,group.locator)+'</p>';
  return '<section class="plot-panel" data-plot-panel="'+h(group.id)+'" data-method="'+kind+'"'+(selected?'':' hidden')+
    '><figure><figcaption class="figure-meta"><h3>'+h(group.title)+'</h3><span>'+h(group.unit)+'</span></figcaption>'+
    chart+detail+(count===3?note+scope:scope+note)+unavailable+'</figure></section>';
}

function choice({title,items,label},subject) {
  return '<div class="view-group" data-view-group><div class="chapter-head"><h2>'+h(title)+'</h2>'+
    (items.length>1?'<label class="control">'+h(label)+' <select aria-label="'+h(label)+'">'+
    items.map(item=>'<option value="'+h(item.id)+'">'+h(item.title+(item.split?' · '+item.condition.setup:''))+'</option>').join('')+'</select></label>':'')+
    '</div>'+items.map((item,i)=>view(item,subject,i===0)).join('')+'</div>';
}

function tariffSection(rates,note,articleCite) {
  const initial=cost(rates[0],8000,2000,0);
  const names=['未命中输入','缓存命中输入','输出'];
  return (articleCite?'<section id="cost" aria-label="API 费用估算">':
    '<section id="cost" class="chapter"><h2>API 成本</h2><p class="deck">官方单价按每百万 token 计。估算按一千次同样的请求。</p>')+
    '<div class="tariff"><div>'+table(['API 计费时段','未命中输入','缓存命中输入','输出'],rates.map(rate=>
      [rate.label,money(rate.input),money(rate.read),money(rate.output)]),[1,2,3])+
    '<p class="chart-note">'+h(rates.map(rate=>rate.version).filter((v,i,a)=>a.indexOf(v)===i).join(' · '))+' · '+
    (articleCite||sourceLink)(rates[0].source)+'</p>'+
    (note?'<p class="chart-note">'+h(note)+'</p>':'')+'</div><div class="estimate" data-estimate>'+
    '<p>每 1,000 次请求估算</p><output class="total" data-total aria-live="polite">'+money(initial.total)+'</output>'+
    '<div class="usage">'+(rates.length>1?'<label>计费时段 <select name="tariff">'+rates.map((rate,i)=>'<option value="'+i+'">'+h(rate.label)+'</option>').join('')+'</select></label>':'')+
    '<label>单次输入 <input name="input" type="number" min="0" max="1000000" value="8000"></label>'+
    '<label>单次输出 <input name="output" type="number" min="0" max="1000000" value="2000"></label>'+
    '<label>缓存命中 % <input name="hit" type="number" min="0" max="100" value="0"></label></div>'+
    '<div class="cost-bar" aria-hidden="true">'+names.map((_,i)=>'<span data-segment style="width:'+
      (initial.total?initial.components[i]/initial.total*100:0)+'%"></span>').join('')+'</div>'+
    '<div class="cost-items">'+names.map((name,i)=>'<div>'+h(name)+'<b data-component>'+money(initial.components[i])+'</b></div>').join('')+'</div>'+
    '<script type="application/json" data-rates>'+serial(rates)+'</script></div></div></section>';
}

function paper(data,parts,style,js) {
  const figures=new Map();
  const tests=parts.flatMap(item=>item.items);
  for(const group of tests){
    assert.ok(!figures.has(group.id),'Use unique evaluation ids');
    figures.set(group.id,(cite,count)=>view(group,data.subject,true,cite,count));
  }
  figures.set('model-specs',cite=>'<div class="doc-table"><h3>模型规格</h3>'+
    table(['参数','公开值','口径'],data.specs.map(spec=>[spec.label,spec.read,spec.detail]),[1])+
    '<p class="doc-source">'+[...new Set(data.specs.map(spec=>spec.source))].map(id=>cite(id)).join(' · ')+'</p></div>');
  for(const [i,item] of (data.observations||[]).entries()){
    const id='observations-'+(i+1);
    assert.ok(!figures.has(id),'Use a distinct identifier for supplementary evidence');
    figures.set(id,cite=>'<h3>'+h(item.title)+'</h3><p class="chart-note">'+h(item.description)+
      ' · '+cite(item.source,item.locator)+'</p>'+table(item.headers,item.rows,[item.headers.length-1]));
  }
  figures.set('api-cost',cite=>tariffSection(data.tariffs,data.tariffNote,cite));
  const used=new Set();
  const document=require('./report-chapters.cjs').renderChapters(data.chapters,data.sources,(id,cite,count)=>{
    assert.ok(figures.has(id)&&!used.has(id),'Missing or repeated technical evidence '+id);
    used.add(id);
    return figures.get(id)(cite,count);
  },block=>table(block.headers,block.rows,block.numericColumns));
  assert.equal(used.size,figures.size,'Place each result, model specification and the API estimate in the continuous report');
  const read=data.summaryRead;
  const test=read&&tests.find(group=>group.id===read.ref);
  const observation=test?.rows.find(row=>row.label===read.label);
  if(read)assert.ok(observation&&finite(observation.value),'Use a measured observation as the abstract reading');
  const readout=read?'<div class="abstract-read"><strong>'+h(num(observation.value))+'</strong><b>'+h(test.unit)+'</b><br><span>'+
    h(read.context)+'</span></div>':'';
  return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<title>'+h(data.title)+'</title><style>'+style+'\n'+fs.readFileSync(path.join(assets,'report-chapters.css'),'utf8')+'</style></head>'+
    '<body class="longform doc-technical"><header class="masthead"><b class="wordmark">见数</b><span class="edition">'+h(data.stamp)+'</span></header><main>'+
    '<section class="intro"><h1>'+h(data.title)+'</h1><div class="report-abstract"><p class="lead">'+h(data.lead)+'</p>'+readout+
    '</div></section>'+document.nav+document.sections+'</main><script type="application/json" id="source-data">'+serial(data)+
    '</script><script>'+js+'\n'+fs.readFileSync(path.join(assets,'report-chapters.js'),'utf8')+'</script></body></html>\n';
}

function build(data) {
  assert.ok(labelText(data.title)&&data.specs?.length&&data.ability?.length&&data.speed?.length&&data.tariffs?.length,
    'Supply model parameters, capability, speed and API pricing');
  assert.ok(Array.isArray(data.sources)&&data.sources.every(source=>asciiId(source.id)&&labelText(source.label)&&/^https?:\/\//.test(source.url)),
    'Supply a readable source for each dataset');
  const sourceIds=new Set(data.sources.map(source=>source.id));
  assert.equal(sourceIds.size,data.sources.length,'Source identifiers need to be unique');
  for(const item of [...data.specs,...data.tariffs,...(data.observations||[])])assert.ok(sourceIds.has(item.source),'Source must resolve');
  for(const rate of data.tariffs)assert.ok([rate.input,rate.read,rate.output].every(value=>finite(value)&&value>=0),'Rates use USD per million tokens');
  const get=tests=>tests.flatMap(test=>groups(test,sourceIds));
  const parts=[
    {id:'ability',title:'能力基准',label:'评测项目',items:get(data.ability)},
    {id:'speed',title:'部署速度',label:'速度证据',items:get(data.speed)},
    {id:'effort',title:'推理预算',label:'推理任务',items:get(data.effort||[])},
  ].filter(part=>part.items.length);
  if(parts[1].items.some(group=>method(group)==='matrix'))parts.unshift(parts.splice(1,1)[0]);
  const theme=themes.find(item=>item.id===data.palette)||themes.find(item=>item.id==='cobalt');
  const root=':root{--paper:'+theme.paper+';--surface:'+theme.surface+';--ink:'+theme.ink+';--muted:'+theme.muted+
    ';--rule:'+theme.grid+';--accent:'+theme.accent+';--accent2:'+theme.accent2+';--neutral:'+theme.neutral+'}';
  const docs=(data.observations||[]).map(item=>'<details><summary>'+h(item.title)+'</summary><p class="chart-note">'+
    h(item.description)+' · '+sourceLink(item.source)+'</p>'+table(item.headers,item.rows,[item.headers.length-1])+'</details>').join('');
  const specSources=[...new Set(data.specs.map(spec=>spec.source))];
  const specs=data.specs.map(spec=>'<div><dt>'+h(spec.label)+'</dt><dd class="spec-value">'+h(spec.read)+
    '</dd><dd class="muted">'+h(spec.detail)+(specSources.length>1?' '+sourceLink(spec.source):'')+'</dd></div>').join('');
  const toc=[...parts,{id:'cost',title:'API 成本'},{id:'sources',title:'来源'}];
  const sections=parts.map(part=>'<section class="chapter" id="'+part.id+'">'+choice(part,data.subject)+
    (part.id==='ability'?docs:'')+'</section>').join('');
  const css=fs.readFileSync(path.join(assets,'model-report.css'),'utf8');
  const js=fs.readFileSync(path.join(assets,'model-report.js'),'utf8');
  if(data.chapters!==undefined)return paper(data,parts,root+css,js);
  return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<title>'+h(data.title)+'</title><style>'+root+css+'</style></head><body><header class="masthead"><b class="wordmark">见数</b>'+
    '<nav class="nav" aria-label="报告目录">'+toc.map(item=>'<a href="#'+item.id+'">'+h(item.title)+'</a>').join('')+
    '</nav></header><main><section class="intro"><p class="edition">'+h(data.stamp)+'</p><h1>'+h(data.title)+'</h1><p class="lead">'+
    h(data.lead)+'</p><dl class="specs" aria-label="模型参数">'+specs+'</dl>'+
    (specSources.length===1?'<a class="spec-source" href="#source-'+h(specSources[0])+'">模型参数来源</a>':'')+'</section>'+sections+
    tariffSection(data.tariffs,data.tariffNote)+'<section class="chapter sources" id="sources"><h2>来源</h2><ul>'+
    data.sources.map(source=>'<li id="source-'+h(source.id)+'"><a href="'+h(source.url)+'">'+h(source.label)+'</a></li>').join('')+
    '</ul></section></main><script>'+js+'</script></body></html>\n';
}

if(require.main===module){
  const [source,output]=process.argv.slice(2);
  try {
    assert.ok(source&&output,'Usage: node scripts/build_model_report.cjs facts.json report.html');
    assert.notEqual(path.resolve(source),path.resolve(output),'Use a separate output HTML path');
    const report=build(JSON.parse(fs.readFileSync(source,'utf8').replace(/^\uFEFF/,'')));
    fs.mkdirSync(path.dirname(path.resolve(output)),{recursive:true});
    fs.writeFileSync(output,report);
    console.log('Built '+path.resolve(output));
  } catch(error){ console.error(error.message);process.exitCode=1; }
}

module.exports={build,groups,method};

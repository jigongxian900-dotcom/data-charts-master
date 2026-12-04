'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {h} = require('./editorial-charts.cjs');
const day = 86400000;
const bounds = {left:76,right:1086,top:26,bottom:294};
const format = new Intl.NumberFormat('zh-CN',{maximumSignificantDigits:6});

function isoDay(timestamp) {
  return new Date(timestamp * 86400000).toISOString().slice(0,10);
}

function parseDay(value) {
  assert.match(value,/^\d{4}-\d\d-\d\d$/,'Use ISO dates');
  const timestamp = Date.parse(value+'T00:00:00Z') / day;
  assert.ok(Number.isInteger(timestamp) && isoDay(timestamp) === value,'Invalid date '+value);
  return timestamp;
}

function validate(spec) {
  assert.ok(spec.title && spec.unit && Array.isArray(spec.rows) && spec.rows.length >= 2,'Supply title, unit and at least two rows');
  assert.ok(spec.expectedDays == null || Number.isInteger(spec.expectedDays) && spec.expectedDays > 0,'expectedDays must be a positive integer');
  const rows = spec.rows.map(([date,value],index) => {
    assert.ok(value === null || Number.isFinite(value),'Keep missing values null');
    const timestamp = parseDay(date);
    if(index) assert.ok(date > spec.rows[index-1][0],'Dates must be unique and increase');
    return [timestamp,value];
  });
  const extrema = rows.reduce(([lo,hi],[,v]) => v===null?[lo,hi]:[Math.min(lo,v),Math.max(hi,v)],[Infinity,-Infinity]);
  assert.ok(Number.isFinite(extrema[1]),'Provide an observed value');
  const [min,max] = extrema;
  const pad = min===max ? Math.max(Math.abs(max)*.06,1) : (max-min)*.06;
  assert.ok(Number.isFinite(max-min+2*pad),'The numeric scale must be finite');
  const areas = (spec.areas ?? []).map(({start,end,label}) => {
    const from = parseDay(start), until = parseDay(end)+1;
    assert.ok(from < until && label,'Scope interval needs dates and a label');
    return {from,until,label};
  });
  const breaks = new Set(areas.flatMap(({from,until})=>[from,until]));
  const compare = (spec.compare ?? []).map(date => {
    const point = rows.find(([x])=>x===parseDay(date));
    assert.ok(point && point[1]!==null,'A headline comparison needs observed values');
    return point;
  });
  assert.ok(compare.length===0 || compare.length===2,'Compare exactly two dates');
  return {rows,areas,breaks:[...breaks],lo:min-pad,hi:max+pad,expectedDays:spec.expectedDays||null,compare,unit:spec.unit};
}

// Keep a first, last, minimum and maximum within each visible pixel bucket.
// Flush each continuous run separately so missing observations never become edges.
function sample(rows,first,last,buckets,expectedDays,breaks) {
  const fragments=[];
  const start = rows[first][0], span = rows[last][0]-start || 1;
  let segment=[], pocket=null, previous=null;
  function flush() {
    if(!pocket)return;
    const keep = [...new Set([pocket.first,pocket.min,pocket.max,pocket.last])].sort((a,b)=>a-b);
    segment.push(...keep);
    pocket = null;
  }
  function stop() {
    flush();
    if(segment.length)fragments.push(segment);
    segment=[];
  }
  for(let i=first;i<=last;i++){
    const [date,value]=rows[i];
    if(value===null){stop();previous=null;continue;}
    if(previous!==null && ((expectedDays && date-previous>expectedDays) ||
      breaks.some(boundary=>previous<boundary&&date>=boundary)))stop();
    const bucket = Math.min(buckets-1,Math.floor((date-start)/span*buckets));
    if(pocket?.bucket!==bucket){
      flush();
      pocket={bucket,first:i,min:i,max:i,last:i};
    }else{
      pocket.last=i;
      if(value<rows[pocket.min][1])pocket.min=i;
      if(value>rows[pocket.max][1])pocket.max=i;
    }
    previous=date;
  }
  stop();
  return fragments;
}

function geometry(model,first,last,buckets) {
  const {rows,lo,hi,areas,breaks,expectedDays}=model;
  const {left,right,top,bottom}=bounds;
  const from=rows[first][0],until=rows[last][0];
  const x=date=>left+(date-from)/(until-from||1)*(right-left);
  const y=value=>bottom-(value-lo)/(hi-lo)*(bottom-top);
  const fragments=sample(rows,first,last,buckets,expectedDays,breaks);
  const detail=fragments.map(fragment=>fragment.map((index,i)=>{
    const [date,value]=rows[index];
    return (i?'L':'M')+x(date).toFixed(2)+' '+y(value).toFixed(2);
  }).join('')+(fragment.length===1?'l.01 0':'')).join('');
  const shaded=areas.filter(area=>area.from<=until&&area.until>from).map(area=>({
    x:x(Math.max(area.from,from)),width:x(Math.min(area.until,until))-x(Math.max(area.from,from)),
  }));
  return {x,y,from,until,detail,shaded,points:fragments.reduce((sum,run)=>sum+run.length,0)};
}

function wire(model) {
  const get=id=>document.getElementById(id);
  const svg=get('trend'),line=get('trace'),axis=get('dates'),area=get('scope'),marker=get('marker'),guide=get('guide');
  const scopeChoice=get('period'),slider=get('observe'),read=get('reading'),readDate=get('record-date'),count=get('coverage');
  const ratio=matchMedia('(prefers-reduced-motion: reduce)');
  const years=[...new Set(model.rows.map(row=>isoDay(row[0]).slice(0,4)))];
  for(const year of years){
    const option=document.createElement('option');
    option.textContent=year+' 年';option.value=year;scopeChoice.append(option);
  }
  let first=0,last=model.rows.length-1;
  let g;
  let effect;
  const svgNode=(name,attributes)=>{
    const node=document.createElementNS('http://www.w3.org/2000/svg',name);
    for(const [key,value] of Object.entries(attributes))node.setAttribute(key,value);
    return node;
  };
  function select(index) {
    const [date,value]=model.rows[index];
    const label=isoDay(date);
    slider.value=index;
    slider.setAttribute('aria-valuetext',label+' '+(value===null?'无观测':String(value)+' '+model.unit));
    readDate.textContent=label;
    read.textContent=value===null?'无观测':String(value)+' '+model.unit;
    guide.setAttribute('x1',g.x(date));guide.setAttribute('x2',g.x(date));
    marker.style.display=value===null?'none':'';
    if(value!==null){marker.setAttribute('cx',g.x(date));marker.setAttribute('cy',g.y(value));}
  }
  function render() {
    const year=scopeChoice.value;
    first=year==='all'?0:model.rows.findIndex(row=>isoDay(row[0]).startsWith(year));
    const next=year==='all'?-1:model.rows.findIndex((row,i)=>i>first&&!isoDay(row[0]).startsWith(year));
    last=next<0?model.rows.length-1:next-1;
    const columns=Math.max(1,Math.floor(svg.getBoundingClientRect().width/8));
    g=geometry(model,first,last,columns);
    line.setAttribute('d',g.detail);
    area.replaceChildren(...g.shaded.map(a=>svgNode('rect',{x:a.x,y:bounds.top,width:a.width,height:4})));
    const legend=get('scope-legend');
    if(legend)legend.hidden=g.shaded.length===0;
    const every=Math.ceil(years.length/7);
    const ticks=year==='all'
      ? years.filter((_,index)=>index%every===0).map(y=>({label:y,date:Date.parse(y+'-01-01')/86400000}))
      : [1,4,7,10].map(month=>({label:month+' 月',date:Date.UTC(Number(year),month-1,1)/86400000}));
    const within=ticks.filter(({date})=>date>=g.from&&date<=g.until);
    const dates=(within.length?within:[{date:g.from,label:isoDay(g.from)}]).map(({date,label})=>({
      date,label,anchor:date===g.from?'start':date===g.until?'end':'middle',
    }));
    axis.replaceChildren(...dates.map(({date,label,anchor})=>{
      const node=svgNode('text',{x:g.x(date),y:bounds.bottom+32,'text-anchor':anchor});
      node.textContent=label;
      return node;
    }));
    slider.min=first;slider.max=last;
    count.textContent=model.rows.slice(first,last+1).filter(([,v])=>v!==null).length.toLocaleString('zh-CN')+' 条观测';
    select(Math.min(last,Math.max(first,Number(slider.value))));
  }
  scopeChoice.addEventListener('change',()=>{
    render();
    effect?.cancel();
    if(!ratio.matches) effect=line.animate([{opacity:.35},{opacity:1}],{duration:180,easing:'ease-out'});
  });
  slider.addEventListener('input',()=>select(Number(slider.value)));
  function inspect(event){
    const rect=svg.getBoundingClientRect();
    const position=(event.clientX-rect.left)*1120/rect.width;
    const fraction=Math.max(0,Math.min(1,(position-bounds.left)/(bounds.right-bounds.left)));
    const target=g.from+fraction*(g.until-g.from);
    let low=first,high=last;
    while(low<high){
      const mid=Math.floor((low+high)/2);
      if(model.rows[mid][0]<target)low=mid+1;else high=mid;
    }
    if(low>first&&target-model.rows[low-1][0]<model.rows[low][0]-target)low--;
    select(low);
  }
  svg.addEventListener('pointermove',inspect);
  svg.addEventListener('pointerdown',inspect);
  let pending;
  addEventListener('resize',()=>{cancelAnimationFrame(pending);pending=requestAnimationFrame(render);});
  ratio.addEventListener('change',()=>effect?.cancel());
  slider.max=model.rows.length-1;
  slider.value=model.rows.findLastIndex(([,v])=>v!==null);
  render();
  if(!ratio.matches) effect=line.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],{
    duration:620,easing:'cubic-bezier(.26,.09,.24,1)',
  });
}

function build(spec) {
  const model=validate(spec);
  const {rows,compare,lo,hi}=model;
  const g=geometry(model,0,rows.length-1,132);
  const targetTick=(hi-lo)/5;
  const order=10**Math.floor(Math.log10(targetTick));
  const step=[1,2,5,10].find(x=>x*order>=targetTick)*order;
  const wholeTicks=Math.ceil(lo/step);
  const ticks=Array.from({length:Math.max(1,Math.floor(hi/step)-wholeTicks+1)},(_,i)=>{
    const value=(wholeTicks+i)*step;
    return '<text x="64" y="'+(g.y(value)+5)+'" text-anchor="end">'+format.format(value)+'</text>';
  }).join('');
  const comparison=compare.length?'<div class="headline-read"><span>'+h(spec.compareLabel||'两个日期相差')+'</span><strong>'+
    (compare[1][1]>compare[0][1]?'+':'')+format.format(compare[1][1]-compare[0][1])+'</strong> '+h(spec.unit)+
    '<p>'+compare.map(([date,v])=>isoDay(date)+'　'+format.format(v)).join('　→　')+'</p></div>':'';
  const heading=Array.isArray(spec.titleLines)&&spec.titleLines.join('')===spec.title
    ? spec.titleLines.map(line=>'<span>'+h(line)+'</span>').join('') : h(spec.title);
  const scopeLegend=model.areas.length?'<p id="scope-legend" class="scope-legend">'+model.areas.map(area=>h(area.label)).join('；')+'</p>':'';
  const source=(spec.sources??[]).map(({label,url})=>{
    assert.match(url,/^https?:\/\//);
    return '<a href="'+h(url)+'">'+h(label)+'</a>';
  }).join(' · ');
  const safe = JSON.stringify(model).replace(/</g,'\\u003c');
  const style = fs.readFileSync(path.join(__dirname,'../assets/dense-trend.css'),'utf8');
  return '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<title>'+h(spec.title)+'</title><style>'+style+'</style><body><main><header><div class="introduction"><p class="eyebrow">'+h(spec.label||'日序列')+
    '</p><h1>'+heading+'</h1><p>'+h(spec.summary||'')+'</p></div>'+comparison+'</header>'+
    '<figure><figcaption><div><strong>'+h(spec.metric||spec.title)+'</strong><p class="meta">'+h(spec.unit)+' · <span id="coverage">'+
    rows.filter(([,v])=>v!==null).length+' 条观测</span></p></div><div class="range-controls">'+scopeLegend+
    '<label>观察年份 <select id="period"><option value="all">全部日期</option></select></label></div></figcaption>'+
    '<svg id="trend" viewBox="0 0 1120 344" role="img" aria-label="'+h(spec.metric||spec.title)+'"><g id="scope"></g><g class="ticks">'+ticks+
    '<path d="M76 26V294H1086"/><g id="dates"><text x="76" y="326">'+isoDay(g.from)+'</text><text text-anchor="end" x="1086" y="326">'+isoDay(g.until)+'</text></g></g>'+
    '<path id="trace" d="'+g.detail+'"/><line id="guide" y1="26" y2="294"/><circle id="marker" r="5" style="display:none"/></svg>'+
    '<div class="detail"><label for="observe">逐日读数</label><input id="observe" type="range" min="0" step="1"><p><time id="record-date"></time><strong id="reading"></strong></p></div></figure>'+
    '<footer><p>'+h(spec.note||'总览保留时间段两端与极值。缩小范围可查原始读数。')+'</p><p>'+source+'</p></footer></main>'+
    '<script type="application/json" id="data">'+safe+'</script><script>const bounds='+JSON.stringify(bounds)+
    ';'+[isoDay,sample,geometry,wire].map(fn=>fn.toString()).join('\n')+
    ';wire(JSON.parse(document.getElementById("data").textContent));</script></body></html>';
}

if(require.main===module){
  const [input,output]=process.argv.slice(2);
  assert.ok(input&&output,'node scripts/build_dense_trend.cjs input.json output.html');
  const html=build(JSON.parse(fs.readFileSync(input,'utf8')));
  fs.mkdirSync(path.dirname(output),{recursive:true});
  fs.writeFileSync(output,html);
}
module.exports={build,validate,sample,geometry};

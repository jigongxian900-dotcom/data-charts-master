'use strict';
const assert = require('node:assert/strict');
const {stage,h}=require('./editorial-offline-stage.cjs');
const colors = ['#28251f', '#bd4c32', '#ad8862', '#7c8177', '#a79e8c', '#67615a'];
const num = (value, digits=1) => value === null ? '缺报' : value.toLocaleString('en-US',{minimumFractionDigits:digits,maximumFractionDigits:digits});

function prose(value) {
  const units=/[+−-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?[ \u00a0]*(?:(?:万亿|亿|万|千)?(?:个百分点|人民币|美元|港元|欧元|份|张|人|次|件|架|户|家|辆|吨|台|条|单|倍|个|元|%|％|年|月|日|小时|分钟|秒)|万亿|亿|万)/g;
  return String(value??'').split('\n').map(line=>{
    let out='',end=0;
    for(const match of line.matchAll(units)){
      const term=match[0];
      out+=h(line.slice(end,match.index))+(term.length<=25?'<span class="measure">'+h(term)+'</span>':h(term));
      end=match.index+term.length;
    }
    return out+h(line.slice(end));
  }).join('<br>');
}

function inkByCategory(chart, assignments={}) {
  const normalize=color=>{
    assert.ok(typeof color==='string' && /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(color),'Use a hex category color');
    const val=color.toLowerCase();
    return val.length===4?'#'+[...val.slice(1)].map(x=>x+x).join(''):val;
  };
  const seen=new Set(), selected=chart.rows.map(([label])=>{
    if(!Object.hasOwn(assignments,label)) return null;
    const color=normalize(assignments[label]);
    assert.ok(!seen.has(color),'Visible categories need distinct colors: '+label);
    seen.add(color);return color;
  });
  const defaults=chart.kind==='paired'?['#b6442d',...colors]:colors;
  return selected.map(color=>{
    if(color) return color;
    const next=defaults.find(c=>!seen.has(c));
    seen.add(next);return next;
  });
}

function check(chart) {
  assert.ok(chart && Array.isArray(chart.rows) && chart.rows.length, 'Chart requires observed rows');
  assert.ok(chart.unit && ['composition','paired','trajectory'].includes(chart.kind), 'Chart needs a supported kind and a unit');
  assert.ok(Number.isInteger(chart.digits ?? 1) && (chart.digits ?? 1) >= 0 && (chart.digits ?? 1) <= 6, 'digits must be 0–6');
  assert.ok(new Set(chart.rows.map(r=>r[0])).size === chart.rows.length,'Duplicate chart labels');
  for (const row of chart.rows) {
    assert.ok(row.length===(chart.kind==='paired'?3:2) && row[0], 'Invalid chart row');
    assert.ok(row.slice(1).every(value=>value===null || Number.isFinite(value)), 'Use numbers or null for missing');
  }
  if (chart.kind==='paired') {
    assert.ok(chart.periods?.length===2 && chart.rows.length<=4, 'Paired view needs two periods and up to four categories');
    assert.ok(chart.rows.every(r=>r.slice(1).every(v=>v===null||v>=0)), 'Paired view uses nonnegative quantities');
  }
  if (chart.kind==='composition') {
    assert.ok(chart.rows.length<=colors.length && chart.rows.every(r=>r[1]!==null && r[1]>=0) && chart.rows.some(r=>r[1]>0),'Whole requires complete nonnegative categories and a positive total');
    assert.ok(!chart.focus || chart.rows.some(r=>r[0]===chart.focus), 'Unknown focal category');
  }
}

function portions(chart) {
  const total = chart.rows.reduce((sum,r)=>sum+r[1],0);
  const focus = chart.focus ?? chart.rows.reduce((a,b)=>a[1]>=b[1]?a:b)[0];
  return chart.rows.map(([label,value],i)=>({label,value,share:value/total,focus:label===focus,color:chart.inks[i]}));
}

function record(chart) {
  const parts = portions(chart), focus = parts.find(r=>r.focus);
  let degrees = -90;
  const pos = (r,a)=>[250+r*Math.cos(a*Math.PI/180),250+r*Math.sin(a*Math.PI/180)].map(n=>n.toFixed(3)).join(' ');
  const sectors = parts.filter(r=>r.value>0).map(r=>{
    const to=degrees+360*r.share, large=r.share>.5?1:0;
    const mark=r.share>=.999999999 ? '<circle cx="250" cy="250" r="248" fill="'+r.color+'"/>' :
      '<path fill="'+r.color+'" d="M250 250 L'+pos(248,degrees)+' A248 248 0 '+large+' 1 '+pos(248,to)+' Z"/>';
    degrees=to;
    return mark;
  }).join('');
  // The concentric incisions are the material surface of the same record; only arc angle encodes share.
  const grooves=[205,208,212,225,230,233].map(r=>'<circle cx="250" cy="250" r="'+r+'"/>').join('');
  return '<svg class="record" viewBox="0 0 500 500" role="img" aria-label="'+h(focus.label+'占'+num(100*focus.share,1)+'%')+'">'+sectors+
    '<g fill="none" stroke="#fff8e8" stroke-opacity=".18" stroke-width=".82">'+grooves+'</g>'+
    '<circle cx="250" cy="250" r="112" fill="var(--paper)"/>'+
    '<circle cx="250" cy="190" r="4" fill="var(--ink)"/>'+
    '<text x="250" y="263" text-anchor="middle" class="record-number">'+num(100*focus.share,1)+'<tspan font-size="28">%</tspan></text>'+
    '<text x="250" y="300" text-anchor="middle" class="record-name">'+h(focus.label)+'</text></svg>';
}

function discAnchor(key,chart) {
  return '<div class="disc-anchor" data-disc="'+h(key)+'">'+record(chart)+'</div>';
}

function listShares(chart) {
  return '<div class="parts"><div class="parts-head"><span>'+h(chart.measure||'构成')+'</span><span>'+h(chart.unit)+'</span><span>占比</span></div>'+
    portions(chart).map((r,i)=>'<div class="part-row'+(r.focus?' focus':'')+'" style="--i:'+i+'"><span><i style="background:'+r.color+'"></i>'+h(r.label)+'</span><span>'+num(r.value,chart.digits)+'</span><span>'+num(r.share*100,1)+'%</span></div>').join('')+'</div>';
}

function trajectory(chart) {
  const rows=chart.rows, nums=rows.map(r=>r[1]).filter(Number.isFinite);
  assert.ok(rows.length>=2 && rows.length<=10 && nums.length,'Trajectory supports 2–10 ordered observations');
  const lo=Math.min(...nums), hi=Math.max(...nums), span=hi-lo||Math.max(1,Math.abs(hi)*.1);
  const x=i=>74+1065*i/(rows.length-1), y=v=>275-(v-lo)/span*198;
  let previous=null;
  const lines=[],labels=[];
  rows.forEach(([name,v],i)=>{
    const X=x(i);
    labels.push('<text class="time-label" x="'+X+'" y="359" text-anchor="middle">'+h(name)+'</text>');
    if (v===null) { labels.push('<text class="missing" x="'+X+'" y="320" text-anchor="middle">缺报</text>'); previous=null; return; }
    const Y=y(v);
    if(previous) lines.push('<path class="time-seg" pathLength="1" style="--d:'+(.11+i*.12)+'s" d="M'+previous.x+' '+previous.y+' L'+X+' '+Y+'"/>');
    labels.push('<g class="time-point" style="--d:'+(.16+i*.12)+'s"><circle cx="'+X+'" cy="'+Y+'" r="'+(i===rows.length-1?10:6)+'" fill="'+(i===rows.length-1?'var(--signal)':'var(--ink)')+'"/><text class="time-value'+(i===rows.length-1?' last':'')+'" x="'+X+'" y="'+(Y-24)+'" text-anchor="middle">'+num(v,chart.digits)+'</text></g>');
    previous={x:X,y:Y};
  });
  return '<figure class="time"><figcaption>'+h(chart.unit)+'</figcaption><svg viewBox="0 0 1220 388" role="img" aria-label="'+h(rows.map(([n,v])=>n+' '+num(v,chart.digits)+chart.unit).join('，'))+'">'+lines.join('')+labels.join('')+'</svg></figure>';
}

function pair(chart) {
  const rows=chart.rows, values=rows.flatMap(r=>r.slice(1)).filter(Number.isFinite);
  const max=Math.max(...values,1), sortedCurrent=rows.map(r=>r[2]);
  const ratio=rows.length===2 && sortedCurrent.every(Number.isFinite) && sortedCurrent[1]>0 ? sortedCurrent[0]/sortedCurrent[1] : null;
  const rowHeight=rows.length===2?147:Math.min(116,380/rows.length);
  const base=178, span=720, endpoint=v=>base+span*v/max;
  const rowsSvg=rows.map(([label,past,now],i)=>{
    const Y=51+i*rowHeight, color=chart.inks[i];
    const bar=(v,y,old)=>{
      if(v===null) return '<text x="'+(base+8)+'" y="'+(y+10)+'" class="pair-val">缺报</text>';
      const end=endpoint(v);
      return '<g class="'+(old?'prior':'current')+'"><rect class="pair-bar" style="--d:'+(old?.09:.34)+'s" x="'+base+'" y="'+(y-(old?7:14))+'" width="'+(end-base)+'" height="'+(old?14:28)+'" fill="'+(old?'var(--paper)':color)+'" stroke="'+color+'" stroke-width="'+(old?2:0)+'"/><text class="pair-val" x="'+(end+13)+'" y="'+(y+9)+'">'+num(v,chart.digits)+'</text></g>';
    };
    return '<g data-category="'+h(label)+'"><text class="pair-name" x="0" y="'+(Y+24)+'">'+h(label)+'</text>'+bar(past,Y,true)+bar(now,Y+43,false)+'</g>';
  }).join('');
  return '<figure class="pair"><figcaption><span>'+h(chart.unit)+'</span><span class="year-key"><i></i>'+h(chart.periods[0])+'<i></i>'+h(chart.periods[1])+'</span></figcaption>'+
    '<svg role="img" aria-label="'+h(rows.map(r=>r[0]+' '+r.slice(1).map(v=>num(v,chart.digits)).join(' / ')+chart.unit).join('，'))+'" viewBox="0 0 1065 '+(rowHeight*rows.length+24)+'">'+rowsSvg+'</svg></figure>'+
    (ratio===null?'':'<aside class="multiple"><p>'+h(chart.periods[1]+' · '+rows[0][0]+' / '+rows[1][0])+'</p><div>'+num(ratio,2)+'<span>倍</span></div></aside>');
}

function ratioFact(chart) {
  assert.ok(chart.rows.length===2 && chart.rows.some(r=>r[0]===chart.compareTo),'compareTo needs two categories and a named reference');
  const reference=chart.rows.find(r=>r[0]===chart.compareTo);
  const subject=chart.rows.find(r=>r!==reference);
  const value=reference[2]>0 && subject[2]!==null?subject[2]/reference[2]:null;
  return {reference:reference[0],subject:subject[0],value};
}

function scalesForSlides(spec) {
  const scales=[];
  let group=null;
  spec.slides.forEach((p,i)=>{
    const chart=spec.charts?.[p.chart];
    if(p.kind!=='paired'||!chart?.compareTo){group=null;return;}
    check(chart);
    const fact=ratioFact(chart);
    if(fact.value===null){group=null;return;}
    const names=chart.rows.map(r=>r[0]);
    const contract=JSON.stringify([names,chart.compareTo,chart.periods[1]]);
    if(!group||group.contract!==contract) group={contract,start:i,max:1,history:new Map()};
    const previous=group.last;
    if(previous?.label && chart.measureLabel && previous.label!==chart.measureLabel)
      group.history.set(i,previous);
    group.max=Math.max(group.max,fact.value);
    group.last={label:chart.measureLabel,value:fact.value};
    scales[i]=group;
  });
  return scales;
}

function normalizedPair(chart,group,index) {
  const {reference,subject,value}=ratioFact(chart), digits=chart.digits??1;
  const values='<aside class="ratio-table"><div class="rt-head"><span>'+h(chart.unit)+'</span>'+chart.periods.map(p=>'<span>'+h(p)+'</span>').join('')+'</div>'+
    chart.rows.map(([name,past,now],i)=>'<div class="rt-row"><span><i style="background:'+chart.inks[i]+'"></i>'+h(name)+'</span><span>'+num(past,digits)+'</span><b>'+num(now,digits)+'</b></div>').join('')+'</aside>';
  if(value===null) return '<p class="ratio-unavailable">本期缺少可比倍数</p>'+values;
  const power=10**Math.floor(Math.log10(group.max)), domain=Math.ceil(group.max/power*2)/2*power;
  const x=v=>60+788*v/domain, base=x(1), end=x(value);
  const color=chart.inks[chart.rows.findIndex(r=>r[0]===subject)];
  const previous=group.history.get(index);
  let trace='';
  if(previous){
    const priorX=x(previous.value);
    const anchor=priorX<125?'start':priorX>790?'end':'middle';
    trace='<g class="ratio-previous" data-value="'+previous.value+'"><path d="M'+priorX+' 147 H'+end+'" stroke="'+color+'" stroke-width="3" opacity=".52"/>'+
      '<circle cx="'+priorX+'" cy="147" r="7" fill="var(--paper)" stroke="'+color+'" stroke-width="2.5"/>'+
      '<text class="ratio-history" x="'+priorX+'" y="249" text-anchor="'+anchor+'">'+h(previous.label)+' '+num(previous.value,2)+'×</text></g>';
  }
  const mark='<g class="ratio-mark" fill="'+color+'"><circle r="12" cy="147" stroke="var(--paper)" stroke-width="3"/>'+
    '<text class="ratio-amount" y="112" text-anchor="middle">'+num(value,2)+'<tspan>×</tspan></text></g>';
  const spoken=chart.periods[1]+'年，'+subject+'为'+reference+'的'+num(value,2)+'倍'+(previous?'，'+previous.label+'为'+num(previous.value,2)+'倍':'');
  return '<figure class="ratio-anchor" data-ratio-group="'+group.start+'" data-end="'+end+'" data-domain="'+domain+'"><svg viewBox="0 0 920 270" role="img" aria-label="'+h(spoken)+'">'+
    '<text x="60" y="31" class="ratio-unit">'+h([chart.periods[1],chart.measureLabel,subject+' / '+reference].filter(Boolean).join(' · '))+'</text>'+
    '<path d="M60 147 H848" stroke="var(--fine)" fill="none" stroke-width="2"/>'+
    '<path d="M60 141 V153 M848 141 V153" stroke="var(--fine)" stroke-width="2"/>'+
    '<text x="60" y="194" class="scale-limit" text-anchor="middle">0</text>'+
    (domain===1?'':'<text x="848" y="194" class="scale-limit" text-anchor="middle">'+num(domain,Number.isInteger(domain)?0:1)+'×</text>')+
    '<path d="M'+base+' 149 l-7 11 h14 z" fill="var(--ink)"/><text x="'+base+'" y="211" class="ratio-base" text-anchor="middle">'+h(reference)+' = 1</text>'+
    trace+'<g class="ratio-end" transform="translate('+end+' 0)">'+mark+'</g></svg></figure>'+values;
}

function readout(p) {
  if(!p.readout) return '';
  return '<div class="big-read"><strong>'+h(p.readout.value)+'</strong><span>'+h(p.readout.unit)+'</span></div><p class="big-label">'+h(p.readout.label)+'</p>';
}

function section(p,index,spec,scaleGroup) {
  const kind=p.kind, source=spec.charts?.[p.chart];
  const chart=source?{...source}:null;
  assert.ok(['sleeve','strip','trajectory','composition','paired','closing'].includes(kind) && p.title, 'Unknown folio slide kind or missing title');
  if(chart) {
    check(chart);
    if(chart.kind!=='trajectory') chart.inks=inkByCategory(chart,spec.categoryColors||{});
  }
  if(['sleeve','composition','trajectory','paired'].includes(kind)) assert.equal(chart?.kind,kind==='sleeve'?'composition':kind,kind+' chart kind');
  const title='<h1>'+prose(p.title)+'</h1>', lead=p.lead?'<p class="lead">'+prose(p.lead)+'</p>':'';
  let content;
  if(kind==='sleeve') content='<div class="sleeve-copy">'+title+lead+'</div>'+discAnchor(p.chart,chart);
  if(kind==='composition') content='<header class="folio-head">'+title+'</header>'+discAnchor(p.chart,chart)+'<div class="composition-copy">'+listShares(chart)+lead+'</div>';
  if(kind==='trajectory') content='<header class="folio-head">'+title+lead+'</header>'+trajectory(chart);
  if(kind==='paired') content='<header class="folio-head">'+title+lead+'</header>'+(chart.compareTo?normalizedPair(chart,scaleGroup,index):pair(chart));
  if(kind==='strip' || kind==='closing') content='<header class="folio-head">'+title+'</header><div class="closing-proof">'+readout(p)+lead+'</div>'+
    (chart?.kind==='composition'?discAnchor(p.chart,chart):'');
  const footer=kind==='closing'?spec.provenance:p.note;
  return '<section class="scene folio-'+kind+'" data-motion="active" data-label="'+h(p.title)+'"'+(index?' hidden':'')+'>'+
    '<div class="folio-series">'+h(spec.series||spec.title)+'</div>'+content+
    '<footer><span>'+prose(footer)+'</span><span>'+String(index+1).padStart(2,'0')+' / '+String(spec.slides.length).padStart(2,'0')+'</span></footer></section>';
}

function build(spec) {
  assert.ok(spec.title && Array.isArray(spec.slides) && spec.slides.length,'Folio needs title and slides');
  const scales=scalesForSlides(spec);
  const pages=spec.slides.map((p,i)=>section(p,i,spec,scales[i])).join('');
  return stage(spec,pages,{body:'folio',style:'record-folio.css',runtime:'record-folio.js'});
}
module.exports={build};

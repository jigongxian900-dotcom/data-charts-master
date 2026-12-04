/* Three bounded ways to make the decisive data relation the slide's main image. */
const fs = require('node:fs');
const path = require('node:path');
const {strict: assert} = require('node:assert');

const assets = path.join(__dirname,'..','assets');
const read = name=>fs.readFileSync(path.join(assets,name),'utf8');
const esc = value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const round=(n,d=0)=>n.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const hour=n=>String(n).padStart(2,'0')+':00';
const text=(x,y,s,cls='',anchor='start')=>`<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}">${esc(s)}</text>`;
const line=(x,y,x2,y2,cls='',attr='')=>`<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" class="${cls}" ${attr}/>`;
const dot=(x,y,r,cls='',attr='')=>`<circle cx="${x}" cy="${y}" r="${r}" class="${cls}" ${attr}/>`;
const timing=(delay,duration)=>`style="--delay:${delay}s;--duration:${duration}s"`;
const group=(html,cls,delay,duration)=>`<g class="${cls}" ${timing(delay,duration)}>${html}</g>`;
const mark=(label,html)=>`<svg role="img" aria-label="${esc(label)}" viewBox="0 0 1600 900">${html}</svg>`;
const hero=(n,unit,prefix='',reading=n)=>`<div class="hero" data-hero="${esc(reading)}">${prefix?'<span>'+esc(prefix)+'</span>':''}<strong>${esc(n)}</strong><span>${esc(unit)}</span></div>`;
const heading=(title,subtitle)=>`<header><h2>${esc(title)}</h2><p>${esc(subtitle)}</p></header>`;
const fig=(label,svg)=>`<figure>${mark(label,svg)}</figure>`;
const footer=(source,n,count)=>`<footer><span>${esc(source)}</span><span>${n} / ${count}</span></footer>`;

function peakTiming(data) {
  assert.equal(data.series.length,2,'Timing comparison requires two groups');
  const values=data.series.map(({hours,days})=>{
    assert.ok(Number.isInteger(days)&&days>0);
    assert.equal(hours.length,24,'Hours must run from 00 to 23');
    assert.ok(hours.every(n=>n===null||Number.isInteger(n)&&n>=0));
    return hours.map(n=>n===null?null:n/days);
  });
  const maximum=values.map(v=>Math.max(...v.filter(n=>n!==null)));
  const positions=values.map((v,j)=>v.flatMap((n,i)=>n===maximum[j]?[i]:[]));
  assert.ok(positions.every(v=>v.length===1),'Use a joint peak view when a peak is tied or unavailable');
  assert.ok(values.every(v=>v.every(n=>n!==null)),'Incomplete hours can change the peak');
  const peaks=positions.map(([h])=>h);
  const gap=Math.abs(peaks[0]-peaks[1]);
  const first=peaks[0]<peaks[1]?0:1;
  const title=gap?data.series[first].label+'高峰来得更早':'两组高峰在同一时段';
  const scale=Math.ceil(Math.max(...maximum)/100)*100||100;
  const x=h=>241+h*51;
  const yLane=[474,696];
  let svg='';
  for(const h of [0,3,6,9,12,15,18,21,23]) {
    svg+=line(x(h),711,x(h),719,'axis')+text(x(h),757,hour(h),'minor','middle');
  }
  values.forEach((v,j)=>{
    const base=yLane[j];
    svg+=text(80,base-43,data.series[j].label,'lane-name')+
      text(80,base-10,data.series[j].days+' 天','minor')+line(x(0),base,x(23),base,'axis');
    svg+=text(218,base+6,'0','minor','end')+text(218,base-109,String(scale),'minor','end');
    const selected=peaks[j], peakY=base-115*v[selected]/scale;
    svg+=group(v.map((n,h)=>{
      const y=base-115*n/scale;
      return line(x(h),y,x(h),base,'stem')+dot(x(h),y,4.6,'sample');
    }).join(''),'trace',.07+j*.09,.85);
    svg+=group(dot(x(selected),peakY,10,'focus')+
      text(x(selected),peakY-22,`${hour(selected)}　${round(v[selected])} 次`,'focus-label','middle'),'lineage',1.0+j*.13,.4);
  });
  svg+=text(241,247,'按小时日均发车 · 次／日','minor')+
       text(241,798,'两行共用纵向刻度　每根杆对应同一小时的日均次数','minor');
  if(gap){
    const a=x(peaks[first]), b=x(peaks[1-first]);
    svg+=group(line(a,727,b,727,'gap-line')+line(a,719,a,735,'gap-line')+line(b,719,b,735,'gap-line'),'arrive',1.55,.30);
  }
  return {
    layout:'peaks',
    aria:'日内峰值时间',
    title,
    body:heading(title,data.context)+
      `<div class="arrive" ${timing(1.55,.30)}>${hero(String(gap),'小时')}<p class="hero-caption">${gap?esc(data.series[first].label+'比'+data.series[1-first].label+'早'):'两组峰值时点一致'}</p></div>`+
      fig('两类日期逐小时发车量，共用数值尺度，分别标出峰值',svg)
  };
}

function shareGap(data) {
  assert.equal(data.groups.length,2);
  const shares=data.groups.map(({count,total})=>{
    assert.ok(Number.isSafeInteger(count)&&Number.isSafeInteger(total)&&total>0&&count>=0&&count<=total);
    return count/total;
  });
  const [first,second]=data.groups;
  const difference=BigInt(second.count)*BigInt(first.total)-BigInt(first.count)*BigInt(second.total);
  const gap=100*Number(difference)/(first.total*second.total);
  const lead=difference===0n?-1:difference>0n?1:0;
  const belowPrecision=lead!==-1&&Math.abs(gap)<.05;
  const reading=lead===-1?'0':belowPrecision?'＜0.1':round(Math.abs(gap),1);
  const left=114, right=1486;
  const x=n=>left+n*(right-left);
  const y=[352,688];
  const [a,b]=shares.map(x);
  const bandY=538, center=(a+b)/2;
  const labelX=Math.max(224,Math.min(1376,center));
  const comparisonAt=1.32, intervalDuration=.44;
  const resultAt=comparisonAt+intervalDuration;
  let svg='';
  for(const tick of [0,.25,.5,.75,1]){
    svg+=line(x(tick),y[1]+52,x(tick),y[1]+59,'axis')+text(x(tick),y[1]+83,round(tick*100)+'%','minor','middle');
  }
  data.groups.forEach(({label,count,total},j)=>{
    const position=x(shares[j]);
    const leads=j===lead;
    const anchor=shares[j]<.06?'start':shares[j]>.94?'end':'middle';
    const labelY=j?606:259;
    const fraction=esc(`${round(count)} ／ ${round(total)} ${data.unit}`);
    svg+=`<text x="${left}" y="${labelY}" class="lane-name">${esc(label)}<tspan dx="20" class="minor">${fraction}</tspan></text>`+
      line(left,y[j],right,y[j],'axis')+
      line(left,y[j],position,y[j],(leads?'share-focus':'share-neutral')+' draw','pathLength="1" '+timing(.12+j*.22,.55))+
      group(dot(position,y[j],10,leads?'focus':'sample')+text(position,y[j]+(j?39:-24),round(shares[j]*100,2)+'%',leads?'focus-label':'value',anchor),'lineage',.67+j*.22,.27);
  });
  const projections=line(a,y[0]+13,a,bandY,'hint')+line(b,bandY,b,y[1]-13,'hint');
  svg+=group(projections,'arrive compare-guides',comparisonAt,.24);
  if(lead!==-1){
    svg+=line(a,bandY,b,bandY,'interval draw','pathLength="1" '+timing(comparisonAt,intervalDuration));
  }else{
    svg+=group(dot(a,bandY,6,'sample'),'arrive',comparisonAt,intervalDuration);
  }
  if(labelX!==center){
    svg+=group(line(center,bandY,labelX,bandY-21,'gap-line'),'arrive',resultAt,.20);
  }
  const title=lead===-1?data.measure+'相同':data.groups[lead].label+'的'+data.measure+'更高';
  return {
    layout:'share', aria:'两组份额的差', title,
    body:heading(title,data.context)+
      `<div class="share-result arrive" style="--reading-x:${labelX}px;--delay:${resultAt}s;--duration:.24s">${belowPrecision?hero('0.1','个百分点','小于',reading):hero(reading,'个百分点')}</div>`+
      fig(`${first.label} ${round(shares[0]*100,2)}%，${second.label} ${round(shares[1]*100,2)}%，相差 ${reading} 个百分点。共用 0 到 100% 的尺度。`,svg)
  };
}

function threshold(data){
  const cases=data.groups.map(({label,due,confirmed,pending})=>{
    assert.ok([due,confirmed,pending].every(Number.isInteger)&&due>0&&confirmed>=0&&pending>=0&&confirmed+pending<=due);
    assert.ok(data.target>0&&data.target<=1);
    const gap=Math.max(0,Math.ceil(data.target*due-1e-9)-confirmed);
    return {label,gap,min:Math.max(0,gap-pending),pending};
  });
  const [leading,peer,...others]=cases;
  assert.ok(leading&&peer&&peer.gap>0&&leading.gap>peer.gap);
  assert.ok(others.every(o=>o.gap<peer.min),'Another group can enter the comparison');
  const tie=leading.gap-peer.gap;
  const flip=tie+1;
  assert.ok(flip<=leading.pending,'There is no switch within the possible return count');
  const axisStart=250, span=1010, limit=Math.max(5,peer.gap+3);
  const x=n=>axisStart+n/limit*span;
  let svg=text(250,353,'距目标尚差 · 单','minor');
  for(const i of [0, Math.floor(limit/3), Math.floor(limit*2/3), limit]) {
    svg+=line(x(i),748,x(i),756,'axis')+text(x(i),794,String(i),'minor','middle');
  }
  const states=[{back:tie,left:peer.gap,decision:'并列'},
                {back:flip,left:peer.gap-1,decision:'改派'+peer.label}];
  const firstStart=.14, stateDuration=.55, hold=.65;
  const finalStart=firstStart+stateDuration+.26+hold;
  states.forEach((s,j)=>{
    const y=466+j*205;
    const start=j?finalStart:firstStart;
    if(!j)svg+=text(77,y+4,`补回 ${s.back} 单`,'lane-name');
    svg+=line(axisStart,y,x(limit),y,'axis')+
      line(x(peer.gap),y-41,x(peer.gap),y+43,'hint')+
      line(axisStart,y,x(peer.gap),y,'ghost')+
      line(axisStart,y,x(s.left),y,(j?'share-focus':'share-neutral')+' draw','pathLength="1" '+timing(start,stateDuration))+
      group(dot(x(peer.gap),y,12,'reference')+text(x(peer.gap)+15,y-25,`${peer.label} ${peer.gap}`,'value')+
        dot(x(s.left),y,7,j?'focus':'sample')+text(x(s.left)-13,y+49,`${leading.label} ${s.left}`,j?'focus-label':'value','end')+
        text(1327,y+7,s.decision,j?'focus-label':'value'),'arrive state-reading',start+stateDuration,.26);
  });
  return {
    layout:'threshold', aria:'派班临界点', title:'一单跨过派班界线',
    body:heading('一单跨过派班界线',`只计${leading.label}确认按时的回传。${peer.label}确认数固定，支援给缺口较大者。`)+
      `<div class="threshold-result arrive" style="--delay:${finalStart+stateDuration}s;--duration:.26s;--reading-size:${Math.min(72,180/String(flip).length)}px">${hero(String(flip),'单','第')}</div>`+
      fig('两个可行回传状态按同一缺口尺度对比，并列到改派',svg)
  };
}

const routes={ 'peak-timing':peakTiming, 'share-gap':shareGap, threshold };

function build(bundle) {
  assert.ok(Array.isArray(bundle.cases)&&bundle.cases.length>0);
  const pages=bundle.cases.map(c=>{
    assert.ok(Object.hasOwn(routes,c.intent),'Choose a supported relation before composing');
    return {...routes[c.intent](c),source:c.source,intent:c.intent};
  });
  const sections=pages.map((s,i)=>`<section class="scene editorial ${s.layout}" data-layout="${s.layout}" data-motion="${s.intent}" data-label="${esc(s.aria)}" ${i?'hidden':''}>${s.body}${footer(s.source,i+1,pages.length)}</section>`).join('');
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>见数 · 三种证据构图</title><style>${read('presentation-stage.css')}\n${read('editorial-evidence.css')}</style></head><body>
<main class="viewport"><div class="frame"><div class="stage" tabindex="-1" aria-label="见数证据构图样张">${sections}</div></div></main>
<p id="announcement" class="visually-hidden" aria-live="polite"></p><button type="button" class="peek" data-action="overview" aria-label="总览">总览 O</button>
<nav class="dockbar" aria-label="放映"><div class="dock">
<button type="button" id="prev" data-action="prev" aria-label="上一页">←</button><span class="step-count" id="count"></span><button type="button" id="next" data-action="next" aria-label="下一页">→</button>
<button type="button" data-action="overview">总览</button><button type="button" data-action="replay">重看</button><button type="button" data-action="auto" id="auto" aria-pressed="false">连播</button><button type="button" data-action="full">全屏</button>
</div></nav>
<dialog class="tray" id="overview" aria-labelledby="overview-title"><header><div><h2 id="overview-title">证据构图</h2><p>← → 翻页　R 重看　F 全屏</p></div><form method="dialog"><button type="submit">关闭</button></form></header><div class="gallery"></div></dialog>
<script id="evidence" type="application/json">${JSON.stringify(bundle).replaceAll('<','\\u003c')}</script><script>${read('presentation-stage.js')}</script></body></html>`;
}

module.exports={build};
if(require.main===module){
  const [,,input,output]=process.argv;
  if(!input||!output)throw new Error('Usage: node build_editorial_evidence.cjs evidence.json output.html');
  fs.writeFileSync(output,build(JSON.parse(fs.readFileSync(input,'utf8'))),'utf8');
}

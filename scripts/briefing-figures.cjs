'use strict';

const assert = require('node:assert/strict');
const { h, n, svg, tx, dot, line, area, polar, seriesPath, indexedValues } = require('./editorial-charts.cjs');

const signed = value => (value > 0 ? '+' : value < 0 ? '−' : '') + n(Math.abs(value));
const read = (value, digits) => value.toLocaleString('zh-CN', {
  minimumFractionDigits: digits ?? 0, maximumFractionDigits: digits ?? 2,
});
const format = (value, unit) => n(value) + (unit === '%' ? '%' : unit ? ' '+unit : '');
const opacity = (delay, markup) => '<g class="proof-enter" style="--proof-delay:'+delay+'ms">'+markup+'</g>';

function timeline(kpi, proof) {
  const rows = proof.data;
  const numbers = rows.map(row => row[1]);
  const lo = Math.min(...numbers), hi = Math.max(...numbers);
  assert.ok(rows.length >= 3 && rows.length <= 60 && numbers.every(Number.isFinite), 'KPI trend requires ordered observations');
  const x = i => 15 + i * 266 / (rows.length - 1);
  const y = value => 133 - (hi === lo ? .5 : (value - lo) / (hi - lo)) * 88;
  const plot = seriesPath(numbers.map((value,i) => [x(i),y(value)]));
  const peaks = new Set([0, rows.length - 1]);
  if (proof.peak) peaks.add(numbers.indexOf(hi));
  // Link the large readout to a specific observation, never to a nearby or rounded value.
  let focal = -1;
  if (proof.readAt !== undefined) {
    const matches = rows.map((row,i)=>row[0]===proof.readAt?i:-1).filter(i=>i>=0);
    assert.ok(matches.length===1 && numbers[matches[0]]===kpi.value && (proof.unit??kpi.unit)===kpi.unit,
      'Trend readAt must identify one observation with the same value and unit as the KPI');
    focal=matches[0];
  } else if(proof.peak && kpi.value===hi && numbers.indexOf(hi)===numbers.lastIndexOf(hi) && (proof.unit??kpi.unit)===kpi.unit){
    focal=numbers.indexOf(hi);
  }
  const inside=focal>0 && focal<rows.length-1;
  const canLabel=i=>focal<0 || Math.abs(x(i)-x(focal))>67;
  const anchor=i=>x(i)<60?'start':x(i)>239?'end':'middle';
  const activeRead=focal<0?'':opacity(1120,dot(x(focal),y(numbers[focal]),5.8,'kpi-linked-point')+
    tx(x(focal),y(numbers[focal])-13,read(numbers[focal],kpi.digits),'kpi-base-read',anchor(focal))+
    (inside?tx(x(focal),canLabel(0)&&canLabel(rows.length-1)?164:145,rows[focal][0],'kpi-tick',anchor(focal)):''));
  const days=proof.weekends||[];
  assert.ok(days.every(i=>Number.isInteger(i)&&i>=0&&i<rows.length),'Weekend markers must refer to observed dates');
  const weekends=days.map(i=>opacity(950,dot(x(i),y(numbers[i]),2.5,'kpi-quiet-dot')+
    line(x(i),145,x(i),150,'kpi-keyline'))).join('');
  return svg({title:kpi.label+'走势'},300,174,
    '<path d="'+plot+'" pathLength="1" class="kpi-trace"/>'+
    weekends+
    [...peaks].filter(i=>i!==focal).map(i=>opacity(i===0?0:880,dot(x(i),y(numbers[i]),i===0?3.1:4.4,i===0?'kpi-quiet-dot':'kpi-dot')+
      tx(x(i),canLabel(i)?y(numbers[i])-11:Math.min(145,y(numbers[i])+19),n(numbers[i]),'kpi-tick',i===0?'start':i===rows.length-1?'end':'middle'))).join('')+
    tx(15,164,rows[0][0],'kpi-tick')+tx(281,164,rows.at(-1)[0],'kpi-tick','end')+activeRead);
}

function smallColumns(kpi, proof) {
  const rows = proof.data;
  assert.ok(rows.length >= 2 && rows.length <= 8 && rows.every(([,v])=>Number.isFinite(v)&&v>=0));
  const labels = proof.shortLabels ?? rows.map(([label])=>label);
  assert.ok(labels.length===rows.length && labels.every(label=>typeof label==='string' && label.trim()),
    'Compact column labels must correspond to all categories');
  const hi = Math.max(1,...rows.map(row=>row[1]));
  const base = 143, left = 12, step = 276 / rows.length, width = Math.min(54, step * .61);
  const focus = proof.focus ?? rows.at(-1)[0];
  return svg({title:kpi.label+'对比'},300,174,line(left,base,288,base)+rows.map(([label,value],i)=>{
    const x = left + (i+.5)*step;
    const height = value/hi*107;
    const accent = label===focus;
    const body = area(x-width/2,base-height,width,height,accent?'kpi-solid':'kpi-outline','rx="2"');
    return '<g class="kpi-rise" style="--proof-delay:'+Math.min(450,i*82)+'ms"><title>'+
      h(label+' · '+format(value,proof.unit))+'</title>'+body+
      ((rows.length<=3||accent||proof.showAllValues)?tx(x,base-height-7,n(value),'kpi-tick','middle'):'')+'</g>'+
      tx(x,164,labels[i],'kpi-tick','middle');
  }).join(''));
}

function arc(cx,cy,r,start,end) {
  if (end <= start) return '';
  const a=polar(cx,cy,r,start),b=polar(cx,cy,r,end);
  return 'M'+a.join(' ')+'A'+r+' '+r+' 0 '+(end-start>180?1:0)+' 1 '+b.join(' ');
}
function sector(cx,cy,r,start,end,color) {
  if(end<=start)return '';
  if(end-start>=360-1e-8)return '<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="'+color+'"/>';
  return '<path d="'+arc(cx,cy,r,start,end)+'L'+cx+' '+cy+'Z" fill="'+color+'" class="kpi-sector"/>';
}

function share(kpi, proof) {
  const { part, total } = proof;
  assert.ok(Number.isFinite(part) && Number.isFinite(total) && total > 0 && part >= 0 && part <= total,
    'Share requires a confirmed part and whole');
  assert.ok(Math.abs(part / total * 100 - kpi.value) <= .51 && kpi.unit==='%', 'Share and KPI disagree');
  if (proof.parts) return compositionRing(kpi,proof);
  const cx=80,cy=84,r=55;
  const path=part ? arc(cx,cy,r,-90,-90+Math.min(359.99,360*part/total)) : '';
  const shape=proof.form==='sector'
    ? sector(cx,cy,r,0,360,'var(--line)')+opacity(155,sector(cx,cy,r,-90,-90+360*part/total,'var(--accent)'))
    : '<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" class="kpi-ring-track"/>'+
      (path?'<path d="'+path+'" pathLength="1" class="kpi-ring-fill"/>':'');
  return svg({title:kpi.label+'占整个分母的比例'},300,174,
    shape+(proof.form==='sector'||format(part,proof.unit).length>8?'':opacity(620,
      tx(cx,cy+7,format(part,proof.unit),'kpi-base-read','middle')))+
    tx(158,72,proof.wholeLabel||'全部','kpi-tick')+tx(158,98,format(total,proof.unit),'kpi-base-read')+
    tx(24,164,proof.partLabel||kpi.label,'kpi-tick'));
}

function compositionRing(kpi, proof) {
  const {parts,focus,part,total}=proof;
  assert.ok(parts.length>=2&&parts.length<=4&&parts.every(([label,value])=>label&&Number.isFinite(value)&&value>=0),
    'Compact composition uses two to four valid parts');
  assert.equal(new Set(parts.map(([label])=>label)).size,parts.length,'Composition labels must be unique');
  assert.ok(Math.abs(parts.reduce((sum,[,value])=>sum+value,0)-total)<=total*1e-9,
    'Composition parts must add up to the confirmed whole');
  assert.equal(parts.find(([label])=>label===focus)?.[1],part,'Composition highlight must match the KPI numerator');
  const ordered=[parts.find(([label])=>label===focus),...parts.filter(([label])=>label!==focus)];
  let start=-90;
  const segments=ordered.map(([label,value],index)=>{
    const end=start+360*value/total;
    const path=arc(79,83,56,start,Math.min(end,start+359.999));
    const color=index===0?'var(--accent)':'var(--part-'+index+')';
    const slice=proof.form==='sector'?sector(79,83,61,start,end,color):'';
    start=end;
    return {label,value,index,path,color,slice};
  });
  const arcs=proof.form==='sector'?segments.map(({slice,index})=>opacity(130+index*145,slice)).join(''):
    segments.filter(row=>row.path).map(({path,color,index})=>
    '<path d="'+path+'" pathLength="1" class="kpi-ring-fill" style="--ring-color:'+color+
    ';--arc-delay:'+(130+index*145)+'ms"/>').join('');
  const labels=segments.slice(1).map(({label,value,color,index})=>{
    const y=86+(index-2)*28;
    return opacity(680+index*110,'<circle cx="160" cy="'+(y-4)+'" r="3.75" fill="'+color+'"/>'+
      tx(173,y,label,'kpi-tick')+tx(288,y,format(value/total*100,'%'),'kpi-base-read','end'));
  }).join('');
  return svg({title:kpi.label+'与其他构成'},300,174,arcs+labels);
}

function target(kpi, proof) {
  const { actual, goal } = proof;
  assert.ok(Number.isFinite(actual) && Number.isFinite(goal) && goal > 0 && actual >= 0);
  if (proof.lowerIsBetter) {
    assert.equal(kpi.value,actual,'Target marker must use current KPI value');
    const x = value => 18 + value / Math.max(actual,goal) * 234;
    const goalX=x(goal), actualX=x(actual);
    return svg({title:kpi.label+'实际值与上限'},300,174,
      line(18,88,275,88,'kpi-keyline')+tx(18,152,'0'+kpi.unit,'kpi-tick')+
      line(goalX,74,goalX,102,'kpi-keyline')+
      tx(Math.min(goalX+13,286),62,(proof.goalLabel||'上限')+' '+format(goal,kpi.unit),'kpi-tick','end')+
      opacity(620,dot(actualX,88,6,'kpi-dot')+
        tx(Math.min(actualX+12,285),121,'实际 '+read(actual,kpi.digits)+kpi.unit,'kpi-base-read','end')));
  }
  const semicircle=proof.form==='semicircle';
  const cx=148,cy=semicircle?127:122,r=semicircle?86:79, a=semicircle?-180:-194,b=semicircle?0:14;
  const rate=actual/goal;
  const amount=kpi.unit==='%' ? rate*100 : actual;
  assert.ok(Math.abs(kpi.value-amount)<.51,'Goal and KPI disagree');
  const terminal=Math.min(1,rate);
  const dash=arc(cx,cy,r,a,a+(b-a)*terminal);
  const end=polar(cx,cy,r,b);
  const current=polar(cx,cy,r,a+(b-a)*terminal);
  return svg({title:kpi.label+'实际与目标'},300,174,
    '<path d="'+arc(cx,cy,r,a,b)+'" class="kpi-ring-track"/>'+
    (dash?'<path d="'+dash+'" pathLength="1" class="kpi-ring-fill"/>':'')+
    line(end[0]-1,end[1]-8,end[0]+1,end[1]+8,'kpi-keyline')+
    (semicircle&&terminal>0&&terminal<1?opacity(1000,dot(...current,5.8,'kpi-goal-point')):'')+
    tx(148,121,format(actual,proof.unit),'kpi-base-read','middle')+
    tx(148,148,'目标 '+format(goal,proof.unit),'kpi-tick','middle'));
}

function paired(kpi, proof) {
  const {prior, current} = proof;
  assert.ok([prior,current].every(Number.isFinite));
  const unit=proof.unit??kpi.unit;
  const labelUnit=proof.showUnit===false?'':unit;
  const previous=proof.priorLabel||'上期', latest=proof.currentLabel||'本期';
  const left=44,right=249;
  const [a,b]=proof.relativeToPrior?[0,current-prior]:[prior,current];
  const [lo,hi]=proof.scale||[Math.min(0,a,b),Math.max(1,a,b)];
  assert.ok(hi>lo&&[a,b].every(value=>value>=lo&&value<=hi),'Comparison must fit its scale');
  const y = value => 127 - (value-lo)/(hi-lo)*63;
  const priorRead=proof.relativeToPrior?43:y(a)-13, currentRead=proof.relativeToPrior?43:y(b)-13;
  const baseline=proof.relativeToPrior?line(left,y(0),right,y(0),'kpi-keyline'):'';
  return svg({title:kpi.label+'本期与参照'},300,174,
    baseline+'<path class="kpi-comparison draw" pathLength="1" style="--duration:650ms;--delay:80ms" d="M'+
    left+' '+y(a)+'L'+right+' '+y(b)+'"/>'+
    dot(left,y(a),5,'kpi-quiet-dot')+tx(left,priorRead,format(prior,labelUnit),'kpi-base-read','middle')+
    opacity(680,dot(right,y(b),6,'kpi-dot')+tx(right,currentRead,format(current,labelUnit),'kpi-base-read','middle'))+
    tx(left,157,previous,'kpi-tick','middle')+tx(right,157,latest,'kpi-tick','middle'));
}

function projectedPair(f) {
  const {data,labels,unit='',digits=1,domain}=f;
  assert.ok(Array.isArray(labels)&&labels.length===2&&new Set(labels).size===2&&labels.every(label=>typeof label==='string'&&label.trim()),
    'Name both periods on the projected comparison');
  assert.ok(Array.isArray(data)&&data.length>0&&new Set(data.map(row=>row[0])).size===data.length&&
    data.every(([label,before,after])=>typeof label==='string'&&label.trim()&&[before,after].every(value=>value===null||Number.isFinite(value))),
    'Give each category two comparable readings or null');
  assert.ok(Number.isInteger(digits)&&digits>=0&&digits<=6);
  const observed=data.flatMap(([,before,after])=>[before,after]).filter(Number.isFinite);
  assert.ok(observed.length,'A comparison needs an observed value');
  const minimum=Math.min(...observed), maximum=Math.max(...observed);
  const span=maximum-minimum||Math.max(Math.abs(maximum)*.08,1);
  const step=10**Math.floor(Math.log10(span/4));
  const tickStep=[1,2,2.5,5,10].map(factor=>step*factor).find(size=>size>=span/5)||step*10;
  const paddedMin=Math.floor((minimum-span*.08)/tickStep)*tickStep;
  const [lo,hi]=domain??[minimum>=0?Math.max(0,paddedMin):paddedMin,Math.ceil((maximum+span*.08)/tickStep)*tickStep];
  assert.ok(Number.isFinite(lo)&&Number.isFinite(hi)&&lo<hi&&lo<=minimum&&hi>=maximum,
    'The shared scale must contain both observations');
  const left=274,right=928,end=1210,deltaZero=1048;
  const x=value=>left+(right-left)*(value-lo)/(hi-lo);
  const axisStep=domain?(hi-lo)/4:tickStep;
  const axisValues=Array.from({length:Math.min(8,Math.floor((hi-lo)/axisStep+1e-6)+1)},(_,i)=>lo+i*axisStep);
  const axis=line(left,50,right,50,'projected-axis')+axisValues.map(value=>
    line(x(value),45,x(value),54,'projected-axis')+tx(x(value),34,n(value),'projected-tick','middle')).join('');
  const deltaUnit=unit==='%'?'个百分点':unit;
  const gapLabel=deltaUnit?'差值 · '+deltaUnit:'差值';
  const maximumGap=Math.max(0,...data.map(([,before,after])=>
    before!==null&&after!==null?Math.abs(after-before):0));
  const withUnit=value=>read(value,digits)+(unit==='%'?'%':'');
  const legend='<div class="projected-key"><span><i class="before"></i>'+h(labels[0])+'</span><span><i class="after"></i>'+h(labels[1])+'</span></div>';
  const rowHeight=Math.max(74,Math.min(110,Math.floor(342/data.length)));
  const height=79+rowHeight*data.length;
  const labelsAndMarks=data.map(([label,before,after],i)=>{
    const yy=70+rowHeight*(i+.56);
    const start=before===null?null:x(before),finish=after===null?null:x(after);
    const complete=start!==null&&finish!==null;
    const unreported=i=>f.missingReasons?.[label]?.[i]??'缺报';
    const rawGap=complete?after-before:null;
    const rounded=rawGap===null?null:Number(rawGap.toFixed(digits));
    const tone=rawGap<0?'loss':rawGap>0?'gain':'steady';
    const gap=rounded===null?'—':(rounded<0?'−':rounded>0?'+':'')+read(Math.abs(rounded),digits);
    const delay=125+i*Math.min(105,400/data.length);
    const beforeMark=start===null?'':dot(start,yy,8,'projected-before')+
      tx(start,yy-16,withUnit(before),'projected-value before','middle');
    const connector=complete&&start!==finish?
      '<path class="projected-link '+tone+'" pathLength="1" style="--pair-delay:'+delay+'ms" d="M'+start+' '+yy+'L'+finish+' '+yy+'"/>':'';
    const afterMark=finish===null?'':dot(finish,yy,6.8,'projected-after')+
      tx(finish,yy+35,withUnit(after),'projected-value after','middle');
    const readTime=complete&&start!==finish?delay+510:delay;
    const tip=deltaZero+(rawGap??0)/Math.max(Number.EPSILON,maximumGap)*51;
    const deltaMark=complete?line(deltaZero,yy-10,deltaZero,yy+10,'projected-axis')+
      (rawGap===0?'':line(deltaZero,yy,tip,yy,'projected-link projected-gap '+tone)):
      tx(deltaZero,yy+7,before===null?unreported(0):unreported(1),'projected-tick','middle');
    const focus=f.highlight?.includes(label)?' style="color:var(--accent);font-weight:800"':'';
    const name='<foreignObject x="15" y="'+(yy-28)+'" width="239" height="56"><div xmlns="http://www.w3.org/1999/xhtml" class="projected-name"'+focus+'>'+h(label)+'</div></foreignObject>';
    return '<g data-pair-row="'+h(label)+'" data-pair-state="'+(complete?(start===finish?'equal':'paired'):'missing')+'">'+
      '<title>'+h(label+' '+labels[0]+' '+(before===null?unreported(0):withUnit(before))+'，'+labels[1]+' '+(after===null?unreported(1):withUnit(after)))+'</title>'+
      name+connector+beforeMark+opacity(readTime,afterMark+deltaMark+tx(end,yy+10,gap,'projected-delta '+tone,'end'))+'</g>';
  }).join('');
  return legend+svg(f,1230,height,axis+tx(end,37,gapLabel,'projected-tick','end')+labelsAndMarks);
}

function indexedCompare(figure) {
  const {labels,series,unit,digits=1,valueDigits=2}=figure;
  const relative=indexedValues(figure);
  assert.ok(labels.length===2&&relative.every(([,values])=>Number.isFinite(values[1])),
    'The lead comparison needs two observed periods. Use the standard indexed trend with missing observations.');
  assert.ok(Number.isInteger(digits)&&digits>=0&&digits<=4,'Choose a precision of 0 to 4 decimals');
  assert.ok(Number.isInteger(valueDigits)&&valueDigits>=0&&valueDigits<=4,'Choose a precision for the original values');

  const entries=series.map(([label,[before,after]],index)=>{
    const rate=relative[index][1][1]-100;
    const rounded=Number(rate.toFixed(digits));
    return {label,before,after,rate,reading:(rounded>0?'+':rounded<0?'−':'')+read(Math.abs(rounded),digits)+'%',
      tone:index?' indexed-secondary':' indexed-primary'};
  });
  const rates=entries.map(entry=>entry.rate);
  const min=Math.min(0,...rates), max=Math.max(0,...rates);
  const padding=Math.max((max-min)*.13,.5);
  const y=rate=>381-(rate-min+padding)/(max-min+2*padding)*332;
  const left=105,right=882,readLeft=1032,base=y(0);
  const sorted=[...entries].sort((a,b)=>b.rate-a.rate);
  const top=Math.max(99,Math.min(237,y(sorted[0].rate)));
  const readPositions=[top,Math.min(389,Math.max(top+145,y(sorted[1].rate)))];
  const coincident=rates[0]===rates[1];
  const traces=entries.slice(0,coincident?1:2).map(entry=>
    '<path class="indexed-trace'+entry.tone+'" pathLength="1" d="M'+left+' '+base+'L'+right+' '+y(entry.rate)+'"/>').join('');
  const values=sorted.map((entry,i)=>{
    const py=y(entry.rate), labelY=readPositions[i];
    return '<g class="indexed-terminal'+entry.tone+'" data-relative-value="'+entry.rate+'">'+
      '<path class="indexed-leader" d="M'+right+' '+py+'H'+(right+38)+'L'+(readLeft-18)+' '+(labelY+14)+'"/>'+
      dot(right,py,i&&coincident?5:9,'indexed-point')+
      tx(readLeft,labelY-35,entry.label,'indexed-series')+
      tx(readLeft,labelY+42,entry.reading,'indexed-read')+
      tx(readLeft,labelY+78,read(entry.before,valueDigits)+' → '+read(entry.after,valueDigits)+' '+unit,'indexed-original')+'</g>';
  }).join('');
  const basis=tx(left,base-30,'100','indexed-base','middle')+dot(left,base,6,'indexed-origin')+
    tx(left,445,labels[0],'indexed-period','middle')+tx(right,445,labels[1],'indexed-period','middle')+
    tx(left,480,'各自的基期 = 100','indexed-caption','middle')+
    (coincident?tx(right,480,'两组变化率相同','indexed-caption','middle'):'');
  const accessible=entries.map(entry=>entry.label+' '+entry.reading+'，'+read(entry.before,valueDigits)+' 至 '+read(entry.after,valueDigits)+' '+unit).join('。');
  return svg({title:labels.join(' 至 ')+'，各自基期为 100。'+accessible},1410,492,
    line(left,base,right,base,'indexed-reference')+traces+basis+values);
}

const proofDrawers = { trend:timeline, columns:smallColumns, share, target, paired };

function overview(metrics, groups) {
  assert.ok(metrics.length>=2 && metrics.length<=4,'An overview uses two to four related measures');
  const cards=metrics.map((kpi,i)=>{
    assert.ok(kpi.label && Number.isFinite(kpi.value),'Use a verified KPI value');
    const renderer = kpi.proof && proofDrawers[kpi.proof.kind];
    const proof = groups && kpi.proof?.kind==='paired' && (kpi.proof.unit??kpi.unit)===kpi.unit ?
      {...kpi.proof,showUnit:false}:kpi.proof;
    assert.ok(renderer || !kpi.proof,'Unknown compact evidence '+(kpi.proof?.kind||''));
    return '<article class="kpi-item" data-kpi="'+h(kpi.label)+'" data-value="'+kpi.value+'" data-kpi-form="'+h(kpi.proof?.kind||'total')+
      '" style="--metric-delay:'+i*72+'ms"><h3>'+h(kpi.label)+'</h3>'+
      '<p class="kpi-read"><strong>'+h(read(kpi.value,kpi.digits))+'</strong><span>'+h(kpi.unit||'')+'</span></p>'+
      '<p class="kpi-compare">'+h(kpi.comparison||'')+'</p>'+
      (renderer?'<div class="kpi-graphic">'+renderer(kpi,proof)+'</div>':'')+'</article>';
  });
  if(groups===undefined)return '<div class="kpi-overview" style="--metric-count:'+cards.length+'" aria-label="关键指标">'+cards.join('')+'</div>';
  assert.ok(Array.isArray(groups) && groups.length===2 && groups.every(g=>g.label&&[1,2,3].includes(g.size)) &&
    groups.reduce((sum,g)=>sum+g.size,0)===cards.length,'Group the KPIs into two named reading groups');
  let start=0;
  return '<div class="kpi-overview grouped" style="--metric-count:'+cards.length+'" aria-label="关键指标">'+groups.map(group=>{
    const items=cards.slice(start,start+group.size).join('');
    start+=group.size;
    return '<section class="kpi-group" style="--group-count:'+group.size+'"><h3>'+h(group.label)+'</h3><div>'+items+'</div></section>';
  }).join('')+'</div>';
}

function metricFigure(kpi,figure) {
  assert.ok(kpi.proof && Object.hasOwn(proofDrawers,kpi.proof.kind),'Repeated metric needs a reusable chart');
  const proof=kpi.proof.kind==='columns'?{...kpi.proof,showAllValues:true}:kpi.proof;
  const readout=figure.showValue?'<span class="metric-proof-value">'+h(read(kpi.value,kpi.digits))+
    '<small>'+h(kpi.unit||'')+'</small></span>':'';
  return '<figure class="ed-figure metric-proof" data-metric="'+h(figure.metric)+'"><figcaption><h2>'+
    h(figure.title||kpi.label)+'</h2>'+readout+'</figcaption>'+proofDrawers[proof.kind](kpi,proof)+
    (figure.note?'<p class="figure-note">'+h(figure.note)+'</p>':'')+'</figure>';
}

function primaryNumber(value) {
  assert.ok(value&&Number.isFinite(value.value),'Primary number missing');
  return '<div class="primary-number" data-primary-number><p>'+h(value.label||'')+'</p>'+
    '<div class="primary-number-read"><strong>'+h(read(value.value,value.digits))+'</strong><span>'+h(value.unit||'')+'</span></div>'+
    (value.context?'<p class="primary-number-context">'+h(value.context)+'</p>':'')+'</div>';
}

// Both columns share one scale and type size, including when rounding hides a difference.
function evidencePair(items, treatment) {
  assert.ok(Array.isArray(items) && items.length === 2, 'Evidence pair needs two observations');
  const ratio = items[0]?.part !== undefined;
  const text = value => typeof value === 'string' && value.trim().length > 0;
  const raw = value => value.toLocaleString('zh-CN', {maximumSignificantDigits: 15});
  const rows = items.map(item => {
    assert.ok(item && text(item.label) && text(item.unit), 'Name each observation and its unit');
    assert.ok(item.tone===undefined||['primary','secondary'].includes(item.tone),'Use a shared comparison color role');
    assert.ok(item.digits === undefined || (Number.isInteger(item.digits) && item.digits >= 0 && item.digits <= 12),
      'Choose a precision from 0 to 12 decimal places');
    if (ratio) {
      assert.ok(item.value === undefined && Number.isFinite(item.part) && Number.isFinite(item.total) &&
        item.total > 0 && item.part >= 0 && item.part <= item.total && text(item.partLabel) && text(item.totalLabel),
        'Each share needs a named part and a positive, named whole');
    } else {
      assert.ok(Number.isFinite(item.value) && item.part === undefined && item.total === undefined &&
        item.unit === items[0].unit, 'Compare two measured values in the same unit');
    }
    const value = ratio ? item.part / item.total * 100 : item.value;
    const shown = item.digits !== undefined ? read(value, item.digits) : ratio ? read(value) : raw(value);
    const signedRead = !ratio&&item.signed ? (value>0?'+'+shown:shown.replace(/^-/, '−')) : shown;
    return {...item, value, shown: signedRead};
  });
  if(treatment==='exhibition'&&ratio&&rows[0].unit===rows[1].unit&&
    rows[0].partLabel===rows[1].partLabel&&rows[0].totalLabel===rows[1].totalLabel) {
    const [before,after]=rows;
    const x=value=>140+5.65*value;
    const shape=rows.map((item,index)=>{
      const y=66+117*index;
      const tip=x(item.value);
      return '<g'+(item.tone==='secondary'?' class="pair-secondary"':'')+'>'+tx(8,y+7,item.label,'exhibit-period')+
        line(x(0),y,x(100),y,'exhibit-scale')+
        opacity(index*280+180,line(x(0),y,tip,y,index?'exhibit-span latest':'exhibit-span')+
        dot(tip,y,7,index?'exhibit-dot latest':'exhibit-dot')+
        tx(Math.min(tip,680),y-18,item.shown+'%','exhibit-exact','middle'))+'</g>';
    }).join('');
    const picture=svg({title:before.label+' '+before.shown+'%，'+after.label+' '+after.shown+'%'},760,252,
      shape+tx(x(0),238,'0%','exhibit-end','middle')+tx(x(100),238,'100%','exhibit-end','middle'));
    const details=rows.map(item=>'<section><h3>'+h(item.label)+'</h3><dl><div><dt>'+h(item.totalLabel)+'</dt><dd>'+
      h(raw(item.total))+'</dd></div><div><dt>'+h(item.partLabel)+'</dt><dd>'+h(raw(item.part))+'</dd></div></dl></section>').join('');
    const delta=after.value-before.value;
    return '<div class="exhibit-pair"><figure>'+picture+'<figcaption class="exhibit-delta">'+
      h(delta===0?'两期持平':(delta>0?'上升 ':'下降 ')+read(Math.abs(delta),1)+' 个百分点')+
      '</figcaption></figure><aside><p>'+h(after.unit)+'</p>'+details+'</aside></div>';
  }
  const lo = ratio ? 0 : Math.min(0, ...rows.map(item => item.value));
  const hi = ratio ? 100 : Math.max(0, ...rows.map(item => item.value));
  const point = value => hi === lo ? 0 : (value - lo) / (hi - lo) * 100;
  const zero = point(0);
  const longest = Math.max(...rows.map(item => item.shown.length));
  const columns = rows.map(item => {
    const at = point(item.value);
    const fact = (label, value) => '<div><dt>'+h(label)+'</dt><dd>'+h(raw(value))+' '+h(item.unit)+'</dd></div>';
    const details = ratio ? '<dl class="pair-basis">'+fact(item.totalLabel, item.total)+fact(item.partLabel, item.part)+'</dl>'
      : item.context ? '<p class="pair-context">'+h(item.context)+'</p>' : '';
    return '<section class="pair-item'+(!ratio&&item.signed&&item.value<0?' pair-loss':'')+(item.tone==='secondary'?' pair-secondary':'')+'"><h3>'+h(item.label)+'</h3>'+
      '<p class="pair-read"><strong>'+h(item.shown)+'</strong><small>'+h(ratio ? '%' : item.unit)+'</small></p>'+
      '<div class="pair-track" aria-hidden="true" style="--origin:'+zero+'%"><i style="left:'+
      Math.min(zero, at)+'%;width:'+Math.abs(at-zero)+'%;transform-origin:'+(at<zero?'right':'left')+'"></i></div>'+
      details+'</section>';
  }).join('');
  return '<div class="evidence-pair" style="--read-chars:'+longest+'">'+columns+'</div>';
}

function periodContributions(f){
  assert.ok(Array.isArray(f.labels)&&f.labels.length===2&&new Set(f.labels).size===2&&
    f.labels.every(s=>typeof s==='string'&&s.trim())&&f.unit,'Specify two named periods and a common change unit');
  assert.ok(Array.isArray(f.data)&&f.data.length>0&&new Set(f.data.map(row=>row[0])).size===f.data.length&&
    f.data.every(row=>row.length===3&&typeof row[0]==='string'&&row[0].trim()&&row.slice(1).every(v=>v===null||Number.isFinite(v))),
    'Use one row per category with two changes; use null for missing observations');
  const values=f.data.flatMap(row=>row.slice(1)).filter(v=>v!==null);
  assert.ok(values.length,'No observed change to compare');
  const lo=Math.min(0,...values),hi=Math.max(0,...values),width=(hi-lo)||1;
  const zero=(0-lo)/width*100;
  const digits=Math.max(...values.map(v=>signed(v).length));
  const stage=f.shownPeriod;
  assert.ok(stage===undefined||stage===0||stage===1,'Choose a valid period');
  const periods=stage===undefined?[0,1]:[stage];
  const peaks=[0,1].map(i=>Math.max(...f.data.map(row=>row[i+1]).filter(v=>v!==null)));
  function cell(row,period){
    const value=row[period+1];
    const name=h(f.labels[period]);
    if(value===null)return '<div class="contribution-cell" aria-label="'+name+'">缺报</div>';
    const end=(value-lo)/width*100;
    const other=1-period,prior=row[other+1],from=prior===null?zero:(prior-lo)/width*100;
    const chain=stage===undefined?'':' data-leader="'+(value===peaks[period]&&value>0)+'"'+
      (prior===null?'':' data-from-value="known"')+(prior!==null&&prior*value<0?' data-crosses-zero':'');
    const previous=';--from-left:'+Math.min(zero,from)+'%;--from-width:'+Math.abs(from-zero)+'%;--from-color:'+
      (prior===peaks[other]&&prior>0?'var(--accent)':'var(--neutral)');
    return '<div class="contribution-cell" data-period="'+period+'"'+chain+' aria-label="'+name+' '+h(signed(value))+' '+h(f.unit)+'"><div class="contribution-track">'+
      '<i aria-hidden="true" style="left:'+Math.min(zero,end)+'%;width:'+Math.abs(end-zero)+'%;transform-origin:'+(value<0?'right':'left')+(stage===undefined?'':previous)+'"></i>'+
      '<b class="'+(value<0?'before-zero':'after-zero')+'" style="left:'+end+'%">'+h(signed(value))+'</b></div></div>';
  }
  const heading=periods.map(i=>{
    const peak=peaks[i],missing=f.data.some(row=>row[i+1]===null),ties=f.data.filter(row=>row[i+1]===peak).length;
    const leader=stage===undefined?'':peak===-Infinity?'当期缺报':peak<=0?(missing?'已报项均无增量':'各项均无增量'):
      (missing?'已报最大增量':'最大增量')+(ties>1?' · '+ties+' 项并列':'');
    return '<div class="contribution-period">'+h(f.labels[i])+' <small>'+h(f.unit)+'</small>'+(leader?' <small class="chain-key"'+(peak>0?' data-positive':'')+'>'+h(leader)+'</small>':'')+'</div>';
  }).join('');
  return '<div class="period-contributions'+(stage===undefined?'':' period-single')+'" data-min="'+lo+'" data-max="'+hi+'" style="--contribution-rows:'+f.data.length+';--bar-zero:'+zero+'%;--read-length:'+(digits+1)+'ch"><div></div>'+heading+
    f.data.map(row=>'<div class="contribution-name">'+h(row[0])+'</div>'+periods.map(i=>cell(row,i)).join('')).join('')+'</div>';
}

function actions(list, metric, review, baselines, layout='auto') {
  assert.ok(Array.isArray(list) && list.length > 0 && list.length <= 3);
  assert.ok(['auto','columns','rows','agenda'].includes(layout),'Choose auto, columns, rows, or agenda for action layout');
  assert.ok([metric,review,baselines].filter(Boolean).length<=1,'Choose one baseline treatment for the action');
  if(review) assert.ok(review.name && review.scope,'A review measure needs its name and scope');
  if(baselines) assert.ok(Array.isArray(baselines) && baselines.length===2 &&
    baselines.every(item=>item && item.label && item.unit && Number.isFinite(item.value)) &&
    baselines[0].label!==baselines[1].label,'Two review baselines need distinct names, numbers and units');
  const evidence=metric ? primaryNumber(metric) : review ?
    '<div class="action-review"><p>'+h(review.label||'复核指标')+'</p><strong>'+
    h(review.name)+'</strong><p>'+h(review.scope)+'</p></div>' : baselines ?
      '<div class="action-baselines">'+baselines.map(primaryNumber).join('')+'</div>' : '';
  const marked=list.filter(item=>item.primary===true);
  assert.ok(marked.length<=1,'Choose one primary action');
  const primaryIndex=list.indexOf(marked[0]);
  const ordered=primaryIndex>0?[list[primaryIndex],...list.slice(0,primaryIndex),...list.slice(primaryIndex+1)]:list;
  const localBaselines=!evidence&&ordered.every(item=>
    item.baseline?.value!=null&&String(item.baseline.value).trim()!==''&&item.baseline.label);
  const twoColumns=localBaselines&&ordered.length===2&&ordered.every(item=>
    String(item.action).length<=72&&String(item.baseline.label).length<=38);
  if(layout==='columns')assert.ok(twoColumns,'Two short actions with one local baseline each fit the paired layout');
  if(layout==='agenda')assert.ok(localBaselines,'The action agenda needs one baseline beside each action');
  if(localBaselines){
    const baseline=item=>'<div class="ledger-basis"><strong>'+h(item.baseline.value)+
      (item.baseline.unit?'<small>'+h(item.baseline.unit)+'</small>':'')+'</strong><span>'+h(item.baseline.label)+'</span></div>';
    const paired=twoColumns&&(layout==='columns'||(layout==='auto'&&marked.length===0));
    return '<ol class="action-list action-ledger'+(paired?' action-columns':'')+(layout==='agenda'?' action-agenda':'')+'">'+ordered.map(item=>
      '<li><div class="ledger-action"><strong>'+h(item.subject)+'</strong><p>'+h(item.action)+'</p></div>'+
      baseline(item)+'</li>'
    ).join('')+'</ol>';
  }
  return '<div class="action-side'+(evidence?' with-evidence':'')+'"><ol class="action-list">'+
    ordered.map((item,i)=>i===0?
      '<li class="primary-action"><span class="action-subject">'+h(item.subject)+'</span><p>'+h(item.action)+'</p><span class="action-check">'+h(item.check)+'</span></li>':
      '<li><p>'+h(item.action)+'</p><span>'+h(item.subject)+' · '+h(item.check)+'</span></li>').join('')+
    '</ol>'+(evidence?'<aside class="action-evidence">'+evidence+'</aside>':'')+'</div>';
}

function referenceTable(table, className='briefing-table') {
  assert.ok(Array.isArray(table.headers) && table.headers.length > 1);
  const focus=table.focusColumn;
  assert.ok(focus===undefined||(Number.isInteger(focus)&&focus>0&&focus<table.headers.length),'Focus a named value column');
  assert.ok(table.totalRow===undefined||table.totalRow.length===table.headers.length,'Reconcile the same columns in the total row');
  const shade=index=>index===focus?' class="read-column"':'';
  const cells=([label,...values])=>'<tr><th scope="row">'+h(label)+'</th>'+
    values.map((cell,index)=>'<td'+shade(index+1)+'>'+h(cell)+'</td>').join('')+'</tr>';
  return '<table class="'+className+'"><thead><tr>'+table.headers.map((t,index)=>'<th scope="col"'+shade(index)+'>'+h(t)+'</th>').join('')+
    '</tr></thead><tbody>'+table.rows.map(cells).join('')+'</tbody>'+
    (table.totalRow?'<tfoot>'+cells(table.totalRow)+'</tfoot>':'')+'</table>';
}

// A common zero is the target. Coordinates represent the signed gaps, not regional contribution.
function targetGap(figure) {
  const rows = figure.data.map(([label,actual,goal])=>[label,actual,goal,Math.round((actual-goal)*100)/100]);
  const span = Math.max(.1,...rows.map(row=>Math.abs(row[3])));
  const mid=545, x=v=>mid+v/span*210;
  const y=i=>45+i*41;
  return svg(figure,875,Math.max(203,y(rows.length-1)+43),
    line(mid,30,mid,y(rows.length-1)+12,'kpi-keyline')+tx(mid,21,'达标线','kpi-tick','middle')+
    rows.map(([label,actual,goal,gap],i)=>{
      const yy=y(i), xx=x(gap), cls=gap>0?'kpi-dot':gap<0?'kpi-secondary-dot':'kpi-quiet-dot';
      const shown=signed(gap);
      return tx(12,yy+5,label,'kpi-tick')+
        tx(274,yy+5,format(actual,figure.unit)+' / '+format(goal,figure.unit),'kpi-tick','end')+
        opacity(220+i*165,line(mid,yy,xx,yy,'kpi-gap-line')+dot(xx,yy,5,cls)+
          tx(xx+(gap<0?-11:11),yy+5,shown,'kpi-base-read',gap<0?'end':'start'));
    }).join('')+tx(mid,y(rows.length-1)+30,'实际 − 目标 · '+(figure.gapUnit||'百分点'),'kpi-tick','middle'));
}

function flowCompare(figure) {
  assert.ok(figure.end && figure.data.length===2 &&
    figure.data.every(([label,stages])=>label && stages.length>=1 && stages.length<=3 && stages.every(Boolean)),
    'Path comparison requires two known paths to a common destination');
  const ys=[69,174], joinX=708, joinY=120;
  const trace=(d,cls,delay)=>'<path d="'+d+'" pathLength="1" class="'+cls+
    ' draw" style="--delay:'+delay+'ms;--duration:360ms"/>';
  const rows=figure.data.map(([label,stages],i)=>{
    const y=ys[i], cls=i===0?'path-existing':'path-trial';
    let start=157;
    const points=stages.map((stage,j)=>{
      const x=252+j*155;
      const at=i*620+j*320;
      const body=trace('M'+start+' '+y+'H'+x,cls,at)+
        opacity(at+245,dot(x,y,5.3,i===0?'kpi-quiet-dot':'kpi-dot')+tx(x,y-15,stage,'kpi-tick','middle'));
      start=x;
      return body;
    }).join('');
    const link=trace('M'+start+' '+y+'H602 Q635 '+y+' 665 '+joinY+'H'+joinX,cls,i*620+stages.length*320);
    return tx(22,y+5,label,'kpi-base-read')+points+link;
  }).join('');
  return svg(figure,890,225,rows+opacity(1200,dot(joinX,joinY,6,'kpi-dot')+
    tx(joinX+22,joinY+6,figure.end,'kpi-base-read')));
}

function shareBalance(figure) {
  const { data, unit } = figure;
  assert.ok(Array.isArray(data) && data.length === 2 && data.every(([label,value]) =>
    typeof label === 'string' && label.trim() && Number.isFinite(value) && value >= 0),
    'Share comparison needs two nonnegative parts of one whole');
  assert.notEqual(data[0][0], data[1][0], 'Share labels must be distinct');
  const total = data[0][1] + data[1][1];
  assert.ok(Number.isFinite(total) && total > 0, 'Share comparison needs a positive whole');
  const share = data[0][1] / total;
  const boundary = 22 + share * 676;
  const values = data.map(([label,value]) => {
    return '<div class="share-balance-read" data-beat style="--delay:.68s">'+
      '<span>'+h(label)+'</span><strong>'+read(100 * value / total,1)+'<small>%</small></strong>'+
      '<p>'+h(read(value,figure.digits))+' '+h(unit)+'</p></div>';
  }).join('');
  return '<div class="share-balance"><div class="share-balance-reads">'+values+'</div>'+
    svg(figure,720,124,
      '<rect x="22" y="21" width="676" height="26" fill="var(--line)"/>'+
      '<rect x="22" y="21" width="'+(boundary-22)+'" height="26" class="share-balance-fill"/>'+
      '<path class="share-balance-actual" d="M'+boundary+' 16V50"/>'+
      '<path class="share-balance-mid" d="M360 52V73"/>'+
      tx(360,108,figure.midpointLabel || '各占 50%','share-balance-caption','middle'))+
    '</div>';
}

function twoPeriodComparisons(input) {
  const {periods, rows}=input||{};
  const named=value=>typeof value==='string'&&value.trim();
  assert.ok(Array.isArray(periods)&&periods.length===2&&periods.every(named)&&periods[0]!==periods[1],
    'An opening comparison needs two distinct periods');
  assert.ok(Array.isArray(rows)&&rows.length===2&&new Set(rows.map(row=>row.label)).size===2,
    'Use two named opening comparisons');
  return rows.map(({label,before,after,unit,change,digits=1,originalDigits=2,context})=>{
    assert.ok(named(label)&&named(unit)&&[before,after].every(Number.isFinite)&&
      ['amount','relative','points'].includes(change)&&[digits,originalDigits].every(v=>Number.isInteger(v)&&v>=0&&v<=6),
    'Each comparison needs two reported values, a unit, and its change measure');
    assert.ok(change!=='relative'||before>0,'A relative change needs a positive base');
    assert.ok(change!=='points'||unit==='%','Percentage-point changes require percentages');
    const delta=change==='relative'?(after-before)/before*100:after-before;
    assert.ok(Number.isFinite(delta),'The comparison must produce a finite change');
    const sign=delta>0?'+':delta<0?'−':'';
    const resultUnit=change==='points'?'个百分点':change==='relative'?'%':unit;
    const threshold=10**(-digits);
    const amount=delta!==0&&Math.abs(delta)<threshold/2?
      (delta>0?'↑':'↓')+' <'+read(threshold,digits):sign+read(Math.abs(delta),digits);
    const end=value=>read(value,originalDigits)+(unit==='%'?'%':' '+unit);
    return {label,periods,before,after,delta,amount,resultUnit,earlier:end(before),later:end(after),context};
  });
}

function comparisonTrace(row, compact=false, index=0) {
  const reach=compact?24:56;
  const difference=row.after-row.before;
  const span=Math.max(Math.abs(row.before),Math.abs(row.after),Math.abs(difference),1e-12);
  const displacement=difference/span*reach;
  const begin=(compact?20:68)+displacement/2,end=begin-displacement;
  const right=compact?300:484;
  const delay=compact?index*240:index*590;
  const first=dot(14,begin,6,'comparison-before');
  const trail='<path class="comparison-trail" pathLength="1" d="M14 '+begin+' L'+right+' '+end+'"/>';
  const finish=dot(right,end,6,'comparison-after');
  const labels=compact?'':tx(14,begin-17,row.earlier,'comparison-end-value')+
    tx(right,end-17,row.later,'comparison-end-value comparison-later','end');
  return svg({title:row.label+'，'+row.periods[0]+' '+row.earlier+'，'+row.periods[1]+' '+row.later},
    compact?314:498,compact?40:132,
    '<g class="comparison-trace" data-change="'+(difference<0?'lower':difference>0?'higher':'same')+'" style="--comparison-delay:'+delay+'ms">'+
    first+trail+finish+labels+
    (compact?'':tx(14,120,row.periods[0],'comparison-period')+tx(right,120,row.periods[1],'comparison-period','end'))+'</g>');
}

function openingFacts(input) {
  const figures=twoPeriodComparisons(input).map((row,index)=>'<div class="opening-fact change-reading" style="--comparison-delay:'+
    index*240+'ms"><dt>'+h(row.label)+
    '</dt><dd class="change-delta"><strong>'+h(row.amount)+'</strong><span>'+h(row.resultUnit)+'</span></dd>'+
    '<dd class="opening-trace" aria-hidden="true">'+comparisonTrace(row,true,index)+'</dd>'+
    '<dd class="opening-periods"><span>'+h(row.periods[0])+' '+h(row.earlier)+'</span><span>'+h(row.periods[1])+' '+h(row.later)+'</span></dd></div>');
  return '<dl class="opening-facts">'+figures.join('')+'</dl>';
}

function parallelChanges(input) {
  const panels=twoPeriodComparisons(input).map((row,index)=>'<section class="parallel-change change-reading" style="--comparison-delay:'+
    index*590+'ms"><header><h3>'+h(row.label)+'</h3><p class="change-delta"><strong>'+h(row.amount)+'</strong><span>'+
    h(row.resultUnit)+'</span></p></header>'+comparisonTrace(row,false,index)+
    (row.context?'<p class="comparison-context">'+h(row.context)+'</p>':'')+'</section>');
  return '<div class="parallel-changes">'+panels.join('')+'</div>';
}

function profitAttribution(input) {
  const {before,after,drivers,unit,measureLabel='营业利润',caption='集团'+measureLabel+'归因',note}=input||{};
  assert.ok(typeof measureLabel==='string'&&measureLabel.trim(),'Name the measure used by the bridge');
  assert.ok(typeof unit==='string'&&unit.trim()&&Array.isArray(drivers)&&drivers.length>=1&&drivers.length<=7,
    'Give the profit bridge a unit and one to seven additive drivers');
  const observations=[before,...drivers,after];
  assert.ok(observations.every(item=>Array.isArray(item)&&item.length===2&&typeof item[0]==='string'&&
    item[0].trim()&&Number.isFinite(item[1]))&&new Set(observations.map(([label])=>label)).size===observations.length,
    'Profit bridge needs distinct labels and finite values');
  const start=before[1], finish=after[1];
  const net=finish-start;
  const tolerance=16*Number.EPSILON*Math.max(1,Math.abs(start),Math.abs(finish),...drivers.map(([,v])=>Math.abs(v)));
  let running=start;
  const steps=drivers.map(([label,value])=>{
    const row=[label,running,running+value];
    running=row[2];
    return row;
  });
  assert.ok(Number.isFinite(net)&&Number.isFinite(running)&&Math.abs(running-finish)<=tolerance,
    'Profit bridge drivers must reconcile to the two period totals');
  steps.at(-1)[2]=finish;
  const value=net===0?'0':(net>0?'+':'−')+read(Math.abs(net));
  const readout='<div class="profit-bridge-net" data-change="'+(net<0?'loss':net>0?'gain':'steady')+'"><span>'+h(measureLabel)+'同比变动</span><strong>'+h(value)+
    '</strong><small>'+h(unit)+'</small></div>';
  return {readout,figure:{kind:'waterfall',title:caption,unit,note,data:[[before[0],0,start],...steps,[after[0],0,finish]],
    wideWaterfall:true,sequence:true,attribution:true}};
}

module.exports = { read, overview, metricFigure, primaryNumber, evidencePair, periodContributions, actions, referenceTable, targetGap, flowCompare, shareBalance, profitAttribution, projectedPair, indexedCompare, openingFacts, parallelChanges };

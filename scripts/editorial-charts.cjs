
'use strict';

const assert = require('node:assert/strict');
const evidence = require('./build_evidence_shapes.cjs');
const {closedComposition}=require('./evidence-relationships.cjs');
const h = value => String(value).replace(/[&<>"']/g, c => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;',
})[c]);
const number = new Intl.NumberFormat('zh-CN',{maximumFractionDigits:2});
const n = value => number.format(value);
const point = v => Math.round(v * 1000) / 1000;
const max = values => Math.max(1, ...values);
const tx = (x,y,label,cls='',anchor='start') =>
  '<text x="'+point(x)+'" y="'+point(y)+'" class="'+cls+'" text-anchor="'+anchor+'">'+h(label)+'</text>';
const dot = (x,y,r,cls='core') => '<circle cx="'+point(x)+'" cy="'+point(y)+'" r="'+point(r)+'" class="'+cls+'"/>';
const line = (x,y,u,v,cls='baseline') => '<path d="M'+point(x)+' '+point(y)+'L'+point(u)+' '+point(v)+'" class="'+cls+'"/>';
const area = (x,y,w,z,cls,extra='') => '<rect x="'+point(x)+'" y="'+point(y)+'" width="'+point(w)+'" height="'+point(z)+'" class="'+cls+'" '+extra+'/>';
const title = text => '<title>'+h(text)+'</title>';
const group = (i,marks,label) => {
  const step = Math.min(i,14);
  return '<g data-beat="'+step+'" style="--delay:'+step*.072+'s">'+(label?title(label):'')+marks+'</g>';
};
const svg = (f,w,z,body) => '<svg class="plate" viewBox="0 0 '+w+' '+z+'" role="img" aria-label="'+h(f.title)+'">'+body+'</svg>';
const values = rows => rows.map(r => r[1]);
const fill = i => 'var(--cat-'+i%8+')';
const tint = i => 'style="fill:'+fill(i)+'"';
const polar = (cx,cy,r,deg) => [cx+r*Math.cos(deg*Math.PI/180),cy+r*Math.sin(deg*Math.PI/180)];
const seriesPath = coords => coords.map(([x,y],i)=>(i?'L':'M')+point(x)+' '+point(y)).join('');
const stable = (ascending, rows) => [...rows].sort((a,b)=>ascending ? a[1]-b[1] : b[1]-a[1]);
const {shareHinge,rankConcentration}=require('./expressive-evidence.cjs')({h,n,svg,tx,dot,line,area});
const evidenceStages=require('./evidence-stage.cjs').stages({h,n,tx,line,dot,area});

function bars(f, detail) {
  const rows = f.ordered ? f.data : stable(false,f.data);
  let netLabel='';
  if(f.netChange!==undefined){
    const {label,before,after}=f.netChange||{};
    assert.ok(f.signed===true&&!detail&&typeof label==='string'&&label.trim()&&
      rows.length>0&&new Set(rows.map(([name])=>name)).size===rows.length&&
      rows.every(([name,value])=>name!==label&&Number.isFinite(value))&&
      Number.isFinite(before)&&Number.isFinite(after),'Provide distinct additive changes and both reported totals');
    const total=after-before;
    const componentSum=rows.reduce((sum,[,value])=>sum+value,0);
    const magnitude=rows.reduce((sum,[,value])=>sum+Math.abs(value),0);
    const tolerance=8*Number.EPSILON*Math.max(1,Math.abs(before),Math.abs(after),magnitude);
    assert.ok(Number.isFinite(total)&&Number.isFinite(magnitude)&&Math.abs(componentSum-total)<=tolerance,
      'The additive components must reconcile to the change in the two reported totals');
    assert.ok((f.scaleMin===undefined||f.scaleMin<=total)&&(f.scaleMax===undefined||f.scaleMax>=total),
      'Include the reconciled change in the shared bar scale');
    netLabel=label;
  }
  const plotRows=netLabel?[...rows,[netLabel,f.netChange.after-f.netChange.before]]:rows;
  const amounts=values(plotRows);
  const lo = f.scaleMin??Math.min(0,...amounts), hi = f.scaleMax??Math.max(0,...amounts);
  const width = hi-lo || 1, zero = -lo*100/width;
  const direct=(f.treatment==='direct'||f.signed)&&lo<=0&&hi>=0&&amounts.every(v=>Number.isFinite(v)&&v>=lo&&v<=hi);
  const reads=amounts.map(v=>detail?detail.readChange(v):(f.signed&&v>0?'+':'')+n(v));
  const gutter=Math.max(5,...reads.map(label=>label.length+2));
  const options=direct?' direct-bars'+(lo<0?' diverging-bars':'')+(rows.length>7?' dense-bars':''):'';
  const labelRoom=Number.isFinite(f.labelWidth)?';--label-width:'+Math.min(12,Math.max(5,f.labelWidth))+'em':'';
  const componentValues=values(rows);
  const key=lo<0?componentValues.reduce((a,b)=>Math.abs(b)>Math.abs(a)?b:a,0):Math.max(...componentValues);
  return '<div class="ed-bars'+options+'"'+(direct?' style="--value-gutter:'+gutter+'ch'+labelRoom+'"':'')+'>'+plotRows.map(([label,v],i)=>{
    const hot=f.highlight?f.highlight.includes(label):v===key;
    const start = (Math.min(v,0)-lo)*100/width;
    const length=Math.abs(v)*100/width;
    const end=v<0?start:start+length;
    const styleEnd=' style="--endpoint:'+end+'%"';
    const read='<b'+(direct?(v<0?' class="read-negative"':'')+styleEnd:'')+'>'+h(reads[i])+'</b>';
    return '<div class="ed-bar'+(label===netLabel&&netLabel?' reconciled-net':hot?' key':'')+(f.signed?(v<0?' negative':' positive'):'')+'" data-beat style="--delay:'+point(Math.min(i,15)*(f.proofStep??.065))+'s"><span>'+h(label)+(detail?detail.rawPair(label):'')+'</span>'+
      '<div class="track" style="--zero:'+zero+'%"><i class="bar" style="--start:'+start+'%;--value:'+length+
      '%;--from:'+(v<0?'right':'left')+'">'+(detail?.differencePart?detail.differencePart(label,v):'')+'</i>'+(direct?read:'')+'</div>'+(direct?'':read)+'</div>';
  }).join('')+'</div>';
}
function growthCompare(f) {
  assert.ok(Array.isArray(f.periods)&&f.periods.length===2&&f.periods.every(s=>typeof s==='string'&&s.trim())&&f.periods[0]!==f.periods[1],
    'Supply two distinct comparable periods');
  const points=f.measure==='points';
  assert.ok(points||f.measure==='relative','Choose one change measure: relative or points');
  assert.ok(Array.isArray(f.data)&&f.data.length>=2,'Supply at least two indicators');
  const digits=f.digits??1;
  assert.ok(Number.isInteger(digits)&&digits>=0&&digits<=4,'Use zero to four change decimals');
  const formatter=new Intl.NumberFormat('zh-CN',{maximumFractionDigits:digits});
  const rawFormatter=new Intl.NumberFormat('zh-CN',{maximumSignificantDigits:15});
  const plotPercentage=new Intl.NumberFormat('zh-CN',{maximumFractionDigits:Math.max(2,digits+1)});
  const unit=points?' 个百分点':'%';
  const units=new Set(f.data.map(row=>row[1]));
  const sharedUnit=f.visualIdentity==='jee'&&units.size===1&&!points?units.values().next().value:'';
  const data=[], originals=new Map(), reported=new Map(), unavailable=[];
  for(const [label,rawUnit,before,after] of f.data){
    assert.ok(typeof label==='string'&&label.trim()&&!originals.has(label),'Supply unique indicator names');
    assert.ok(typeof rawUnit==='string'&&rawUnit.trim()&&(!points||rawUnit==='%'),'Percentage-point inputs use % as their raw unit');
    assert.ok([before,after].every(v=>v===null||Number.isFinite(v)),'Use a finite reported value or null for missing');
    const raw=v=>v===null?'未报':rawFormatter.format(v)+(sharedUnit?'':rawUnit==='%'?'%':' '+rawUnit);
    reported.set(label,points?[before,after].map(v=>v===null?'未报':plotPercentage.format(v)+'%'):[raw(before),raw(after)]);
    originals.set(label,'<small class="growth-originals"><span>'+h(raw(before))+'</span> → <span>'+h(raw(after))+'</span></small>');
    let reason='';
    if(before===null||after===null)reason='缺少观测值';
    else if(!points&&before<=0)reason=before===0?'基期为零':'基期为负';
    if(reason){
      unavailable.push('<div class="growth-unavailable"><span>'+h(label)+originals.get(label)+'</span><strong>'+reason+'</strong></div>');
      continue;
    }
    const change=points?after-before:(after-before)/before*100;
    assert.ok(Number.isFinite(change),'Change exceeds the supported numeric range');
    data.push([label,change]);
  }
  const readChange=v=>{
    const abs=Math.abs(v), threshold=10**-digits;
    if(v!==0&&abs<threshold/2)return (v>0?'↑':'↓')+' <'+formatter.format(threshold)+unit;
    return (v<0?'−':v>0?'+':'')+formatter.format(abs)+unit;
  };
  let gap='';
  let differencePart;
  if(f.showRateGap && !points && f.data.length===2 && data.length===2){
    const [a,b]=data.map(row=>Number(row[1].toFixed(digits)));
    const difference=Math.abs(a-b);
    if(a*b>0 && difference>=10**(-digits)/2){
      const [larger,smaller]=Math.abs(a)>Math.abs(b)?data:[data[1],data[0]];
      const label=larger[0]+(a<0?'降幅':'增幅')+'比'+smaller[0]+'大';
      differencePart=(name,value)=>name===larger[0]?'<i aria-hidden="true" class="rate-excess" style="'+
        (value<0?'left':'right')+':0;width:'+point(100*(1-Math.abs(smaller[1]/value)))+'%"></i>':'';
      gap='<div class="rate-gap"><span>'+h(label)+'</span><div><strong>'+h(formatter.format(difference))+
        '</strong> <span>个百分点</span></div><small>按图示同比计算</small></div>';
    }
  }
  const caption=sharedUnit?'原值 · '+sharedUnit:'';
  const display=data.map(([label,value])=>[label,value,readChange(value),...reported.get(label)]);
  const spread=f.visualIdentity==='jee'&&!gap&&unavailable.length===0&&display.every(
    ([label,,change,before,after])=>[...label].length<=9&&change.length<=15&&before.length+after.length<=20);
  if(spread){
    let treatment=f.presentation;
    if(treatment===undefined&&f.wideGrowthComparison){
      const moves=data.map(([,v])=>v);
      const divergent=Math.min(...moves)<0&&Math.max(...moves)>0;
      if(points&&data.length===2&&divergent)treatment='slopes';
      if(!points&&units.size===1&&data.length>=3&&data.length<=5&&!divergent)treatment='columns';
    }
    if(treatment==='columns'&&data.length<=5)return growthColumns(f,display,caption,!points);
    if(treatment==='slopes'&&points&&data.length===2)return growthSlopes(f,display);
  }
  const geometry=data.length?bars({data,ordered:true,signed:true,proofStep:0,highlight:f.highlight},
    {readChange,rawPair:label=>originals.get(label),differencePart}):'';
  return '<div class="growth-compare"><p class="growth-periods">'+h(f.periods[0])+' → '+h(f.periods[1])+'<span>'+
    (points?'比率变化 · 个百分点':'相对基期变化 · %')+'</span>'+
    (sharedUnit?'<span>原值 · '+h(sharedUnit)+'</span>':'')+'</p>'+geometry+gap+unavailable.join('')+'</div>';
}

function growthColumns(f,rows,unit,relative) {
  const lo=Math.min(0,...rows.map(row=>row[1])),hi=Math.max(0,...rows.map(row=>row[1]));
  const spread=hi-lo||1, y=value=>240-(value-lo)*160/spread, base=y(0);
  const fitLabel=(text,x,y,cls)=>tx(x,y,text,cls,'middle');
  const highlights=f.highlight||[rows.reduce((a,b)=>Math.abs(b[1])>Math.abs(a[1])?b:a)[0]];
  const tone=(name,v)=>v<0?'down':highlights.includes(name)?'focus':'prior';
  const columns=rows.map(([label,value,change,before,after],i)=>{
    const x=(i+.5)*1080/rows.length,yv=y(value),style=tone(label,value);
    const depth=Math.abs(base-yv),left=x-42,right=x+42;
    const mark=area(left,Math.min(yv,base),right-left,depth,'jee-fill '+style);
    return '<g class="jee-growth-measure '+style+'" style="--read-at:'+(130+85*i)+'ms"><g class="jee-growth-shape">'+mark+'</g>'+
      fitLabel(change,x,value<0?yv+32:yv-19,'jee-read growth-delta '+style)+'</g>'+
      fitLabel(label,x,307,'jee-name growth-label '+style)+fitLabel(before+' → '+after,x,341,'jee-axis growth-raw');
  }).join('');
  return '<div class="jee-figure growth-columns" data-jee-form="growth-columns">'+
    svg({title:f.title+'：'+rows.map(([name,,delta,before,after])=>name+'，'+before+' → '+after+'，'+delta).join('；')+' '+unit},1080,356,
      tx(0,24,f.periods.join(' → ')+' · '+(relative?'相对基期变化':'差值（百分点）')+(unit?'　 /　 '+unit:''),'jee-axis')+
      line(0,base,1080,base,'jee-reference')+tx(8,base-9,'0','jee-axis')+columns)+'</div>';
}

function growthSlopes(f,rows) {
  const maxChange=Math.max(1,...rows.map(row=>Math.abs(row[1])));
  const base=140, y=value=>base-value*61/maxChange;
  const slopes=rows.map(([label,value,change,before,after],i)=>{
    const x=55+530*i,to=y(value);
    const style=value<0?'down':'focus';
    const position=to<base?to-16:to+32;
    return tx(x,40,label,'jee-name growth-label')+line(x,base,x+373,base,'jee-slope-ref')+
      dot(x,base,5,'jee-terminal prior')+tx(x,base-19,before,'jee-read','middle')+
      '<path class="jee-slope-line '+style+'" pathLength="1" d="'+seriesPath([[x,base],[x+373,to]])+'"/>'+
      '<g class="jee-slope-end">'+dot(x+373,to,6,'jee-terminal '+style)+
      tx(x+373,position,after,'jee-read','middle')+tx(x+373,256,change,'jee-read growth-delta '+style,'end')+'</g>'+
      tx(x,221,f.periods[0],'jee-axis','middle')+tx(x+373,221,f.periods[1],'jee-axis','middle');
  }).join('');
  return '<div class="jee-figure growth-slopes" data-jee-form="growth-slopes">'+
    svg({title:f.title+'：'+rows.map(([name,,delta,before,after])=>name+'，'+before+' → '+after+'，'+delta).join('；')},1080,282,slopes)+'</div>';
}
function countedBars(f) {
  const rows=stable(false,f.data),hi=f.scaleMax||max(values(rows)),w=810,base=185,right=721;
  if(hi>160||rows.some(r=>!Number.isSafeInteger(r[1])||r[1]<0||r[1]>hi))return bars(f);
  const dx=(right-base)/hi,dy=44,z=52+dy*rows.length;
  return svg(f,w,z,rows.map(([label,v],i)=>{
    const y=23+dy*i;
    const xRead=f.endValues?base+v*dx+9:right+18;
    return group(i,tx(base-16,y+15,label,'','end')+Array.from({length:hi},(_,j)=>{
      const accent=v===rows[0][1]?'core':'ink';
      return area(base+j*dx,y,Math.max(1,dx*.67),15,j<v?accent:'muted','rx=".8"');
    }).join('')+(f.endValues?area(xRead-2,y-1,33,20,'paper-mark'):'')+tx(xRead,y+14,n(v),'read'),label+' · '+n(v));
  }).join('')+(f.endValues?[0,25,50,75,100].map(i=>tx(base+i*dx,z-12,i,'tick','middle')).join(''):
    tx(base,z-12,'0','tick')+tx(right,z-12,n(hi),'tick','end')));
}
function columns(f) {
  const rows = f.data.map((r,i)=>Array.isArray(r) ? r : [f.labels?.[i] ?? i+1,r]);
  const w=660,z=236,left=27,right=633,base=203;
  const highest=Math.max(...values(rows)), hi=f.scaleMax??Math.max(1,highest), spawn=(right-left)/rows.length;
  const width=Math.min(f.treatment?76:58,spawn*.53);
  assert.ok(Number.isFinite(hi)&&hi>0&&hi>=highest,'Columns must fit their common scale');
  const x=i=>left+(i+.5)*spawn, y=v=>base-154*v/hi;
  const valueRead=Number.isInteger(f.digits)?new Intl.NumberFormat('zh-CN',{
    minimumFractionDigits:f.digits,maximumFractionDigits:f.digits
  }).format:n;
  let gapNote='';
  if(f.showGap){
    assert.ok(rows.length===2&&rows.every(([,value])=>Number.isFinite(value)&&value>=0),'Show a gap between two nonnegative columns');
    const [[,a],[,b]]=rows, high=y(Math.max(a,b)),low=y(Math.min(a,b)),middle=(left+right)/2;
    gapNote='<g class="proof-enter" style="--proof-delay:900ms">'+
      line(x(0)+width/2+9,y(a),middle,y(a),'keyline')+
      line(middle,y(b),x(1)-width/2-9,y(b),'keyline')+
      line(middle,high,middle,low,'keyline')+
      tx(middle+11,(high+low)/2+4,valueRead(Math.abs(a-b))+' '+(f.gapUnit||''),'read')+
      '</g>';
  }
  const maxima=rows.length>16?[values(rows).indexOf(highest)]:rows.map((_,i)=>i);
  return svg(f,w,z,line(left,base,right,base)+(f.ramp?[0,.5,1].map(p=>tx(left-5,base-154*p+4,n(p*hi),'small','end')).join(''):'')+rows.map(([label,v],i)=>{
    const at=x(i), top=y(v);
    const tint=f.ramp?'fill="color-mix(in srgb,var(--accent) '+point(25+62*v/hi)+'%,var(--paper))"':'';
    const isFocus=f.focus ? label===f.focus : v===highest;
    const cls=isFocus?'core':f.ramp?'':f.treatment==='outline'?'column-reference':'muted';
    return group(i, area(at-width/2,top,width,base-top,cls+' rise',tint+(f.treatment==='round'?' rx="5"':''))+
      (maxima.includes(i)?tx(at,top-9,valueRead(v)+(f.valueSuffix||''),'read','middle'):'')+
      (rows.length<14||i%Math.ceil(rows.length/8)===0||i===rows.length-1||label===f.focus?tx(at,base+19,label,'tick','middle'):''),label+' · '+n(v));
  }).join('')+gapNote);
}
function capColumns(f) {
  const rows=stable(false,f.data),w=690,z=260,step=590/rows.length,base=220,hi=max(values(rows));
  return svg(f,w,z,line(55,base,645,base)+rows.map(([label,v],i)=>{
    const high=159*v/hi,top=base-high,xx=55+(i+.5)*step,width=Math.min(59,step*.58);
    const mark=area(xx-width/2,top,width,high,i===0?'core rise':'muted rise','rx="5"');
    return group(i,mark+tx(xx,top-9,'$'+n(v)+'k','read','middle')+tx(xx,246,label,'tick','middle'),label+' · '+n(v)+' 千美元');
  }).join(''));
}
function percentField(f) {
  const rows=f.data,total=rows.reduce((s,[,v])=>s+v,0);
  if(total!==100 || rows.some(([,v])=>!Number.isSafeInteger(v)||v<0)) return units(f);
  let cursor=0;
  const marks=rows.map(([k,v],i)=>{
    const part=Array.from({length:v},(_,j)=>{
      const index=cursor+j, x=55+index%20*16,y=58+Math.floor(index/20)*17;
      return '<circle cx="'+x+'" cy="'+y+'" r="5.4" '+tint(i)+'/>';
    }).join('');
    cursor+=v;
    return group(i,part+area(430,40+i*26,15,11,'',tint(i))+tx(455,50+i*26,k,'tick')+
      tx(623,50+i*26,n(v)+'%','read','end'),k+' · '+n(v)+'%');
  }).join('');
  return svg(f,685,199,marks+tx(55,163,'100%','read')+tx(113,163,f.basis||'各来自同一批注册','tick'));
}
function gauge(f) {
  const [actual,target]=f.data;
  assert.ok(actual>=0&&target>0);
  const cx=345,cy=174,r=123,low=-224,span=268,angle=value=>low+span*value;
  const share=actual/target;
  const cells=Array.from({length:20},(_,i)=>{
    const a=i/20,b=(i+1)/20;
    const [x,y]=polar(cx,cy,r,angle(a+.003));
    const [u,v]=polar(cx,cy,r,angle(b-.003));
    const track='<path d="M'+x+' '+y+'A'+r+' '+r+' 0 0 1 '+u+' '+v+'" class="gauge-track"/>';
    if(share<=a)return track;
    const end=polar(cx,cy,r,angle(Math.min(b-.003,Math.max(a+.003,share))));
    return track+group(i,'<path d="M'+x+' '+y+'A'+r+' '+r+' 0 0 1 '+end.join(' ')+'" class="gauge-fill"/>');
  }).join('');
  const ticks=[0,.25,.5,.75,1].map(v=>{
    const [x,y]=polar(cx,cy,r+22,angle(v));
    return tx(x,y+4,n(100*v),'tick','middle');
  }).join('');
  return svg(f,690,300,cells+ticks+group(13,tx(cx,168,n(100*share)+'%','gauge-value','middle'))+
    tx(cx,199,n(actual)+' / '+n(target)+(f.unit?' '+f.unit:''),'tick','middle')+
    tx(cx,224,(share<=1?'还差 ':'超目标 ')+n(Math.abs(actual-target))+(f.unit?' '+f.unit:''),'read','middle'));
}
function findChangeIntervals(data, mode) {
  const {comparePeriods}=require('../assets/period-comparison.js');
  const places=value=>{
    const [coefficient,exponent='0']=String(value).split('e');
    return Math.max(0,(coefficient.split('.')[1]?.length||0)-Number(exponent));
  };
  const changes=[];
  const deltas=Array(data.length).fill(null);
  let comparable=0;
  for(let i=1;i<data.length;i++){
    const {delta}=comparePeriods(data[i-1],data[i]);
    if(delta===null)continue;
    comparable++;
    // Keep the precision of the two reported observations when ranking decimal ties.
    const precision=Math.max(places(data[i-1]),places(data[i]));
    const value=precision<=100?Number(delta.toFixed(precision)):delta;
    deltas[i]=value;
    const magnitude=mode==='fall'?-value:mode==='rise'?value:Math.abs(value);
    if(magnitude>0)changes.push({i,value,magnitude});
  }
  const largest=changes.reduce((best,period)=>Math.max(best,period.magnitude),0);
  return {intervals:changes.filter(period=>period.magnitude===largest),comparable,deltas};
}

function trend(f) {
  const groups = f.series || [[f.title, f.data]];
  const series = groups.map(([label, sequence])=>[label,sequence.map(v=>Array.isArray(v)?v[1]:v)]);
  const len = series[0][1].length, full=series.flatMap(r=>r[1]).filter(v=>v!=null);
  assert.ok(f.readDigits===undefined||(Number.isInteger(f.readDigits)&&f.readDigits>=0&&f.readDigits<=6),
    'Use zero to six decimal places for direct readings');
  assert.ok(!f.allReadings||len<=8,'Use direct readings for up to eight observations');
  const directRead=f.readDigits===undefined?n:v=>v.toLocaleString('zh-CN',{minimumFractionDigits:f.readDigits,maximumFractionDigits:f.readDigits});
  const endGap=f.endGap===true;
  if(endGap)assert.ok(f.kind==='line' && series.length===2 && series[0][0]!==series[1][0] &&
    typeof f.unit==='string' && f.unit.trim() && Array.isArray(f.labels) && f.labels.length===len &&
    series.every(([label,observations])=>label && observations.length===len &&
      observations.every(v=>v===null||Number.isFinite(v))) && !f.baselineStems && !f.linkedPeriods,
    'End gap needs two distinct, equally sampled lines, period labels and one common unit');
  const finalReader=endGap?new Intl.NumberFormat('zh-CN',f.digits===undefined?{maximumFractionDigits:2}:
    {minimumFractionDigits:f.digits,maximumFractionDigits:f.digits}):null;
  const focus=f.changeFocus;
  assert.ok(f.compareChangeWith===undefined||(f.compareChangeWith==='next'&&focus!==undefined),
    'Comparing the following change requires a focus interval and compareChangeWith: next');
  const data=series[0][1];
  let focusDates,focusResult,focusHeading,changeUnit,readChange;
  if(focus!==undefined){
    assert.ok(f.kind==='line'&&series.length===1&&['fall','rise','absolute'].includes(focus),
      'changeFocus needs one line and a fall, rise, or absolute comparison');
    assert.ok(data.every(v=>v===null||Number.isFinite(v)),'Supply finite observations or explicit null');
    focusDates=f.labels||f.data?.map((row,i)=>Array.isArray(row)?row[0]:String(i+1))||data.map((_,i)=>String(i+1));
    assert.ok(focusDates.length===len,'Supply a period label for each observation');
    focusHeading={fall:'最大降幅',rise:'最大增幅',absolute:'最大变化'}[focus];
    changeUnit=f.changeUnit??({'%':'个百分点','‰':'千分点'}[f.unit]||f.unit||'');
    const decimal=new Intl.NumberFormat('zh-CN',f.readDigits===undefined?{maximumSignificantDigits:15}:
      {minimumFractionDigits:f.readDigits,maximumFractionDigits:f.readDigits});
    readChange=value=>(value>0?'+':'')+decimal.format(value)+(changeUnit?' '+changeUnit:'');
    focusResult=findChangeIntervals(data,focus);
    if(len<2||!full.length){
      const observed=data.findIndex(Number.isFinite);
      const sole=observed<0?'':focusDates[observed]+' · '+decimal.format(data[observed])+(f.unit||'')+'。';
      return '<p class="figure-note change-summary">'+h(sole+'缺少可比较的相邻观测。')+'</p>';
    }
  }
  assert.ok(len>1 && full.length);
  const [lo,hi]=f.domain||[f.kind==='area'?0:Math.min(0,...full),max(full)];
  const plotHeight=f.spanHeight??156,base=plotHeight+48+(focusResult?.intervals.length===1?24:0),w=760,z=base+37;
  const left=endGap?62:39,right=endGap?478:f.directNames?603:f.endLabels?656:719;
  const x=i=>left+i*(right-left)/(len-1), y=v=>base-(v-lo)*plotHeight/(hi-lo||1);
  const endpoints=series.map(([,data])=>data.at(-1)===null?null:y(data.at(-1)));
  const finalValues=series.map(([,data])=>data.at(-1));
  const withGap=endGap&&finalValues.every(Number.isFinite);
  const higher=withGap&&finalValues[1]>finalValues[0]?1:0;
  let gapCaption='';
  if(endGap){
    if(withGap){
      const top=Math.min(...endpoints),bottom=Math.max(...endpoints),mid=Math.max(69,Math.min(base-40,(top+bottom)/2)), bracket=right+112;
      const difference=Math.abs(finalValues[0]-finalValues[1]),name=difference?series[higher][0]+'高出':'两项持平';
      const bracketPath='M'+point(right+6)+' '+point(top)+'H'+bracket+'V'+point(bottom)+'H'+point(right+6);
      gapCaption='<g class="end-gap-proof" data-last-gap="'+point(difference)+'"><path class="end-gap-brace" d="'+bracketPath+'"/>'+
        tx(bracket+15,mid-13,name,'end-gap-name')+tx(bracket+15,mid+20,finalReader.format(difference),'end-gap-number')+
        tx(bracket+15,mid+45,f.unit,'end-gap-unit')+'</g>';
    } else gapCaption=tx(right+24,base/2,'末期缺报','end-gap-name');
  }
  const separation=f.directNames?38:22;
  if(f.endLabels&&endpoints.length===2&&endpoints.every(Number.isFinite)&&Math.abs(endpoints[0]-endpoints[1])<separation){
    const middle=(endpoints[0]+endpoints[1])/2, firstOnTop=endpoints[0]<=endpoints[1];
    endpoints[0]=middle+(firstOnTop?-1:1)*separation/2;
    endpoints[1]=middle+(firstOnTop?1:-1)*separation/2;
  }
  const labels=focusDates || f.labels || f.ticks;
  const focusEnd=focusResult?.intervals.length===1?focusResult.intervals[0].i:null;
  const followingEnd=focusEnd===null?null:focusEnd+1;
  const compareNext=f.compareChangeWith==='next'&&Number.isFinite(focusResult?.deltas[followingEnd]);
  const inspect=f.inspectPeriods===true;
  if(inspect)assert.ok(labels?.length===len&&len<=95&&series.every(([,data])=>
    data.length===len&&data.every(value=>value===null||Number.isFinite(value))),
    'A period inspector needs the same label and period count in every series');
  const markPeriod=(index,i)=>inspect||f.linkedPeriods?' data-period-index="'+i+'" data-period-series="'+index+'"':'';
  const periodTicks=f.linkedPeriods?[0,Math.round((len-1)/3),Math.round((len-1)*2/3),len-1]:
    [0,Math.floor(len/4),Math.floor(len/2),Math.floor(len*.75),len-1];
  const divisions=labels?.length===len ? [...new Set(periodTicks)]:
    (labels||['1',''+(Math.floor(len/2)+1),''+len]).map((_,i,ar)=>Math.round(i*(len-1)/Math.max(1,ar.length-1)));
  const dateTicks=f.dateTicks||divisions.map((d,i)=>[d,labels?.length===len?labels[d]:labels?.[i]??d+1]);
  const ticks=dateTicks.map(([d,label],i)=>tx(x(d),base+24,label,'tick',i===0?'start':i===dateTicks.length-1?'end':'middle')).join('');
  const revealId='trend-window-'+Buffer.from(String(f.id||'figure')).toString('hex');
  const content=series.map(([label,data],index)=>{
    const chunks=[];
    for(let i=0;i<data.length;i++){
      if(data[i]==null) { if(chunks.at(-1)?.length) chunks.push([]); continue; }
      if(!chunks.length) chunks.push([]);
      const offset=f.baselineStems?(index?5:-5):0;
      chunks.at(-1).push([x(i)+offset,y(data[i]),i]);
    }
    const clean=chunks.filter(part=>part.length);
    const cls=index?'series-line series-alt':'series-line';
    const top = max(data.filter(v=>v!=null));
    const peak=f.peaks||[data.indexOf(top)];
    const last=data.findLastIndex(v=>v!=null);
    const marker=endGap&&len<=4||f.allReadings?data.flatMap((v,i)=>v===null?[]:[i]):
      f.linkedPeriods?[]:[...new Set(f.noPeak?[last]:[...peak,last])].filter(i=>i>=0&&data[i]!=null);
    const geometry=clean.map(part=>{
      if(f.baselineStems)return part.map(([xx,yy])=>
        line(xx,y(f.reference),xx,yy,cls)).join('');
      const points=seriesPath(part);
      const surface=f.dailyRays?part.map(([px,py,i])=>group(i%15,line(px,base,px,py,'day-tally'))).join(''):
        (f.kind==='area'?'<path d="'+points+'L'+part.at(-1)[0]+' '+base+'L'+part[0][0]+' '+base+'Z" fill="var(--wash)"/>':'');
      return surface+'<path d="'+points+'" class="'+cls+'"/>';
    }).join('');
    const readings=clean.flatMap(part=>part.map(([xx,yy,i])=>{
      const readingValue=f.linkedPeriods?label+' · '+data[i].toFixed(f.linkedDigits??1):directRead(data[i]);
      const detail=(labels?.length===len?labels[i]:(i+1))+' · '+readingValue+(f.unit||'');
      if(marker.includes(i)){
        if(endGap){
          const other=series[1-index][1][i],onTop=other===null||data[i]>other||(data[i]===other&&index===0);
          const isEnd=i===len-1, anchor=isEnd||i===0?'start':'middle';
          const label=(isEnd?series[index][0]+' ':'')+finalReader.format(data[i]);
          const labelY=yy+(onTop||(!isEnd&&yy+25>base-5)?-12:25);
          return '<g class="trend-reading end-gap-reading" style="--arrival:'+point(.12+1.75*i/(len-1))+'s">'+title(detail)+
            dot(xx,yy,4.8,index?'secondary':'core')+tx(xx+(isEnd?9:i===0?5:0),labelY,
              label,isEnd?'end-gap-direct'+(index?' alternate':''):'end-gap-value',anchor)+'</g>';
        }
        const before=f.twinned&&i===peak[0];
        const after=f.twinned&&i===peak[1];
        const anchor=before||i===len-1?'end':after||i===0?'start':'middle';
        const rightLabel=f.endLabels&&i===len-1;
        const nameY=f.visualIdentity==='jee'?
          (endpoints[index]>32?endpoints[index]-19:endpoints[index]+29):
          endpoints[index]-9;
        const reading=rightLabel?
          (f.directNames?tx(xx+15,nameY,label,'end-name'+(index?' trend-alt-reading':'')):'')+
          tx(xx+(f.directNames?15:13),endpoints[index]+(f.directNames?8:5),directRead(data[i]),'read'+(index?' trend-alt-reading':'')):
          tx(xx+(anchor==='start'?7:anchor==='end'?-7:0),yy+(index&&f.alternateLabelsBelow?19:-12),directRead(data[i]),'read',anchor);
        return '<g class="trend-reading"'+markPeriod(index,i)+' style="--arrival:'+point(.12+1.75*i/(len-1))+'s">'+title(detail)+
          dot(xx,yy,4.9,index?'secondary':'core')+
          (rightLabel&&endpoints[index]!==yy?line(xx+6,yy,xx+11,endpoints[index],'keyline'):'')+reading+'</g>';
      }
      const weekend=f.weekends?.includes(i);
      return (len<=95?'<g'+markPeriod(index,i)+' clip-path="url(#'+revealId+')">'+title(detail)+
        dot(xx,yy,weekend?2.9:len<35?2.45:1.5,index?'hollow trend-alt-dot':weekend?'hollow':'core')+'</g>':'');
    })).join('');
    const context=f.linkedPeriods?'<g class="linked-context" aria-hidden="true">'+geometry+'</g>':'';
    let paths=geometry;
    if(focusResult?.intervals.length){
      const highlighted=compareNext?[...focusResult.intervals,{i:followingEnd,value:focusResult.deltas[followingEnd]}]:focusResult.intervals;
      const highlights=highlighted.map(({i,value})=>{
        const segment=seriesPath([[x(i-1),y(data[i-1])],[x(i),y(data[i])]]);
        const next=compareNext&&i===followingEnd;
        return '<g class="change-interval" data-change-end="'+i+'">'+title(labels[i-1]+' → '+labels[i]+' · '+readChange(value))+
          '<path d="'+segment+'" fill="none" stroke="'+(next?'var(--ink)':'var(--accent)')+'" stroke-width="'+(next?'3':'5')+'"'+(next?' stroke-dasharray="5 4"':'')+' stroke-linecap="round"/>'+
          dot(x(i-1),y(data[i-1]),4.5)+dot(x(i),y(data[i]),4.5)+'</g>';
      }).join('');
      paths='<g opacity=".42">'+geometry+'</g>'+highlights;
    }
    return context+'<g clip-path="url(#'+revealId+')">'+paths+'</g>'+readings;
  }).join('');
  const legend=!f.linkedPeriods&&series.length>1&&(!(f.directNames||endGap)||endpoints.includes(null))?'<ul class="legend-list trend-key">'+series.map(([label],i)=>
    '<li><i class="'+(i?'alternate':'')+'"></i>'+h(label)+'</li>').join('')+'</ul>':'';
  const windows=(f.bands||[]).map(([a,b],i)=>area(x(a),32,x(b)-x(a),172,'',
    'fill="var(--wash)"')+tx(x(a)+2,14,(f.bandLabel||'发布段')+' '+(i+1),'small')).join('');
  const weekends=(f.weekends||[]).map(i=>line(x(i),base,x(i),base+6,'baseline')).join('');
  const reveal='<defs><clipPath id="'+revealId+'"><rect class="trend-window" x="32" y="0" width="'+(right-23)+'" height="'+z+'"/></clipPath></defs>';
  const benchmark=f.reference===undefined?'':line(39,y(f.reference),right,y(f.reference),'benchmark')+
    tx(32,y(f.reference)+4,n(f.reference),'tick','end');
  const threshold=Number.isFinite(f.threshold)&&f.threshold>lo&&f.threshold<hi&&f.threshold!==f.reference?
    line(39,y(f.threshold),right,y(f.threshold),'comparison-threshold')+tx(32,y(f.threshold)+4,n(f.threshold),'tick','end'):'';
  const bounds=f.domain&&f.reference!==hi?tx(left-7,y(hi)+4,n(hi),'tick','end'):'';
  const inspectRead=i=>series.map(([label,values])=>label+' '+(values[i]===null?'无观测':n(values[i]))).join('　·　')+
    (f.unit?'　'+f.unit:'');
  const inspector=inspect?'<div class="period-inspector"><label>查看期间 <select data-period-inspector>'+
    labels.map((label,i)=>'<option value="'+i+'" data-reading="'+h(inspectRead(i))+'">'+h(label)+'</option>').join('')+
    '</select></label><output data-period-reading aria-live="polite">'+h(inspectRead(0))+'</output></div>':'';
  const guides=f.linkedPeriods?labels.map((_,i)=>'<path class="linked-guide" data-period-guide="'+i+'" d="M'+
    point(x(i))+' 46V'+base+'" aria-hidden="true"/>').join(''):'';
  let focusNote='',callout='';
  if(focusResult){
    const {intervals,comparable}=focusResult;
    if(intervals.length){
      if(compareNext){
        const left=39,pad=70,midpoint=i=>(x(i-1)+x(i))/2;
        const firstX=Math.max(left+pad,Math.min(midpoint(focusEnd),right-2*pad-100));
        const secondX=Math.min(right-pad,Math.max(midpoint(followingEnd),firstX+2*pad+15));
        callout=[focusEnd,followingEnd].map((i,index)=>{
          const center=index?secondX:firstX,midX=midpoint(i),midY=(y(data[i-1])+y(data[i]))/2;
          return '<g class="trend-reading change-annotation" style="--arrival:'+point(.12+1.75*i/(len-1))+'s">'+
            '<path d="M'+point(center)+' 37L'+point(midX)+' 50V'+point(midY-5)+'" class="keyline" fill="none"/>'+
            tx(center,29,readChange(focusResult.deltas[i]),'read','middle')+'</g>';
        }).join('');
      }else if(intervals.length===1){
        const {i,value}=intervals[0];
        const midX=(x(i-1)+x(i))/2,midY=(y(data[i-1])+y(data[i]))/2;
        const anchor=midX<180?'start':midX>right-160?'end':'middle';
        callout='<g class="trend-reading" style="--arrival:'+point(.12+1.75*i/(len-1))+'s">'+
          line(midX,38,midX,midY-5,'keyline')+tx(midX,30,readChange(value),'read',anchor)+'</g>';
      }
      const periods=intervals.map(({i,value})=>labels[i-1]+' → '+labels[i]+'（'+readChange(value)+'）');
      const following=compareNext?'　<span>随后 '+h(labels[followingEnd-1]+' → '+labels[followingEnd]+
        '（'+readChange(focusResult.deltas[followingEnd])+'）')+'</span>':'';
      focusNote='<p class="figure-note change-summary"><strong>'+focusHeading+(intervals.length>1?'并列':'')+'</strong>　'+
        h(periods.join('、'))+following+'</p>';
    }else{
      const none={fall:'可比的相邻期间均未下降。',rise:'可比的相邻期间均未上升。',absolute:'可比的相邻期间均持平。'};
      focusNote='<p class="figure-note change-summary">'+(comparable?none[focus]:'缺少可比较的相邻观测。')+'</p>';
    }
  }
  return svg(f,w,z,reveal+windows+guides+line(left,base,right,base)+tx(left-7,base+4,n(lo),'tick','end')+bounds+benchmark+threshold+ticks+weekends+content+callout+gapCaption)+focusNote+legend+inspector;
}

function indexedTrend(f) {
  const { series, labels, baselineIndex=0, unit }=f;
  assert.ok(f.initialView===undefined||['index','absolute'].includes(f.initialView),'Choose an indexed or absolute default view');
  assert.ok(Array.isArray(labels)&&labels.length>=2&&labels.every(v=>typeof v==='string'&&v.trim())&&
    new Set(labels).size===labels.length,'Supply an ordered list of distinct shared periods');
  assert.ok(Number.isInteger(baselineIndex)&&baselineIndex>=0&&baselineIndex<labels.length-1,'Choose a common baseline before the last observation');
  assert.ok(Array.isArray(series)&&series.length===2&&new Set(series.map(([name])=>name)).size===2&&
    series.every(([name,values])=>typeof name==='string'&&name.trim()&&Array.isArray(values)&&values.length===labels.length&&
      values.every(value=>value===null||Number.isFinite(value)&&value>=0)&&values[baselineIndex]>0),
    'Compare two same-period series with positive observations in the shared baseline');
  assert.ok(typeof unit==='string'&&unit.trim(),'Supply the physical unit for the absolute view');
  const relative=series.map(([name,values])=>[name,values.map((value,i)=>
    i<baselineIndex||value===null?null:100*value/values[baselineIndex])]);
  const relativeLabel=labels[baselineIndex]+'＝100';
  const observations=relative.flatMap(([,values])=>values.filter(value=>value!==null));
  const domain=f.focusRange?[Math.floor((Math.min(99,...observations)-1)/2)*2,
    Math.ceil((Math.max(105,...observations)+1)/2)*2]:undefined;
  const dateTicks=f.dateTicks||(labels.length<=8?labels.map((label,i)=>[i,label]):undefined);
  const views=[
    [relativeLabel,{kind:'line',title:f.title+' · '+relativeLabel,series:relative,unit:' 指数点',reference:100,noPeak:true,domain}],
    ['实际量 · '+unit,{kind:'line',title:f.title+' · 实际量',series,unit:' '+unit,reference:undefined,noPeak:true,domain:undefined}],
  ];
  return draw({...f,dateTicks,endLabels:true,kind:'views',control:'比较口径',views:f.initialView==='absolute'?views.reverse():views});
}
function key(rows) {
  return '<ul class="legend-list">'+rows.map(([label,read,i])=>
    '<li><i style="--c:'+fill(i)+'"></i>'+h(label)+(read?' <b>'+h(read)+'</b>':'')+'</li>').join('')+'</ul>';
}
function composition(f) {
  const total=f.data.reduce((sum,r)=>sum+r[1],0);
  if(f.directBand){
    const style='grid-template-columns:'+f.data.map(([,value])=>'minmax(0,'+(value/total).toFixed(8)+'fr)').join(' ');
    return '<div class="day-band" style="'+style+'">'+f.data.map(([label,value],i)=>
      '<div class="day-part" style="--delay:'+point(i*.22)+'s"><div class="day-mark"></div>'+
      '<span>'+h(label)+'</span><strong>'+n(value)+'</strong></div>').join('')+'</div>';
  }
  const arc=(center,r,start,end)=>{
    const from=polar(center,center,r,start), to=polar(center,center,r,end);
    return 'M'+from.join(' ')+'A'+r+' '+r+' 0 '+(end-start>180?1:0)+' 1 '+to.join(' ');
  };
  if(f.kind==='donut'){
    const suffix=f.valueSuffix??f.unit??'';
    if(f.percentTicks)assert.ok(total===100&&f.data.every(([,value])=>Number.isInteger(value)&&value>=0),
      'Use one tick per percentage point only for a 100-point integer composition');
    const centerY=108;
    let start=-90;
    return svg(f,400,220,f.data.map(([label,v],i)=>{
      const end=start+v/total*360, chunk=arc(108,78,start,Math.min(end,start+359.999));
      const motion=f.sequence?' class="draw" pathLength="1" style="--duration:.72s;--delay:'+i*.47+'s"':'';
      const path='<path d="'+chunk+'" stroke="'+fill(i)+'" stroke-width="24" fill="none"'+motion+'/>';
      const ticks=f.percentTicks?Array.from({length:v},(_,j)=>{
        const angle=start+(j+.5)*3.6;
        const [x1,y1]=polar(108,centerY,92,angle);
        const [x2,y2]=polar(108,centerY,100,angle);
        return '<path d="M'+point(x1)+' '+point(y1)+'L'+point(x2)+' '+point(y2)+'" stroke="'+fill(i)+'" stroke-width="1.7"/>';
      }).join(''):'';
      const part=f.sequence?path+ticks:group(i,path+ticks,label+' '+n(v));
      start=end;return part;
    }).join('')+tx(108,f.percentTicks?centerY+5:105,n(f.focusValue?f.data[0][1]:total)+suffix,f.focusValue?'donut-value':'read','middle')+
      tx(108,f.percentTicks?centerY+28:129,f.focusValue?f.data[0][0]:f.centerLabel||'合计','tick','middle')+
      f.data.map(([label,v],i)=>{
        const marks='<circle cx="226" cy="'+(44+i*35)+'" r="5" '+tint(i)+'/>'+
          tx(239,49+i*35,label)+tx(391,49+i*35,n(v)+suffix,'read','end');
        return f.sequence?'<g class="proof-enter" style="--proof-delay:'+(590+i*470)+'ms">'+marks+'</g>':marks;
      }).join(''));
  }
  let cursor=16;
  const content=f.data.map(([lab,value],i)=>{
    const width=value/total*628;
    const mark=f.sequence?
      '<g style="--delay:'+point(i*.19)+'s">'+title(lab+' '+n(value)+(f.unit||''))+
      area(cursor,18,width,46,'band-part',tint(i))+'</g>':
      group(i,area(cursor,18,width,46,'rise',tint(i)),lab+' '+n(value));
    cursor+=width;return mark;
  }).join('');
  return svg(f,660,82,content)+key(f.data.map(([lab,v],i)=>[lab,n(v)+(f.unit||''),i]));
}
function units(f) {
  const runs=f.run || 10;
  const total=f.data.reduce((s,r)=>s+r[1],0);
  if(!f.data.every(r=>Number.isSafeInteger(r[1])&&r[1]>=0)||total>360) return composition({...f,kind:'composition'});
  return '<div class="ed-units" style="--columns:'+f.data.map(r=>Math.min(1.42,.57+Math.sqrt(r[1]/total))+'fr').join(' ')+'">'+
    f.data.map(([label,count],i)=>'<div class="unit-group"><div class="marks" data-beat style="--runs:'+runs+';--delay:'+i*.21+'s;--c:'+
      (f.highlight?(f.highlight.includes(label)?'var(--accent)':'var(--neutral)'):fill(i))+'" role="img" aria-label="'+h(label+' '+count)+'">'+
      '<i></i>'.repeat(count)+'</div><span class="ed-units-label"><b>'+n(count)+'</b>'+h(label)+'</span></div>').join('')+'</div>';
}
function denominatorContrast(f) {
  const [shares,poll]=f.data;
  const panel=(label,items,share)=>'<section><p>'+h(label)+'</p>'+
    (share?units({...f,data:items,run:7}):bars({...f,data:items,scaleMax:100}))+'</section>';
  return '<div class="denominator-compare">'+panel('渠道份额 · 合计 100%',shares,true)+
    panel('多选问题 · 每项 / 100 人',poll,false)+'</div>';
}
function paired(f) {
  const lo=Math.min(0,...f.data.flatMap(r=>r.slice(1))), hi=f.axisMax||max(f.data.flatMap(r=>r.slice(1)));
  const long=f.data.length>7, w=690, x=v=>181+338*(v-lo)/(hi-lo||1);
  const rowHeight=f.delta?45:long?30:40;
  const marks=f.data.map(([label,a,b],i)=>{
    const y=43+i*rowHeight, left=x(a), right=x(b);
    const beads=f.delta&&Number.isInteger(b-a)&&Math.abs(b-a)<=40?
      Array.from({length:Math.max(0,Math.abs(b-a)-1)},(_,j)=>dot(Math.min(left,right)+(j+1)*Math.abs(left-right)/Math.abs(b-a),y,1.45,'muted')).join(''):'';
    return group(i,tx(162,y+5,label,'','end')+(beads||line(left,y,right,y,'baseline'))+
      dot(left,y,5,'hollow')+dot(right,y,4,'secondary')+
      (f.delta?tx(left,y-9,n(a),'small','middle')+tx(right,y+17,n(b),'small','middle')+tx(669,y+5,(b>a?'+':'')+n(b-a),'read','end'):
        tx(583,y+5,n(a),'tick','end')+tx(674,y+5,n(b),'read','end')),label+' '+n(a)+' → '+n(b));
  }).join('');
  const [a,b]=f.labels||['前值','后值'];
  const labels=f.delta?dot(181,14,4,'hollow')+tx(192,18,a,'tick')+dot(270,14,3.5,'secondary')+tx(281,18,b,'tick')+tx(669,18,'变化','tick','end'):
    tx(583,18,a,'tick','end')+tx(674,18,b,'tick','end');
  const height=57+f.data.length*rowHeight;
  const scale=f.percentAxis?line(x(0),height-29,x(100),height-29)+
    tx(x(0),height-9,'0%','tick','middle')+tx(x(100),height-9,'100%','tick','middle'):'';
  const yearKey=f.periodKey&&!f.delta?'<div class="paired-year-key"><span><i></i>'+h(a)+'</span><span><i></i>'+h(b)+'</span></div>':'';
  return yearKey+svg(f,w,height,labels+marks+scale);
}
function periodShares(f) {
  const {data,totals,labels}=f;
  assert.ok(Array.isArray(totals)&&totals.length===2&&totals.every(v=>Number.isFinite(v)&&v>0),
    'Provide a real denominator for each of the two periods');
  assert.ok(Array.isArray(labels)&&labels.length===2&&labels.every(label=>label)&&labels[0]!==labels[1],
    'Label the two periods distinctly');
  assert.ok(Array.isArray(data)&&data.length>=2&&new Set(data.map(row=>row[0])).size===data.length&&data.every(
    ([label,a,b])=>label&&[a,b].every((v,i)=>Number.isFinite(v)&&v>=0&&v<=totals[i])),
  'Composition needs distinct, nonnegative comparable parts');
  const [before,after]=totals.map((total,i)=>closedComposition(data.map(row=>row[i+1]),total));
  if(f.focus!==undefined) {
    const index=data.findIndex(row=>row[0]===f.focus);
    assert.ok(index!==-1&&Array.isArray(f.units)&&f.units.length===2&&
      f.units.every(unit=>typeof unit==='string'&&unit.trim()),'Name the featured part and each whole’s unit');
    const reference=f.referenceTotals;
    if(reference!==undefined) assert.ok(typeof reference?.label==='string'&&reference.label.trim()&&
      Array.isArray(reference.values)&&reference.values.length===2&&
      reference.values.every(value=>Number.isFinite(value)&&value>=0),
      'Give two comparable prior totals and their period');
    const pair=[before[index],after[index]];
    assert.ok(!f.form||['share-hinge','share-rails'].includes(f.form),'Choose a supported paired share form');
    if(f.form==='share-hinge'){
      assert.equal(data.length,2,'The share hinge compares one part against one complement');
      return shareHinge(f,pair,index);
    }
    const colour=f.form==='share-rails'?'var(--accent)':fill(index);
    const rest=f.form==='share-rails'?'var(--ink)':fill(1-index);
    const proof=f.evidenceSpread?' data-jee-proof style="--jee-share-color:'+colour+
      (data.length===2?';--jee-share-rest:'+rest:'')+'"':'';
    const cue=f.evidenceSpread?' data-jee-read':'';
    const band=f.evidenceSpread?(f.form==='share-rails'?' data-jee-compare-mark':' data-jee-band'):'';
    return '<div class="share-proof"'+proof+' aria-label="'+h(f.focus+'的两项份额')+'">'+
      labels.map((label,i)=>{
        const value=pair[i], mark=n(value)+'%', ratio=n(data[index][i+1])+' / '+n(totals[i])+' '+f.units[i];
        return '<div class="share-proof-item"><h3>'+h(label)+'</h3><div class="share-proof-reading"'+cue+'>'+
          '<strong>'+n(value)+'<span>%</span></strong><span>'+h((f.evidenceSpread?f.focus+' · ':'')+ratio)+'</span></div>'+
          '<div class="share-proof-track" role="img" aria-label="'+h(label+' '+mark+'，'+ratio)+'">'+
          '<i'+band+' style="--share:'+point(value)+'%"></i></div>'+
          (reference?'<p class="share-proof-context">'+h(reference.label)+' '+n(reference.values[i])+
            ' → 当前合计 '+n(totals[i])+' '+h(f.units[i])+'</p>':'')+'</div>';
      }).join('')+'</div>';
  }
  const shares=data.map(([label],i)=>[label,before[i],after[i]]);
  return paired({...f,data:shares,labels,axisMax:100,delta:false,percentAxis:true});
}
function heat(f) {
  const cols=f.columns||[...new Set(f.data.map(r=>r[1]))];
  const rows=f.rows||[...new Set(f.data.map(r=>r[0]))];
  const hi=max(f.data.map(r=>r[2]));
  const coords=new Map(f.data.map(r=>[r[0]+'\\0'+r[1],r]));
  const compact=f.treatment==='compact'&&cols.length<=15;
  return '<div class="table-scroll"><table class="ed-table'+(compact?' compact-heat':'')+'"><thead><tr><th scope="col"></th>'+
    cols.map(c=>'<th scope="col">'+h(c)+'</th>').join('')+'</tr></thead><tbody>'+
    rows.map((label,i)=>'<tr data-beat style="--delay:'+i*.08+'s"><th scope="row">'+h(label)+'</th>'+cols.map(col=>{
      const row=coords.get(label+'\\0'+col);
      return row?'<td class="heat-cell'+(row[2]===hi?' hot':'')+'" style="--power:'+point(4+row[2]/hi*(f.deep?46:27))+'%" title="'+h(label+' '+col+' · '+n(row[2])+(row[3]?' · 测试期':''))+'">'+n(row[2])+(row[3]?'<small>＊</small>':'')+'</td>':
        '<td class="heat-cell empty" aria-label="无记录">—</td>';
    }).join('')+'</tr>').join('')+'</tbody></table></div>';
}
function bubbles(f) {
  const labels=[...new Set(f.data.map(r=>r[0]))], cols=[...new Set(f.data.map(r=>r[1]))];
  if(f.orderedColumns)cols.sort((a,b)=>Number(a)-Number(b));
  const bottom=48+labels.length*36,w=820,z=bottom+(f.majorDates?76:0),x=i=>132+i*640/Math.max(1,cols.length-1),y=i=>42+i*36;
  const high=max(f.data.map(r=>r[2])), biggest=[...f.data].sort((a,b)=>b[2]-a[2]).slice(0,f.peakOnly?1:4);
  return svg(f,w,z,cols.map((c,i)=>tx(x(i),17,c,'tick','middle')).join('')+
    labels.map((l,i)=>tx(98,y(i)+4,l,'tick','end')).join('')+
    f.data.map((r,i)=>{
      const [l,c,v]=r,xx=x(cols.indexOf(c)), yy=y(labels.indexOf(l));
      const radius=Math.sqrt(v/high)*Math.min(f.amountTone?14:17,274/cols.length);
      const paint=f.amountTone&&!r[3]?'<circle cx="'+xx+'" cy="'+yy+'" r="'+radius+'" fill="color-mix(in srgb,var(--accent) '+(14+Math.round(73*v/high))+'%,var(--paper))" />':
        dot(xx,yy,radius,r[3]?(f.majorDates?'beta-marker':'hollow'):biggest.includes(r)?'core':'muted');
      return group(i%10,paint+
        (f.amountTone&&f.centerMark!==false&&!r[3]?dot(xx,yy,Math.min(1.6,radius*.27),'ticket-formal'):'')+
        (biggest.includes(r)?tx(xx+radius+3,yy+4,n(v),f.amountTone?'read map-label':'small'):''),
        l+' · '+c+' · '+n(v)+(f.unit||''));
    }).join('')+(f.majorDates?line(x(0),bottom,x(cols.length-1),bottom)+f.majorDates.map(([year,mark],i)=>{
      const xx=x(cols.indexOf(year));
      return group(i+3,line(xx,bottom-3,xx,bottom+7,'keyline')+tx(xx,bottom+25,year,'read','middle')+
        tx(xx,bottom+43,mark,'small','middle'),year+' · '+mark);
    }).join(''):''));
}
function hours(f) {
  if(f.form==='dial'&&f.radialValue)return deploymentDial(f);
  const cx=235,cy=f.hourly?181:173,r=f.hourly?116:128,w=470,z=f.hourly?380:350;
  const plot=[0,6,12,18].map(hour=>{
    const a=hour*15-90,p=polar(cx,cy,r+9,a),lab=polar(cx,cy,r+(f.hourly?63:27),a);
    return line(...polar(cx,cy,r-4,a),...p,'keyline')+tx(lab[0],lab[1]+4,String(hour).padStart(2,'0'),'tick','middle');
  }).join('');
  const size=f.radialValue ? max(f.data.map(r=>r[4])) : 1;
  const scale=(f.sizeTicks||[]).map(v=>{
    const [x,y]=polar(cx,cy,40+v/size*(r-40),170);
    return line(x,y-3,x,y+3)+tx(x-3,y-5-(v/250%2)*9,n(v),'small','middle');
  }).join('');
  const counts=Array.from({length:24},(_,hour)=>f.data.filter(([h])=>h===hour).length);
  const band=f.hourly?counts.map((value,i)=>{
    if(!value)return '';
    const angle=i*15-82.5, [x,y]=polar(cx,cy,r+13,angle), [u,v]=polar(cx,cy,r+13+6*value,angle);
    return group(i%12,line(x,y,u,v,'hour-count'),i+' 点时段 · '+n(value)+' 次部署');
  }).join(''):'';
  const marks=f.data.map((row,i)=>{
    const [hh,mm,key,id,v]=row;
    const angle=(hh+mm/60)*15-90;
    const rr = f.radialValue ? 40+v/size*(r-40) : r-8-(i%4)*12;
    const [x,y]=polar(cx,cy,rr,angle);
    const stem=f.radialValue?line(...polar(cx,cy,40,angle),x,y,key?'keyline':'day-tally'):'';
    return group(i,stem+dot(x,y,key?(f.hourly?4.8:4.4):2.65,key?'secondary':'core'),
      (id||'记录 '+(i+1))+' · '+String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0')+(key?(f.special?' · '+f.special:' · 标记记录'):''));
  }).join('');
  const inset=f.radialValue?'<circle cx="'+cx+'" cy="'+cy+'" r="40" class="baseline"/>' : '';
  return svg(f,w,z,'<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" class="baseline"/>'+inset+plot+marks+scale+band+
    tx(cx,cy+2,f.data.length,'read','middle')+tx(cx,cy+25,'一天中的时刻','tick','middle'));
}
function deploymentDial(f) {
  const cx=230,cy=206,inner=66,outer=160;
  const radius=value=>inner+value/maxValue*(outer-inner);
  const maxValue=Math.max(...f.data.map(row=>row[4]))||1;
  const rim='<circle cx="'+cx+'" cy="'+cy+'" r="'+outer+'" class="dial-rim"/>';
  const hours=Array.from({length:24},(_,i)=>{
    const angle=i*15-90;
    const lead=i%6===0;
    const notch=line(...polar(cx,cy,outer-(lead?6:3),angle),...polar(cx,cy,outer+3,angle),'dial-notch');
    if(!lead)return notch;
    const [x,y]=polar(cx,cy,outer+22,angle);
    return notch+tx(x,y+5,String(i).padStart(2,'0')+':00','dial-time','middle');
  }).join('');
  const evidence=f.data.slice().sort((a,b)=>(a[0]-b[0])*60+a[1]-b[1]).map(([hh,mm,incident,id,value],index)=>{
    const angle=(hh+mm/60)*15-90;
    const [x,y]=polar(cx,cy,radius(value),angle);
    const mark=incident?area(x-3.5,y-3.5,7,7,'secondary','transform="rotate(45 '+x+' '+y+')"') : dot(x,y,3,'core');
    return group(index,line(...polar(cx,cy,inner,angle),x,y,incident?'dial-incident':'dial-spoke')+mark,
      String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0')+' · '+(id||n(value))+(incident?' · 事故':''));
  }).join('');
  return svg(f,460,412,rim+hours+evidence+
    tx(cx,cy+5,f.data.length,'dial-total','middle')+tx(cx,cy+29,f.countLabel||'条记录','dial-time','middle'));
}
function rose(f) {
  const rows=f.data;
  assert.ok(Array.isArray(rows)&&rows.length>=3&&rows.length<=12&&rows.every(([label,value])=>
    typeof label==='string'&&label&&Number.isFinite(value)&&value>=0),'Rose needs complete, ordered, nonnegative intervals');
  const cx=269,cy=207,maxRadius=132,hi=Math.max(...values(rows))||1,step=360/rows.length;
  return svg(f,538,414,rows.map(([label,value],i)=>{
    const middle=-90+step*i;
    const r=maxRadius*Math.sqrt(value/hi);
    const [x,y]=polar(cx,cy,maxRadius+24,middle);
    const a=polar(cx,cy,r,middle-step*.43),b=polar(cx,cy,r,middle+step*.43);
    const sector=value?'<path d="M'+cx+' '+cy+' L'+a.join(' ')+' A'+r+' '+r+' 0 0 1 '+b.join(' ')+' Z" class="'+(value===hi?'core':'muted')+'"/>':'';
    return group(i,sector+tx(x,y,label,'dial-time','middle')+tx(x,y+19,n(value),'read','middle'),
      label+' · '+n(value));
  }).join(''));
}
function countedColumns(f) {
  const rows=stable(false,f.data),w=760,z=278,base=232,step=674/rows.length;
  const peak=max(values(rows)),hot=f.highlight||[rows[0][0]];
  const perMark=peak>21?2:1;
  return svg(f,w,z,line(40,base+7,716,base+7)+rows.map(([label,v],i)=>{
    const x=40+(i+.5)*step,count=Math.ceil(v/perMark),radius=Math.min(step*.18,5);
    const marks=Array.from({length:count},(_,j)=>{
      const cls=perMark>1&&j===count-1&&v%2?'hollow':hot.includes(label)?'core':'muted';
      return dot(x,base-j*12.7,radius,cls);
    }).join('');
    return group(i,marks+tx(x,base-(count-1)*12.7-10,n(v),'read','middle')+tx(x,base+26,label,'small','middle'),label+' · '+n(v));
  }).join(''))+'<p class="figure-note">'+(perMark===2?'一个实点为两起，空心点为一起。':'一枚对应一个计数单位。')+'</p>';
}
function rankedColumns(f) {
  const rows=stable(false,f.data),w=690,z=315,base=237,left=34,right=653;
  const sum=rows.reduce((total,[,v])=>total+v,0),best=rows[0][1],count=f.focusCount||1;
  const x=i=>left+(i+.5)*(right-left)/rows.length;
  const size=Math.min(61,(right-left)/rows.length*.65);
  const edge=rows.slice(0,count).reduce((total,[,v])=>total+v,0);
  return svg(f,w,z,line(left,base,right,base)+rows.map(([k,v],i)=>{
    const px=x(i),height=159*v/best,top=base-height;
    const body=f.quantum&&Number.isSafeInteger(v/f.quantum)&&v/f.quantum<=80?
      Array.from({length:v/f.quantum},(_,j)=>{
        const step=height/(v/f.quantum);
        return area(px-size/2,base-(j+1)*step,size,step*.73,i<count?'core':'muted');
      }).join(''):area(px-size/2,top,size,height,(i<count?'core':'muted')+' rise');
    return group(i,body+
      tx(px,top-10,n(v),'read','middle')+tx(px,base+23,k,'tick','middle'),k+' · '+n(v));
  }).join('')+line(x(0)-size/2,base+35,x(count-1)+size/2,base+35,'keyline')+
    tx(x(0)-size/2,base+61,(count===1?'首档':'前 '+count+' 档')+' '+n(edge)+' / '+n(sum),'tick'));
}
function difference(f) {
  const rows=f.data,w=725,z=245,width=449,start=192;
  const ceiling=f.scaleMax||max(values(rows)),x=v=>start+v/ceiling*width;
  const first=rows[0],second=rows[1],a=x(first[1]),b=x(second[1]),gap=Math.abs(first[1]-second[1]);
  return svg(f,w,z,rows.map(([label,v],i)=>{
    const y=48+i*69;
    return group(i,tx(start-13,y+22,label,'','end')+area(start,y,x(v)-start,30,(i===0?'core':'muted')+' rise')+
      tx(x(v)+11,y+22,n(v)+(f.unit||''),'read'),label+' · '+n(v)+(f.unit||''));
  }).join('')+group(5,line(a,80,a,196,'keyline')+line(b,150,b,196,'keyline')+line(a,193,b,193,'keyline')+
    tx((a+b)/2,221,n(gap)+' 个百分点','read','middle')));
}
function scatter(f) {
  const w=670,z=274, xName=f.labels?.[0]||'发布周', yName=f.labels?.[1]||f.unit||'观测值';
  const xs=f.data.map(r=>r[1]),ys=f.data.map(r=>r[2]);
  const x0=Math.min(0,...xs),x1=max(xs);
  const y0=f.focusRange?Math.max(0,Math.floor(Math.min(...ys)-.4)):Math.min(0,...ys),y1=max(ys);
  const x=v=>52+566*(v-x0)/(x1-x0||1), y=v=>221-177*(v-y0)/(y1-y0||1);
  const hot=[f.data[ys.indexOf(Math.max(...ys))],f.data[ys.indexOf(Math.min(...ys))]];
  const divisions=(low,high)=>Array.from({length:5},(_,i)=>low+(high-low)*i/4);
  const ticks=divisions(x0,x1).map(v=>line(x(v),221,x(v),226)+tx(x(v),243,n(v),'tick','middle')).join('')+
    divisions(y0,y1).map(v=>line(48,y(v),52,y(v))+tx(40,y(v)+4,n(v),'tick','end')).join('');
  return svg(f,w,z,line(52,44,52,221)+line(52,221,628,221)+tx(628,264,xName,'tick','end')+tx(22,23,yName,'tick')+ticks+
    f.data.map(([label,a,b],i)=>{
      const marked=hot.some(r=>r?.[0]===label);
      return group(i,dot(x(a),y(b),marked?5.5:3.7,marked?'secondary':'core')+
        (marked||f.direct?tx(x(a)+(a>x1*.8?-8:8),y(b)+(i%2?14:-8),label+(f.inlineNumbers?' '+n(a)+'% · '+n(b)+' 分':marked?' · '+n(b):''),
          marked?'read map-label':'small map-label',a>x1*.8?'end':'start'):''),
        label+' · '+xName+' '+n(a)+' · '+yName+' '+n(b));
    }).join(''));
}
function launch(f) {
  const rows=[...f.data].sort((a,b)=>a[1]-b[1]);
  const weeks=rows.map(r=>r[1]),last=Math.max(f.horizon||0,max(weeks)),peak=max(rows.map(r=>r[2]));
  const width=f.directReads?806:710,base=244,x=v=>173+(v-1)*489/(last-1||1);
  return svg(f,width,287,line(173,base,662,base)+[1,5,10,15,last].filter((v,i,a)=>v<=last&&a.indexOf(v)===i).map(v=>tx(x(v),base+25,'W'+v,'tick','middle')).join('')+
    rows.map(([label,week,v],i)=>{
      const yy=20+i*18.3, xx=x(week);
      return group(i,tx(145,yy+4,label,'tick','end')+
        line(xx,yy,662,yy,'baseline')+
        (f.directReads?Array.from({length:last-week},(_,j)=>line(x(week+j+1),yy-2.5,x(week+j+1),yy+2.5,'baseline')).join(''):'')+
        dot(xx,yy,Math.sqrt(v/peak)*8.6,v===peak?'secondary':'core')+
        (f.directReads?tx(790,yy+4,'W'+week+' · '+n(v),'small','end'):
          week===1||week===last||v===peak?tx(xx+(week===last?-13:13),yy+4,n(v),'small',week===last?'end':'start'):''),
      label+' · 第 '+week+' 周 · '+n(v)+(f.unit||''));
    }).join(''));
}
function events(f) {
  const years=f.data.flatMap(r=>r[1].map(d=>d[0])), start=Math.min(...years), last=Math.max(f.endYear||0,...years);
  const compact=f.treatment==='editorial', w=compact?570:730;
  const left=compact?124:172, end=w-(compact?38:60), x=t=>left+(t-start)*(end-left)/(last-start||1);
  const allYears=f.status||compact?Array.from({length:last-start+1},(_,i)=>start+i):[...new Set([start,Math.round((start+last)/2),last])];
  const stateColumn=f.visualIdentity==='jee'&&f.data.some(([, ,active])=>active);
  const statusX=end+(compact?23:34);
  return svg(f,w,61+f.data.length*29,allYears.map(y=>tx(x(y),19,y,'tick','middle')).join('')+
    (stateColumn?tx(statusX,19,'在用','small','middle'):'')+
    f.data.map(([label,series,active],i)=>{
      const yy=42+i*29,from=series[0][0],finish=active?last:series.at(-1)[0];
      const track=f.status?series.slice(1).map(([yr],j)=>line(x(series[j][0]),yy,x(yr),yy,yr-series[j][0]>2?'inactive-segment':'baseline')).join('')+
        (active?line(x(series.at(-1)[0]),yy,x(last),yy,'keyline'):''):line(x(from),yy,x(finish),yy,'baseline');
      return group(i,tx(left-(compact?16:28),yy+4,label,compact?'event-label':'tick','end')+track+
        series.map(([yr,verb],j)=>'<g>'+title(label+' · '+yr+' '+verb)+dot(x(yr),yy,j?4:5,j?'hollow':'core')+'</g>').join('')+
        (active?dot(stateColumn?statusX:x(last),yy,3,stateColumn?'jee-terminal focus':'secondary'):''));
    }).join(''));
}
function threads(f) {
  const rows=f.data, groups=[...new Set(rows.map(r=>r[1]))];
  const displayGroup=key=>f.groupLabels?.[key]??key;
  if(rows.length>100)return bars({...f,data:groups.map(g=>[displayGroup(g),rows.filter(r=>r[1]===g).length])});
  const segmented=rows.length>25;
  const perRow=Math.ceil(rows.length/(segmented?2:1));
  const w=segmented?900:750,z=Math.max(242,38+perRow*12), to=i=>32+i*(z-63)/Math.max(1,groups.length-1);
  const paths=rows.map(([label,g],i)=>{
    const half=segmented?Math.floor(i/perRow):0;
    const yy=17+((i%perRow)+.5)*(z-31)/perRow,end=to(groups.indexOf(g)),tip=label+' → '+displayGroup(g),id='r'+i;
    const start=segmented?(half?(f.names?721:738):(f.names?181:85)):118,finish=segmented?(half?488:354):589;
    const pull=(finish-start)*.42;
    const short=segmented&&!f.names?label.split(' ')[0]:label;
    const showLabel=f.recordLabels!==false&&(!f.labelEvery || (i%perRow)%f.labelEvery===0);
    const tone=f.focusGroup?(g===f.focusGroup?'var(--accent)':'var(--neutral)'):fill(groups.indexOf(g));
    return '<g class="route" data-record="'+id+'" data-tip="'+h(tip)+'" data-beat style="--delay:'+i%12*.075+'s;color:'+tone+'">'+title(tip)+
      '<path d="M'+start+' '+yy+'C'+(start+pull)+' '+yy+' '+(finish-pull)+' '+end+' '+finish+' '+end+'" fill="none" stroke="currentColor" stroke-width="1.35" pathLength="1" class="tracked"/>'+
      dot(start,yy,2.15,'ink')+(showLabel?tx(start+(half?8:-8),yy+3,short,'small',half?'start':'end'):'')+'</g>';
  }).join('');
  const labels=groups.map((label,i)=>segmented?
    tx(423,to(i)+4,displayGroup(label)+' '+rows.filter(r=>r[1]===label).length,label===f.focusGroup?'read':'tick','middle'):
    dot(593,to(i),5,'ink')+tx(607,to(i)+4,displayGroup(label)+' '+rows.filter(r=>r[1]===label).length,'tick')).join('');
  const destinations=f.showDestinations?'<dl class="route-destinations">'+groups.map(key=>'<div><dt>'+
    h(displayGroup(key))+'</dt><dd>'+n(rows.filter(row=>row[1]===key).length)+'</dd></div>').join('')+'</dl>':'';
  return svg(f,w,z,paths+labels)+destinations+
    '<div class="ed-routes"><label>追踪记录 <select data-trace-select><option value="">全部记录</option>'+
      rows.map(([label],i)=>'<option value="r'+i+'">'+h(label)+'</option>').join('')+
    '</select></label><output class="ed-status" aria-live="polite" data-trace-read data-initial="'+h(rows.length+' 条记录 · '+groups.length+' 个去向')+'">'+rows.length+' 条记录 · '+groups.length+' 个去向</output></div>';
}
function flow(f) {
  if(f.visualIdentity==='jee'&&f.data.every(label=>/^\d{4} · /.test(label))){
    const linked=f.data.map(label=>{
      const match=label.match(/^(\d{4}) · (.*)$/u);
      const detail=h(match[2]).replace(/(\d[\d,.]*\s*[万亿](?:美元|元)?)/gu,'<span class="flow-amount">$1</span>');
      return [match[1],detail];
    });
    return '<ol class="ed-flow dated-flow">'+linked.map(([year,detail],i)=>
      '<li data-beat style="--delay:'+i*.26+'s"><strong>'+year+'</strong><span>'+detail+'</span></li>').join('')+'</ol>';
  }
  return '<ol class="ed-flow">'+f.data.map((label,i)=>'<li data-beat style="--delay:'+i*.26+'s">'+h(label)+'</li>').join('')+'</ol>';
}
function stack(f) {
  const totals=f.data.map(r=>r.slice(1).reduce((a,b)=>a+b,0));
  const w=735,z=45+f.data.length*37, width=450, hi=max(totals);
  return svg(f,w,z,f.data.map(([label,...parts],i)=>{
    let left=132;
    const y=13+i*37;
    return group(i,tx(118,y+15,label,'','end')+
      parts.map((value,j)=>{
        if (value===null) return '';
        const size=value/hi*width;
        const mark=area(left,y,size,20,'rise',tint(j))+title(label+' · '+n(value))+
          (f.direct&&size>=18?tx(left+size/2,y+14,n(value),'band-number small','middle'):'');
        left+=size;return mark;
      }).join('')+tx(713,y+15,n(totals[i]),'read','end'),label+' · '+parts.map(v=>v===null?'—':n(v)).join(' / '));
  }).join('')) + key((f.labels||[]).map((label,i)=>[label,'',i]));
}
function waterfall(f) {
  const wide=f.wideWaterfall===true;
  const w=wide?1100:720,z=f.attribution?350:wide?297:241,base=f.attribution?273:wide?228:197;
  const values=f.data.flatMap(r=>r.slice(1));
  const [lo,hi]=f.domain??[wide?Math.min(0,...values):0,wide?Math.max(0,...values):max(values)];
  if(f.domain!==undefined)assert.ok(Number.isFinite(lo)&&Number.isFinite(hi)&&lo<hi&&lo<=Math.min(0,...values)&&
    hi>=Math.max(0,...values),'A waterfall domain must contain zero and every cumulative point');
  const chartHeight=f.attribution?207:wide?(f.netShare?161:179):151;
  const y=v=>base-chartHeight*(v-lo)/(hi-lo||1);
  const width=(wide?w-8:590)/f.data.length,barWidth=width*(wide?.63:.55);
  const shown=f.data.map(([,a,b],i)=>((f.sequence||wide)&&i>0&&i<f.data.length-1&&b>a?'+':'')+n(b-a));
  // Keep one type size so adjacent exact values each fit one category.
  const readCap=wide?(width-9)/(Math.max(...shown.map(s=>s.length))*.68):0;
  const held=f.holdAfter===undefined?-1:f.data.findIndex(([label])=>label===f.holdAfter);
  if (f.holdAfter!==undefined) assert.ok(f.sequence && held>=0 && held<f.data.length-1,
    'Waterfall hold must follow a named non-final evidence step');
  const pace=f.attribution||f.visualIdentity==='jee'?Math.min(550,Math.floor(2000/Math.max(1,f.data.length-1))):550;
  const pause=f.visualIdentity==='jee'?420:820;
  return svg(f,w,z,line(wide?4:45,y(0),wide?w-4:666,y(0))+f.data.map(([label,a,b],i)=>{
    const xx=(wide?4+(width-barWidth)/2:53)+i*width, center=xx+barWidth/2, top=y(Math.max(a,b));
    const change=i>0&&i<f.data.length-1;
    const carried=f.attribution&&i===f.data.length-1?b:a;
    const read=tx(center,top-8,shown[i],'read','middle');
    const marks=(i&&f.data[i-1][2]===carried?line(xx-width+barWidth,y(carried),xx,y(carried),'baseline'):'')+
      area(xx,top,barWidth,Math.abs(y(a)-y(b)),(!change?'ink':b<a?'secondary':'core')+' rise')+
      (wide?'<g style="--bridge-read-cap:'+point(readCap)+'px">'+read+'</g>':read)+
      (f.netShare&&i===f.data.length-1?tx(center,top-(wide?44:28),n(b/f.data[0][2]*100)+'% 毛收入','small','middle'):'');
    const text=wide?'<foreignObject x="'+point(center-width/2+2)+'" y="'+(base+7)+'" width="'+point(width-4)+'" height="'+(z-base-7)+'"><div xmlns="http://www.w3.org/1999/xhtml" class="bridge-label">'+h(f.shortLabels?.[i]||label)+'</div></foreignObject>':
      tx(center,219,label,'tick','middle');
    return f.sequence?text+'<g class="proof-enter" style="--proof-delay:'+(i*pace+(held>=0&&i>held?pause:0))+'ms">'+
      title(label+' · '+n(b-a))+marks+'</g>':group(i,marks+text,label+' · '+n(b-a));
  }).join(''));
}
const chart = {
  bar:bars,growthCompare,countedBars,years:columns,capColumns,percentField,gauge,line:trend,area:trend,composition,donut:composition,units,heat,matrix:heat,bubbles,hours,rose,
  events,scatter,launch,requests:threads,flow,paired,periodShares,stack,waterfall,countedColumns,rankedColumns,difference,denominatorContrast,indexedTrend,
  progress:f=>evidence.ring({label:f.title,numerator:f.data[0],denominator:f.data[1],mode:'progress',unit:f.unit||'',controls:false}),
  pairedRings:f=>'<div class="paired-rings">'+f.data.map(([name,v])=>'<section><h3>'+h(name)+'</h3>'+
    evidence.ring({label:name,numerator:v,denominator:f.denominator,unit:f.unit||'',controls:false})+'</section>').join('')+'</div>',
  funnel:f=>evidence.funnel({label:f.title,stages:f.data,cohort:f.cohort||'同一批对象',unit:f.unit||'人',lossEdge:f.lossEdge,controls:false})
};
Object.assign(chart,require('./editorial-specialties.cjs')({h,n,svg,group,tx,dot,line,area,title,key,fill,polar,seriesPath,max}));
Object.assign(chart,require('./editorial-forms.cjs')({h,n,svg,group,tx,dot,line,area,fill,polar}));
chart.rankConcentration=rankConcentration;
Object.assign(chart,evidenceStages);
function draw(f) {
  if(f.kind==='precisionCompare')return require('./precision-comparison.cjs').precisionComparison(f);
  if(f.kind==='axisTransition')return require('./axis-transition.cjs').axisTransition(f);
  if(f.kind==='timeWindow')return require('./editorial-window.cjs').timeWindow(f);
  if(f.kind==='rankTimeline')return require('./rank-timeline.cjs').drawRankTimeline(f);
  if (f.kind==='views') {
    const renderView=(view,i)=>draw({...f,...view,id:f.id+'-view-'+i,kind:view.kind});
    if(f.simultaneous) return '<div class="view-grid">'+f.views.map(([label,view],i)=>
      '<section><h3>'+h(label)+'</h3>'+renderView(view,i)+'</section>').join('')+'</div>';
    const options=f.views.map(([label,view],i)=>'<option value="'+i+'">'+h(label)+'</option>').join('');
    return '<label class="edition-mode">'+h(f.control||'视图')+' <select data-view-control>'+options+'</select></label>'+
      f.views.map(([label,view],i)=>'<div data-chart-view="'+i+'"'+(i?' hidden':'')+'>'+renderView(view,i)+'</div>').join('');
  }
  assert.ok(chart[f.kind],'Unknown relationship '+f.kind);
  return chart[f.kind](f);
}
module.exports={draw,chart,h,n,svg,group,tx,dot,line,area,title,key,fill,polar,seriesPath,max};

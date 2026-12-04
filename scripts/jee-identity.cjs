'use strict';
const {h,svg,tx,dot,line,area,seriesPath}=require('./editorial-charts.cjs');
const assert=require('node:assert/strict');

const identityTokens='--paper:#F3F4F6;--ink:#1d2834;--muted:#4e5559;--surface:#EAEBED;--grid:#c4c1b9;--accent:#304d75;--accent2:#8e493a;--neutral:#777f83;'+
  '--cat-0:#304d75;--cat-1:#8e493a;--cat-2:#586865;--cat-3:#777f83;--cat-4:#535c77;--cat-5:#8a704e';
const finite=Number.isFinite;
const fnum=(f,v)=>new Intl.NumberFormat('zh-CN',{
  maximumFractionDigits:f.digits??2,minimumFractionDigits:f.digits??0
}).format(v);
const signed=(f,v)=>(v<0?'−':v>0?'+':'')+fnum(f,Math.abs(v));
const reveal=(delay,content)=>'<g class="jee-beat" style="--jee-delay:'+delay+'ms">'+content+'</g>';
const beat=(i,content,hold=0)=>reveal(130+i*325+hold,content);
const span=(lo,hi,a,b)=>v=>a+(b-a)*(v-lo)/(hi-lo||1);
function bridgeAnchor(f,label,value,first,last){
  const anchor=f.handoff?.[label];
  if(!anchor||(!first&&!last))return '';
  return 'data-jee-anchor="'+h(anchor)+'" data-jee-value="'+h(value)+
    '" data-jee-unit="'+h(f.unit||'')+'" data-jee-opening="'+first+'"';
}

function breakLabel(label,x,y){
  const s=[...String(label)];
  return s.length<=11?tx(x,y,label,'jee-name','middle'):
    tx(x,y,s.slice(0,10).join(''),'jee-name','middle')+tx(x,y+23,s.slice(10).join(''),'jee-name','middle');
}

function bridge(f){
  const rows=f.data;
  if(!Array.isArray(rows)||rows.length<3||rows.length>6||
    !rows.every(r=>r.length===3&&r.slice(1).every(finite))||rows[0][1]!==0||rows.at(-1)[1]!==0)return '';
  const observed=rows.flatMap(r=>r.slice(1));
  const [lo,hi]=f.domain??[Math.min(0,...observed),Math.max(0,...observed)];
  if(f.domain!==undefined)assert.ok(Number.isFinite(lo)&&Number.isFinite(hi)&&lo<hi&&lo<=Math.min(0,...observed)&&
    hi>=Math.max(0,...observed),'A waterfall domain must contain zero and every cumulative point');
  if(hi===lo||Math.abs(rows[0][2]-rows[1][1])>1e-7||
    Math.abs(rows.at(-2)[2]-rows.at(-1)[2])>1e-7||
    rows.slice(2,-1).some((row,i)=>Math.abs(row[1]-rows[i+1][2])>1e-7))return '';
  const x=i=>90+i*770/(rows.length-1),y=span(lo,hi,278,63),bar=rows.length>=5?45:60;
  const checkpoint=rows.findIndex(([label])=>label===f.holdAfter);
  const strips = rows.map(([label,from,to],i)=>{
    const start=x(i),yy=y(to),first=i===0,last=i===rows.length-1;
    const tone=first?'prior':last?'focus':to<from?'down':'focus';
    const reads=first||last?fnum(f,to):signed(f,to-from);
    const mark=area(start-bar/2,Math.min(y(from),yy),bar,Math.abs(yy-y(from)),
      'jee-fill '+tone,bridgeAnchor(f,label,to,first,last));
    const link=last?'':line(start+bar/2,yy,x(i+1)-bar/2,yy,'jee-link');
    const at=to>=from?yy-19:yy<=246?yy+38:y(from)-19;
    const net=last&&f.netShare&&rows[0][2]>0?
      tx(start,at-28,fnum({...f,digits:1},to/rows[0][2]*100)+'% 毛收入','jee-axis','middle'):'';
    return beat(i,link+mark+tx(start,at,reads,'jee-read '+tone,'middle')+net,
      checkpoint>=0&&i>checkpoint?430:0)+
      breakLabel(label,start,319);
  }).join('');
  const aria=f.title+'，'+rows.map(([label,from,to],i)=>label+' '+(i===0||i===rows.length-1?fnum(f,to):signed(f,to-from))).join('，')+' '+(f.unit||'');
  const domainKey=f.domain?[...new Set([lo,0,hi])].map(value=>
    tx(25,y(value)-7,fnum(f,value),'jee-axis')).join(''):'';
  return svg({title:aria},950,360,line(22,y(0),922,y(0),'jee-reference')+domainKey+strips);
}

function trend(f){
  if(f.series||f.focusObservation!==undefined||f.endGap||f.changeFocus||f.reference!==undefined||f.variants||f.linkedPeriods||f.baselineStems||f.dailyRays)return '';
  const data=f.data, labels=f.labels;
  if(!Array.isArray(data)||!Array.isArray(labels)||data.length!==labels.length||
    data.length<3||data.length>9||!data.every(v=>finite(v)||v===null)||new Set(labels).size!==labels.length)return '';
  const known=data.filter(finite); if(known.length<2)return '';
  const min=Math.min(...known),max=Math.max(...known),spacing=(max-min||Math.max(Math.abs(max)*.08,1))*.34;
  const [lo,hi]=f.domain||[min-spacing,max+spacing];
  if(!finite(lo)||!finite(hi)||lo>=hi||lo>min||hi<max)return '';
  const x=i=>81+i*766/(data.length-1),y=span(lo,hi,265,76),ground=265;
  const interval=data.length>6?245:380;
  const initial=160;
  const path=data.map((value,i)=>{
    if(!finite(value)||!finite(data[i-1]))return '';
    const points=[[x(i-1),y(data[i-1])],[x(i),y(value)]];
    const start=initial+(i-1)*interval;
    if(f.evidenceSpread)return '<path data-jee-draw class="jee-proof-stroke" pathLength="1" style="--jee-start:'+
      start+'ms;--jee-travel:'+interval+'ms" d="'+seriesPath(points)+'"/>';
    return '<path class="jee-trace" pathLength="1" style="--jee-travel-delay:'+
      start+'ms;--jee-travel-duration:'+interval+'ms" d="'+seriesPath(points)+'"/>';
  }).join('');
  const first=data.findIndex(finite),last=data.findLastIndex(finite);
  const marks=data.map((v,i)=>{
    const focal=f.focus===labels[i];
    const rising=finite(v)?y(v):-1,shown=finite(v)&&([first,last].includes(i)||focal||data.length<=5||f.allReadings);
    const at=rising<90?rising+32:rising-22;
    const name=tx(x(i),ground+40,labels[i],'jee-name','middle');
    if(!finite(v))return name;
    const emphasize=f.focus?focal:i===last;
    const marks=dot(x(i),rising,emphasize?6.6:4.8,'jee-terminal '+(emphasize?' focus':' prior'))+
      (shown?tx(x(i),at,fnum(f,v),'jee-read '+(emphasize?'focus':'prior'),'middle'):'');
    if(!f.evidenceSpread)return reveal(initial+i*interval,marks)+name;
    if(!finite(data[i-1]))return marks+name;
    return '<g data-jee-read style="--jee-start:'+(initial+(i-1)*interval)+'ms;--jee-travel:'+interval+'ms">'+marks+'</g>'+name;
  }).join('');
  const axisX=f.evidenceSpread?30:34;
  const axisAlign=f.evidenceSpread?'end':'start';
  const footing=line(36,ground,911,ground,'jee-reference')+
    tx(axisX,ground-11,fnum(f,lo),'jee-axis',axisAlign)+tx(axisX,65,fnum(f,hi),'jee-axis',axisAlign);
  return svg({title:f.title+'，'+labels.map((label,i)=>label+' '+(data[i]===null?'未披露':fnum(f,data[i]))).join('，')+' '+(f.unit||'')},
    950,340,footing+path+marks);
}

function bars(f){
  if(f.briefingCompact||f.netChange||f.periods||f.recordScale||f.fold||f.variants||f.forceLabel||f.keyRead)return '';
  if(!Array.isArray(f.data)||f.data.length<2||f.data.length>6||!f.data.every(r=>r.length===2&&finite(r[1])&&[...String(r[0])].length<=10))return '';
  const values=f.data.map(r=>r[1]), lo=f.scaleMin??Math.min(0,...values), hi=f.scaleMax??Math.max(0,...values);
  if(lo>0||hi<0||values.some(v=>v<lo||v>hi))return '';
  const plot=span(lo,hi,270,795),zero=plot(0),height=58+f.data.length*69;
  const focal=lo<0?values.reduce((a,b)=>Math.abs(b)>Math.abs(a)?b:a,0):Math.max(...values);
  const ordered=f.ordered?f.data:f.data.slice().sort((a,b)=>b[1]-a[1]);
  const step=finite(f.proofStep)&&f.proofStep>=0?f.proofStep*1000:325;
  const rows=ordered.map(([label,value],i)=>{
    const x=plot(value), yy=63+i*69;
    const focused=f.highlight?f.highlight.includes(label):value===focal;
    const scope=value<0?'down':focused?'focus':'prior';
    const align=value<0?'end':'start';
    const caption=f.signed?signed(f,value):fnum(f,value);
    const body=area(Math.min(x,zero),yy-11,Math.abs(x-zero),22,'jee-measure-body jee-fill '+scope,
      'style="--jee-from:'+(value<0?'right':'left')+'"');
    const readout='<g class="jee-comparison-read">'+
      tx(x+(value<0?-15:15),yy+7,caption,'jee-read '+scope,align)+'</g>';
    return tx(12,yy+8,label,'jee-name')+reveal(130+i*step,body+readout);
  }).join('');
  return svg({title:f.title},950,height,tx(zero,27,'0','jee-axis','middle')+
    line(zero,34,zero,height-14,'jee-reference')+rows);
}

function columns(f){
  if(f.showGap||f.ramp||f.variants||f.valueSuffix||f.treatment&&!['outline'].includes(f.treatment)||
    !Array.isArray(f.data)||f.data.length<2||f.data.length>6||
    !f.data.every(r=>Array.isArray(r)&&r.length===2&&finite(r[1])&&r[1]>=0&&[...String(r[0])].length<=7))return '';
  const values=f.data.map(r=>r[1]), highest=Math.max(...values), hi=f.scaleMax??Math.max(1,highest);
  if(!finite(hi)||hi<=0||highest>hi)return '';
  const focus=f.focus??f.data[values.indexOf(highest)][0];
  const band=824/f.data.length, width=Math.min(86,band*.49);
  const y=span(0,hi,258,68);
  const rows=f.data.map(([label,value],i)=>{
    const x=63+(i+.5)*band,top=y(value),left=x-width/2;
    const tone=label===focus?'focus':'prior';
    const face=label!==focus&&f.treatment==='outline'?'jee-column-outline':'jee-fill '+tone;
    return tx(x,301,label,'jee-name','middle')+beat(i,area(left,top,width,y(0)-top,face)+
      tx(x,top-17,fnum(f,value),'jee-read '+tone,'middle'));
  }).join('');
  return svg({title:f.title+'，'+f.data.map(([label,value])=>label+' '+fnum(f,value)).join('，')+' '+(f.unit||'')},950,328,
    line(38,y(0),912,y(0),'jee-reference')+rows);
}

function ring(f){
  if(f.percentTicks||f.directBand||f.variants||!Array.isArray(f.data)||f.data.length!==2||
    !f.data.every(r=>r.length===2&&finite(r[1])&&r[1]>=0&&[...String(r[0])].length<=14))return '';
  const total=f.data[0][1]+f.data[1][1];
  if(!finite(total)||total<=0)return '';
  const index=f.focus===f.data[1][0]?1:0;
  const rows=[f.data[index],f.data[1-index]];
  const [part,remainder]=rows,ratio=part[1]/total,rad=ratio*2*Math.PI-Math.PI/2;
  const percent=v=>fnum({...f,digits:f.percentDigits??1},v/total*100)+'%';
  const mainRead=(f.approximate?'约 ':'')+percent(part[1]);
  const readPart=([label,value],y,tone)=>tx(447,y,label,'jee-name')+
    tx(867,y,(f.approximate?'约 ':'')+percent(value),'jee-read '+tone,'end')+
    (f.shareOnly?'':tx(447,y+39,fnum(f,value)+(f.unit?' '+f.unit:''),'jee-axis'));
  const arc=ratio?'<circle cx="212" cy="169" r="111" transform="rotate(-90 212 169)" pathLength="1" class="jee-arc" style="--jee-share:'+ratio+'"/>':'';
  const parts=f.shareOnly?line(447,124,867,124,'jee-reference')+readPart(remainder,168,'prior'):
    readPart(part,115,'focus')+line(447,173,867,173,'jee-reference')+readPart(remainder,229,'prior');
  return svg({title:f.title+'，'+rows.map(([label,value])=>label+' '+(f.approximate?'约 ':'')+percent(value)).join('，')},950,350,
    '<circle cx="212" cy="169" r="111" class="jee-ring-base"/>'+arc+
    reveal(860,dot(212+111*Math.cos(rad),169+111*Math.sin(rad),5.7,'jee-terminal focus')+
      tx(212,177,mainRead,'jee-ring-number','middle')+
      (f.shareOnly?tx(212,216,part[0],'jee-axis','middle'):''))+reveal(860,parts));
}

function referenceSpan(f){
  const {reference, data, domain, unit, differenceUnit, differenceScale=1}=f;
  assert.ok(reference?.label&&finite(reference.value)&&unit&&differenceUnit,
    'A common-reference figure needs a named baseline and both units');
  assert.ok(Array.isArray(data)&&data.length>=2&&data.length<=4&&
    data.every(row=>Array.isArray(row)&&row[0]&&finite(row[1]))&&new Set(data.map(row=>row[0])).size===data.length,
    'Supply two to four distinct observations with reported values');
  assert.ok(Array.isArray(domain)&&domain.length===2&&domain.every(finite)&&domain[0]<domain[1]&&
    [reference.value,...data.map(row=>row[1])].every(v=>v>=domain[0]&&v<=domain[1])&&finite(differenceScale)&&differenceScale>0,
    'Use a single domain for the baseline and all observations');
  const fork=f.treatment==='fork';
  assert.ok(!fork||data.length===2,'Compare two alternatives in a fork');
  const width=1100,height=fork?380:147+data.length*91;
  const x=span(domain[0],domain[1],fork?145:276,950);
  const bx=x(reference.value), center=188;
  const pos=(label,value,y,tone)=>{
    const below=value<reference.value, labelX=x(value)-(below?17:0);
    const align=below?'end':'middle';
    return tx(labelX,y-52,label,'jee-name span-name '+tone,align)+
      tx(labelX,y-13,fnum(f,value)+unit,'jee-read span-value '+tone,align);
  };
  const diffFmt={digits:f.differenceDigits??2};
  const diff=value=>Number(((value-reference.value)*differenceScale).toFixed(diffFmt.digits));
  const changes=data.map(([label,value],i)=>{
    const xx=x(value), yy=fork?(i===0?275:100):128+i*91;
    const tone=value<reference.value?'down':'focus';
    const edge=fork?'M'+bx+' '+center+' C'+(bx+xx)/2+' '+center+' '+(bx+xx)/2+' '+yy+' '+xx+' '+yy:
      'M'+bx+' '+yy+' H'+xx;
    const travel=240+i*560;
    const path='<path pathLength="1" class="jee-span-trace '+tone+'" style="--jee-span-delay:'+travel+'ms" d="'+edge+'"/>';
    const measured=signed(diffFmt,diff(value))+' '+differenceUnit;
    const end=dot(xx,yy,6.6,'jee-terminal '+tone);
    const comparison=tx(fork?xx:xx+14,fork?yy+34:yy+7,measured,'jee-read span-difference '+tone,fork?'middle':'start');
    const caption=fork?pos(label,value,yy,tone):tx(xx-10,yy-14,fnum(f,value)+' '+unit,'jee-read span-value '+tone,'end');
    const labelInScene=fork?'':tx(28,yy+7,label,'jee-name span-name');
    return path+reveal(travel+470,end+caption+comparison)+labelInScene;
  }).join('');
  const baseline=fork?
    dot(bx,center,8,'jee-terminal prior')+tx(bx,center-59,reference.label,'jee-name span-name','middle')+
      tx(bx,center-18,fnum(f,reference.value)+unit,'jee-read span-value','middle'):
    line(bx,77,bx,height-53,'jee-reference')+tx(bx,28,reference.label,'jee-name span-name','middle')+
      tx(bx,67,fnum(f,reference.value)+' '+unit,'jee-read span-value','middle');
  const axisY=height-41;
  const axis=line(x(domain[0]),axisY,x(domain[1]),axisY,'jee-reference')+
    domain.map(v=>tx(x(v),axisY+25,fnum(f,v)+' '+unit,'jee-axis','middle')).join('');
  const alt=reference.label+' '+fnum(f,reference.value)+' '+unit+'；'+data.map(([label,value])=>
    label+' '+fnum(f,value)+' '+unit+'，相对基准 '+signed(diffFmt,diff(value))+' '+differenceUnit).join('；');
  return svg({title:f.title+'。'+alt},width,height,axis+baseline+changes);
}

function render(f){
  const renderer={waterfall:bridge,line:trend,bar:bars,years:columns,donut:ring,referenceSpan}[f.kind];
  const chart=renderer?.(f);
  const delay=finite(f.entryDelayMs)&&f.entryDelayMs>0?
    ' style="--jee-entry-delay:'+Math.min(2400,f.entryDelayMs)+'ms"':'';
  const proof=f.evidenceSpread&&f.kind==='line'?' jee-proof-figure" data-jee-proof':'"';
  return chart?'<div class="jee-figure'+proof+' data-jee-form="'+h(f.kind)+'"'+delay+'>'+chart+'</div>':'';
}

module.exports={identityTokens,render};

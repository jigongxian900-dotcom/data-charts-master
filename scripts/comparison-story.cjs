'use strict';

const {h,tx,line,area,dot} = require('./editorial-charts.cjs');
const number = new Intl.NumberFormat('zh-CN', {maximumFractionDigits:2});
const format = value => number.format(value).replace('-', '−');
const signed = value => value > 0 ? '+' + format(value) : format(value);
const labelWidth = text => [...text].reduce((width, char) => width + (/[^\x00-\xff]/u.test(char) ? 23 : 13), 0);
const toneFor = (model, label) => ' tone-' + (model.tones.get(label) || 'neutral');
const partEdge = ' ce-part-edge';

function carriedMark(model,label,value,form){
  const key=[model.questions[0].table,model.table.labels[1],model.table.unit,label,value];
  return ' data-carry-key="'+h(JSON.stringify(key))+'" data-carry-form="'+form+'"';
}

function beat(role, group = 0, direction = '') {
  return ' data-ev-step="' + role + '" data-ev-group="' + group + '"' +
    (direction ? ' data-ev-origin="' + direction + '"' : '');
}

function plot(kind, caption, viewBox, body, order = '', description = '') {
  const name=description||caption.replace(/<[^>]*>/g, ' ');
  return '<figure class="ce-story-plot" data-chart="' + kind + '" data-edition-beat' +
    (order ? ' data-ev-order="' + order + '"' : '') + '><figcaption' + beat('reference') + '>' + caption + '</figcaption>' +
    '<svg viewBox="' + viewBox + '" role="img" aria-label="' + h(name) + '">' +
    body + '</svg></figure>';
}

function shape(role, index, body, dir, name = '') {
  return '<g' + beat(role, index, dir) + (name ? ' data-object="' + h(name) + '"' : '') + '>' + body + '</g>';
}

function closedPair(model, contribution) {
  const {data, whole} = model.table;
  return ['reconciled-share','signed-change'].includes(contribution?.status) &&
    whole.every(value => value > 0) && data.every(row => row.slice(1).every(value => value >= 0));
}

function profile(model) {
  const {data, labels, unit, whole} = model.table;
  const layoutWidth = 738;
  const start = 26;
  const top = 114;
  const bottom = 354;
  const height = 49;
  const order = [...data].sort((a, b) => b[2] - a[2]);
  let neutralIndex = 0;
  const shades = order.map(([label])=>model.tones.has(label)?'':
    ' style="--ce-color:color-mix(in srgb,var(--ink) '+Math.max(37,74-neutralIndex++*12)+'%,var(--paper))"');
  const largest = Math.max(...whole);
  const [first, last] = [1, 2].map((period) => {
    let x = start;
    return order.map(([label, a, b]) => {
      const width = ((period === 1 ? a : b) / largest) * layoutWidth;
      const part = {label, x, width, value:period===1?a:b, tone:toneFor(model, label)};
      x += width;
      return part;
    });
  });
  const anchor = (parts, y, className) => parts.map((part,i) =>
    area(part.x,y,part.width,height,'ce-mark ' + className + part.tone,
      'data-object="'+h(part.label)+'"'+shades[i]+
      (className==='ce-current'?carriedMark(model,part.label,part.value,'band'):''))).join('');
  const labelsOn = (parts, index, y) => tx(start,y,labels[index],'ce-plot-title') +
    tx(parts.at(-1).x+parts.at(-1).width,y,format(whole[index])+' '+unit,'ce-plot-read','end');
  function ribbon(prior, i) {
    const next = last[i];
    const a = top + height, b = bottom, t = (b-a) / 2;
    const p = prior.x, q = prior.x + prior.width, r = next.x, s = next.x + next.width;
    return '<path class="ce-ribbon' + prior.tone + '"'+shades[i]+' d="M' + [p,a].join(' ') +
      ' C' + [p,a+t,r,b-t,r,b].join(' ') + ' H' + s +
      ' C' + [s,b-t,q,a+t,q,a].join(' ') + 'Z"/>';
  }
  const legend = order.map(([label], index) => '<span class="ce-story-key' + toneFor(model,label) +
    '"'+shades[index]+'><i aria-hidden="true"></i>' + h(label) + '</span>').join('');
  const base = shape('reference',0,labelsOn(first,0,92)+anchor(first,top,'ce-prior'));
  const link = shape('mark',0,first.map(ribbon).join(''),'top');
  const current = shape('mark',1,anchor(last,bottom,'ce-current'),'left') +
    shape('readout',1,labelsOn(last,1,438));
  const description=labels.join('至')+'（'+unit+'）。'+order.map(([label,a,b])=>label+'：'+format(a)+' → '+format(b)).join('；');
  return plot('profiles','<span>两期构成</span><span>带宽对应'+h(unit)+'</span>','0 0 790 460',base+link+current,'sequence',description)+
    '<div class="ce-story-keys" aria-label="分项">'+legend+'</div>';
}

function columns(model, question, read) {
  const rows = question.result.ranking;
  const max = rows[0]?.value;
  if (!(max > 0) || rows.some(row => row.value < 0 || labelWidth(row.label) > 770 / rows.length)) return '';
  const step = 786 / rows.length;
  const bar = Math.min(124, step * .57);
  const baseline = 422;
  const body = rows.map(({label, value}, i) => {
    const center = 37 + step * (i + .5), height = value / max * 318;
    const color = toneFor(model,label);
    const reference = tx(center,baseline+39,label,'ce-plot-label','middle');
    const draw = area(center-bar/2,baseline-height,bar,height,'ce-mark'+color,carriedMark(model,label,value,'column'));
    const count = tx(center,baseline-height-17,read(question,value),'ce-plot-read'+color,'middle');
    return reference + shape('mark',0,draw,'bottom',label) + shape('readout',0,count);
  }).join('');
  return plot('columns','<span>'+h(model.table.labels[1])+' '+h(question.label)+'</span><span>'+h(question.result.rankingUnit)+'</span>',
    '0 0 860 492',line(37,baseline,824,baseline,'ce-axis')+tx(26,baseline+7,'0','ce-plot-axis','end')+body,'direct',
    question.label+'（'+question.result.rankingUnit+'）。'+rows.map(({label,value})=>label+' '+read(question,value)).join('，'));
}

function labelsOverlap(a, b) {
  return a.x < b.x + b.w + 8 && a.x + a.w + 8 > b.x &&
    a.y < b.y + b.h + 6 && a.y + a.h + 6 > b.y;
}

function axisFor(min, max) {
  const rough = (max-min)/3;
  if (!(rough > 0) || !Number.isFinite(rough)) return null;
  const unit = 10 ** Math.floor(Math.log10(rough));
  const step = unit * [1,2,2.5,5,10].find(v => v * unit >= rough);
  const low = Math.floor(min/step), high = Math.ceil(max/step);
  const start = low*step, end = high*step;
  if (!Number.isFinite(start) || !Number.isFinite(end) || !(end > start)) return null;
  return {start,end,ticks:Array.from({length:high-low+1},(_,i)=>(i+low)*step)};
}

function scaleRate(model, level, rate, read) {
  if (level.map.size !== model.table.data.length || rate.map.size !== level.map.size ||
      [...level.map.values()].some(value => value < 0)) return '';
  const xMax = Math.max(...level.map.values());
  const values = [...rate.map.values()];
  const yMin = Math.min(0,...values);
  const yMax = Math.max(0,...values);
  const axisX = axisFor(0,xMax);
  const smallNegative = yMax>0 && yMin<0 && -yMin/yMax < .035;
  const axisY = axisFor(smallNegative?0:yMin,yMax);
  if (!axisX||!axisY) return '';
  if(smallNegative)axisY.start=yMin-(yMax*0.038);
  const x = value => 93 + value / axisX.end * 713;
  const y = value => 380 - (value - axisY.start) / (axisY.end-axisY.start) * 308;
  const zero = y(0);
  const points = rate.result.ranking.map(row => ({
    ...row, x:x(level.map.get(row.label)), y:y(row.value)
  }));
  const occupied = points.map(point => ({x:point.x-7,y:point.y-7,w:14,h:14}));
  const mark = [];
  for (const point of points) {
    const {label,value,x:px,y:py} = point;
    const title = label+' '+read(rate,value)+(rate.result.rankingUnit==='%'?'%':'');
    const w = labelWidth(title), height = 25;
    const candidates = [
      [px+18,py-30],[px-w-18,py-30],[px+18,py+9],[px-w-18,py+9],
      [px-w/2,py-49],[px-w/2,py+24]
    ].map(([left,top]) => ({x:left,y:top,w,h:height}));
    const place = candidates.find(box => box.x>=100 && box.x+box.w<=849 && box.y>=36 && box.y+height<=391 &&
      !occupied.some(other => labelsOverlap(other,box)));
    if (!place) return '';
    occupied.push(place);
    const color = toneFor(model,label);
    const labelX = place.x, labelY = place.y + 20;
    const endpoints = '<title>'+h(label+' · '+level.label+' '+read(level,level.map.get(label))+' '+level.result.rankingUnit+
      ' · '+rate.label+' '+read(rate,value)+' '+rate.result.rankingUnit)+'</title>';
    const circle=dot(px,py,8.5,'ce-mark'+color,carriedMark(model,label,level.map.get(label),'point'));
    mark.push(shape('mark',0,endpoints+circle,'',label)+
      shape('readout',model.tones.has(label)?0:1,
        line(px,py,Math.max(labelX,Math.min(px,place.x+w)),labelY-9,'ce-leader'+color)+
        tx(labelX,labelY,title,'ce-point-label'+color)));
  }
  const tickLabel=(tick,axis)=>{
    const range=axis.end-axis.start;
    if(range<.03)return tick===0?'0':tick.toPrecision(2);
    if(range>1e10)return tick===0?'0':tick.toPrecision(2);
    return format(tick);
  };
  const axes = line(93,72,93,380,'ce-axis')+line(93,zero,806,zero,'ce-axis')+
    (zero!==380?line(93,380,806,380,'ce-axis ce-scale-floor'):'')+
    axisX.ticks.map(tick => line(x(tick),380,x(tick),390,'ce-axis')+
      tx(x(tick),414,tickLabel(tick,axisX),'ce-plot-axis','middle')).join('')+
    axisY.ticks.map(tick => line(85,y(tick),93,y(tick),'ce-axis')+
      tx(76,y(tick)+6,tickLabel(tick,axisY),'ce-plot-axis','end')).join('')+
    tx(806,457,level.label+'（'+level.result.rankingUnit+'）','ce-plot-title','end')+
    tx(14,28,rate.label+'（'+rate.result.rankingUnit+'）','ce-plot-title');
  return plot('scale-rate','<span>规模与增速</span><span>'+h(model.table.labels[1])+'</span>','0 0 860 474',axes+mark.join(''),'sequence',
    '横轴为'+level.label+'（'+level.result.rankingUnit+'），纵轴为'+rate.label+'（'+rate.result.rankingUnit+'）。'+
    points.map(p=>p.label+' '+read(level,level.map.get(p.label))+' / '+read(rate,p.value)).join('，'));
}

function contributionBand(model, question, read) {
  const values = question.result.figure.data;
  if (values.length < 2 || values.some(([label]) => labelWidth(label) > 228)) return '';
  let x = 31;
  const band = values.map(([label, value]) => {
    const width = value / question.result.figure.whole * 792;
    const segment = area(x,106,width,76,'ce-mark ce-part'+toneFor(model,label)+partEdge);
    x+=width;
    return segment;
  }).join('');
  const stride = 49;
  const keys = values.map(([label, value], index) => {
    const y = 240 + index*stride;
    return area(31,y-16,13,13,'ce-mark'+toneFor(model,label))+
      tx(58,y,label,'ce-plot-label')+
      tx(540,y,format(value)+' '+model.table.unit,'ce-plot-read','end')+
      tx(823,y,read(question,question.map.get(label))+'%','ce-plot-read','end');
  }).join('');
  return plot('contribution','<span>'+h(question.label)+'</span><span>'+h(question.result.figure.wholeLabel)+'</span>',
    '0 0 860 '+(221+values.length*stride),shape('mark',0,band,'left')+shape('readout',1,keys),'sequence',
    question.label+'。'+values.map(([label,value])=>label+' '+format(value)+model.table.unit+'，占'+read(question,question.map.get(label))+'%').join('；'));
}

function incrementBridge(model, rows, notable, focus) {
  const changes = [...rows].sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
  if(focus)changes.sort((a,b)=>Number(focus.members.has(a.label))-Number(focus.members.has(b.label)));
  const net = model.table.whole[1] - model.table.whole[0];
  let running = 0;
  const runs = changes.map(({label,value}) => {
    const prior = running;
    running += value;
    return {label, value, prior, to: running};
  });
  runs.push({label:'合计',value:net,prior:0,to:net});
  const numbers = runs.flatMap(row => [row.prior,row.to]);
  const min = Math.min(0,...numbers), max = Math.max(0,...numbers), span = max - min;
  if (!(span > 0) || !Number.isFinite(span)) return '';
  const wide = 1132, step = 1032/runs.length;
  if(runs.some(row=>labelWidth(row.label)>step-10))return '';
  const y = value => (focus?277:257) - (value-min)/span*187;
  const bar = Math.min(105, step*.57);
  const start = 52;
  const marks = runs.map(({label,value,prior,to},i) => {
    const isNet = i===runs.length-1, hi = Math.min(y(prior),y(to));
    const pos = start+step*(i+.5);
    const connector = i?line(pos-step+bar/2,y(runs[i-1].to),pos-bar/2,y(runs[i-1].to),'ce-step-connector'):'';
    const color = isNet?' tone-total':notable&&notable!==label?' tone-neutral':toneFor(model,label);
    const tone = color + (value<0?' ce-negative':'');
    const mark = area(pos-bar/2,hi,bar,Math.abs(y(prior)-y(to)),'ce-mark'+tone);
    const zero = value===0?dot(pos,y(to),3.5,'ce-mark'+color):'';
    return tx(pos,focus?325:305,label,'ce-plot-label','middle')+
      shape('mark',i,connector+mark+zero,value<0?'top':'bottom',label)+
      shape('readout',i,tx(pos,hi-13,signed(value),'ce-plot-read'+tone,'middle'));
  }).join('');
  const count = focus?.members.size||0;
  const group = count>0?(()=>{
    const left=start+(runs.length-count-1)*step+12;
    const right=start+(runs.length-1)*step-12;
    const caption = focus.label+' '+signed(focus.value);
    if(labelWidth(caption)>right-left&&count===1)return '';
    return shape('readout',runs.length-1,
      '<path d="M'+left+' 54v-9H'+right+'v9" class="ce-group-bracket"/>'+
      tx((left+right)/2,33,caption,'ce-group-label','middle'));
  })():'';
  const baseline=line(44,y(0),wide-24,y(0),'ce-axis')+tx(34,y(0)+5,'0','ce-plot-axis','end');
  return plot('increment-bridge','<span>净增减如何累加</span><span>'+h(model.table.unit)+'</span>',
    '0 0 '+wide+(focus?' 350':' 328'),baseline+marks+group,'cascade',
    '各项净变化（'+model.table.unit+'）。'+runs.map(row=>row.label+' '+signed(row.value)).join('，'));
}

module.exports = {closedPair,profile,columns,scaleRate,contributionBand,incrementBridge,signed,format,labelWidth};

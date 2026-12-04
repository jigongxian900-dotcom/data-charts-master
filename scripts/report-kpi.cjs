'use strict';

const assert = require('node:assert/strict');
const {h,n} = require('./editorial-charts.cjs');

const hasName = value => typeof value==='string'&&value.trim()!=='';
const named = rows => rows.every(([label])=>hasName(label));
const labels = rows => rows.map(([label,value])=>label+' '+n(value)).join('，');
const svg = (height,description,body) => '<svg viewBox="0 0 270 '+height+'" role="img" aria-label="'+h(description)+'">'+body+'</svg>';
const text = (x,y,value,anchor='start') => '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'">'+h(value)+'</text>';
const path = (d,cls,draw=false) => '<path d="'+d+'" class="'+cls+'"'+(draw?' data-jee-draw pathLength="1"':'')+'/>';
const circle = (x,y,r) => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" class="rk-dot"/>';
const rect = (x,y,w,height,cls) => '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+height+'" class="'+cls+'"/>';

function timeline(fig) {
  const {data,start=0,end}=fig;
  assert.ok(Number.isFinite(start)&&Number.isFinite(end)&&end>start,'An event strip needs real bounds');
  assert.ok(Array.isArray(data)&&data.length>0&&named(data)&&data.every(([,v],i)=>Number.isFinite(v)&&v>=start&&v<=end&&(!i||v>=data[i-1][1])),'Sort the events within the range');
  const x = v => 13+(v-start)/(end-start)*244;
  const roomy=data.length<=3&&data.every(([,value],i)=>!i||x(value)-x(data[i-1][1])>38);
  const direct=roomy?data.map(([label,v])=>text(x(v),12,label,x(v)>242?'end':x(v)<28?'start':'middle')).join(''):'';
  return {read:n(data.length),graphic:svg(61,labels(data),
    path('M13 25H257','rk-reference')+data.map(([,v])=>circle(x(v),25,3.7)).join('')+direct+
    text(13,53,fig.startLabel??n(start))+text(257,53,fig.endLabel??n(end),'end'))};
}

function tally(fig) {
  const {data}=fig;
  assert.ok(Array.isArray(data)&&data.length===2&&named(data)&&data.every(([,v])=>Number.isInteger(v)&&v>=0&&v<=12),'Use two actual integer counts, up to 12 per row');
  const rows=data.map(([label,value],i)=>{
    const y=15+i*27;
    return text(0,y+4,label)+Array.from({length:value},(_,j)=>
      path('M'+(97+12*j)+' '+(y-6)+'v12',i?'rk-alt':'rk-ink')).join('')+text(266,y+4,n(value),'end');
  }).join('');
  return {read:data.map(([,v])=>n(v)).join('∶'),graphic:svg(60,labels(data),rows)};
}

function pair(fig) {
  const {data}=fig;
  assert.ok(Array.isArray(data)&&data.length===2&&named(data)&&data.every(([,v])=>Number.isFinite(v)&&v>=0),'Use two comparable nonnegative values');
  const max=Math.max(...data.map(([,v])=>v))||1, unit=fig.unit||'';
  const rows = data.map(([label, value], index) => {
    const length = value / max * 100;
    return '<span class="rk-pair-period">' + h(label) + '</span>' +
      '<span class="rk-pair-track" aria-hidden="true"><span class="rk-pair-mark"' +
      (index ? ' data-current' : '') + ' style="inline-size:' + length + '%"></span></span>' +
      '<span class="rk-pair-value">' + h(n(value)) + '</span>';
  }).join('');
  return {read:n(data[1][1]),unit,graphic:'<div class="rk-pair">'+rows+'</div>'};
}

function share(fig) {
  const {part,total}=fig;
  assert.ok(Number.isFinite(total)&&total>0&&Number.isFinite(part)&&part>=0&&part<=total,'Use a known positive denominator and a part of it');
  const rate=part/total*100;
  return {read:n(rate),unit:'%',graphic:svg(60,(fig.partLabel||'分项')+' '+n(part)+' / '+n(total),
    rect(2,13,266,10,'rk-track')+rect(2,13,266*rate/100,10,'rk-fill')+
    text(2,47,n(part)+' / '+n(total)+(fig.unit?' '+fig.unit:'')))};
}

function trend(fig) {
  const {data}=fig;
  assert.ok(Array.isArray(data)&&data.length>=2&&named(data)&&data.every(([,v])=>v===null||Number.isFinite(v)),'Use a series of number or missing values');
  const observed=data.filter(([,v])=>v!==null);
  assert.ok(observed.length>=2&&data.at(-1)[1]!==null,'At least two observations and a current value are required');
  const values=observed.map(([,v])=>v), lo=Math.min(...values),hi=Math.max(...values),range=hi-lo;
  const x=i=>8+i/(data.length-1)*252, y=v=>range?42-(v-lo)/range*33:25;
  let d='',connected=false;
  for(const [i,[,v]] of data.entries()){
    if(v===null){connected=false;continue;}
    d+=(connected?'L':'M')+x(i)+' '+y(v);
    connected=true;
  }
  const last=data.at(-1)[1];
  return {read:n(last),unit:fig.unit,graphic:svg(49,labels(observed)+(fig.unit?' '+fig.unit:''),
    path(d,'rk-trend',true)+'<g data-jee-read>'+circle(x(data.length-1),y(last),3.3)+'</g>')+
    '<div class="rk-mini-dates"><span>'+h(data[0][0])+'</span><span>'+h(data.at(-1)[0])+'</span></div>'};
}

function periodColumns(fig) {
  const {data} = fig;
  assert.ok(Array.isArray(data) && data.length >= 2 && data.length <= 20 && data.every(row =>
    Array.isArray(row) && row.length === 2 && hasName(row[0]) && (row[1] === null || Number.isFinite(row[1]))),
  'Supply 2–20 labeled periods with numeric values or null');
  const last = data.at(-1)[1];
  assert.ok(last !== null, 'The current KPI observation must be available');
  const values = data.filter(([, value]) => value !== null).map(([, value]) => value);
  const lo = Math.min(0, ...values), hi = Math.max(0, ...values);
  const y = value => hi === lo ? 24 : 44 - (value - lo) / (hi - lo) * 40;
  const zero = y(0);
  const step = 254 / data.length;
  const barWidth = Math.min(36, step * .64);
  const marks = data.map(([, value], i) => {
    const x = 8 + step * (i + .5);
    if (value === null) return '<path data-mini-missing="true" d="M'+(x-3)+' '+(zero+3)+'l6 -6" class="rk-missing"/>';
    if (value === 0) return '<circle data-mini-zero="true" cx="'+x+'" cy="'+zero+'" r="2.5" class="rk-dot"/>';
    return rect(x-barWidth/2, Math.min(y(value),zero), barWidth, Math.abs(y(value)-zero),
      i === data.length-1 ? 'rk-fill' : 'rk-fill-alt');
  }).join('');
  const description = data.map(([date,value]) => date+' '+(value===null ? '缺报' : n(value))).join('，');
  return {read:n(last),unit:fig.unit,graphic:svg(49,description,
    path('M2 '+zero+'H268','rk-reference')+marks)+
    '<div class="rk-mini-dates"><span>'+h(data[0][0])+'</span><span>'+h(data.at(-1)[0])+'</span></div>'};
}

function goal(fig) {
  const {actual,target,direction,referenceLabel='目标',maximum=Math.max(actual,target)*1.1} = fig;
  assert.ok((direction === 'higher' || direction === 'lower') && hasName(referenceLabel) &&
    Number.isFinite(actual) && actual >= 0 && Number.isFinite(target) && target > 0 &&
    Number.isFinite(maximum) && maximum >= Math.max(actual,target), 'Use a nonnegative actual, a positive target and an explicit direction');
  const width = 258, gap = actual - target;
  const state = gap === 0 ? '与基准持平' : direction === 'higher' ? (gap > 0 ? '达到' : '低于') : (gap < 0 ? '低于' : '超过');
  const reference = referenceLabel+' '+n(target)+(fig.unit||'');
  const scale = value => 6 + width * value / maximum;
  const targetX = scale(target);
  return {read:n(actual),unit:fig.unit,graphic:svg(30,'实际 '+n(actual)+(fig.unit||'')+'，'+reference,
    rect(6,11,width,10,'rk-track')+rect(6,11,scale(actual)-6,10,'rk-fill')+
    path('M'+targetX+' 4V27','rk-target'))+
    '<div class="rk-mini-dates"><span>'+h(reference)+'</span><span>'+h(state)+'</span></div>'};
}

function value(fig) {
  assert.ok(Number.isFinite(fig.value), 'Use an observed numeric KPI value');
  return {read:n(fig.value),unit:fig.unit};
}

const types={value,timeline,tally,pair,share,trend,columns:periodColumns,goal};
function renderKpis(items, label = '补充读数') {
  assert.ok(Array.isArray(items)&&items.length>=2&&items.length<=4,'Use a row of two to four different readings');
  const emphasized = items.filter(item => item.emphasis === true);
  assert.ok(emphasized.length <= 1, 'Choose one leading KPI or keep peers equal');
  const columns = emphasized.length
    ? ' style="--rk-columns:' + items.map(item => item.emphasis === true ? 'minmax(0,1.4fr)' : 'minmax(0,1fr)').join(' ') + '"'
    : '';
  return '<aside class="report-kpis" aria-label="'+h(label)+'" data-count="'+items.length+'"'+columns+'>'+
    items.map((item,i)=>{
      assert.ok(hasName(item.label)&&hasName(item.context),'Every KPI needs a label and reading context');
      assert.ok(Object.hasOwn(types,item.kind),'Choose a supported KPI reading');
      const {read,unit,graphic}=types[item.kind](item);
      const emphasis = item.emphasis === true ? ' data-emphasis="true"' : '';
      const miniChart = graphic
        ? '<div class="rk-graphic" data-jee-proof style="--jee-start:'+(80+i*80)+'ms;--jee-travel:550ms">'+graphic+'</div>'
        : '';
      return '<section class="report-kpi" data-kpi="'+h(item.kind)+'"'+emphasis+'><h3>'+h(item.label)+'</h3>'+
        '<p class="rk-reading"><strong>'+h(read)+'</strong>'+
        ((unit??item.valueUnit)?'<span>'+h(unit??item.valueUnit)+'</span>':'')+
        '</p>'+miniChart+'<p class="rk-context">'+h(item.context)+'</p></section>';
    }).join('')+'</aside>';
}

module.exports = {renderKpis};

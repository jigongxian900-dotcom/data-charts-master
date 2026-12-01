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
  const rows=data.map(([label,value],i)=>{
    const y=15+i*27;
    return text(0,y+4,label)+rect(82,y-4,114,8,'rk-track')+
      rect(82,y-4,value/max*114,8,i?'rk-fill':'rk-fill-alt')+text(268,y+4,n(value)+unit,'end');
  }).join('');
  return {read:n(data[1][1]),unit,graphic:svg(60,labels(data)+' '+unit,rows)};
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
  return {read:n(last),unit:fig.unit,graphic:svg(65,labels(observed)+(fig.unit?' '+fig.unit:''),
    path(d,'rk-trend',true)+circle(x(data.length-1),y(last),3.3)+text(2,60,data[0][0])+text(268,60,data.at(-1)[0],'end'))};
}

const types={timeline,tally,pair,share,trend};
function renderKpis(items) {
  assert.ok(Array.isArray(items)&&items.length>=2&&items.length<=4,'Use a row of two to four different readings');
  return '<aside class="report-kpis" aria-label="补充读数" data-count="'+items.length+'">'+
    items.map((item,i)=>{
      assert.ok(hasName(item.label)&&hasName(item.context),'Every KPI needs a label and reading context');
      assert.ok(Object.hasOwn(types,item.kind),'Choose a supported KPI reading');
      const {read,unit,graphic}=types[item.kind](item);
      return '<section class="report-kpi" data-kpi="'+h(item.kind)+'"><h3>'+h(item.label)+'</h3>'+
        '<p class="rk-reading"><strong>'+h(read)+'</strong>'+
        ((unit??item.valueUnit)?'<span>'+h(unit??item.valueUnit)+'</span>':'')+
        '</p><div class="rk-graphic" data-jee-proof style="--jee-start:'+(80+i*80)+'ms;--jee-travel:550ms">'+graphic+
        '</div><p class="rk-context">'+h(item.context)+'</p></section>';
    }).join('')+'</aside>';
}

module.exports = {renderKpis};

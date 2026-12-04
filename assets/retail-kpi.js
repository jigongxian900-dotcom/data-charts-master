'use strict';
const dataset=JSON.parse(document.getElementById('retail-source').textContent);
const weeks=dataset.weeks;
const app=document.getElementById('top');
const number=new Intl.NumberFormat('zh-CN',{maximumFractionDigits:2});
const n=(v)=>number.format(v);
const fixed=(v,d=1)=>v.toFixed(d);
const abbr=(cents)=>fixed(cents/1000000,2)+' 万';
const pounds=(cents)=>'£'+new Intl.NumberFormat('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2}).format(cents/100);
const md=date=>date.slice(5).replace('-','/');
const range=(part)=>md(part[0].start)+'–'+md(part.at(-1).end);
const signed=(v,d=1)=>(v>0?'+':'')+fixed(v,d);
const change=(now,before)=>100*(now/before-1);
const markets={'United Kingdom':'英国',Germany:'德国',France:'法国',Other:'其他市场'};
const designs={
  brief:{label:'商情简报',subtitle:'冷白与钴蓝',series:'line',attribution:'bridge'},
  print:{label:'铜版图录',subtitle:'纸面与棕红',series:'columns',attribution:'structure'},
  pulse:{label:'夜班监控',subtitle:'蓝黑与青柠',series:'rails',attribution:'bridge'},
};
const state={design:'brief',period:8,grain:'week',basis:'index',selected:null};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sum=(items,key)=>items.reduce((v,item)=>v+item[key],0);
function aggregate(items) {
  const amount=sum(items,'amount'),orders=sum(items,'orders'),unknown=sum(items,'unknown');
  return {amount,orders,unknown,aov:amount/orders,coverage:100*unknown/amount,
    markets:Object.fromEntries(Object.keys(markets).map(k=>[k,items.reduce((v,w)=>v+w.markets[k],0)]))};
}
function blocks(){
  const current=weeks.slice(state.period,state.period+4),prior=weeks.slice(state.period-4,state.period);
  return {current,prior,now:aggregate(current),before:aggregate(prior),full:[...prior,...current]};
}
const text=(x,y,v,css='',anchor='start')=>`<text x="${x}" y="${y}" class="${css}" text-anchor="${anchor}">${esc(v)}</text>`;
const line=(x1,y1,x2,y2,css='axis')=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${css}"/>`;
const rect=(x,y,w,h,css)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${css}"/>`;
const dot=(x,y,r,css='point')=>`<circle cx="${x}" cy="${y}" r="${r}" class="${css}"/>`;
const path=(data,css)=>`<path class="${css}" d="${data}"/>`;
const plot=(w,h,label,body,css='plot')=>`<svg viewBox="0 0 ${w} ${h}" class="${css}" role="img" aria-label="${esc(label)}">${body}</svg>`;
function trace(values,x,y){
  return values.map((v,i)=>v===null?'':((i&&values[i-1]!==null?'L':'M')+x(i)+' '+y(v))).join(' ');
}
const beat=(markup,at,css='appear')=>`<g class="${css}" style="--at:${at}s">${markup}</g>`;
const button=(key,val,caption)=>`<button type="button" data-setting="${key}" data-value="${val}" aria-pressed="${state[key]===val}">${caption}</button>`;

function spark(metric,current,prior){
  const values=current.map(w=>metric.read(w));
  const baseline=prior.map(w=>metric.read(w));
  const max=Math.max(...values,...baseline);
  const left=10,right=310,bottom=47;
  const minimum=metric.key==='aov'&&designs[state.design].series!=='columns'?Math.min(...values,...baseline,metric.previous)*.97:0;
  const x=i=>left+(right-left)*i/(values.length-1), y=v=>bottom-(v-minimum)/(max-minimum||1)*36;
  if(metric.key==='coverage'){
    const rate=metric.value, width=310*rate/100;
    return plot(330,57,'本期顾客编号缺失金额占全部记账额的比例',
      rect(10,17,310,14,'context')+rect(10,17,width,14,'alert')+
      line(10+310*metric.previous/100,9,10+310*metric.previous/100,38,'guide')+
      line(10,42,320,42)+'<title>细线为前四周占比，色块为本期缺标金额占比</title>','mini');
  }
  if(metric.key==='orders'||designs[state.design].series==='columns'){
    return plot(330,57,metric.label+' · 本期四周，零起点柱',
      line(10,bottom,320,bottom)+values.map((v,i)=>rect(21+i*79,y(v),51,bottom-y(v),i===3?'solid':'context')).join(''),'mini');
  }
  const previous=metric.key==='amount'?path(trace(baseline,x,y),'past'):'';
  const baselineRule=metric.key==='aov'?line(left,y(metric.previous),right,y(metric.previous),'guide'):'';
  return plot(330,57,metric.label+' · 本期四周',
    previous+baselineRule+path(trace(values,x,y),'stroke')+dot(x(3),y(values[3]),4,'focus'),'mini');
}
function kpis(set){
  const {now,before,current,prior}=set;
  const metrics=[
    {key:'amount',label:'正向商品记账额',unit:'万英镑',format:v=>fixed(v/1000000,2),read:w=>w.amount,hint:'四个周值 · 虚线为前四周同周序'},
    {key:'orders',label:'正向订单',unit:'单',format:n,read:w=>w.orders,hint:'四个周值 · 统一从零'},
    {key:'aov',label:'单均记账额',unit:'英镑／单',format:v=>fixed(v/100,2),read:w=>w.amount/w.orders,hint:'局部线尺度 · 虚线为前四周单均'},
    {key:'coverage',label:'顾客编号缺失金额占比',unit:'%',format:v=>fixed(v,2),read:w=>100*w.unknown/w.amount,hint:'色段为本期占比 · 刻线为前四周'},
  ];
  return metrics.map((m,i)=>{
    const value=now[m.key],previous=before[m.key],coverage=m.key==='coverage';
    const delta=coverage?signed(value-previous,2)+' 个百分点':signed(change(value,previous))+'%';
    const point=coverage||m.key==='aov';
    const hint=state.design==='print'&&!coverage?'四个周值 · 统一从零':m.hint;
    return `<article class="metric ${i===0?'primary':''}" data-metric="${m.key}"><h2>${m.label}</h2>
      <p class="read"><strong>${m.format(value)}</strong><small>${m.unit}</small></p>
      <div class="compare-value"><span class="change ${point?'attention':''}">${delta}</span>比前四周</div>
      ${spark({...m,value,previous},current,prior)}<div class="mini-cap">${hint}</div></article>`;
  }).join('');
}
function drivers(set){
  return Object.keys(markets).map(key=>({
    key,name:markets[key],before:set.before.markets[key],now:set.now.markets[key],
    delta:set.now.markets[key]-set.before.markets[key],
  })).sort((a,b)=>b.delta-a.delta);
}
function readout(record){
  const time=record.date?md(record.date):md(record.start)+'–'+md(record.end);
  return record.amount===null?time+' · 源表没有符合当前口径的正向记录':
    `${time} · ${pounds(record.amount)} · ${n(record.orders)} 单`;
}
function oneTrend(set){
  const items=state.grain==='week'?set.full:set.current.flatMap(w=>w.days);
  const values=items.map(row=>row.amount);
  const valid=values.map((val,i)=>[val,i]).filter(([v])=>v!==null);
  const max=Math.max(...valid.map(([v])=>v));
  const high=valid.find(([v])=>v===max)[1],last=valid.at(-1)[1];
  const domain=Math.ceil(max/(state.grain==='week'?5000000:2500000))*(state.grain==='week'?5000000:2500000);
  const x=i=>76+i*889/(items.length-1),y=v=>263-v*193/domain;
  const currentStart=state.grain==='week'?4:0;
  const highlight=x(currentStart)-(x(1)-x(0))*.45;
  const tickIndex=state.grain==='week'?items.map((_,i)=>i):[0,7,14,21,27];
  const hasStarts=state.grain==='week';
  const selected=state.selected===null?high:state.selected;
  const axis=[0,domain/2,domain].map(t=>line(68,y(t),76,y(t))+text(60,y(t)+5,n(t/1000000),'muted','end')).join('');
  const peakAnchor=x(high)>=890?'end':'start';
  const peakCopy=high!==last?beat(text(x(high)+(peakAnchor==='end'?-8:8),y(max)-18,'峰值 '+abbr(max),'em',peakAnchor),.94):'';
  const chunk=values.map((v,i)=>[v,i]).filter(([v])=>v!==null);
  const mark=chunk.map(([v,i])=>beat(dot(x(i),y(v),i===selected?6:i===high?5:2.5,i===selected?'focus':'point'),.92*i/(items.length-1))).join('');
  const style=designs[state.design].series;
  const main=style==='columns'?chunk.map(([v,i])=>rect(x(i)-(items.length>10?5:12),y(v),items.length>10?10:24,263-y(v),i>=currentStart?'market-alt-light':'context')).join('')+
      path(trace(values,x,y),'stroke trace'):style==='rails'?
        chunk.map(([v,i])=>line(x(i),263,x(i),y(v),'guide')).join('')+path(trace(values,x,y),'stroke trace'):path(trace(values,x,y),'stroke trace');
  const svg=plot(1120,315,'正向商品记账额，每点对应一个真实时段',
    (hasStarts?rect(highlight,34,985-highlight,229,'context'):'')+
    text(76,21,'万英镑','muted')+(hasStarts?text(highlight+12,54,'本期四周','muted'):'')+
    line(76,263,981,263)+axis+main+mark+peakCopy+
    beat(line(x(last)+6,y(values[last]),997,y(values[last]),'guide')+text(1008,y(values[last])+5,abbr(values[last]),'em'),1.02)+
    tickIndex.map(i=>text(x(i),288,md(items[i].start??items[i].date),'muted','middle')).join(''));
  return `<section id="trend" class="analysis panel"><header><div><div class="kicker">单图 · 正向商品记账额</div><h2>把峰值放回发生的时间</h2>
    <p class="note">${state.grain==='week'?'前四周与本期按连续日历排列，色块标本期。':'日线保留自然日期。没有符合口径的日期留断口。'}</p></div>
    <div class="toolbar"><div class="tabs" role="group" aria-label="趋势粒度">${button('grain','week','按周')}${button('grain','day','按日')}</div><button type="button" data-replay>播放证据</button></div></header>
    <figure>${svg}</figure><div class="annotation"><label for="datum">查一个时点</label><select id="datum">
      ${items.map((row,i)=>`<option value="${i}" ${i===selected?'selected':''}>${esc(row.date?md(row.date):md(row.start)+'–'+md(row.end))}</option>`).join('')}
    </select><output id="detail" aria-live="polite">${esc(readout(items[selected]))}</output></div></section>`;
}
function multiples(set){
  const all=Object.keys(markets).map(key=>{
    const amounts=set.full.map(w=>w.markets[key]);
    return {key,amounts,series:state.basis==='amount'?amounts:amounts.map(v=>amounts[0]>0?v/amounts[0]*100:null)};
  });
  const ceiling=state.basis==='amount'?Math.max(...weeks.flatMap(w=>Object.values(w.markets))):Math.max(...all.flatMap(row=>row.series).filter(v=>v!==null));
  const step=state.basis==='amount'?5000000:50;
  const ymax=Math.ceil(ceiling/step)*step;
  const x=i=>10+113*i,y=v=>66-57*v/ymax;
  const unit=state.basis==='amount'?'万英镑':'指数';
  const domain=state.basis==='amount'?fixed(ymax/1000000,0):n(ymax);
  const marketRows=all.map(row=>{
    const terminal=row.series.at(-1);
    const figure=plot(827,77,markets[row.key]+'的八周读数',
      (state.basis==='index'?line(10,y(100),x(7),y(100),'guide'):line(10,66,x(7),66))+
      path(trace(row.series,x,y),'stroke trace')+
      (terminal!==null?beat(dot(x(7),y(terminal),4,'focus'),.95):''));
    return `<div class="trend-row"><div><h3>${markets[row.key]}</h3><p>${abbr(set.now.markets[row.key])}英镑 · 本期四周</p></div>
    ${figure}<div class="terminal"><strong>${terminal===null?'基期为零':state.basis==='amount'?abbr(terminal)+'英镑':fixed(terminal,1)}</strong>
    <p>${state.basis==='amount'?'末周记账额':'末周指数 · '+abbr(row.amounts.at(-1))+'英镑'}</p></div></div>`;
  }).join('');
  const dates=plot(827,30,'共同周轴',[0,2,4,7].map(i=>
    text(x(i),19,md(set.full[i].start),'muted',i===0?'start':i===7?'end':'middle')).join(''));
  return `<section id="compare" class="analysis panel"><header><div><div class="kicker">多趋势 · 市场分面</div><h2>同一把尺，对照四个市场</h2>
    <p class="note">${range(set.full)} · 每个市场一条线，末周实际读数在右侧。</p></div>
    <div class="toolbar"><div class="tabs" role="group" aria-label="市场比较标尺">${button('basis','index','基准周＝100')}${button('basis','amount','绝对金额')}</div>
    <button type="button" data-replay>播放走势</button></div></header>
    <p class="fig-note shared-scale">四行共用 0–${domain} ${unit}${state.basis==='index'?' · 第一周＝100，虚线为基准。':' · 与右栏末周的金额读数同口径。'}</p>
    <div class="rows">${marketRows}<div class="axis-row"><span></span>${dates}<p>周起始日</p></div></div></section>`;
}
function bridge(set,rows){
  let current=set.before.amount;
  const steps=[{name:'前四周',start:0,end:current,total:true},...rows.map(r=>{
    const start=current;current+=r.delta;
    return {name:r.name,start,end:current};
  }),{name:'本期四周',start:0,end:set.now.amount,total:true}];
  const scaleX=amount=>145+330*amount/Math.max(...steps.map(val=>Math.max(val.start,val.end)));
  const y=i=>34+i*40;
  return plot(620,277,'正向商品记账额前值、各市场增减和后值',
    line(scaleX(0),14,scaleX(0),245)+steps.map((v,i)=>{
      const delta=v.end-v.start, x=scaleX(Math.min(v.start,v.end));
      const width=Math.abs(scaleX(v.end)-scaleX(v.start)), at=.10+i*.12;
      const previous=i&&!v.total?line(scaleX(v.start),y(i-1)+9,scaleX(v.start),y(i)-9,'guide'):'';
      const bar=rect(x,y(i)-8,width||1,16,v.total?'context':delta<0?'alert':'solid');
      return text(4,y(i)+5,v.name,v.total?'':'muted')+previous+
        beat(bar,at,'growth'+(delta<0?' reverse':''))+beat(text(600,y(i)+5,(v.total?'':delta>=0?'+':'−')+abbr(Math.abs(delta)),v.total?'em':'','end'),at+.27);
    }).join('')+text(600,266,'万英镑','muted','end'));
}
function structure(set){
  const max=Math.max(set.now.amount,set.before.amount),x0=112,span=460;
  const earlier=set.before.markets,later=set.now.markets;
  const ink=['solid','market-alt','market-alt-light','context'];
  const legend=Object.values(markets).map((name,i)=>rect(112+i*119,182,12,12,ink[i])+text(132+i*119,192,name,'muted')).join('');
  return plot(620,216,'前四周和本期的金额构成，同一零线',
    [[earlier,'前四周'],[later,'本期四周']].map(([data,label],i)=>{
      let x=x0;
      const marks=Object.keys(markets).map((key,j)=>{
        const w=span*data[key]/max,start=x;
        x+=w;
        return beat(rect(start,42+73*i,w,30,ink[j])+
          (j?line(start,42+73*i,start,72+73*i):''),.12+j*.12,'growth');
      }).join('');
      return text(2,65+73*i,label)+marks+text(601,65+73*i,abbr(Object.values(data).reduce((a,b)=>a+b,0)),'em','end');
    }).join('')+text(112,166,'同一零基线 · 万英镑','muted')+legend);
}
function explain(set,rows){
  const formatDelta=d=>(d>=0?'+':'−')+abbr(Math.abs(d));
  const table=`<table class="rank"><thead><tr><th scope="col">市场</th><th scope="col">本期 · 英镑</th><th scope="col">本期占比</th><th scope="col">四周增减</th></tr></thead><tbody>
  ${rows.map(r=>{const share=100*r.now/set.now.amount;return `<tr><th scope="row">${r.name}</th><td>${abbr(r.now)}</td><td class="amount-cell">${fixed(share,1)}%
  <svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true">${rect(0,0,100,8,'context')}${rect(0,0,share,8,r.key===rows[0].key?'solid':'market-alt')}</svg>
  </td><td>${formatDelta(r.delta)}</td></tr>`;}).join('')}</tbody></table>`;
  const isStructure=designs[state.design].attribution==='structure';
  const total=set.now.amount-set.before.amount;
  return `<section id="drivers" class="analysis panel"><header><div><div class="kicker">组合图 · ${isStructure?'量级与构成':'起点、分项与结果'}</div>
    <h2>${total>=0?'多出的':'减少的'} ${abbr(Math.abs(total))}英镑从哪来</h2>
    <p class="note">${isStructure?'左图看市场组合的整体轮廓，右表核对各项实际金额、占比与增减。':'前四周金额加各市场增减，等于本期金额。右表同时给规模、占比及增量。'}</p></div>
    <button type="button" data-replay>播放组合图</button></header>
    <div class="linked"><figure>${isStructure?structure(set):bridge(set,rows)}</figure>${table}</div>
    <p class="fig-note">按便士对账，图面金额四舍五入至万英镑的两位小数。</p></section>`;
}
function render(focus){
  const set=blocks(),marketRows=drivers(set),lead=marketRows[0];
  document.body.dataset.design=state.design;
  app.innerHTML=`<header class="hero"><div><div class="kicker">经营图集 · ${designs[state.design].subtitle} · 2011</div>
    <h1>旺季的四周</h1><p>追踪记账额、订单与识别覆盖，定位增量落在哪个市场。</p></div>
    <div class="control"><label>观察期间 <select id="period"><option value="8" ${state.period===8?'selected':''}>10/31–11/27</option><option value="4" ${state.period===4?'selected':''}>10/03–10/30</option></select></label>
    <div class="variants" role="group" aria-label="成品设计方向">${Object.entries(designs).map(([key,design])=>button('design',key,design.label)).join('')}</div></div></header>
    <div class="quick"><strong>${range(set.current)} 比 ${range(set.prior)} · ${lead.delta>0?lead.name+'增量居首':'先查看各市场变化'}</strong>
    <a class="cta" href="#drivers">查看增量来源 ↓</a></div>
    <section class="cards" aria-label="本期四个关键读数">${kpis(set)}</section>
    ${oneTrend(set)}${multiples(set)}${explain(set,marketRows)}
    <details class="source"><summary>样本口径与原始周表</summary><p>每段四个完整自然周。金额为正向数量×单价，只包含符合商品编码口径的非取消发票项。订单按正向发票号去重；单均为金额除以订单数。顾客编号缺失占比以正向金额作分母。缺失顾客编号说明覆盖，源表无符合口径的日记录单独标示。</p>
    <p>市场按英国、德国、法国、其余市场互斥归组。单位为英镑，按便士对账。共扫得符合条件的正向明细 ${n(dataset.positive_rows)} 行。 <button type="button" data-download>下载周表 JSON</button></p></details>`;
  if(focus)app.querySelector(focus)?.focus({preventScroll:true});
}
app.addEventListener('change',event=>{
  const id=event.target.id;
  if(id==='period'){state.period=Number(event.target.value);state.selected=null;render('#period');}
  if(id==='datum'){state.selected=Number(event.target.value);render('#datum');}
});
app.addEventListener('click',event=>{
  const el=event.target.closest('button');
  if(!el)return;
  if(el.hasAttribute('data-replay')){
    const panel=el.closest('.panel');
    panel.classList.remove('playing');
    void panel.offsetWidth;
    panel.classList.add('playing');
    return;
  }
  if(el.hasAttribute('data-download')){
    const link=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(dataset,null,2)],{type:'application/json'}));
    link.href=url;link.download='retail-weeks.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;
  }
  const {setting,value}=el.dataset;
  if(setting){
    state[setting]=value;
    if(setting==='grain')state.selected=null;
    render('[data-setting="'+setting+'"][data-value="'+value+'"]');
  }
});
render();

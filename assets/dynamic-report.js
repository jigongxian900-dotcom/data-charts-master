const byId = id => document.getElementById(id);
const model = JSON.parse(byId('report-model').textContent);
const rows = model.rows;
const members = new Map(rows.map(row => [row.id,row]));
const rank = byId('rank');
const scatter = byId('scatter');
const growth = byId('growth-plot');
const buttons = [...document.querySelectorAll('[data-measure]')];
const compare = byId('compare');
const number = new Intl.NumberFormat('zh-CN',{maximumFractionDigits:2});
const svgNS = 'http://www.w3.org/2000/svg';
const measures = {
  gap:{label:'目标缺口',unit:model.unit,hint:'差额＝目标－实际，按缺口从大到小排。'},
  contribution:{label:'同比增量',unit:model.unit,hint:'本期与上年同期的营业额差，按增量排序。'},
  sameStoreGrowth:{label:'同店同比',unit:'%',hint:'从降幅最大到增幅最大，逐市场查看同店表现。'}
};
const valueText = (value,unit='',signed=false) =>
  value===null ? '未报' : (signed&&value>0?'+':'')+number.format(value)+(unit==='%'?'%':'');

const left = 125;
const right = 687;
const firstY = 44;
const rowHeight = 37;
const ranked = new Map();
const points = new Map();
const steps = new Map();
let active = 'gap';
let selected = model.initial;
let reference = null;
let rankAxis;
let ordered;

function node(parent, tag, attrs={}, value) {
  const el=document.createElementNS(svgNS,tag);
  for (const [key, val] of Object.entries(attrs)) el.setAttribute(key,val);
  if (value!==undefined) el.textContent=value;
  parent.append(el);
  return el;
}

function extent(values,start,end,suggestedSteps=4) {
  const known=values.filter(Number.isFinite);
  const least=Math.min(0,...known),most=Math.max(0,...known);
  const span=most-least || 1;
  const size=span/suggestedSteps;
  const mag=10**Math.floor(Math.log10(size));
  const step=[1,2,2.5,5,10].find(n=>n*mag>=size)*mag;
  const lower=Math.floor(least/step),upper=Math.ceil(most/step)||(!lower?1:0);
  const valuesOnAxis=Array.from({length:upper-lower+1},(_,i)=>(lower+i)*step);
  const scale=value=>start+(end-start)*(value-lower*step)/((upper-lower)*step);
  return {scale,ticks:valuesOnAxis,get zero(){return scale(0)}};
}

function wireGroup(el,id) {
  el.addEventListener('click',()=>choose(id));
  el.addEventListener('keydown',e=>{
    if (e.key==='Enter'||e.key===' ') {
      e.preventDefault();
      choose(id);
    }
  });
}

function buildRank() {
  const viewHeight=firstY+rows.length*rowHeight+24;
  rank.setAttribute('viewBox',`0 0 760 ${viewHeight}`);
  rank.style.aspectRatio=`760 / ${viewHeight}`;
  rankAxis=node(rank,'g',{'aria-hidden':'true'});
  for (const row of rows) {
    const g=node(rank,'g',{'class':'rank-row',role:'button',tabindex:0,'data-market':row.id});
    node(g,'rect',{x:0,y:-15,width:760,height:33,class:'row-bg'});
    node(g,'text',{x:19,y:5,'class':'row-label'},row.name);
    const bar=node(g,'rect',{y:-6,height:12,rx:1,class:'mark'});
    const value=node(g,'text',{y:5,class:'value'});
    ranked.set(row.id,{g,bar,value});
    wireGroup(g,row.id);
  }
}

function sortRows(key) {
  return rows.slice().sort((a,b)=>{
    if (a[key]===null || b[key]===null) return (a[key]===null)-(b[key]===null);
    return key==='sameStoreGrowth'?a[key]-b[key]:b[key]-a[key];
  });
}

let scale;
function setMeasure(key,initial=false) {
  const currentGeometry=motion.snapshot();
  active=key;
  ordered=sortRows(key);
  const view=measures[key];
  scale=extent(ordered.map(row=>row[key]),left,right);
  rank.dataset.measure=key;
  rank.dataset.unit=view.unit;
  for (const button of buttons) button.setAttribute('aria-pressed',String(button.dataset.measure===key));
  byId('rank-caption').textContent=view.hint;
  rankAxis.replaceChildren();
  const height=firstY+rows.length*rowHeight-13;
  for (const tick of scale.ticks) {
    const x=scale.scale(tick);
    node(rankAxis,'line',{x1:x,x2:x,y1:31,y2:height,'class':tick===0?'zero':'grid'});
    node(rankAxis,'text',{x,y:22,'text-anchor':'middle',class:'tick'},valueText(tick,view.unit));
  }
  if (view.unit!=='%') node(rankAxis,'text',{x:744,y:22,'text-anchor':'end',class:'tick'},view.unit);
  const target=new Map();
  const start=new Map();
  ordered.forEach((row,index)=>{
    const item=ranked.get(row.id);
    const value=row[key];
    const y=firstY+index*rowHeight+6;
    const tip=value===null?scale.zero:scale.scale(value);
    const signed=(key!=='gap' || value<0);
    item.value.textContent=valueText(value,view.unit,signed);
    item.value.setAttribute('x', value<0?tip-9:tip+9);
    item.value.setAttribute('text-anchor',value<0?'end':'start');
    item.g.setAttribute('aria-label',`${row.name}，${view.label} ${valueText(value,view.unit,signed)}`);
    item.bar.classList.toggle('negative',value!==null&&value<0);
    target.set(row.id,{y,reveal:1});
    start.set(row.id,{y:initial?y:currentGeometry.get(row.id)?.y ?? y,reveal:initial?1:0});
  });
  motion.to(start,{duration:0});
  motion.to(target,{duration:initial?700:520,ease:t=>1-(1-t)**3});
  syncChoice();
}

function paintRank(scene,info) {
  rank.dataset.phase=info.phase;
  const progress=scene.values().next().value?.reveal ?? 1;
  rank.style.setProperty('--rank-context',Math.max(0,Math.min(1,(progress-.95)/.05)).toFixed(3));
  for (const [id,track] of scene) {
    const mark=ranked.get(id);
    const value=members.get(id)[active];
    const width=value===null?0:Math.abs(scale.scale(value)-scale.zero);
    mark.g.setAttribute('transform',`translate(0 ${track.y.toFixed(3)})`);
    mark.bar.setAttribute('width',width.toFixed(3));
    mark.bar.setAttribute('x',(value<0?scale.zero-width:scale.zero).toFixed(3));
  }
}

function facts(target,values,dl=false) {
  target.replaceChildren();
  for (const [label,value] of values) {
    const row=document.createElement('div');
    const l=document.createElement(dl?'dt':'span');
    const b=document.createElement(dl?'dd':'b');
    l.textContent=label;
    b.textContent=value;
    row.append(l,b);
    target.append(row);
  }
}

function buildScatter() {
  const observations=rows.filter(r=>Number.isFinite(r.growth)&&Number.isFinite(r.sameStoreGrowth));
  const x=extent(observations.map(r=>r.growth),92,707,4);
  const y=extent(observations.map(r=>r.sameStoreGrowth),295,41,4);
  const grid=node(scatter,'g',{'aria-hidden':'true'});
  if (x.zero<707 && y.zero<295) node(grid,'rect',{x:x.zero,y:y.zero,width:707-x.zero,height:295-y.zero,class:'risk-area'});
  for (const tick of x.ticks) {
    const pos=x.scale(tick);
    node(grid,'line',{x1:pos,x2:pos,y1:41,y2:295,'class':tick===0?'zero':'grid'});
    node(grid,'text',{x:pos,y:318,'text-anchor':'middle',class:'tick'},valueText(tick,'%'));
  }
  for (const tick of y.ticks) {
    const pos=y.scale(tick);
    node(grid,'line',{x1:92,x2:707,y1:pos,y2:pos,'class':tick===0?'zero':'grid'});
    node(grid,'text',{x:80,y:pos+4,'text-anchor':'end',class:'tick'},valueText(tick,'%'));
  }
  node(grid,'text',{x:91,y:24,class:'tick'},model.sameStoreMetric+'同比');
  node(grid,'text',{x:706,y:344,'text-anchor':'end',class:'tick'},'营业额同比');
  if (!observations.length) node(grid,'text',{x:395,y:165,'text-anchor':'middle'},'当前无成对同比记录');
  for (const row of observations) {
    const px=x.scale(row.growth),py=y.scale(row.sameStoreGrowth);
    const g=node(scatter,'g',{role:'button',tabindex:0,'data-point':row.id,
      'aria-label':`${row.name}，营业额同比 ${valueText(row.growth,'%')}，同店同比 ${valueText(row.sameStoreGrowth,'%')}`});
    node(g,'title',{},`${row.name} · ${valueText(row.growth,'%',true)} / ${valueText(row.sameStoreGrowth,'%',true)}`);
    const locator=node(g,'path',{d:`M${px},${y.zero}V${py} H${x.zero}`,class:'locator',visibility:'hidden'});
    node(g,'circle',{cx:px,cy:py,r:13,class:'hit'});
    const dot=node(g,'circle',{cx:px,cy:py,r:6,class:row.sameStoreGrowth<0?'point neg':'point'});
    const label=node(g,'text',{x:px+(px>620?-11:11),y:py-10,'text-anchor':px>620?'end':'start',class:'scatter-halo',visibility:'hidden'},row.name);
    points.set(row.id,{g,label,locator,dot});
    wireGroup(g,row.id);
  }
}

function buildBridge() {
  const changes=sortRows('contribution');
  let running=0;
  const sequence=changes.map(row=>{
    const start=running;
    running+=row.contribution;
    return {row,start,end:running};
  });
  sequence.push({row:null,start:0,end:model.change});
  const width=(1136-86)/sequence.length;
  const y=extent(sequence.map(step=>step.end),213,40);
  const grid=node(growth,'g',{'aria-hidden':'true'});
  node(grid,'text',{x:14,y:19,class:'tick'},model.unit);
  for (const tick of y.ticks) {
    const pos=y.scale(tick);
    node(grid,'line',{x1:70,x2:1155,y1:pos,y2:pos,class:tick===0?'zero':'grid'});
    node(grid,'text',{x:64,y:pos+4,'text-anchor':'end',class:'tick'},valueText(tick));
  }
  const clip=node(node(growth,'defs'),'clipPath',{id:'growth-clip'});
  const window=node(clip,'rect',{x:0,y:0,width:1180,height:292});
  const layer=node(growth,'g',{'clip-path':'url(#growth-clip)'});
  sequence.forEach(({row,start,end},index)=>{
    const x=86+(index+.5)*width;
    const half=Math.min(38,width*.34);
    const name=row?.name??'区域合计';
    const delta=row?.contribution??model.change;
    if (row&&index) node(layer,'line',{x1:x-width+half,x2:x-half,y1:y.scale(start),y2:y.scale(start),class:'bridge-link'});
    const group=node(layer,'g',row?{role:'button',tabindex:0,'data-step':row.id,'aria-label':name+'，'+valueText(delta,'',true)+' '+model.unit}:{'class':'bridge-total'});
    if (row) {
      node(group,'rect',{x:x-width/2,y:25,width,height:228,class:'bridge-hit'});
      steps.set(row.id,group);
      wireGroup(group,row.id);
    }
    const top=Math.min(y.scale(start),y.scale(end));
    if (delta===0) node(group,'line',{x1:x-half,x2:x+half,y1:y.scale(end),y2:y.scale(end),class:'bridge-empty'});
    else node(group,'rect',{x:x-half,y:top,width:half*2,height:Math.abs(y.scale(end)-y.scale(start)),class:delta<0?'bridge-mark decline':'bridge-mark'});
    node(group,'text',{x,y:top-8,'text-anchor':'middle',class:'value'},valueText(delta,'',true));
    node(group,'text',{x,y:247,'text-anchor':'middle',class:'bridge-name'},name);
  });
  observeMotion(growth,1100,t=>window.setAttribute('width',String(t*1180)),{threshold:.4});
}

function syncChoice() {
  const row=members.get(selected);
  rank.dataset.selection=row.id;
  scatter.dataset.selection=row.id;
  if (reference===selected) {
    reference=null;
    compare.value='';
  }
  for (const option of compare.options) option.disabled=option.value===selected;
  for (const [id,mark] of ranked) {
    mark.g.classList.toggle('selected',selected===id);
    mark.g.classList.toggle('reference',reference===id);
    mark.g.setAttribute('aria-pressed',String(selected===id));
  }
  for (const [id,point] of points) {
    const isSelected=selected===id;
    point.g.classList.toggle('selected',isSelected);
    point.g.classList.toggle('reference',reference===id);
    point.g.setAttribute('aria-pressed',String(isSelected));
    point.label.setAttribute('visibility',isSelected?'visible':'hidden');
    point.locator.setAttribute('visibility',isSelected?'visible':'hidden');
  }
  for (const [id,group] of steps) {
    group.classList.toggle('selected',selected===id);
    group.classList.toggle('reference',reference===id);
    group.setAttribute('aria-pressed',String(selected===id));
  }
  if (growth) byId('growth-reading').textContent=
    `${row.name}　上年同期 ${valueText(row.prior)} → 本期 ${valueText(row.revenue)} ${model.unit}，变动 ${valueText(row.contribution,'',true)} ${model.unit}`;
  byId('market-name').textContent=row.name;
  byId('market-key').querySelector('b').textContent=valueText(row[active],measures[active].unit,active!=='gap');
  byId('market-key').querySelector('span').textContent=row[active]===null||active==='sameStoreGrowth'?'':model.unit;
  facts(byId('market-facts'),[
    ['本期／目标',`${valueText(row.revenue)} / ${valueText(row.target)}`],
    ['营业额同比',valueText(row.growth,'%',true)],
    [model.sameStoreMetric+'同比',valueText(row.sameStoreGrowth,'%',true)]
  ],true);
  const other=members.get(reference);
  const output=byId('compare-result');
  const ruler=byId('compare-ruler');
  output.hidden=!other;
  ruler.hidden=true;
  if (other) {
    const value=row[active], baseline=other[active];
    if (value===null||baseline===null) output.textContent=`${other.name}与${row.name}暂无成对记录。`;
    else {
      const delta=value-baseline;
      const unit=active==='sameStoreGrowth'?'个百分点':model.unit;
      const outcome=delta===0?'两市场持平':`${row.name}${delta>0?'高':'低'} ${valueText(Math.abs(delta))} ${unit}`;
      output.textContent=`${other.name} ${valueText(baseline,measures[active].unit,active!=='gap')}${measures[active].unit==='%'?'':' '+unit} · ${outcome}`;
      const position=amount=>`${(scale.scale(amount)-left)/(right-left)*100}%`;
      ruler.style.setProperty('--selected-point',position(value));
      ruler.style.setProperty('--reference-point',position(baseline));
      ruler.hidden=false;
    }
  }
  byId('scatter-name').textContent=row.name;
  facts(byId('scatter-facts'),[
    ['营业额同比',valueText(row.growth,'%',true)],
    [model.sameStoreMetric+'同比',valueText(row.sameStoreGrowth,'%',true)]
  ]);
  byId('scatter-comment').textContent =
    row.growth===null||row.sameStoreGrowth===null ? '这两个同比缺少成对记录。' :
    row.growth>0&&row.sameStoreGrowth<0 ? '全量增长，同店回落。核对同店、新开、退出门店各组的营业额变化。' :
    row.growth<0&&row.sameStoreGrowth<0 ? '全量与同店同时回落。先核对下降覆盖的门店和期间。' :
    '按上年同期与本期的同口径记录对照。';
}

function choose(id) {
  selected=id;
  syncChoice();
}

function exportSVG() {
  motion.withStableFrame(()=>{
    const copy=rank.cloneNode(true);
    copy.setAttribute('xmlns',svgNS);
    const styles=document.createElementNS(svgNS,'style');
    styles.textContent=getComputedStyle(document.documentElement).getPropertyValue('--ink') ?
      document.querySelector('head style').textContent : '';
    copy.prepend(styles);
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)],{type:'image/svg+xml;charset=utf-8'}));
    link.download='markets-'+active+'.svg';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  });
}

buildRank();
buildScatter();
if (growth) buildBridge();
rows.forEach(row=>compare.add(new Option(row.name,row.id)));
compare.addEventListener('change',()=>{
  reference=compare.value||null;
  syncChoice();
});
const motion=ChartMotion.create({scene:new Map(),paint:paintRank});
buttons.forEach(button=>button.addEventListener('click',()=>{
  const key=button.dataset.measure;
  if (key!==active) setMeasure(key);
}));
byId('export')?.addEventListener('click',exportSVG);
setMeasure(active,true);

const hero=byId('hero-run')?.querySelector('.split-track i');
if (hero) {
  const emphasis=ChartMotion.create({scene:{hero:{reveal:0}},paint(scene){
    hero.style.setProperty('--emphasis',`${49+scene.get('hero').reveal*51}%`);
  }});
  emphasis.to({hero:{reveal:1}},{duration:750,ease:t=>1-(1-t)**3});
}
function observeMotion(svg,duration,paint,options) {
  if (!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const observer=new IntersectionObserver(entries=>{
    if (!entries.some(entry=>entry.isIntersecting)) return;
    observer.disconnect();
    const pulse=ChartMotion.create({scene:{trace:{time:0}},paint(scene){
      const time=scene.get('trace').time;
      paint(time);
      svg.dataset.motion=time===1?'settled':'revealing';
    }});
    pulse.to({trace:{time:1}},{duration});
  },options);
  observer.observe(svg);
}
const dots=Array.from(points.values());
if (dots.length) observeMotion(scatter,680,time=>{
  dots.forEach((point,i)=>point.dot.setAttribute('opacity',Math.max(0,Math.min(1,time*2.4-i/dots.length))));
},{threshold:.48});
document.documentElement.dataset.ready='true';

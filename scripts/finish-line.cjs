'use strict';
const assert=require('node:assert/strict');
const {stage,h}=require('./editorial-offline-stage.cjs');

function millis(s,places) {
  assert.ok(typeof s==='string' && /^\d+\.\d{1,3}$/.test(s),'Time must keep the published decimal places');
  const [whole,decimal]=s.split('.');
  if(places) assert.equal(decimal.length,places,'Unexpected time precision');
  return Number(whole)*1000+Number(decimal.padEnd(3,'0'));
}

function athletes(timing) {
  assert.ok(Array.isArray(timing?.rows) && timing.rows.length>=2 && timing.rows.length<=10,'Timing sheet supports 2–10 finishers');
  const rows=[...timing.rows].sort((a,b)=>a.rank-b.rank);
  rows.forEach((r,i)=>{
    assert.equal(r.rank,i+1,'Use official finish order');
    assert.ok(r.label,'Name missing');
    millis(r.published,2);
    if(r.precise!=null) millis(r.precise,3);
    if(r.reaction!=null) millis(r.reaction,3);
    if(i) assert.ok(millis(r.published)>=millis(rows[i-1].published),'Published times disagree with finish order');
  });
  return rows;
}

function exact(rows) {
  const a=millis(rows[0].precise,3), b=millis(rows[1].precise,3);
  assert.ok(b>=a,'Official detailed times disagree with finish order');
  return [a,b,b-a];
}

function readText(value) {
  const lines=String(value??'').split('\n');
  return lines.map(s=>h(s).replace(/\d+(?:\.\d+)?\s*(?:毫秒|秒|米|人|名|位)/g,t=>'<span class="keep">'+t+'</span>')).join('<br>');
}

function duo(rows,detail) {
  const shared=!detail && rows[0].published===rows[1].published;
  const brace='<svg class="shared-brace" viewBox="0 0 1450 452" aria-hidden="true"><path d="M774 225H902M902 113V330M902 113H973M902 330H973"/></svg>';
  return '<div class="ident-anchor" data-shared="'+shared+'" data-detail="'+(detail?'fine':'reported')+'">'+brace+rows.slice(0,2).map((r,i)=>{
    const val=detail?r.precise:r.published;
    let n=0;
    if(r.precise) while(n<r.published.length && r.precise[n]===r.published[n])n++;
    else n=val.length;
    return '<div class="clock-id clock-'+i+'" data-prefix="'+h(val.slice(0,n))+'" data-tail="'+h(val.slice(n))+'"><div class="clock-label">'+h(r.label)+' <span>'+h(r.code)+'</span></div>'+
      '<div class="clock-value"><span class="steady">'+h(val.slice(0,n))+'</span><span class="tail-box"><span class="tail">'+h(val.slice(n))+'</span></span><span class="seconds">秒</span></div></div>';
  }).join('')+'</div>';
}

function windowScale(rows) {
  const [a,b,gap]=exact(rows);
  if(!gap)return '<p class="exact-tie">两位选手的千分秒读数相同。</p>';
  const tickStep=gap<=12?1:Math.ceil(gap/10), pad=42, span=1174, marker=pad+span;
  let ticks='';
  for(let i=0;i<=gap;i+=tickStep){
    const x=pad+i/gap*span;
    ticks+='<path class="fine-tick" style="--i:'+i/tickStep+'" d="M'+x+' 57v'+(i===0||i===gap?29:16)+'"/>';
  }
  if(gap%tickStep)ticks+='<path class="fine-tick" d="M'+marker+' 57v29"/>';
  return '<figure class="zoom-scale"><div class="axis-caption"><b>终点判读</b><span>每格 '+tickStep+' 毫秒</span></div><svg viewBox="0 0 1258 149" role="img" aria-label="'+h((a/1000).toFixed(3)+'秒至'+(b/1000).toFixed(3)+'秒，相差'+gap+'毫秒')+'">'+
    '<path class="fine-base" d="M'+pad+' 58H'+marker+'"/>'+ticks+'<circle cx="'+pad+'" cy="58" r="7" class="first-ink"/><rect x="'+(marker-6)+'" y="52" width="12" height="12" class="other-ink"/>'+
    '<text class="ruler-value" text-anchor="start" x="'+pad+'" y="122">'+(a/1000).toFixed(3)+' s</text><text class="ruler-value" text-anchor="end" x="'+marker+'" y="122">'+(b/1000).toFixed(3)+' s</text>'+
    '<text class="gap-tag" text-anchor="middle" x="629" y="40">'+gap+' 毫秒</text></svg></figure>';
}

function field(rows) {
  const start=millis(rows[0].published), deltas=rows.map(r=>millis(r.published)-start);
  const range=Math.max(10,...deltas);
  const xmin=408,xmax=1190,pos=v=>xmin+v/range*(xmax-xmin);
  const pitch=Math.min(56,439/(rows.length-1));
  const xlabels='<text class="field-head" x="2" y="25">名次</text><text class="field-head" x="96" y="25">选手</text><text class="field-head" x="408" y="25">按公布成绩，距首名 · 秒</text><text class="field-head" x="1422" y="25" text-anchor="end">公布成绩 · 秒</text>';
  const marks=rows.map((r,i)=>{
    const y=117+i*pitch,x=pos(deltas[i]);
    const focus=i===0?'first-ink':(i===1?'other-ink':'field-ink');
    const mark=i===1?'<rect class="'+focus+'" x="'+(x-7)+'" y="'+(y-7)+'" width="14" height="14"/>':'<circle class="'+focus+'" cx="'+x+'" cy="'+y+'" r="'+(i===0?9:7)+'"/>';
    const val=(deltas[i]/1000).toFixed(2);
    const fine=deltas[i]===0 && r.precise && rows[0].precise?millis(r.precise)-millis(rows[0].precise):0;
    const direct=fine>0?'同报 '+r.published+' · 判读慢 '+(fine/1000).toFixed(3)+' 秒':(val==='0.00'?'0.00':'+'+val);
    return '<g class="field-row" style="--i:'+i+'"><text class="field-rank" x="2" y="'+(y+8)+'">'+String(r.rank).padStart(2,'0')+'</text><text class="field-name" x="96" y="'+(y+8)+'">'+h(r.label)+'</text>'+mark+'<text class="field-gap" x="'+(x+19)+'" y="'+(y+8)+'">'+h(direct)+'</text><text class="field-time" x="1422" y="'+(y+9)+'" text-anchor="end">'+h(r.published)+'</text></g>';
  }).join('');
  return '<figure class="field-chart"><svg viewBox="0 0 1440 554" role="img" aria-label="按公布成绩计算每位选手相对首名的时间差，共用一把秒尺">'+xlabels+
    '<path class="hair" d="M2 45H1422"/><path class="field-axis" d="M408 69v-8H1190v8"/><text class="limit" x="408" y="89">0</text><text class="limit" text-anchor="end" x="1190" y="89">'+(range/1000).toFixed(2)+' s</text>'+marks+'</svg></figure>';
}

function reaction(rows) {
  const known=rows.filter(r=>r.reaction!=null);
  assert.ok(known.length>=2 && rows[0].reaction!=null,'Need champion and another observed reaction');
  const best=Math.min(...known.map(r=>millis(r.reaction))), winners=known.filter(r=>millis(r.reaction)===best);
  const first=rows[0];
  const highlight=winners.find(r=>r!==first)||winners[0], comparison=highlight===first?known.find(r=>r!==first):first;
  const a=millis(highlight.reaction), b=millis(comparison.reaction),diff=Math.abs(b-a);
  const min=Math.floor(best/10)*10, max=Math.ceil(Math.max(...known.map(r=>millis(r.reaction)))/10)*10;
  const pos=v=>65+1292*(v-min)/Math.max(10,max-min);
  const byTime=new Map();
  known.forEach(r=>{const v=millis(r.reaction),g=byTime.get(v)||[];g.push(r);byTime.set(v,g);});
  const marks=[...byTime].map(([v,list])=>list.map((r,i)=>{
    const x=pos(v),y=74-i*20;
    return '<g class="reaction-mark" style="--i:'+list.length+'"><title>'+h(r.label+' '+r.reaction+' 秒')+'</title>'+
      (r===first?'<circle class="first-ink" cx="'+x+'" cy="'+y+'" r="8"/>':r===highlight?'<rect class="other-ink" x="'+(x-7)+'" y="'+(y-7)+'" width="14" height="14"/>':'<circle class="ghost" cx="'+x+'" cy="'+y+'" r="6"/>')+'</g>';
  }).join('')).join('');
  const figure=r=>'<div class="reaction-read'+(r===first?' champion':'')+'"><h2>'+h(r.label)+'<span>决赛第 '+r.rank+' 名</span></h2><div><b>'+millis(r.reaction)+'</b><em>毫秒</em></div></div>';
  const cap=winners.length>1?'并列最快 '+winners.map(r=>r.label).join('、'):(known.length<rows.length?'已公布的 '+known.length+' 人':'全部 '+rows.length+' 人');
  return '<div class="reaction-pair">'+figure(highlight)+figure(comparison)+'</div><figure class="reaction-axis"><figcaption><strong>起跑反应时间</strong><span>'+h(cap)+'</span></figcaption><svg viewBox="0 0 1430 164" role="img" aria-label="'+h('相隔'+diff+'毫秒')+'">'+
    '<path class="hair" d="M65 74H1357"/>'+marks+'<path class="gap-brace" pathLength="1" d="M'+pos(a)+' 90v14H'+pos(b)+'v-14"/>'+
    '<text class="reaction-gap" x="'+((pos(a)+pos(b))/2)+'" y="147" text-anchor="middle">相差 '+diff+' 毫秒</text>'+
    '<text class="limit" x="65" y="43">'+min+' ms</text><text class="limit" x="1357" y="43" text-anchor="end">'+max+' ms</text></svg></figure>';
}

function observed(rows,timing) {
  const pts=(timing.checkpoints||[]).map((p,i,arr)=>{
    assert.ok(Number.isFinite(p.metres)&&p.metres>0&&(!i||p.metres>arr[i-1].metres),'Order checkpoints by distance');
    assert.equal(p.first.split('.')[1].length,p.second.split('.')[1].length,'Use matching checkpoint precision');
    return {metres:p.metres,label:p.metres+' 米',first:p.first,second:p.second,firstRank:p.firstRank,secondRank:p.secondRank,gap:millis(p.second)-millis(p.first)};
  });
  const [,,gap]=exact(rows);
  if(timing.finishMetres!=null)assert.ok(Number.isFinite(timing.finishMetres)&&timing.finishMetres>(pts.at(-1)?.metres??0),'Finish distance must exceed the final checkpoint');
  return [...pts,{metres:timing.finishMetres,label:'终点',first:rows[0].precise,second:rows[1].precise,firstRank:1,secondRank:2,gap}];
}

function crossover(rows,obs,timing) {
  const final=obs.at(-1), prev=obs.at(-2), min=Math.min(0,...obs.map(o=>o.gap)), max=Math.max(0,...obs.map(o=>o.gap));
  const format=v=>v>0?'领先 '+v:v<0?'落后 '+Math.abs(v):'同刻';
  const y=v=>94+(max-v)/(max-min)*141, zero=y(0);
  const pos=(d,i)=>timing.finishMetres?53+590*(d.metres-obs[0].metres)/(timing.finishMetres-obs[0].metres):53+590*i/(obs.length-1);
  const overview=obs.map((d,i)=>{
    const x=pos(d,i),Y=y(d.gap);
    return '<g class="observed-dot" data-check="'+i+'" style="--i:'+i+'"><path class="local-stem" d="M'+x+' '+zero+'V'+Y+'"/><circle class="first-ink" cx="'+x+'" cy="'+Y+'" r="'+(i===obs.length-1?7:6)+'"/>'+
      (i<obs.length-2?'<text class="overview-gap" text-anchor="middle" x="'+x+'" y="'+(Y+(d.gap<0?35:-17))+'">'+(d.gap<0?'−':'+')+Math.abs(d.gap)+'</text>':'')+
      '<text class="check-dist" text-anchor="middle" x="'+x+'" y="313">'+h(d.label)+'</text></g>';
  }).join('');
  const step=Math.max(1,Math.pow(10,Math.floor(Math.log10(Math.max(Math.abs(prev.gap),Math.abs(final.gap)))))/2);
  const lo=(Math.floor(Math.min(0,prev.gap,final.gap)/step)-1)*step,hi=(Math.ceil(Math.max(0,prev.gap,final.gap)/step)+1)*step;
  const xx=v=>58+600*(v-lo)/(hi-lo);
  const lens=[prev,final].map((d,j)=>{
    const X=xx(d.gap);
    return '<g class="lens-observation" data-check="'+(obs.length-2+j)+'" style="--i:'+j+'"><text class="lens-dist" x="'+X+'" y="99" text-anchor="middle">'+h(d.label)+'</text>'+
      '<text class="lens-gap'+(j?' is-final':'')+'" x="'+X+'" y="157" text-anchor="middle">'+format(d.gap)+'</text>'+
      (j?'<circle class="first-ink" cx="'+X+'" cy="198" r="12"/>':'<circle class="before-dot" cx="'+X+'" cy="198" r="10"/>')+'</g>';
  }).join('');
  const proof=obs.map((d,i)=>{
    const owner=rows[0].label+' '+d.first+' 秒，第 '+d.firstRank+' 名；'+rows[1].label+' '+d.second+' 秒，第 '+d.secondRank+' 名';
    return '<button type="button" class="checkpoint proof-column" data-check="'+i+'" aria-pressed="false" aria-label="'+h(d.label+'，'+owner)+'"><b>'+h(d.label)+'</b><span>'+h(d.first)+' / 第'+h(d.firstRank)+'</span><span>'+h(d.second)+' / 第'+h(d.secondRank)+'</span></button>';
  }).join('');
  return '<figure class="crossover"><figcaption>'+h(rows[0].label)+' 相对 '+h(rows[1].label)+'<b>毫秒</b></figcaption><div class="crossover-charts"><div class="course-overview"><h2>各计时点</h2>'+
    '<svg viewBox="0 0 700 335" role="img" aria-label="'+h(obs.map(o=>o.label+' '+format(o.gap)+'毫秒').join('，'))+'"><path class="reference-line" d="M36 '+zero+'H674"/><text x="8" y="'+(zero+7)+'" class="limit">0</text>'+overview+'</svg></div>'+
    '<div class="course-lens"><h2>'+h(prev.label)+'至终点</h2><svg viewBox="0 0 700 335" role="img" aria-label="'+h(prev.label+' '+format(prev.gap)+'毫秒；终点 '+format(final.gap)+'毫秒')+'"><path class="lens-rule" d="M58 198H658"/><path class="lens-zero" d="M'+xx(0)+' 177V225"/><text class="lens-baseline" text-anchor="middle" x="'+xx(0)+'" y="266">同刻 0</text>'+lens+'</svg></div></div>'+
    '<div class="proof-table" style="--n:'+obs.length+'"><div class="proof-label"><b>累计秒数 / 名次</b><span>'+h(rows[0].label)+'</span><span>'+h(rows[1].label)+'</span></div>'+proof+'</div></figure>';
}

function checkpoints(rows,timing) {
  const obs=observed(rows,timing);
  assert.ok(obs.length>=2&&obs.length<=6,'Use one to five checkpoints plus the finish');
  if(obs.length>=3 && obs.at(-2).gap*obs.at(-1).gap<0) return crossover(rows,obs,timing);
  const lo=Math.min(0,...obs.map(d=>d.gap)),hi=Math.max(0,...obs.map(d=>d.gap));
  const range=Math.max(1,hi-lo),cy=v=>114+(hi-v)/range*160,zero=cy(0);
  const step=1090/Math.max(1,obs.length-1);
  const cols=obs.map((d,i)=>{
    const tx=235+i*step,x=timing.finishMetres?235+1090*(d.metres-obs[0].metres)/(timing.finishMetres-obs[0].metres):tx;
    const y=cy(d.gap),last=i===obs.length-1;
    const title=(d.gap>0?'领先 ':d.gap<0?'落后 ':'同为 ')+Math.abs(d.gap);
    const display=(v,rank)=>h(v)+(rank?' / 第'+h(rank):'');
    const desc=d.label+'，'+rows[0].label+' '+d.first+' 秒，第 '+d.firstRank+' 名；'+rows[1].label+' '+d.second+' 秒，第 '+d.secondRank+' 名';
    return '<g class="checkpoint" style="--i:'+i+'" role="button" tabindex="0" aria-pressed="false" aria-label="'+h(desc)+'"><rect class="pick" x="'+(x-56)+'" y="7" width="112" height="324"/><text class="check-dist" x="'+x+'" y="51" text-anchor="middle">'+h(d.label)+'</text>'+
      '<path class="check-stem" pathLength="1" d="M'+x+' '+zero+' V'+y+'"/><circle cx="'+x+'" cy="'+y+'" r="'+(last?9:7)+'" class="first-ink"/>'+
      '<text class="check-gap'+(last?' final-gap':'')+'" x="'+x+'" y="'+(d.gap>=0?y-22:y+47)+'" text-anchor="middle">'+title+'</text>'+
      '<text class="table-dist" x="'+tx+'" y="351" text-anchor="middle">'+h(d.label)+'</text>'+
      '<text class="clock-evidence" text-anchor="middle" x="'+tx+'" y="418">'+display(d.first,d.firstRank)+'</text>'+
      '<text class="clock-evidence" text-anchor="middle" x="'+tx+'" y="478">'+display(d.second,d.secondRank)+'</text></g>';
  }).join('');
  return '<figure class="check-chart"><figcaption>'+h(rows[0].label)+' 相对 '+h(rows[1].label)+'<b>毫秒</b></figcaption><svg viewBox="0 0 1450 508" role="group" aria-label="'+h(obs.map(o=>o.label+' '+o.gap+'毫秒').join('，'))+'">'+
    '<path class="reference-line" d="M115 '+zero+'H1432"/><text x="5" y="'+(zero+7)+'" class="field-head">同刻</text>'+
    '<path class="hair" d="M2 369H1432"/><text class="evidence-unit" x="2" y="351">累计秒数 / 名次</text>'+
    '<text class="evidence-name first-ink" x="2" y="418">'+h(rows[0].label)+'</text><text class="evidence-name" x="2" y="478">'+h(rows[1].label)+'</text>'+cols+'</svg></figure>';
}

function closing(rows,timing) {
  const [a,b,gap]=exact(rows), pts=observed(rows,timing);
  const latest=pts.length>1?pts.at(-2):null;
  const lead=latest?'<p class="last-split">'+h(latest.label)+'<strong>'+h(latest.gap===0?'两人同刻':(latest.gap>0?rows[0].label:rows[1].label)+'领先 '+Math.abs(latest.gap)+' 毫秒')+'</strong></p>':'';
  return '<div class="final-number"><b>'+gap+'</b><span>毫秒</span></div><div class="final-proof">'+lead+'<p class="last-split">终点<strong>'+h(gap===0?'两人同刻':rows[0].label+'领先 '+gap+' 毫秒')+'</strong></p>'+
    '<p class="subtraction">'+(b/1000).toFixed(3)+' − '+(a/1000).toFixed(3)+' = '+(gap/1000).toFixed(3)+' 秒</p></div>';
}

function build(spec) {
  const rows=athletes(spec.timing);
  assert.ok(spec.title&&Array.isArray(spec.slides)&&spec.slides.length,'Title and slide sequence are required');
  const pages=spec.slides.map((p,i)=>{
    const k=p.kind;let graph;
    if(k==='cover')graph=duo(rows,false);
    if(k==='precision'||k==='window'){exact(rows);graph=duo(rows,true)+windowScale(rows);}
    if(k==='field'||k==='bands')graph=field(rows);
    if(k==='reaction')graph=reaction(rows);
    if(k==='checkpoints')graph=checkpoints(rows,spec.timing);
    if(k==='closing')graph=closing(rows,spec.timing);
    assert.ok(graph&&p.title,'Unrecognized timing page or missing title');
    return '<section class="scene timing-'+h(k)+'" data-kind="'+h(k)+'" data-motion="active" data-label="'+h(p.title)+'"'+(i?' hidden':'')+'>'+
      '<header class="meet"><span>'+h(spec.series||spec.title)+'</span><span>'+String(i+1).padStart(2,'0')+' / '+String(spec.slides.length).padStart(2,'0')+'</span></header>'+
      '<h1>'+readText(p.title)+'</h1>'+graph+(p.lead?'<p class="timing-lead">'+readText(p.lead)+'</p>':'')+
      ((p.note||(k==='closing'&&spec.provenance))?'<footer>'+readText(p.note||spec.provenance)+'</footer>':'')+'</section>';
  }).join('');
  return stage(spec,pages,{body:'timing',style:'finish-line.css',runtime:'finish-line.js'});
}
module.exports={build};

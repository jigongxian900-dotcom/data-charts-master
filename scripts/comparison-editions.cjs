'use strict';

const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chooseFigure,supportsIntent}=require('./question-figure.cjs');
const {h}=require('./editorial-charts.cjs');
const story=require('./comparison-story.cjs');
const asset=name=>fs.readFileSync(path.join(__dirname,'../assets',name),'utf8');
const raw=new Intl.NumberFormat('zh-CN',{maximumSignificantDigits:15});
const named=v=>typeof v==='string'&&v.trim();
const tag=(step,group=0)=>' data-ev-step="'+step+'" data-ev-group="'+group+'"';

function matches(spec,medium){
  if(Object.hasOwn(spec,'designSystem'))return spec.designSystem==='comparison-edition';
  if(medium==='deck'?spec.delivery!=='briefing':!['a4','report'].includes(spec.format))return false;
  const explicit=['chapters','figures','slots','slides','heroChart','layout','edition','direction','reportStyle','evidenceSpread','timing','order','sharedFigures','presentationLook'];
  if(explicit.some(key=>Object.hasOwn(spec,key)))return false;
  const qs=spec.questions;
  if(!Array.isArray(qs)||qs.length!==2||!qs.every(q=>q&&named(q.table)&&supportsIntent(q.intent)&&q.intent!=='lookup'))return false;
  return qs[0].intent!==qs[1].intent&&qs[0].table===qs[1].table&&Object.hasOwn(spec.comparisonTables||{},qs[0].table);
}

function prepare(spec){
  assert.ok(named(spec.title)&&Array.isArray(spec.questions)&&spec.questions.length===2,'Give both related questions and the combined headline');
  const [first,second]=spec.questions;
  assert.ok(named(first.table)&&first.table===second.table&&Object.hasOwn(spec.comparisonTables||{},first.table),
    'Compare two readings of the same named table, objects and periods');
  assert.ok(first.intent!==second.intent,'Use two distinct questions');
  const table=spec.comparisonTables[first.table];
  if(table.unit!=='%')assert.ok(![first.intent,second.intent].every(i=>['rate','relative-rate'].includes(i)),'These two questions use the same relative rate');
  function readQuestion(q,i){
    const result=chooseFigure(table,q.intent);
    const map=new Map(result.ranking.map(r=>[r.label,r.value]));
    const missing=new Map(result.omitted.map(r=>[r.label,r.reason]));
    const leaders=result.leaders;
    const values=result.ranking.map(row=>row.value);
    const lo=values.reduce((min,value)=>Math.min(min,value),0);
    const hi=values.reduce((max,value)=>Math.max(max,value),0);
    const question={...q,label:named(q.label)?q.label:result.figure.title,result,map,missing,leaders,lo,hi,index:i};
    if(q.intent==='movement'){
      question.rawByName=new Map(table.data.map(row=>[row[0],row.slice(1)]));
      const known=table.data.flatMap(row=>row.slice(1)).filter(Number.isFinite);
      question.rawLo=known.reduce((a,b)=>Math.min(a,b),known[0]??0);
      question.rawHi=known.reduce((a,b)=>Math.max(a,b),known[0]??0);
    }
    question.readWidth=values.reduce((max,value)=>Math.max(max,valueText(question,value).length),3)+.5;
    return question;
  }
  const questions=spec.questions.map(readQuestion);
  const referenced=table.source||spec.source;
  const src=typeof referenced==='string'?{label:/^https?:\/\//.test(referenced)?'数据来源':referenced,url:referenced}:(referenced||{});
  const focus=new Set(questions.flatMap(q=>q.leaders));
  const orderClear=questions.every(q=>{
    const rows=q.result.ranking;
    const reads=rows.map(({value})=>valueText(q,q.intent==='swing'?Math.abs(value):value));
    return ['comparable','reconciled-share'].includes(q.result.status)&&q.intent!=='movement'&&
      rows.length===table.data.length&&q.leaders.length===1&&new Set(reads).size===rows.length;
  });
  const rankable=spec.comparisonBasis!=='magnitude'&&table.data.length>=3&&table.data.length<=6&&
    table.data.every(row=>row.slice(1).every(Number.isFinite))&&orderClear&&questions[0].leaders[0]!==questions[1].leaders[0];
  const tones=new Map([...focus].map(label=>[label,'primary']));
  if(rankable)tones.set(questions[1].leaders[0],'secondary');
  for(const q of questions)q.tone=tones.get(q.leaders[0])||'primary';
  const isSmall=table.data.length>=2&&table.data.length<=6&&table.data.every(row=>story.labelWidth(row[0])<=225);
  const complete=isSmall&&table.data.every(row=>row.slice(1).every(Number.isFinite));
  const hasTotals=complete&&table.partition===true&&table.whole?.every(Number.isFinite)&&
    Number.isFinite(table.whole[1]-table.whole[0])&&table.data.every(row=>Number.isFinite(row[2]-row[1]));
  const contribution=hasTotals?(questions.find(q=>q.intent==='contribution')?.result||chooseFigure(table,'contribution')):null;
  const changes=contribution&&['reconciled-share','signed-change'].includes(contribution.status)?
    chooseFigure(table,'change').ranking:null;
  return {spec,table,questions,src,focus,tones,rankable,complete,contribution,changes,
    period:table.labels.join(' — '),palette:spec.palette||'graphite'};
}

function valueText(q,value){
  if(!Number.isFinite(value))return '—';
  const digits=q.result.status==='reconciled-share'?1:q.result.figure.digits??2;
  const number=new Intl.NumberFormat('zh-CN',{maximumFractionDigits:digits});
  const absolute=Math.abs(value),step=10**-digits;
  if(q.result.status==='reconciled-share'&&value<100&&value>=99.95)return '>99.9';
  if(absolute>0&&absolute<step/2)return (value>0?'↑':'↓')+' <'+number.format(step);
  const sign=value<0?'−':value>0&&q.intent!=='level'&&q.result.status!=='reconciled-share'?'+':'';
  return sign+number.format(absolute);
}

function sourceLine(m){
  const url=/^https?:\/\//.test(m.src.url||'')?m.src.url:null;
  return (m.table.note?'<span>'+h(m.table.note)+'</span>':'')+
    (url?'<a href="'+h(url)+'" target="_blank" rel="noopener">'+h(m.src.label||'数据来源')+' ↗</a>':m.src.label?'<span>'+h(m.src.label)+'</span>':'');
}

function answer(q,link=false){
  const values=[...new Set(q.leaders.map(name=>q.map.get(name)))];
  const amounts=values.map(value=>valueText(q,value)).join(' / ')||'—';
  const names=q.leaders.length?q.leaders.slice(0,3).join('、')+(q.leaders.length>3?' 等 '+q.leaders.length+' 项':'')+(q.leaders.length>1?' 并列':''):'无可比值';
  const label=link?'<a href="#proof-'+q.index+'">'+h(q.label)+' ↓</a>':h(q.label);
  return '<section class="comparison-answer channel-'+q.index+' is-'+q.tone+'" data-edition-beat><div class="answer-question"'+tag('reference')+'>'+label+
    '</div><div class="answer-name"'+tag('mark')+'>'+h(names)+'</div><div class="answer-number"'+tag('readout')+'><b>'+h(amounts)+
    '</b><small>'+h(q.result.rankingUnit)+(q.intent==='movement'?' 净变化':'')+'</small></div></section>';
}

function pickRows(m,limit,questions=m.questions){
  const all=m.table.data.map(row=>row[0]);
  if(questions.length===1){
    const ranked=questions[0].result.ranking.map(row=>row.label);
    return [...new Set([...ranked,...all])].slice(0,limit);
  }
  if(all.length<=limit)return all;
  const ordered=new Set();
  // Retain examples of both answers even if the first ranking contains many ties.
  for(const q of questions)if(q.leaders[0])ordered.add(q.leaders[0]);
  for(const q of questions)for(const label of q.leaders)ordered.add(label);
  const ranks=questions.map(q=>q.result.ranking);
  for(let i=0;i<limit;i++)for(const rank of ranks)if(rank[i])ordered.add(rank[i].label);
  for(const label of all)ordered.add(label);
  return [...ordered].slice(0,limit);
}

function measure(q,label,rowIndex,tones,editorialFocus=false){
  const value=q.map.get(label);
  if(!Number.isFinite(value))return '<div class="ce-missing"'+tag('readout',rowIndex)+'>'+h(q.missing.get(label)||'无可比值')+'</div>';
  const state=(tones.has(label)?' is-'+tones.get(label):'')+
    ((editorialFocus?tones.has(label):q.leaders.includes(label))?' is-leader':'');
  if(q.intent==='movement'){
    const [before,after]=q.rawByName.get(label),magnitude=Math.max(Math.abs(q.rawLo),Math.abs(q.rawHi))||1;
    const lo=q.rawLo/magnitude,span=q.rawHi/magnitude-lo;
    const x=v=>span?100*(v/magnitude-lo)/span:50;
    const start=x(before),end=x(after);
    return '<div class="ce-position channel-'+q.index+state+'"><span class="ce-track" aria-hidden="true"><i class="ce-join" style="left:'+
      Math.min(start,end)+'%;width:'+Math.abs(end-start)+'%"'+tag('mark',rowIndex)+'></i><i class="ce-before" style="left:'+start+
      '%"'+tag('reference',rowIndex)+'></i><i class="ce-after" style="left:'+end+'%"'+tag('mark',rowIndex)+'></i></span>'+
      '<strong'+tag('readout',rowIndex)+'>'+h(raw.format(before)+' → '+raw.format(after))+'</strong></div>';
  }
  // Normalize before subtraction so a mixed pair of very large values has a finite range.
  const magnitude=Math.max(-q.lo,q.hi)||1,lo=q.lo/magnitude,hi=q.hi/magnitude;
  const range=hi-lo||1,zero=-lo/range*100,position=(value/magnitude-lo)/range*100;
  const style='--zero:'+zero+'%;--start:'+Math.min(zero,position)+'%;--length:'+Math.abs(position-zero)+'%;--ce-read-width:'+q.readWidth+'ch';
  return '<div class="ce-measure channel-'+q.index+state+'" style="'+style+'">'+
    '<span class="ce-track" aria-hidden="true"><i class="ce-zero"'+tag('reference',rowIndex)+'></i>'+
    '<i class="ce-bar"'+tag('mark',rowIndex)+' data-ev-origin="'+(value<0?'right':'left')+'"></i></span>'+
    '<strong'+tag('readout',rowIndex)+'>'+h(valueText(q,value))+'</strong></div>';
}

function ledger(m,questions,labels,{tones=m.tones,editorialFocus=false}={}){
  const heads=questions.map(q=>'<th scope="col" class="channel-'+q.index+'">'+h(q.label)+' <small>'+h(q.result.rankingUnit)+'</small></th>').join('');
  const rows=labels.map((name,i)=>'<tr'+(editorialFocus&&tones.has(name)?' class="ce-observed-row"':'')+'><th scope="row"'+tag('reference',i)+'>'+h(name)+'</th>'+
    questions.map(q=>'<td>'+measure(q,name,i,tones,editorialFocus)+'</td>').join('')+'</tr>').join('');
  const scope=questions.filter(q=>['unreconciled','signed-change'].includes(q.result.status)).map(q=>q.result.reason);
  const omissions=questions.filter(q=>q.result.omitted.length).map(q=>q.label+'可比 '+q.result.ranking.length+' / '+m.table.data.length+' 项');
  const where=m.spec.showDetails===true?' · 完整数据见核查明细':m.src.label||m.src.url?' · 全表见数据来源':'';
  const count=labels.length<m.table.data.length?'图示 '+labels.length+' / '+m.table.data.length+' 项'+where:'';
  const caption=[...scope,...omissions,count].filter(Boolean).map(s=>'<p class="ce-count">'+h(s)+'</p>').join('');
  return '<div class="comparison-ledger" data-edition-beat><table><thead><tr><th scope="col">'+h(m.spec.rowLabel||'分项')+'</th>'+
    heads+'</tr></thead><tbody>'+rows+'</tbody></table>'+caption+'</div>';
}

function details(m){
  const sourceHeads=m.table.labels.map(s=>'<th scope="col">'+h(s)+' <small>'+h(m.table.unit)+'</small></th>').join('');
  const calcHeads=m.questions.map(q=>'<th scope="col">'+h(q.label)+' <small>'+h(q.result.rankingUnit)+'</small></th>').join('');
  const rows=m.table.data.map(([label,...v])=>'<tr><th scope="row">'+h(label)+'</th>'+
    v.map((value,i)=>'<td>'+h(value===null?(m.table.missingReasons?.[label]?.[i]||'缺报'):raw.format(value))+'</td>').join('')+
    m.questions.map(q=>'<td>'+h(q.map.has(label)?valueText(q,q.map.get(label)):q.missing.get(label)||'无可比值')+'</td>').join('')+'</tr>').join('');
  return '<div class="comparison-detail" tabindex="0" role="region" aria-label="两期原值和计算结果"><table><thead><tr><th scope="col">'+
    h(m.spec.rowLabel||'分项')+'</th>'+sourceHeads+calcHeads+'</tr></thead><tbody>'+rows+'</tbody></table></div>';
}

function mast(m){
  return '<div class="ce-mast"><span>'+h(m.spec.kicker||m.table.title||'')+'</span><span>'+h(m.period)+'</span></div>';
}
function heading(m,text,wrapClauses=true){
  const {headline}=require('./build_editorial_report.cjs');
  const names=String(m.spec.kicker||'').split(/[·｜|]/u).map(s=>s.trim()).filter(Boolean);
  const terms=[...names,...(String(text).match(/「[^「」]{1,8}」|“[^“”]{1,8}”|《[^《》]{1,8}》/gu)||[])];
  const render=part=>headline(part,[m.table],terms);
  if(!wrapClauses)return render(text);
  return String(text).split('\n').map(line=>{
    const clauses=line.match(/[^，；]+[，；]?|[，；]/gu)||[];
    if(clauses.length<2)return render(line);
    return clauses.map(clause=>story.labelWidth(clause)<=230?
      '<span class="ce-heading-phrase">'+render(clause)+'</span>':render(clause)).join('');
  }).join('<br>');
}

function rankComparison(m){
  const [left,right]=m.questions,rows=left.result.ranking,n=rows.length;
  const rightRanks=new Map(right.result.ranking.map((row,i)=>[row.label,i]));
  const header=q=>'<strong>'+h(q.label)+' <small>'+h(q.result.rankingUnit)+'</small></strong>';
  function endpoint(q,label,rank,side){
    return '<span class="ce-rank-end '+side+'" style="grid-row:'+(rank+1)+'"'+
      (side==='left'?tag('reference'):tag('readout',1))+'><span class="ce-rank-label">'+h(label)+
      '</span><b>'+h(valueText(q,q.map.get(label)))+'</b></span>';
  }
  const objects=rows.map(({label},i)=>{
    const j=rightRanks.get(label),y=k=>100*(k+.5)/n;
    const tone=m.tones.get(label)||'neutral';
    return '<div class="ce-rank-object is-'+tone+'" tabindex="0" role="group" data-rank-from="'+(i+1)+'" data-rank-to="'+(j+1)+
      '" aria-label="'+h(label+'，'+left.label+'第 '+(i+1)+'，'+right.label+'第 '+(j+1))+'">'+
      endpoint(left,label,i,'left')+'<svg class="ce-rank-link" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"'+
      tag('mark')+' data-ev-origin="left"><path vector-effect="non-scaling-stroke" d="M0 '+y(i)+' L100 '+y(j)+'"/></svg>'+
      endpoint(right,label,j,'right')+'</div>';
  }).join('');
  return '<figure class="ce-ranks" data-edition-beat data-ev-order="sequence" style="--ranks:'+n+'">'+
    '<figcaption><span>两项排名</span><span>名次由高到低</span></figcaption>'+
    '<div class="ce-rank-head"'+tag('reference')+'>'+header(left)+header(right)+'</div>'+
    '<div class="ce-rank-field">'+objects+'</div></figure>';
}

function observation(m){
  const requested=m.spec.closing?.focus;
  const q=m.questions.find(item=>item.intent===requested?.intent);
  const selected=q?.result.ranking.filter(row=>row.value<0)||[];
  return requested?.which==='only-negative'&&q?.result.omitted.length===0&&
    q.result.ranking.length===m.table.data.length&&selected.length===1?selected[0]:null;
}

function closingShare(m){
  const focus=m.spec.closing?.focus;
  if(focus?.which!=='net-share'||!m.changes||!named(focus.label)||!Array.isArray(focus.members))return null;
  const members = new Set(focus.members);
  if(!members.size||members.size!==focus.members.length||members.size>=m.changes.length)return null;
  const subset = m.changes.filter(row=>members.has(row.label));
  if(subset.length!==members.size)return null;
  const value = subset.reduce((sum,row)=>sum+row.value,0);
  const net = m.table.whole[1]-m.table.whole[0];
  const share = value/net*100;
  return net!==0&&Number.isFinite(share)?{...focus,members,value,share}:null;
}

function closingPlot(m,notable){
  const valid=Boolean(notable);
  const labels=pickRows(m,6);
  if(!valid)return ledger(m,m.questions,labels);
  const label=notable.label;
  if(!labels.includes(label))labels[labels.length-1]=label;
  return ledger(m,m.questions,labels,{tones:new Map([[label,m.tones.get(label)||'observation']]),editorialFocus:true});
}
const lead=(m,text=m.spec.lead)=>text?'<p class="ce-lead">'+heading(m,text,false)+'</p>':'';
const answers=(m,link=false)=>'<div class="ce-answers" data-ev-sync>'+m.questions.map(q=>answer(q,link)).join('')+'</div>';
function storyChart(m,q){
  if(!m.complete)return '';
  if(q.intent==='level')return story.columns(m,q,valueText);
  if(q.result.status==='reconciled-share')return story.contributionBand(m,q,valueText);
  const level=m.questions.find(item=>item.intent==='level');
  if(!level||!['rate','relative-rate'].includes(q.intent)||m.spec.comparisonBasis==='magnitude')return '';
  return story.scaleRate(m,level,q,valueText);
}

function proofFigure(m,q,projected=false){
  const chosen=storyChart(m,q);
  if(chosen)return chosen;
  if(projected)return ledger(m,[q],pickRows(m,5,[q]));
  return fullProof(m,q);
}

function fullProof(m,q){
  const chosen=q.result.figure;
  // Dense tables remain available in full; their overview uses the full-data scale.
  if(m.table.data.length>8||!q.result.ranking.length)return ledger(m,[q],pickRows(m,6,[q]));
  const {plate}=require('./build_editorial_report.cjs');
  // Each native bar uses the ordered source rows, as do the corresponding readings.
  if(m.rankable&&!['bar','growthCompare','deltaBars'].includes(chosen.kind))return ledger(m,[q],pickRows(m,6,[q]));
  const proof=plate({...chosen,id:'comparison-proof-'+q.index,title:q.label,note:'',highlight:[...m.focus]},'feature');
  const secondary=chosen.data.findIndex(row=>m.tones.get(row[0])==='secondary');
  const accent=secondary<0?'':'<style>#comparison-proof-'+q.index+' .ed-bar:nth-child('+(secondary+1)+') .bar{background:var(--accent2)}</style>';
  return '<div data-edition-beat data-ev-native>'+accent+proof.replace(' data-play-figure','')+'</div>';
}

function report(spec){
  const {themeVars}=require('./build_editorial_report.cjs');
  const m=prepare(spec);
  assert.ok(['a4','report'].includes(spec.format),'Use a4 for a single brief or report for the continuous edition');
  const article=spec.format==='report';
  const head='<header>'+mast(m)+'<h1>'+heading(m,spec.title)+'</h1>'+lead(m)+'</header>';
  const hasProfile=article&&story.closedPair(m,m.contribution);
  const joint=hasProfile?story.profile(m):article&&m.rankable?rankComparison(m):ledger(m,m.questions,pickRows(m,6));
  const audit=spec.showDetails===true?'<details class="ce-raw"><summary>两期原值与计算明细 · '+m.table.data.length+' 项</summary>'+details(m)+'</details>':'';
  const proof=m.questions.map(q=>'<section class="ce-proof channel-'+q.index+'" id="proof-'+q.index+'"><header><span>'+h(q.label)+
    '</span><h2>'+heading(m,q.headline||q.result.reading)+'</h2>'+(q.note?'<p>'+heading(m,q.note)+'</p>':'')+'</header><div>'+proofFigure(m,q)+'</div></section>').join('');
  const notable=observation(m);
  const bridge=article&&m.changes?story.incrementBridge(m,m.changes,notable?.label,closingShare(m)):'';
  const wrap=bridge?'<section class="ce-final-section">'+
    (spec.closing?.title?'<h2>'+heading(m,spec.closing.title)+'</h2>':'')+
    (spec.closing?.text?'<p>'+heading(m,spec.closing.text)+'</p>':'')+bridge+'</section>':'';
  const body=article?
    '<div class="ce-article-hero"><div>'+head+'</div><div>'+answers(m,true)+'</div></div><div class="ce-intro-proof'+(hasProfile?' ce-article-profile':'')+'">'+joint+'</div>'+proof+wrap+audit:
    '<div class="ce-brief-top">'+head+answers(m)+'</div>'+joint+audit;
  const css=['visual-language.css','editorial-canvas.css','editorial-forms.css','jee-identity.css','comparison-editions.css','comparison-story.css'].map(asset).join('\n');
  return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+h(spec.title)+
    '</title><style>'+css+'\n:root{'+themeVars(m.palette)+'}</style></head><body class="comparison-edition '+(article?'comparison-article':'comparison-sheet')+
    '"><main>'+body+'<footer class="ce-source">'+sourceLine(m)+'</footer></main><script type="application/json" id="source-data">'+
    JSON.stringify(spec).replaceAll('<','\\u003c')+'</script><script>'+asset('editorial-canvas.js')+'\n'+asset('comparison-editions-motion.js')+'</script></body></html>';
}

function deck(spec,build){
  const m=prepare(spec);
  assert.equal(spec.delivery,'briefing','Use delivery: briefing for the projected edition');
  const topics=[spec.coverTitle||spec.title,...m.questions.map(q=>q.headline||q.label),spec.closing?.title||m.questions.map(q=>q.label).join('与')+'对照'];
  const summary=spec.closing?.text||m.questions.map(q=>q.result.reading).join('。');
  const hasProfile=story.closedPair(m,m.contribution);
  const magnify=m.changes&&m.changes.length>=2;
  const notable=observation(m);
  const share=closingShare(m);
  const bridge=magnify?story.incrementBridge(m,m.changes,notable?.label,share):'';
  const coverType=hasProfile?'composition':m.rankable?'ranks':'comparison';
  const coverPlot=hasProfile?story.profile(m):m.rankable?rankComparison(m):ledger(m,m.questions,pickRows(m,5));
  const coverNum=hasProfile?'<div class="ce-cover-total"><strong>'+h(story.signed(m.table.whole[1]-m.table.whole[0]))+
    '</strong><span>'+h(m.table.unit)+'</span><p>'+h(m.table.labels[1])+' 比 '+h(m.table.labels[0])+'</p></div>':answers(m);
  const closingRead=notable&&m.changes?m.changes.find(row=>row.label===notable.label):null;
  const shareRate=new Intl.NumberFormat('zh-CN',{maximumFractionDigits:1});
  let ending='';
  if(bridge&&share)ending='<div class="ce-ending-number"><strong>'+h(shareRate.format(share.share))+
    '</strong> %<p>'+h(share.label)+'占净变化</p></div>';
  else if(bridge&&closingRead)ending='<div class="ce-ending-number"><strong>'+h(story.signed(closingRead.value))+
    '</strong> '+h(m.table.unit)+'</div>';
  function textSize(text,normal,minimum,column){
    const lines=text.split('\n');
    if(lines.length===1)return Math.max(minimum,Math.min(normal,Math.floor(normal*520/Math.max(520,story.labelWidth(text)))));
    const widest=Math.max(...lines.map(story.labelWidth));
    return Math.max(minimum,Math.min(normal,Math.floor(column*23/Math.max(1,widest))));
  }
  const contents=[
    '<div class="ce-cover-grid cover-'+coverType+'"><header class="ce-cover-copy"><h1 style="--title-size:'+
      textSize(topics[0],88,48,553)+'px">'+heading(m,topics[0])+'</h1>'+lead(m,spec.coverLead??spec.lead)+coverNum+
      '</header><div class="ce-cover-art">'+coverPlot+'</div></div>',
    ...m.questions.map(q=>{
      const chart=proofFigure(m,q,true);
      return '<div class="ce-evidence-page channel-'+q.index+
        (chart.includes('data-chart="scale-rate"')?' ce-map-page':'')+'"><header><h2 style="--title-size:'+
        textSize(topics[q.index+1],66,45,495)+'px">'+heading(m,topics[q.index+1])+'</h2>'+answer(q)+
        lead(m,q.note||'')+'</header><div class="ce-proof-art">'+chart+'</div></div>';
    }),
    '<div class="ce-end-page'+(bridge?' has-bridge':'')+'"><div class="ce-end-head"><div><h2>'+heading(m,topics[3])+
      '</h2>'+lead(m,summary)+'</div>'+ending+'</div>'+ (bridge||closingPlot(m,notable)) +'</div>'
  ];
  const scenes=contents.map((content,i)=>'<section class="scene comparison-edition comparison-deck ce-story-deck ce-scene-'+i+'" data-label="'+h(topics[i])+
    '" data-motion="active"'+(i?' hidden':'')+'>'+mast(m)+'<div class="ce-screen">'+content+'</div><footer class="ce-slide-foot"><span>'+sourceLine(m)+'</span><span>'+
    String(i+1).padStart(2,'0')+' / 04</span></footer></section>');
  const sources=m.src.url?[m.src]:spec.sources;
  const noScript='<noscript><style>'+[
    'body.deck{overflow:auto}',
    '.viewport,.frame,.stage{display:block;position:static;width:auto;height:auto;zoom:1;transform:none}',
    '.stage .comparison-deck.scene{display:block!important;width:auto;height:auto;min-height:0;overflow:visible;padding:20px}',
    '.comparison-deck .ce-titleblock,.comparison-deck .ce-evidence-page{margin:10px 0;min-height:0}',
    '.comparison-deck .ce-screen{position:static;display:block}',
    '.comparison-deck .ce-cover-grid,.comparison-deck .ce-end-page{display:block}',
    '.comparison-deck .ce-evidence-page,.comparison-deck .ce-opening-evidence,.comparison-deck .ce-answers{display:block}',
    '.comparison-deck h1,.comparison-deck h2{font-size:36px}',
    '.comparison-deck .ce-slide-foot,.dockbar,.peek,.editorial-type{display:none}',
    '.comparison-deck .ce-lead{font-size:17px}',
    '.comparison-deck .comparison-answer{display:block;margin:15px 0}',
    '.comparison-deck .ce-evidence-page>header{padding:0;border:0}',
    '.comparison-deck .answer-number b{font-size:35px}',
    '.comparison-deck .comparison-ledger :is(th,.ce-measure strong){font-size:15px}',
    '.ce-archive{padding:20px}'
  ].join('')+'</style>'+
    '<footer class="ce-archive">'+(spec.showDetails===true?details(m):'')+sourceLine(m)+'</footer></noscript>';
  return build({...spec,palette:m.palette,sources,slides:topics.map(title=>({title}))},
    {scenes,source:spec,details:spec.showDetails===true?details(m):'',noScript});
}

module.exports={matches,report,deck};

if(require.main===module){
  try{
    const [input,folder,...extra]=process.argv.slice(2);
    assert.ok(input&&folder&&!extra.length,'node scripts/comparison-editions.cjs input.json output-directory');
    const spec=JSON.parse(fs.readFileSync(input,'utf8').replace(/^\uFEFF/,''));
    const {format,delivery,...shared}=spec;
    const buildReport=require('./build_editorial_report.cjs').build;
    const buildDeck=require('./build_editorial_deck.cjs').build;
    const files=[
      ['brief.html',buildReport({...shared,format:'a4'})],
      ['report.html',buildReport({...shared,format:'report'})],
      ['deck.html',buildDeck({...shared,delivery:'briefing'})]
    ];
    fs.mkdirSync(folder,{recursive:true});
    for(const [name,html] of files)fs.writeFileSync(path.join(folder,name),html);
  }catch(error){
    console.error(error.message);
    process.exitCode=1;
  }
}

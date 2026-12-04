'use strict';

const assert=require('node:assert/strict');
const fs=require('node:fs');
const {encodeFigure}=require('./briefing-encodings.cjs');
const intents=['level','change','swing','rate','relative-rate','contribution','movement','lookup'];
const named=value=>typeof value==='string'&&value.trim().length>0;
const number=new Intl.NumberFormat('zh-CN',{maximumSignificantDigits:15});
const fmt=value=>number.format(value);
const signed=value=>(value>0?'+':value<0?'−':'')+fmt(Math.abs(value));
const text=parts=>parts.filter(Boolean).join('。');

// Read the decimal form that survived JSON parsing. Scaling before subtraction
// keeps 1.2−1.1 tied with 0.3−0.2 and lets reported totals reconcile exactly.
function decimal(value){
  const [mantissa,exponent='0']=String(value).split('e');
  const places=(mantissa.split('.')[1]??'').length-Number(exponent);
  return {coefficient:BigInt(mantissa.replace('.','')),places};
}

function chooseFigure(source,intent){
  assert.ok(intents.includes(intent),'Unknown reader question: '+intent+'; choose '+intents.join(', '));
  const {labels,data,unit,whole,partition,missingReasons={}}=source;
  assert.ok(Array.isArray(labels)&&labels.length===2&&labels.every(named)&&labels[0]!==labels[1]&&named(unit),
    'Supply two distinct comparable period labels and one unit');
  assert.ok(Array.isArray(data)&&data.length&&data.every(row=>Array.isArray(row)&&row.length===3&&named(row[0])&&
    row.slice(1).every(v=>v===null||Number.isFinite(v)))&&new Set(data.map(r=>r[0])).size===data.length,
    'Each named object needs two finite values or explicit nulls');
  assert.ok(whole===undefined||(Array.isArray(whole)&&whole.length===2&&whole.every(v=>v===null||Number.isFinite(v))),
    'Supply the two reported totals or null for an unreported total');
  assert.ok(partition===undefined||typeof partition==='boolean','Declare whether the objects form a complete disjoint partition');
  if(source.additive!==undefined)assert.equal(typeof source.additive,'boolean','Declare whether the measure is additive');
  if(source.digits!==undefined)assert.ok(Number.isInteger(source.digits)&&source.digits>=0&&source.digits<=6,'Use zero to six decimals');
  for(const [name,reasons] of Object.entries(missingReasons)){
    const row=data.find(r=>r[0]===name);
    assert.ok(row&&Array.isArray(reasons)&&reasons.length===2&&reasons.every((reason,i)=>reason===null||
      (row[i+1]===null&&named(reason))),'A missing reason must describe its matching null observation');
  }
  const values=data.flatMap(r=>r.slice(1)).concat(whole??[]).filter(Number.isFinite);
  const scale=values.reduce((p,value)=>Math.max(p,decimal(value).places),0);
  const integer=value=>{
    const d=decimal(value);
    return d.coefficient*10n**BigInt(scale-d.places);
  };
  const amount=value=>Number(value.toString()+'e-'+scale);
  const digits=source.digits??Math.min(6,scale);
  const period=labels.join(' → ');
  const topic=source.title??'各分项';
  const src=source.source;
  const attribution=typeof src==='string'?src:[src?.label,src?.url].filter(Boolean).join(' ');
  const provenance=text([source.note,attribution&&'来源：'+attribution]);
  if(intent==='lookup'){
    const display=(value,label,index)=>value===null?(missingReasons[label]?.[index]??'缺报'):fmt(value);
    const table={headers:['项目',...labels],rows:data.map(([label,before,after])=>
      [label,display(before,label,0),display(after,label,1)])};
    return {figure:{id:source.id??intent,title:topic+' · 两期原值',kind:'lookupTable',unit,table,note:provenance},
      reason:'按对象和期间查原值，保留来源顺序及缺报原因',reading:'按行查项目，按列查期间',
      ranking:[],rankingUnit:unit,leaders:[],omitted:[],status:'lookup'};
  }
  const rows=data.map(([label,before,after])=>{
    const gap=before!==null&&after!==null?integer(after)-integer(before):null;
    assert.ok(gap===null||Number.isFinite(amount(gap)),'Change exceeds the supported numeric range');
    return {label,before,after,gap};
  });
  const omission=(r,i)=>labels[i]+' '+(missingReasons[r.label]?.[i]??'缺报');
  const missing=r=>[r.before,r.after].map((v,i)=>v===null?omission(r,i):'').filter(Boolean).join('、');
  const raw=(r,suffix='')=>[r.before,r.after].map((v,i)=>v===null?(missingReasons[r.label]?.[i]??'缺报'):fmt(v)+suffix).join(' → ');
  const points=unit==='%';
  const includesTotals=['change','contribution','movement'].includes(intent);
  const reconciled=includesTotals&&!points&&unit!=='个百分点'&&source.additive!==false&&
    partition===true&&whole?.every(Number.isFinite)&&rows.every(r=>r.gap!==null)&&
    whole.every((value,i)=>integer(value)===rows.reduce((sum,r)=>sum+integer(i?r.after:r.before),0n));
  const rateQuestion=intent==='rate'||intent==='relative-rate';
  const relative=rateQuestion&&(!points||intent==='relative-rate');
  const changeUnit=points?'个百分点':unit;
  const omitted=[],rankable=[];
  for(const r of rows){
    let problem=intent==='level'?(r.after===null?omission(r,1):''):missing(r);
    if(!problem&&relative&&r.before<=0)problem=r.before===0?'基期为零':'基期为负';
    if(problem){omitted.push({label:r.label,reason:problem});continue;}
    const numerator=intent==='level'?integer(r.after):r.gap;
    const denominator=relative?integer(r.before):1n;
    const value=relative?amount(r.gap)/r.before*100:amount(numerator);
    assert.ok(Number.isFinite(value),'Percentage exceeds the supported numeric range');
    rankable.push({...r,numerator,denominator,value});
  }
  const metric=row=>intent==='swing'&&row.numerator<0n?-row.numerator:row.numerator;
  const compare=(a,b)=>{
    const d=metric(b)*a.denominator-metric(a)*b.denominator;
    return d>0n?1:d<0n?-1:0;
  };
  rankable.sort(compare);
  const leaders=rankable.filter(r=>compare(rankable[0],r)===0).map(r=>r.label);
  const top=rankable[0],bottom=rankable.at(-1);
  const tail=rankable.filter(r=>compare(bottom,r)===0).map(r=>r.label).join('、');
  const numericUnit=intent==='level'?unit:relative?'%':changeUnit;
  const rateDigits=Math.min(4,source.digits??Math.max(1,scale));
  const displayDigits=rateQuestion?rateDigits:digits;
  const readValue=v=>new Intl.NumberFormat('zh-CN',{maximumFractionDigits:displayDigits}).format(v);
  const readSigned=v=>{
    const step=10**-displayDigits;
    if(rateQuestion&&v!==0&&Math.abs(v)<step/2)return (v>0?'↑':'↓')+' <'+readValue(step);
    return (v>0?'+':v<0?'−':'')+readValue(Math.abs(v));
  };
  const lossFirst=['change','contribution','movement'].includes(intent)&&top?.value<=0&&bottom?.value<0;
  const inReadingOrder=lossFirst?[...rankable].sort((a,b)=>-compare(a,b)):rankable;
  const leadingNames=inReadingOrder.filter(row=>compare(inReadingOrder[0],row)===0).map(row=>row.label);
  let ranking=inReadingOrder.map(({label,value})=>({label,value})),rankingUnit=numericUnit;
  const sortedNames=new Set(rankable.map(r=>r.label));
  const ordered=[...inReadingOrder,...rows.filter(r=>!sortedNames.has(r.label))];
  const omittedNote=omitted.map(item=>item.label+'（'+item.reason+'）').join('、');
  const suffix=omittedNote?'可比范围之外：'+omittedNote:'';
  const common={id:source.id??intent,unit};
  const focus=(intent!=='swing'&&bottom?.value<0)?[
    ...(top.value>0?leaders:[]),...rankable.filter(r=>compare(bottom,r)===0).map(r=>r.label)
  ]:leaders;
  const pair=(title)=>({...common,title,kind:'paired',labels:[...labels],digits,missingReasons,
    data:ordered.map(r=>[r.label,r.before,r.after]),highlight:focus});
  const baseBar=(title,data,unit,digits)=>({id:common.id,title,unit,kind:'bar',data,ordered:true,treatment:'direct',digits,highlight:leaders});
  const topRead=top?leaders.join('、')+(leaders.length>1?'并列':'')+'，'+(intent==='level'?readValue:readSigned)(top.value)+' '+numericUnit:'';
  const questionTitle={
    level:topic+' · '+labels[1]+'水平',change:topic+' · 分项净变化',swing:topic+' · 不分升降的最大变动',
    rate:topic+(points?' · 百分点变化':' · 相对基期变化率'),'relative-rate':topic+' · 相对基期变化率',
    contribution:topic+' · 增减来源',movement:topic+' · 两期位置'
  }[intent];
  let figure,reason,reading,status='comparable',figureNote='';
  if(intent==='level'){
    figure=baseBar(questionTitle,ranking.map(r=>[r.label,r.value]),unit,digits);
    reason='按'+labels[1]+'已报原值从大到小排列，同一零点比较水平（'+unit+'）';
    reading=top?'本期最高为'+topRead:'本期各分项均缺报';
    figureNote=suffix;
  }else if(rateQuestion){
    const inlinePercent=relative&&points;
    figure=rows.length>=2?{...common,title:questionTitle,kind:'growthCompare',periods:[...labels],
      measure:relative?'relative':'points',...(inlinePercent?{inlineRawUnit:true}:{}),
      digits:rateDigits,data:ordered.map(r=>[r.label,unit,r.before,r.after]),highlight:leaders}:
      {...baseBar(questionTitle,ranking.map(r=>[r.label,r.value]),numericUnit,rateDigits),signed:true};
    reason=relative?'按每项净变化除以它的正基期原值，用 % 表示相对变化率':'源数为百分数，按本期减基期的百分点差排序';
    reading=!top?'各项均无可比变化率':(top.value<0?'可比项全部下降，降幅最小为':'可比项变化最大为')+topRead;
    if(inlinePercent&&top&&leaders.length===1)reading=top.label+'从 '+fmt(top.before)+'% 到 '+fmt(top.after)+'%，相对变化 '+readSigned(top.value)+'%';
    figureNote=text([suffix,rows.length===1?period+' 原值（'+unit+'）：'+raw(rows[0],inlinePercent?'%':''):'']);
  }else{
    if(top){
      figure=encodeFigure(pair(questionTitle),intent==='movement'?'connected-pair':'delta-bars');
    }else{
      // Preserve everything that was observed even when no difference exists.
      figure=baseBar(topic+' · '+labels[1]+'已报原值',rows.filter(r=>r.after!==null).map(r=>[r.label,r.after]),unit,digits);
      figureNote=period+' 原值（'+unit+'）：'+rows.map(r=>r.label+' '+raw(r)).join('；');
    }
    reason=intent==='movement'?'同一对象两期都用原值位置，连接线保留变化的方向':
      '同一零点比较本期减基期的有符号差额（'+changeUnit+'），逐项保留两期原值';
    if(!top)reading='没有可计算两期差额的分项';
    else if(top.value===0&&bottom.value===0)reading='各可比项变化均为 0 '+changeUnit;
    else if(top.value<=0)reading='降幅最大为'+tail+'，'+readSigned(bottom.value)+' '+changeUnit;
    else reading='增量最大为'+topRead+(bottom.value<0?'；降幅最大为'+tail+'，'+readSigned(bottom.value)+' '+changeUnit:'');
    if(intent==='swing'){
      reason='按两期差额的绝对值比较幅度，条从零点向两侧展开，带符号读数保留升降方向（'+changeUnit+'）';
      if(top&&top.value!==0){
        const ties=rankable.filter(r=>compare(top,r)===0);
        reading=(ties.length>1?'并列':'')+'变动最大为'+ties.map(r=>r.label+'（'+readSigned(r.value)+' '+changeUnit+'）').join('、');
      }
    }
    if(intent==='contribution'){
      let gap=null,restriction='';
      if(points||unit==='个百分点'||source.additive===false)restriction=points?'独立比率不能合计为总增量':'该指标不可加总';
      else if(!partition)restriction='尚未确认分项互斥且完整';
      else if(!whole||whole.includes(null))restriction='缺少两期官方总额';
      else if(omitted.length)restriction='部分分项缺期，两期分项尚无法完整对账';
      else if(!reconciled)restriction='分项原值与官方总额未逐期对平';
      else{
        gap=integer(whole[1])-integer(whole[0]);
        if(gap===0n)restriction=rows.every(r=>r.gap===0n)?'各分项两期均持平，没有可分配的增减额':'正负变化相抵，总净变化为零';
        else if(rows.some(r=>r.gap*gap<0n))restriction='正负变化相抵';
        else if(rows.length===1)restriction='只有一个分项';
      }
      if(restriction){
        reason=restriction+'，按分项的有符号差额保留可核对的变化';
        status=gap===null?'unreconciled':'signed-change';
        figureNote=text([figureNote,restriction,gap!==null?'总净变化 '+signed(amount(gap))+' '+unit:'']);
      }else{
        const term=gap>0n?'增额':'降额',total=Math.abs(amount(gap));
        // For reductions the largest absolute loss contributes most.
        const parts=[...rankable].sort((a,b)=>gap>0n?compare(a,b):-compare(a,b));
        const partData=parts.map(r=>[r.label,Math.abs(amount(r.gap))]);
        figure=encodeFigure({...common,title:topic+' · 总'+term+'来自哪些分项',kind:'composition',data:partData,whole:total,
          wholeLabel:period+' 总'+term},'part-band');
        ranking=partData.map(([label,value])=>({label,value:value/total*100}));rankingUnit='%';
        const first=leadingNames.join('、');
        reason='两期分项均对平官方总额且变化同向，按分项'+term+'占总'+term+'的比例分段';
        const pct=ranking[0].value;
        const pctRead=pct>0&&pct<.05?'<0.1':pct<100&&pct>=99.95?'>99.9':new Intl.NumberFormat('zh-CN',{maximumFractionDigits:1}).format(pct);
        reading=first+'占总'+term+'的 '+pctRead+'%（'+fmt(partData[0][1])+' / '+fmt(total)+' '+unit+'）';
        status='reconciled-share';
      }
    }
  }
  if(!top){
    status='no-comparable-values';
    if(['change','swing','movement','contribution'].includes(intent))reason='没有完整可比的两期原值，列出各项已报值（'+unit+'）及缺口';
  }
  if(reconciled){
    const delta=amount(integer(whole[1])-integer(whole[0]));
    if(Number.isFinite(delta))figure.comparisonTotals={labels:[...labels],values:[...whole],delta,digits};
  }
  figure.note=text([figure.note,figureNote,provenance]);
  return {figure,reason,reading,ranking,rankingUnit,leaders:leadingNames,omitted,status};
}

function resolveQuestionFigure(figure,tables){
  if(figure?.kind!=='fromQuestion')return figure;
  assert.ok(Object.keys(figure).every(k=>['kind','table','intent','id','title','analysis'].includes(k)),
    'A fromQuestion reference may specify only table, intent, id, title and analysis');
  assert.ok(named(figure.id)&&named(figure.table)&&tables&&Object.hasOwn(tables,figure.table),'Name an existing comparison table and figure id');
  assert.ok(figure.title===undefined||named(figure.title),'Use a nonempty custom figure title');
  assert.ok(figure.analysis===undefined||named(figure.analysis),'Supply a short analysis paragraph');
  const result=chooseFigure(tables[figure.table],figure.intent).figure;
  return {...result,id:figure.id,title:figure.title??result.title,
    ...(figure.analysis===undefined?{}:{analysis:figure.analysis})};
}

if(require.main===module){
  try{
    const [file,intent,flag,...extra]=process.argv.slice(2);
    assert.ok(file&&intents.includes(intent)&&!extra.length&&(flag===undefined||flag==='--figure'),
      'node scripts/question-figure.cjs source.json <'+intents.join('|')+'> [--figure]');
    const result=chooseFigure(JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'')),intent);
    process.stdout.write(JSON.stringify(flag?result.figure:result,null,2)+'\n');
  }catch(error){console.error(error.message);process.exitCode=1;}
}
module.exports={chooseFigure,resolveQuestionFigure,supportsIntent:intent=>intents.includes(intent)};

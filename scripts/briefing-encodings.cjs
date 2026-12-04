'use strict';

const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {closedComposition} = require('./evidence-relationships.cjs');
const named = value => typeof value === 'string' && Boolean(value.trim());
const uniqueNames = labels => labels.every(named) && new Set(labels).size === labels.length;
const rules = {
  'connected-pair': {input:'paired', kind:'paired', marks:'[data-pair-row] circle', reading:'两期原值在同一把尺上的位置和移动'},
  'delta-bars': {input:'paired', kind:'deltaBars', marks:'.ed-bar .track .bar', reading:'以零为起点的差额长度，行名下核对两期原值'},
  'paired-bars': {input:'paired', kind:'paired', marks:'[data-paired-level]', reading:'两个零基柱并列，先读每个对象的两期实际规模'},
  'part-band': {input:'composition', kind:'composition', marks:'.part-band-segments rect', reading:'一个总体分成各段，沿各段读名称、占比和原值'},
  'part-bars': {input:'composition', kind:'bar', marks:'.ed-bar .bar,rect.jee-measure-body', reading:'各对象从同一零点起读，在总体尺度上直接比长度'}
};

function validatePair(f) {
  assert.ok(Array.isArray(f.labels) && f.labels.length === 2 && uniqueNames(f.labels),'Name both comparable periods');
  assert.ok(f.data.every(row=>row.length===3 && row.slice(1).every(v=>v===null||Number.isFinite(v))),
    'Supply two readings per category; null marks an unavailable reading');
  assert.ok(f.data.some(([,a,b])=>Number.isFinite(a)&&Number.isFinite(b)&&Number.isFinite(b-a)),
    'A change comparison needs at least one complete pair');
  assert.ok(f.data.every(([,a,b])=>a===null||b===null||Number.isFinite(b-a)),'Change exceeds the supported numeric range');
  if (f.digits !== undefined) assert.ok(Number.isInteger(f.digits)&&f.digits>=0&&f.digits<=6,'Use zero to six decimals');
  for(const [name,reasons] of Object.entries(f.missingReasons??{})){
    const row=f.data.find(row=>row[0]===name);
    assert.ok(row && Array.isArray(reasons)&&reasons.length===2&&reasons.every((reason,i)=>
      reason===null||(row[i+1]===null&&named(reason))),'Give missing reasons only for the matching null observations');
  }
}

function pairedBarsFit(f) {
  return f.data.length<=6&&f.data.every(([,a,b])=>Number.isFinite(a)&&Number.isFinite(b)&&a>=0&&b>=0);
}

function comparisonTableHash(figure,tables){
  if(figure.kind!=='fromQuestion')return null;
  assert.ok(tables&&Object.hasOwn(tables,figure.table),'Name an existing comparison table');
  return createHash('sha256').update(JSON.stringify(tables[figure.table])).digest('hex');
}

function sourceForEncoding(figure, tables) {
  const referenced=figure.kind==='fromQuestion';
  // Resolve at call time: chooseFigure itself uses the ordinary encoding path.
  let f=referenced?require('./question-figure.cjs').resolveQuestionFigure(figure,tables):structuredClone(figure);
  // The default percentage question ranks absolute point differences.
  // Recover the exact period values even for the single-series bar case.
  if(referenced&&figure.intent==='rate'&&tables[figure.table].unit==='%'){
    const levels=require('./question-figure.cjs').resolveQuestionFigure({...figure,intent:'movement'},tables);
    if(levels.kind==='paired')f={...levels,title:f.title,note:f.note,highlight:f.highlight};
  }
  if(f.kind==='deltaBars')f.kind='paired';
  return f;
}

function validateEvidence(f) {
  assert.ok(named(f.title)&&named(f.unit)&&Array.isArray(f.data)&&f.data.length&&
    f.data.every(Array.isArray)&&uniqueNames(f.data.map(row=>row[0])),'Keep a chart title, one unit and distinct category names');
  if (f.kind==='paired') validatePair(f);
  else {
    assert.ok(named(f.wholeLabel)&&f.data.every(row=>row.length===2),'Name the reported whole and supply one disjoint value per part');
    closedComposition(f.data.map(row=>row[1]),f.whole);
  }
}

function encodeSource(f, as) {
  const rule=rules[as];
  assert.equal(f.kind,rule.input,'The encoding must suit the source relationship');
  validateEvidence(f);
  // An explicit scale or specialized treatment may carry a cross-page contract.
  // Reject unsupported fields instead of silently dropping their semantics.
  const fields=['kind','id','title','unit','measure','data','note','analysis','briefAnswer','comparisonTotals',
    ...(rule.input==='paired'?['labels','digits','missingReasons','highlight','pairStyle']:['whole','wholeLabel','segmentLabels'])];
  assert.ok(Object.keys(f).every(k=>fields.includes(k)),'Keep custom scales and specialized figures intact; use layout comparison for these pages');
  if(f.highlight!==undefined)assert.ok(Array.isArray(f.highlight)&&f.highlight.every(name=>f.data.some(row=>row[0]===name)),
    'Highlight an existing category');
  if(rule.input==='paired'){
    f.kind=rule.kind;
    if(as==='connected-pair') f.pairStyle='direct';
    else if(as==='paired-bars'){
      assert.ok(pairedBarsFit(f),'并列双柱适合一至六组完整的非负两期原值');
      f.pairStyle='bars';
    }
    else delete f.pairStyle;
  }else{
    f.kind=rule.kind;
    if(as==='part-band') f.segmentLabels=true;
    if(as==='part-bars'){
      delete f.segmentLabels;
      Object.assign(f,{ordered:true,scaleMin:0,scaleMax:f.whole,treatment:'direct'});
    }
    const total=f.wholeLabel+' '+f.whole.toLocaleString('zh-CN',{maximumSignificantDigits:15})+' '+f.unit;
    if(f.note!==total&&!(typeof f.note==='string'&&f.note.startsWith(total+'。')))f.note=[total,f.note].filter(Boolean).join('。');
  }
  return f;
}

function encodeFigure(figure, as, tables) {
  assert.ok(Object.hasOwn(rules,as),'Specify a supported encoding');
  return encodeSource(sourceForEncoding(figure,tables),as);
}

function encodingCandidates(figure, tables) {
  const source = sourceForEncoding(figure,tables);
  const encodings = Object.keys(rules);
  // An invalid comparison or composition must not become a layout-only draft.
  if (encodings.some(key => rules[key].input === source.kind)) validateEvidence(source);
  const leadsWithChange = source.kind === 'paired' && (figure.kind === 'deltaBars' ||
    (figure.kind === 'fromQuestion' && ['change','swing','contribution'].includes(figure.intent)));
  const preferred = leadsWithChange ? 'delta-bars' : source.pairStyle==='bars' ? 'paired-bars' : null;
  const order = preferred ? [preferred, ...encodings.filter(key => key !== preferred)] : encodings;
  const eligible = [], rejected = [];
  for (const encoding of order) {
    const rule = rules[encoding];
    if (rule.input !== source.kind) {
      rejected.push({encoding, reason:'图形需要 ' + rule.input + '，当前证据是 ' + source.kind});
      continue;
    }
    try {
      encodeSource(structuredClone(source),encoding);
      eligible.push({encoding, reading:rule.reading});
    } catch (error) {
      if (!(error instanceof assert.AssertionError)) throw error;
      rejected.push({encoding, reason:error.message});
    }
  }
  return {relationship:source.kind,eligible,rejected};
}

function encode(slide, edit, deck) {
  assert.ok(edit && Object.keys(edit).every(k=>['figure','as'].includes(k)) && named(edit.figure),
    'Specify one figure id and a supported encoding');
  const matches=(slide.figures??[]).filter(f=>f.id===edit.figure);
  assert.equal(matches.length,1,'Choose a unique figure on this page; cross-page reused figures keep their own scale and geometry');
  const f=matches[0], index=slide.figures.indexOf(f);
  const tableHash=comparisonTableHash(f,deck.comparisonTables);
  const signature=[f,deck.source,deck.sources,deck.provenance];
  if(tableHash)signature.push(tableHash);
  const evidenceHash=createHash('sha256').update(JSON.stringify(signature)).digest('hex');
  slide.figures[index]=encodeFigure(f,edit.as,deck.comparisonTables);
  return {figure:edit.figure,index,as:edit.as,...rules[edit.as],evidenceHash,...(tableHash?{tableHash}:{})};
}

function deltaBars(f,{h,bar}){
  validatePair(f);
  const formatter=new Intl.NumberFormat('zh-CN',{maximumFractionDigits:f.digits??1,minimumFractionDigits:f.digits??1});
  const format=value=>formatter.format(value);
  const indexed=/^指数(?:点)?(?:$|[\s（(·｜])/u.test(f.unit);
  const levelLabel=indexed?f.unit.replace(/^指数点/u,'指数'):'原值 · '+f.unit;
  const deltaUnit=indexed?'指数点':f.unit==='%'?'个百分点':f.unit;
  const values=[],pointers=new Map(),unavailable=[];
  for(const [label,before,after] of f.data){
    const raw=[before,after].map((value,i)=>value===null?(f.missingReasons?.[label]?.[i]??'缺报'):format(value));
    const pair='<small class="growth-originals"><span>'+h(raw[0])+'</span> → <span>'+h(raw[1])+'</span></small>';
    pointers.set(label,pair);
    if(before===null||after===null)unavailable.push('<div class="growth-unavailable" data-evidence-row="'+h(label)+'"><span>'+h(label)+pair+'</span><strong>差额 —</strong></div>');
    else values.push([label,after-before]);
  }
  const geometry=bar({data:values,ordered:true,signed:true,highlight:f.highlight,proofStep:.085},{
    readChange:value=>(Number(Math.abs(value).toFixed(f.digits??1))===0?'':value>0?'+':value<0?'−':'')+format(Math.abs(value)),
    rawPair:label=>pointers.get(label)
  });
  return '<div class="growth-compare"><p class="growth-periods">'+h(f.labels.join(' → '))+
    '<span>'+h(levelLabel)+'</span><span>差额 · '+h(deltaUnit)+'</span></p>'+geometry+unavailable.join('')+'</div>';
}

module.exports={encode,encodeFigure,encodingCandidates,deltaBars,comparisonTableHash,pairedBarsFit};

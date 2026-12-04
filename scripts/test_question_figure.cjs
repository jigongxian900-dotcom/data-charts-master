'use strict';

const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {chooseFigure,resolveQuestionFigure}=require('./question-figure.cjs');
const {plate}=require('./build_editorial_report.cjs');
const {build:buildDeck}=require('./build_editorial_deck.cjs');

const source={title:'业务收入',labels:['2024','2025'],unit:'百万元',partition:true,whole:[1110,1165],
  data:[['成熟业务',1000,1005],['成长业务',100,130],['新业务',10,30]],source:{label:'财务附表',url:'https://example.org/sales'}};
const original=structuredClone(source);
function check(intent,s=source){
  const result=chooseFigure(s,intent);
  assert.ok(result.reason.length&&result.reading.length);
  const markup=plate(result.figure);
  assert.ok(markup.includes(result.figure.title));
  assert.doesNotMatch(markup,/\b(?:NaN|Infinity|undefined)\b/);
  const deck=buildDeck({title:'选图验证',delivery:'briefing',slides:[
    {title:'比较问题',figures:[result.figure]},{title:'原始数据见附表',layout:'chapter'}
  ]});
  assert.ok(deck.includes('data-geometry="'+result.figure.kind+'"'));
  return result;
}
const level=check('level'),delta=check('change'),rate=check('rate'),parts=check('contribution');
assert.deepEqual([level,delta,rate,parts].map(x=>x.figure.kind),['bar','deltaBars','growthCompare','composition']);
assert.deepEqual([level,delta,rate].map(r=>r.ranking[0].label),['成熟业务','成长业务','新业务']);
assert.deepEqual(delta.ranking.map(r=>r.value),[30,20,5]);
assert.deepEqual(rate.ranking.map(r=>r.value),[200,30,.5]);
assert.equal(parts.figure.whole,55);
assert.equal(parts.rankingUnit,'%');
assert.match(parts.reading,/54.5%/);
assert.match(parts.figure.note,/财务附表/);
assert.equal(check('movement').figure.pairStyle,'direct');
assert.deepEqual(source,original);

const negative={...source,data:[['甲',100,88],['乙',15,12],['丙',20,20]],whole:[135,120]};
assert.deepEqual(check('contribution',negative).ranking,[{label:'甲',value:80},{label:'乙',value:20},{label:'丙',value:0}]);
assert.match(check('contribution',negative).reading,/总降额/);
assert.match(check('change',negative).reading,/降幅最大为甲/);
assert.deepEqual(check('change',negative).figure.highlight,['甲']);
assert.deepEqual(check('change',negative).ranking.map(r=>r.value),[-12,-3,0]);
assert.deepEqual(check('contribution',negative).leaders,['甲']);
assert.deepEqual(check('movement',negative).leaders,['甲']);
assert.deepEqual(check('swing',{...source,data:[['升',8,11],['降',6,3]]}).leaders,['升','降']);
const mix={...source,data:[['甲',5,8],['乙',9,8]],whole:[14,16]};
const swingSource={...source,data:[['增加',12,17],['大幅下降',20,8],['温和下降',8,6]]};
assert.equal(check('change',swingSource).ranking[0].label,'增加');
const swing=check('swing',swingSource);
assert.deepEqual(swing.ranking.map(r=>r.value),[-12,5,-2]);
assert.equal(swing.figure.data[0][0],'大幅下降');
assert.deepEqual(swing.figure.highlight,['大幅下降']);
assert.match(swing.reading,/大幅下降（−12 百万元）/);
const swingTie=check('swing',{...source,data:[['甲',5,8],['乙',9,6],['丙',3,4]]});
assert.match(swingTie.reading,/并列.*甲（\+3 百万元）、乙（−3 百万元）/);
assert.equal(check('contribution',mix).figure.kind,'deltaBars');
assert.match(check('contribution',mix).figure.note,/正负变化相抵.*总净变化 \+2/);
const offset={...mix,data:[['甲',5,6],['乙',7,6]],whole:[12,12]};
assert.match(check('contribution',offset).figure.note,/净变化为零/);
const flat={...mix,data:[['甲',1,1],['乙',0,0]],whole:[1,1]};
assert.match(check('contribution',flat).reading,/均为 0/);
assert.match(check('contribution',{...source,whole:[1111,1166]}).figure.note,/未逐期对平/);
assert.match(check('contribution',{...source,partition:false}).figure.note,/尚未确认/);
assert.match(check('contribution',{...source,additive:false}).figure.note,/不可加总/);
assert.match(check('contribution',{...source,whole:undefined}).figure.note,/缺少两期官方总额/);
const missing={...source,data:[['新店',null,8],['甲',0,4],['乙',-2,6],['丙',10,11],['丁',3,null]],
  missingReasons:{'新店':['未开业',null]},whole:[11,29]};
const omitted=check('rate',missing);
assert.deepEqual(omitted.ranking,[{label:'丙',value:10}]);
assert.deepEqual(omitted.omitted.map(r=>r.reason),['2024 未开业','基期为零','基期为负','2025 缺报']);
assert.deepEqual(check('change',missing).ranking.map(r=>r.value),[8,4,1]);
assert.deepEqual(check('level',missing).ranking.map(r=>r.value),[11,8,6,4]);
assert.equal(check('contribution',missing).status,'unreconciled');
const empty={...source,data:[['甲',null,4],['乙',2,null]]};
for(const intent of ['change','rate','movement','contribution'])assert.equal(check(intent,empty).status,'no-comparable-values');
for(const intent of ['level','change','swing','rate','movement','contribution'])check(intent,{...empty,data:[['甲',null,null]]});
for(const intent of ['level','change','swing','rate','movement','contribution'])check(intent,{...source,data:[['甲',1,2]],whole:[1,2]});
const rateSource={...source,unit:'%',data:[['甲',0,3],['乙',10,12.5]]};
const pointResult=check('rate',rateSource);
assert.deepEqual(pointResult.ranking.map(r=>r.value),[3,2.5]);
assert.equal(pointResult.figure.measure,'points');
assert.equal(pointResult.rankingUnit,'个百分点');
assert.match(check('contribution',rateSource).figure.note,/比率不能合计/);
const conversion={...source,title:'转化率',unit:'%',data:[['甲',11,12],['乙',0,2],['丙',-1,4],['丁',null,4]]};
assert.deepEqual(check('rate',conversion).ranking.find(r=>r.label==='甲'),{label:'甲',value:1});
const relativeConversion=check('relative-rate',conversion);
assert.equal(relativeConversion.figure.measure,'relative');
assert.equal(relativeConversion.rankingUnit,'%');
assert.equal(relativeConversion.ranking.length,1);
assert.match(relativeConversion.reading,/11% 到 12%，相对变化 \+9\.1%/);
assert.deepEqual(relativeConversion.omitted.map(r=>r.reason),['基期为零','基期为负','2024 缺报']);
const relativeHTML=plate({...relativeConversion.figure,visualIdentity:'jee'});
assert.match(relativeHTML,/>11%<\/span> → <span>12%</);
assert.match(relativeHTML,/>\+9\.1%<\/b>/);
const singleConversion=check('relative-rate',{...conversion,data:[conversion.data[0]]});
assert.match(singleConversion.figure.note,/11% → 12%/);

const tie={...source,data:[['甲',1.1,1.2],['乙',.2,.3],['丙',0,0]],whole:[1.3,1.5]};
assert.deepEqual(check('change',tie).ranking.map(r=>r.value),[.1,.1,0]);
assert.match(check('change',tie).reading,/甲、乙并列/);
assert.deepEqual(check('contribution',tie).ranking.map(r=>r.value),[50,50,0]);
const equalRates={...source,data:[['甲',10,11],['乙',.3,.33]]};
assert.match(check('rate',equalRates).reading,/甲、乙并列/);
const precise=check('level',{...source,unit:'吨',data:[['甲',0,.001],['乙',0,.002]]});
assert.match(plate(precise.figure),/>0\.001</);
assert.match(check('rate',{...source,digits:1,data:[['甲',10000,10001],['乙',10,10]]}).reading,/<0.1/);
assert.match(check('contribution',{...source,data:[['甲',0,99999],['乙',0,1]],whole:[0,100000]}).reading,/>99.9%/);
assert.throws(()=>chooseFigure({...source,data:[['甲',1,'']]},'change'),/finite/);
assert.throws(()=>chooseFigure(source,'unknown'),/Unknown/);
const ref={kind:'fromQuestion',table:'s',intent:'change',id:'delta',title:'业务净增减'};
assert.equal(resolveQuestionFigure(ref,{s:source}).title,ref.title);
assert.strictEqual(resolveQuestionFigure(level.figure,{}),level.figure);
assert.throws(()=>resolveQuestionFigure({...ref,data:[]},{s:source}),/only/);
assert.throws(()=>resolveQuestionFigure(ref,{}),/existing/);

const temp=fs.mkdtempSync(path.join(os.tmpdir(),'jee-question-'));
try{
  const file=path.join(temp,'source.json');
  fs.writeFileSync(file,JSON.stringify(source));
  for(const [intent,expected] of [['rate',rate],['relative-rate',chooseFigure(source,'relative-rate')]]){
    for(const flag of [[],['--figure']]){
      const actual=execFileSync(process.execPath,[path.join(__dirname,'question-figure.cjs'),file,intent,...flag],{encoding:'utf8'});
      assert.deepEqual(JSON.parse(actual),flag.length?expected.figure:expected);
    }
  }
}finally{fs.rmSync(temp,{recursive:true,force:true});}
console.log('Passed seven reader questions, source reconciliation, ranking edge cases, report/deck figure markup, table references and CLI output');

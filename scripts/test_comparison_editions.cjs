'use strict';

const assert=require('node:assert/strict');
const {matches}=require('./comparison-editions.cjs');
const {build:report}=require('./build_editorial_report.cjs');
const {build:deck}=require('./build_editorial_deck.cjs');
const spec={
  title:'两项比较',
  comparisonTables:{sites:{title:'数量',labels:['前期','本期'],unit:'件',
    data:[['甲',100,110],['乙',20,29],['丙',100,110],['丁',10,8],['戊',null,0]]}},
  questions:[{table:'sites',label:'增量',intent:'change'},{table:'sites',label:'增速',intent:'rate'}]
};
for(const override of [
  {layout:'annual'},{edition:'auto'},{designSystem:'record-folio'},{slots:[]},{slides:[]},{figures:[]},
  {questions:spec.questions.slice(0,1)},{questions:[spec.questions[0],spec.questions[0]]},
  {questions:[spec.questions[0],{...spec.questions[1],intent:'other'}]},
  {questions:[spec.questions[0],{...spec.questions[1],table:'different'}]},{comparisonTables:{}}
])assert.equal(matches({...spec,format:'report',...override},'report'),false);
assert.equal(matches({...spec,format:'wall'},'report'),false);
assert.equal(matches({...spec,delivery:'briefing'},'deck'),true);
assert.equal(matches({...spec,delivery:'article'},'deck'),false);

for(const [build,target,body] of [
  [report,{format:'a4'},'comparison-sheet'],[report,{format:'report'},'comparison-article'],
  [deck,{delivery:'briefing'},'ce-scene-3']
]){
  const html=build({...spec,...target});
  assert.ok(html.includes(body));
  assert.match(html,/甲、丙 并列/);
  assert.match(html,/45<\/b>/);
  assert.match(html,/无可比值|缺期|缺数|缺报/);
  assert.doesNotMatch(html,/<div class="comparison-detail"/);
  const embedded=JSON.parse(html.match(/id="source-data">([^<]+)<\/script>/)[1]);
  assert.deepEqual(embedded.comparisonTables,spec.comparisonTables);
  assert.match(build({...spec,...target,showDetails:true}),/<div class="comparison-detail"/);
}
console.log('PASS comparison route guards, joint winners, missing and original values, three normal outputs and details opt-in');

const clean=[['城际',140,160],['城配',50,68],['专线',90,97],['干线',150,144]];
const questions=[{table:'sites',label:'本期件数',intent:'level'},spec.questions[1]];
const overview=(data,extra={})=>({...spec,questions,comparisonTables:{sites:{...spec.comparisonTables.sites,data}},...extra});
const rank='<figure class="ce-ranks"';
const cleanSpec=overview(clean);
assert.ok(report({...cleanSpec,format:'report'}).includes(rank));
assert.ok(deck({...cleanSpec,delivery:'briefing'}).includes(rank));
assert.ok(!report({...cleanSpec,format:'a4'}).includes(rank));
for(const [rows,extra] of [
  [clean,{comparisonBasis:'magnitude'}],[clean.slice(0,2),{}],
  [[...clean,['额外一',1,2],['额外二',2,4],['额外三',3,6]],{}],
  [[['城际',null,160],...clean.slice(1)],{}],
  [[['城际',140,160],['城配',50,68],['专线',90,97],['干线',150,97]],{}],
  [[['城际',100,180],...clean.slice(1)],{}]
])assert.ok(!report({...overview(rows,extra),format:'report'}).includes(rank));
const closing={title:'只有干线下降',focus:{which:'only-negative',intent:'rate'}};
const lastPage=data=>deck({...overview(data),delivery:'briefing',closing}).split('ce-scene-3"')[1].split('</section>')[0];
assert.equal((lastPage(clean).match(/ is-observation is-leader/g)||[]).length,2);
assert.ok(!lastPage(clean).includes(' is-secondary'));
assert.ok(lastPage([['城际',170,160],...clean.slice(1)]).includes('is-secondary'));
console.log('PASS conditional rank comparison, data/quantity fallbacks and verified unique negative emphasis');

const retail=require('../examples/question-figure/two-readings.json');
function storyTypes(html){
  return [...html.matchAll(/<figure class="ce-story-plot" data-chart="([^"]+)"/g)].map(m=>m[1]);
}
const fullDeck=deck({...retail,delivery:'briefing'});
assert.deepEqual(storyTypes(fullDeck),['profiles','columns','scale-rate','increment-bridge']);
assert.deepEqual(storyTypes(report({...retail,format:'report'})),['profiles','columns','scale-rate','increment-bridge']);
assert.deepEqual(storyTypes(report({...retail,format:'a4'})),[]);
assert.match(fullDeck,/<strong>57.3<\/strong>/);
assert.match(deck({...retail,delivery:'briefing',closing:{focus:{intent:'rate',which:'only-negative'}}}),/<strong>−0.64<\/strong>/);
assert.doesNotMatch(deck({...retail,delivery:'briefing',closing:{focus:{which:'net-share',label:'未列分项',members:['不存在']}}}),
  /class="ce-ending-number"/);
const invalid=structuredClone(retail);
invalid.comparisonTables.categorySales.whole[1]+=3;
const withoutTotals=deck({...invalid,delivery:'briefing'});
assert.ok(!storyTypes(withoutTotals).includes('profiles'));
assert.ok(!storyTypes(withoutTotals).includes('increment-bridge'));
assert.ok(storyTypes(withoutTotals).includes('scale-rate'));
invalid.comparisonTables.categorySales.data[0][1]=null;
assert.deepEqual(storyTypes(deck({...invalid,delivery:'briefing'})),[]);
console.log('PASS distinct evidence shapes, correct cover and waterfall eligibility, actual-data examples and missing-data fallback');

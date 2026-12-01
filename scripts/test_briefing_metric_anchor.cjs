'use strict';
const assert=require('node:assert/strict');
const {build}=require('./build_editorial_deck.cjs');
const sample=require('../examples/briefing/source.json');
const m={label:'本月订单峰值',value:27,unit:'单',proof:{kind:'trend',data:[['5月1日',18],['5月2日',27],['5月3日',20]],readAt:'5月2日'}};
const second={label:'期末在营门店',unit:'家',value:12};
const plan={...sample,metrics:{orders:m,stores:second},slides:[
  {layout:'overview',title:'订单在次日达峰',kpis:['orders','stores']},
  {layout:'actions',title:'下期先复核订单与门店',actions:[{subject:'运营',action:'复核峰时运力',check:'下期看订单与门店'}],reviewBaselines:['orders','stores']}
]};
const html=build(plan);
const markup=html.slice(html.indexOf('<main'),html.indexOf('</main>'));
assert.match(markup,/class="kpi-linked-point"/);
assert.match(markup,/>5月2日<\/text>/);
assert.match(markup,/class="action-baselines"/);
assert.match(markup,/本月订单峰值<\/p>.*?<strong>27<\/strong><span>单<\/span>.*?期末在营门店<\/p>.*?<strong>12<\/strong><span>家<\/span>/s);
function withMutation(change){const changed=structuredClone(plan);change(changed);return ()=>build(changed);}
assert.throws(withMutation(p=>p.metrics.orders.value=21),/same value and unit/);
assert.throws(withMutation(p=>p.metrics.orders.proof.unit='箱'),/same value and unit/);
assert.throws(withMutation(p=>p.metrics.orders.proof.data[2][0]='5月2日'),/identify one/);
assert.throws(withMutation(p=>p.slides[1].reviewBaselines=['orders','orders']),/distinct names/);
assert.throws(withMutation(p=>p.slides[1].heroNumber=second),/one baseline/);
const changed=withMutation(p=>{p.metrics.orders.value=30;p.metrics.orders.proof.data[1][1]=30;})();
assert.match(changed,/class="kpi-base-read"[^>]*>30<\/text>/);
const noFocus=withMutation(p=>{delete p.metrics.orders.proof.readAt;p.metrics.orders.proof.peak=true;p.metrics.orders.proof.data[2][1]=27;})();
assert.doesNotMatch(noFocus,/class="kpi-linked-point"/);
const parallel=[
  {subject:'营销',action:'核对获客成本',baseline:{value:0,unit:'元',label:'本期获客支出'}},
  {subject:'财务',action:'复核利润率',baseline:{value:20.8,unit:'%',label:'本期营业利润率'}}
];
function actionMarkup(actions,actionLayout){
  const html=build({...plan,slides:[plan.slides[0],{layout:'actions',title:'下期复盘',actions,actionLayout}]});
  return html.slice(html.indexOf('<main'),html.indexOf('</main>'));
}
assert.match(actionMarkup(parallel),/class="action-list action-ledger action-columns"/);
assert.match(actionMarkup(parallel),/<strong>0<small>元<\/small><\/strong>/);
assert.doesNotMatch(actionMarkup(parallel,'rows'),/class="action-list action-ledger action-columns"/);
const priority=[{...parallel[0],primary:true},parallel[1]];
assert.doesNotMatch(actionMarkup(priority),/class="action-list action-ledger action-columns"/);
const overloaded=[{...parallel[0],action:'核对'.repeat(40)},parallel[1]];
assert.doesNotMatch(actionMarkup(overloaded),/class="action-list action-ledger action-columns"/);
assert.throws(()=>actionMarkup(overloaded,'columns'),/short actions/);
const {periodContributions}=require('./briefing-figures.cjs');
const twoPeriods={labels:['上期','本期'],unit:'件',data:[['甲',-4,1],['乙',2,0],['丙',null,6]]};
const chart=periodContributions(twoPeriods);
assert.match(chart,/data-min="-4" data-max="6"/);
assert.match(chart,/--bar-zero:40%/);
assert.match(chart,/class="before-zero" style="left:0%">−4/);
assert.match(chart,/class="after-zero" style="left:40%">0/);
assert.match(chart,/缺报/);
assert.match(periodContributions({...twoPeriods,data:[['唯一',0,0]]}),/--bar-zero:0%/);
assert.throws(()=>periodContributions({...twoPeriods,labels:['同年','同年']}));
assert.throws(()=>periodContributions({...twoPeriods,data:[['甲',0,1],['甲',2,3]]}));
const result = {
  layout: 'result',
  title: '甲业务增量高于集团净增量',
  resultRatio: {part: 18, total: 15, unit: '万元', partLabel: '甲业务增量', totalLabel: '集团净增量'},
  figures: [{kind: 'periodContributions', title: '各业务增量', ...twoPeriods}]
};
function renderResult(overrides) {
  return build({...plan, slides: [plan.slides[0], {...result, ...overrides}]});
}
const ratio = renderResult();
assert.match(ratio, />120\.0<small>%<\/small>/);
assert.match(ratio, /<dt>甲业务增量<\/dt><dd>18\.00 万元<\/dd>/);
assert.match(ratio, /<dt>集团净增量<\/dt><dd>15\.00 万元<\/dd>/);
assert.throws(() => renderResult({resultRatio: {...result.resultRatio, total: 0}}), /positive denominator/);
assert.throws(() => renderResult({readout: ['50', '%']}), /ratio result/);
const answers = result.figures[0];
const groupAnswer = (layout, figures) => build({...plan, slides: [plan.slides[0], {
  layout, title: '收入下降，利润上升', figures
}]});
const beforeAfter = (before, after) => ({...answers, briefAnswer: {before, after, unit: '万元'}});
const grouped = groupAnswer('feature', [beforeAfter(43, 32), beforeAfter(8, 9.5)]);
assert.match(grouped, /grouped-answers/);
assert.match(grouped, /<strong>−11\.00<\/strong><small>万元<\/small>/);
assert.match(grouped, /<strong>\+1\.50<\/strong><small>万元<\/small>/);
assert.throws(() => groupAnswer('feature', [beforeAfter(43, 32), answers]), /Two group answers/);
assert.throws(() => groupAnswer('feature', [beforeAfter(43, 32), beforeAfter(null, 9.5)]), /actual group amounts/);
const localShare = {
  kind: 'years', id: 'local-share', title: '区域参照', data: [['上期', 2], ['本期', 3]]
};
const leadSupport = (composition, figureRelation) => build({
  ...plan, slides: [plan.slides[0], {
    layout: 'feature', title: '地区与区域参照', figures: [answers, localShare],
    figureComposition: composition, figureRelation
  }]
});
assert.match(leadSupport('lead-support'), /<section\b[^>]* data-figure-sequence\b/);
assert.match(leadSupport('lead-support'), /class="slide-pictures duet lead-support"/);
assert.doesNotMatch(leadSupport('lead-support','compare'), /<section\b[^>]* data-figure-sequence\b/);
assert.doesNotMatch(leadSupport('equal'), /class="slide-pictures duet lead-support"/);
const bridge = require('./briefing-figures.cjs').profitAttribution({
  before: ['基期', 100], after: ['本期', 104], drivers: [['分部', 4]],
  unit: '百万元', measureLabel: '调整后 EBITDA'
});
assert.equal(bridge.figure.title, '集团调整后 EBITDA归因');
assert.match(bridge.readout, /调整后 EBITDA同比变动/);
console.log('KPI observation, changed data, missing or ambiguous references and action baselines verified.');

const {openingFacts}=require('./briefing-figures.cjs');
const {nearestObserved}=require('../assets/scatter-focus.js');
const opening=sample.slides[0].openingFacts;
const openingMarkup=openingFacts(opening);
assert.match(openingMarkup,/>\+10\.0<\/strong>/);
assert.match(openingMarkup,/>−0\.7<\/strong>/);
assert.throws(()=>openingFacts({...opening,rows:[{...opening.rows[0],before:0},opening.rows[1]]}),/positive base/);
const point={id:'ticket-2',x:11,y:30};
const transform={a:2,b:0,c:0,d:2,e:30,f:15};
assert.equal(nearestObserved([point],{x:53,y:76},transform).id,'ticket-2');
assert.equal(nearestObserved([point],{x:21,y:21},transform),null);
console.log('Opening calculations and screen-coordinate record selection verified.');

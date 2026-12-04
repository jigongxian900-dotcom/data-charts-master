'use strict';

const assert = require('node:assert/strict');
const {draw} = require('./editorial-charts.cjs');
const {overview} = require('./briefing-figures.cjs');
const {funnel} = require('./build_evidence_shapes.cjs');

const ring = {kind:'sliceRing', data:[['到店',91],['配送',8],['自提',1]], unit:'单'};
const highlighted = draw({...ring, focus:'配送', focusInk:'neutral', labelPart:'自提'});
assert.match(highlighted, /neutral-ring/);
assert.match(highlighted, />8%<\/text>/);
assert.match(highlighted, /ring-callout-label">自提 <b>1 单/);
assert.doesNotMatch(draw(ring), /ring-callout-line/);
assert.throws(() => draw({...ring, focus:'预订'}));
assert.throws(() => draw({...ring, data:[['到店',100],['自提',0]], labelPart:'自提'}));
const nested = {parent:'配送',label:'来自复购',value:3};
assert.match(draw({...ring,includedPart:nested}), /配送<small class="included">其中 3 单来自复购/);
assert.doesNotMatch(draw(ring),/nested-ring-arc/);
assert.doesNotMatch(draw({...ring,includedPart:{...nested,value:0}}),/nested-ring-arc/);
const quarter=draw({...ring,data:[['到店',50],['配送',50]],includedPart:{...nested,value:25}});
const geometry=quarter.match(/class="thin-slice nested-ring-arc" pathLength="1" d="M([\d.]+) ([\d.]+)A77 77 0 0 1 ([\d.]+) ([\d.]+)"/);
assert.ok(geometry,'a quarter of the whole draws a 90-degree arc from the start of its parent');
for(const [i,want] of [150,203,73,126].entries())assert.ok(Math.abs(Number(geometry[i+1])-want)<1e-8);
assert.throws(() => draw({...ring,includedPart:{...nested,value:9}}));
assert.throws(() => draw({...ring,includedPart:{...nested,parent:'线上'}}));

const strip = draw({kind:'shareStrip', data:ring.data, focus:'配送'});
assert.match(strip, /class="share-strong"><dt>[^<]*<i[^>]*><\/i>配送/);
const orders = {kind:'countedShare', part:3, total:101, wholeLabel:'订单', partLabel:'自提', unit:'单'};
const counted = draw(orders);
assert.equal((counted.match(/class="count-chosen"/g) || []).length, 3);
assert.equal((counted.match(/class="count-other"/g) || []).length, 98);
assert.throws(() => draw({...orders, part:102}));

const metrics = ['浏览','下单','付款'].map((label,i) => ({label,value:100-i*22,unit:'人'}));
const grouped = overview(metrics,[{label:'访问',size:1},{label:'成交',size:2}]);
assert.equal((grouped.match(/class="kpi-item"/g) || []).length, 3);
assert.throws(() => overview(metrics,[{label:'访问',size:1},{label:'成交',size:1}]));

const stages = [['进店',95],['体验',90],['下单',50],['支付',10]];
const flow = funnel({stages,cohort:'同日进店访客',lossEdge:true});
assert.doesNotMatch(flow, /largest-drop" data-shape-step="0"/);
for(const step of [1,2]) assert.ok(flow.includes('largest-drop" data-shape-step="'+step+'"'));
const pair = draw({kind:'dropRails',data:[['申领',114],['核销',8]],cohort:'同批券',digits:2,showDifference:false});
assert.match(pair, /7\.02%/);
assert.doesNotMatch(pair, /少 106|入口到终点/);
console.log('构成焦点、小分支、KPI 分组和漏斗分母通过换数检查。');

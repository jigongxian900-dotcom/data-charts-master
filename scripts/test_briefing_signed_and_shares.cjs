'use strict';

const assert=require('node:assert/strict');
const {draw}=require('./editorial-charts.cjs');
const {render:renderIdentity}=require('./jee-identity.cjs');

const signed={kind:'bar',signed:true,ordered:true,data:[['减少',-30],['持平',0],['增加',70]]};
const bars=draw(signed);
assert.match(bars,/direct-bars diverging-bars/);
assert.match(bars,/--zero:30%/);
assert.match(bars,/class="read-negative" style="--endpoint:0%">-30</);
assert.match(bars,/--endpoint:30%">0</);
assert.match(bars,/--endpoint:100%">\+70</);
const inset=draw({...signed,scaleMin:-100,scaleMax:100});
assert.match(inset,/--endpoint:35%">-30</);
assert.match(inset,/--endpoint:85%">\+70</);
const positive=draw({...signed,signed:false,treatment:'direct',data:[['增加',70]]});
assert.match(positive,/direct-bars/);
assert.doesNotMatch(positive,/read-negative|diverging-bars/);
assert.doesNotMatch(bars,/reconciled-net/);
const totals={label:'净额',before:201.2,after:241.2};
assert.match(draw({...signed,netChange:totals}),/class="ed-bar reconciled-net positive"[^]*?\+40<\/b>/);
assert.throws(()=>draw({...signed,netChange:{...totals,after:245.2}}),/reconcile/);
assert.throws(()=>draw({...signed,netChange:{label:'净额'}}),/reported totals/);
const positiveNet=draw({...signed,data:[['甲',30],['乙',70]],netChange:{label:'净额',before:20,after:120}});
assert.match(positiveNet,/--value:100%[^]*?\+100<\/b>/);
const linePlan={kind:'line',title:'履约耗时',unit:'小时',labels:['甲','乙','丙','丁'],data:[12,6.7,5.2,5.2],changeFocus:'fall'};
assert.doesNotMatch(draw(linePlan),/change-annotation/);
const compareNext=plan=>draw({...linePlan,compareChangeWith:'next',...plan});
assert.equal((compareNext({}).match(/class="trend-reading change-annotation"/g)||[]).length,2);
assert.match(compareNext({}),/>-1.5 小时<\/text>/);
for(const data of [[12,6,0,2],[12,5,null,3],[9,8,7,0]])assert.doesNotMatch(compareNext({data}),/change-annotation/);
assert.match(compareNext({data:[12,5,5,7]}),/>0 小时<\/text>/);
assert.throws(()=>compareNext({changeFocus:undefined}),/focus interval/);

const proposal={kind:'periodShares',title:'来源构成',labels:['前期','本期'],totals:[100,50],data:[['直访',25,20],['其他',75,30]]};
const comparison=draw(proposal);
for(const value of ['前期','本期','25','40','75','60','0%','100%'])assert.ok(comparison.includes('>'+value+'<'));
assert.equal((comparison.match(/class="hollow"/g)||[]).length,2);
assert.equal((comparison.match(/class="secondary"/g)||[]).length,2);
assert.throws(()=>draw({...proposal,totals:[100,0]}),/denominator/);
assert.throws(()=>draw({...proposal,totals:[200,50]}),/sum/);
assert.throws(()=>draw({...proposal,data:[['直访',25,20],['其他',75,null]]}),/nonnegative/);
assert.throws(()=>draw({...proposal,labels:['前期','前期']}),/distinctly/);
console.log('正负条尾与两期各自分母校验通过。');

const growth={kind:'growthCompare',title:'两类增长',periods:['上年同期','本期'],measure:'relative',
  data:[['规模','万人',1082,1221],['单价','美元',9.65,9.72]]};
const sameScale=draw(growth);
assert.ok(sameScale.includes('+12.8%')&&sameScale.includes('+0.7%'));
const readable = sameScale.replace(/<[^>]*>/g,'');
assert.ok(readable.includes('1,082 万人 → 1,221 万人')&&readable.includes('9.65 美元 → 9.72 美元'));
assert.ok(sameScale.includes('<span>1,082 万人</span> → <span>1,221 万人</span>'));
const lengths=[...sameScale.matchAll(/--value:([\d.]+)%/g)].map(m=>Number(m[1]));
assert.equal(lengths[0],100);
assert.ok(Math.abs(lengths[1]/lengths[0]-((9.72-9.65)/9.65)/((1221-1082)/1082))<1e-8);
const edge=draw({...growth,data:[['未报','台',null,5],['新上架','台',0,8],['亏损','元',-10,20],['持平','台',30,30],['清空','台',4,0]]});
assert.equal((edge.match(/class="track"/g)||[]).length,2);
for(const label of ['缺少观测值','基期为零','基期为负','0%','−100%'])assert.ok(edge.includes(label));
const rateRows=[['产品一','%',20,25],['产品二','%',0,0]];
assert.ok(draw({...growth,measure:'points',data:rateRows}).includes('+5 个百分点'));
assert.ok(draw({...growth,data:rateRows}).includes('+25%'));
assert.throws(()=>draw({...growth,measure:'points'}),/Percentage-point/);
assert.throws(()=>draw({...growth,periods:['本期','本期']}),/distinct comparable periods/);
assert.throws(()=>draw({...growth,data:[['甲','元','',1],['乙','元',1,2]]}),/finite reported/);
assert.ok(draw({...growth,data:[['微增','件',10000,10001],['微降','件',10000,9999]]}).includes('↓ &lt;0.1%'));
console.log('同比共尺、两期原值、零负基期、缺报、微小变化及百分点通过。');

const wide={...growth,visualIdentity:'jee',wideGrowthComparison:true,
  data:[['收入','元',100,121],['利润','元',50,55],['现金流','元',24,27]]};
const growthColumnMarkup=draw(wide);
const growthBarMarkup=draw({...wide,presentation:'bars'});
assert.match(growthColumnMarkup,/data-jee-form="growth-columns"/);
assert.match(growthBarMarkup,/class="growth-compare"/);
assert.doesNotMatch(growthColumnMarkup,/jee-edge/);
assert.doesNotMatch(growthBarMarkup,/jee-bar-stop/);
assert.match(draw({...wide,wideGrowthComparison:false}),/class="growth-compare"/);
assert.match(draw({...wide,data:[['收入','元',100,121],['利润','元',50,47],['现金流','元',24,27]]}),/diverging-bars/);
assert.match(draw({...wide,data:[['收入','元',100,121],['利润','元',50,null],['现金流','元',24,27]]}),/缺少观测值/);
assert.match(draw({...wide,data:[['收入','元',100,121],['利润','元',50,55],['现金流','元',0,27]]}),/基期为零/);
const slopes=draw({...wide,measure:'points',data:[['甲','%',12.6234567,14.87654321],['乙','%',33.235678,30.245678]]});
assert.match(slopes,/data-jee-form="growth-slopes"/);
assert.match(slopes,/12\.62%.*14\.88%.*\+2\.3 个百分点/s);
assert.match(slopes,/−3 个百分点/);
console.log('宽屏自动图形、窄版回退、显式覆盖、反向变化、缺报与可读读数验证通过。');

const bridge=renderIdentity({kind:'waterfall',title:'增减对账',unit:'万元',
  data:[['期初',0,80],['新增',80,100],['扣减',100,90],['期末',0,90]],
  handoff:{期初:'opening',期末:'closing'}});
assert.equal((bridge.match(/class="jee-link"/g)||[]).length,3);
assert.match(bridge,/<rect [^>]*data-jee-anchor="opening" data-jee-value="80"[^>]*data-jee-opening="true"/);
assert.match(bridge,/<rect [^>]*data-jee-anchor="closing" data-jee-value="90"[^>]*data-jee-opening="false"/);
for(const chart of [bridge,renderIdentity(signed),renderIdentity({kind:'years',title:'各年规模',data:[['2024',80],['2025',90]]})]){
  assert.match(chart,/class="[^"]*jee-fill/);
  assert.match(chart,/class="jee-reference"/);
  assert.doesNotMatch(chart,/jee-edge|jee-terminal|class="jee-comparison /);
}
console.log('柱形、条形和瀑布保留完整色面、基准和交接数据。');

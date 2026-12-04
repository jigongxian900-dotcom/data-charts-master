'use strict';
const assert=require('node:assert/strict');
const {draw}=require('./editorial-charts.cjs');
const {plate}=require('./build_editorial_report.cjs');
const f={kind:'line',id:'test',title:'观测',unit:'件',labels:['甲','乙','丙','丁'],
  series:[['A',[2,3,2,4]],['B',[4,0,null,5]],['C',[5,2,2,4]]],inspectPeriods:true,
  directNames:true,threshold:3,thresholdLabel:'检查线',focusObservation:{series:'B',period:'乙'}};
const html=draw(f);
assert.match(html,/data-focus-series="B" data-focus-period="乙" data-period-index="1" data-period-series="1"/);
assert.match(html,/class="observation-value"[^>]*>0 件<\/text>/);
assert.match(html,/B 无观测/);
const paths=html.split('data-series="B"')[1].split('data-series="C"')[0].match(/<path d="M[^"]+" class="series-line series-alt"/g);
assert.equal(paths.length,2);
assert.doesNotMatch(paths[1],/L/);
assert.match(html,/检查线 3/);
assert.match(draw({...f,readDigits:2}),/>0\.00 件<\/text>/);
assert.equal((html.match(/class="observation-end-name"/g)||[]).length,3);
assert.doesNotMatch(html,/observation-end-value/);
const withEndValues=draw({...f,readDigits:1,endLabels:true,series:[['A',[2,3,2,4]],['B',[4,0,null,4]],['C',[5,2,2,null]]]});
assert.equal((withEndValues.match(/class="observation-end-value"[^>]*>4\.0<\/text>/g)||[]).length,2);
assert.doesNotMatch(withEndValues.split('data-series="C"')[1],/observation-end-value/);
assert.match(withEndValues,/class="end-leader"/);
assert.match(withEndValues,/class="observation-value"[^>]*>0\.0 件<\/text>/);
for(const focusObservation of [{series:'X',period:'乙'},{series:'A',period:'戊'},{series:'B',period:'丙'}]){
  assert.throws(()=>draw({...f,focusObservation}),/reported value/);
}
assert.throws(()=>draw({...f,labels:['甲','甲','丙','丁']}),/distinct period/);
const single={id:'test',kind:'line',visualIdentity:'jee',title:'单线',data:[5,0,7,9],
  labels:f.labels,focusObservation:{series:'单线',period:'乙'}};
assert.match(plate(single),/data-focus-period="乙"/);
assert.doesNotMatch(draw({...f,focusObservation:undefined}),/observation-window/);
assert.match(plate({...single,focusObservation:undefined}),/jee-trace/);
const paired=draw({kind:'line',id:'costs',title:'一组同尺度的观测',labels:['上旬','中旬','下旬'],
  series:[['参照系列',[200,184,260]],['复查系列',[166,124,136]]],
  domain:[0,300],allReadings:true,directNames:true});
assert.match(paired,/>参照系列<\/text>/);
assert.match(paired,/>复查系列<\/text>/);
const firstLower=paired.match(/上旬 · 166<\/title><circle[^>]* cy="([\d.]+)"[^>]*\/><text[^>]* y="([\d.]+)"[^>]*>166<\/text>/);
assert.ok(firstLower,'The first lower series point keeps its exact readout');
assert.ok(Number(firstLower[2])-Number(firstLower[1])>=30,'Place the label below the neighboring descending segment');
const gap={id:'gap',kind:'line',title:'两条同尺度轨迹',labels:['一','二','三','四','五'],unit:'件',
  series:[['甲',[2,8,null,6,5]],['乙',[7,3,4,2,1]]],endGap:true,endGapBand:true};
const band=draw(gap).match(/class="trend-gap-band" fill-rule="evenodd"[^>]* d="([^"]+)"/);
assert.ok(band,'A crossing band keeps a bounded fill');
assert.equal((band[1].match(/M/g)||[]).length,2,'A band stops at missing observations');
assert.match(draw(gap),/data-last-gap="4"/);
assert.doesNotMatch(draw({...gap,endGapBand:false}),/trend-gap-band/);
const compared=draw({...gap,labels:['2019','2020','2021','2022','2023'],gapContext:['2019','2022']});
assert.match(compared,/data-gap-period="2019"><title>2019 · 相差 5/);
assert.match(compared,/data-gap-period="2022"><title>2022 · 相差 4/);
assert.throws(()=>draw({...gap,gapContext:[gap.labels[2]]}),/two observations/);
assert.throws(()=>draw({...gap,gapContext:[gap.labels.at(-1)]}),/earlier period/);
assert.match(draw({...gap,wideGap:true}),/viewBox="0 0 980 /);
assert.throws(()=>draw({...gap,wideGap:true,endGap:false}),/wide gap view/);
assert.match(draw({...gap,coverRatio:true}),/甲相当于乙的 29%/);
assert.throws(()=>draw({...gap,coverRatio:true,series:[['甲',[2,8,null,6,5]],['乙',[0,3,4,2,1]]]}),/positive reference/);
console.log('PASS named period/series, zero, null gap, precision, series identities, missing names, native single line and legacy paths');

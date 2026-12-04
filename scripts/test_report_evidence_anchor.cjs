'use strict';
const assert=require('node:assert/strict'), {build}=require('./build_editorial_report.cjs');
const example=require('../examples/report-kpis/retail.json');
function focalReadings(html){return Array.from(html.matchAll(/<text[^>]*class="jee-read focus"[^>]*>([^<]+)<\/text>/g), m=>m[1]);}
assert.deepEqual(focalReadings(build(example)),['616'], 'The weekly decline, not the prior peak, receives emphasis');
const fallback=structuredClone(example); delete fallback.figures[0].focus;
assert.deepEqual(focalReadings(build(fallback)),['687'], 'Peak remains the fallback when the spec has no evidence focus');
const different=structuredClone(example); different.figures[0].data.at(-1)[1]=601;
assert.deepEqual(focalReadings(build(different)),['601'], 'Focus follows the identified period rather than a hardcoded reading');
const leadCards=/<div class="lead-plate"><aside class="report-kpis" aria-label="关键指标"/;
assert.doesNotMatch(build(example),leadCards,'Existing supplemental cards keep their position');
for(const [cadence,style] of [['weekly','survey'],['monthly','chronicle']]){
  const plan=require('../examples/period-reports/operations-'+cadence+'.json');
  const html=build(plan);
  assert.match(html,leadCards,'Period report cards lead the chart');
  assert.ok(html.includes('data-report-style="'+style+'"'));
  const emphasis=[...html.matchAll(/<section class="report-kpi"[^>]*data-emphasis="true"/g)];
  assert.equal(emphasis.length,cadence==='monthly'?1:0);
}
console.log('Evidence anchors and leading KPI groups verified.');

'use strict';

const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {encodeFigure} = require('./briefing-encodings.cjs');
const {reportStyleChoices} = require('./build_editorial_report.cjs');

assert.equal(reportStyleChoices({layout:'weekly'},{kind:'line'})[0],'signal');
assert.equal(reportStyleChoices({layout:'monthly'},{kind:'waterfall'})[0],'chronicle');
assert.equal(reportStyleChoices({layout:'weekly',readingTask:'explain'},{kind:'line'})[0],'chronicle');

// Exercise the public CLI so the same source flows through planning, HTML and browser review.
const fixture = require('../examples/briefing/encoding-deck.json').slides[0].figures[0];
const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'jee-report-binding-'));
const file = name => path.join(folder, name);
const save = (name, value) => fs.writeFileSync(file(name), JSON.stringify(value));
const cli = (...args) => spawnSync(process.execPath, [path.join(__dirname,'first_draft.cjs'), ...args], {cwd:folder, encoding:'utf8'});
const ok = run => assert.equal(run.status,0,run.stderr);
const fails = (run,message) => { assert.notEqual(run.status,0); assert.match(run.stderr,message); };
const prepare = () => cli('prepare','brief.json','drafts');
const readPlan = () => JSON.parse(fs.readFileSync(file('drafts/plan.json'),'utf8'));
const fetchReport = id => {
  const html = fs.readFileSync(file('drafts/'+id+'.html'),'utf8');
  return JSON.parse(html.match(/id="source-data">([\s\S]*?)<\/script>/)[1]);
};
const fetchHero = id => {
  const report = fetchReport(id);
  return report.figures.find(f => f.id === report.heroChart);
};
const base = {format:'report',title:'两期返工工时',lead:'同一条线比较上周和本周。',figures:[]};
const source = {source:{label:'检修排班示例'},figures:[structuredClone(fixture)]};
const brief = {claim:'一线返工时间下降',source:'data.json',primaryFigure:fixture.id,
  evidence:[{id:'row',tokens:['一线']}],candidates:[
    {id:'a',file:'report.json',composition:'从位置读两期原数',encoding:'connected-pair'},
    {id:'b',file:'report.json',composition:'从零点读增减',encoding:'delta-bars'}]};

try {
  save('brief.json',brief);
  save('data.json',source);
  save('report.json',base);
  ok(prepare());
  for(const choice of brief.candidates) assert.deepEqual(fetchHero(choice.id),encodeFigure(fixture,choice.encoding));
  source.figures[0].data[0][2] = 4;
  save('data.json',source);
  ok(prepare());
  assert.deepEqual(fetchHero('a').data,[['一线',19,4],['二线',0,5],['新线',null,7]]);
  assert.deepEqual(fetchHero('a').data,fetchHero('b').data);
  if(process.argv.includes('--browser')){
    const draft = file('drafts/a.html');
    const html = fs.readFileSync(draft,'utf8');
    const compromised = html.replace(/(id="source-data">)([\s\S]*?)(<\/script>)/,(_match,open,data,close) => {
      const report = JSON.parse(data);
      report.figures[0].data[0][2] = 11;
      return open+JSON.stringify(report)+close;
    });
    assert.notEqual(html,compromised);
    fs.writeFileSync(draft,compromised);
    fails(cli('render','drafts/plan.json','tampered'),/bound source and encoding/);
    ok(prepare());
    ok(cli('render','drafts/plan.json','clean'));
    const checked = JSON.parse(fs.readFileSync(file('clean/render.json'),'utf8'));
    assert.ok(checked.records.every(record => record.encoding && record.failures.length === 0), JSON.stringify(checked.records));
  }
  save('report.json',{...base,figures:[fixture]});
  fails(prepare(),/shared source only/);
  save('report.json',base);
  const duplicate = structuredClone(brief);
  duplicate.candidates[1].encoding = duplicate.candidates[0].encoding;
  save('brief.json',duplicate);
  fails(prepare(),/different encodings/);

  const automatic = structuredClone(brief);
  automatic.candidates.forEach(choice => { delete choice.encoding; });
  save('brief.json',automatic);
  ok(prepare());
  const paired = readPlan();
  assert.equal(paired.encodingSelection.mode,'encoding');
  assert.deepEqual(paired.candidates.map(choice => choice.encoding),['connected-pair','delta-bars']);
  assert.deepEqual(paired.encodingSelection.rejected.map(item => item.encoding),['paired-bars','part-band','part-bars']);
  for(const choice of paired.candidates) assert.deepEqual(fetchHero(choice.id),encodeFigure(source.figures[0],choice.encoding));
  const volumes = {...fixture,pairStyle:'bars',missingReasons:{},data:[['一线',19,4],['二线',0,5]]};
  save('data.json',{...source,figures:[volumes]});
  ok(prepare());
  const levels = readPlan();
  assert.deepEqual(levels.candidates.map(choice => choice.encoding),['paired-bars','connected-pair']);
  assert.deepEqual(fetchHero('a').data,fetchHero('b').data);
  assert.equal(fetchHero('a').pairStyle,'bars');

  const parts = {...require('../examples/briefing/encoding-deck.json').slides[1].figures[0],id:fixture.id};
  save('data.json',{...source,figures:[parts]});
  ok(prepare());
  const composition = readPlan();
  assert.deepEqual(composition.candidates.map(choice => choice.encoding),['part-band','part-bars']);
  for(const choice of composition.candidates) assert.deepEqual(fetchHero(choice.id),encodeFigure(parts,choice.encoding));
  save('data.json',{...source,figures:[{...parts,whole:parts.whole+1}]});
  fails(prepare(),/sum to its own whole/);

  const missingPairs = {...fixture,data:[['一线',null,4],['二线',0,null]]};
  save('data.json',{...source,figures:[missingPairs]});
  fails(prepare(),/at least one complete pair/);

  // A change question with no complete pairs can still show the reported current values.
  const sharedQuestion = {id:fixture.id,kind:'fromQuestion',table:'rework',intent:'change'};
  save('data.json',{...source,figures:[sharedQuestion],comparisonTables:{rework:{
    title:fixture.title,unit:fixture.unit,labels:fixture.labels,data:missingPairs.data
  }}});
  automatic.candidates[0].reportStyle = 'signal';
  automatic.candidates[1].reportStyle = 'survey';
  save('brief.json',automatic);
  ok(prepare());
  const layout = readPlan();
  assert.equal(layout.encodingSelection.mode,'layout');
  for(const choice of layout.candidates) {
    assert.equal(choice.encoding,undefined);
    const observed = fetchHero(choice.id);
    assert.equal(observed.kind,'bar');
    assert.deepEqual(observed.data,[['一线',4]]);
    assert.match(observed.note,/二线 0 → 缺报/);
  }
  if(process.argv.includes('--browser')){
    ok(cli('render','drafts/plan.json','layout'));
    const review = JSON.parse(fs.readFileSync(file('layout/render.json'),'utf8'));
    assert.equal(review.sameGeometry,false);
    assert.ok(review.records.every(record => record.failures.length === 0),JSON.stringify(review.records));
  }

  save('data.json',source);
  const {candidates:externalCandidates,...briefFields} = brief;
  const whole = {...briefFields,report:'report.json'};
  const sharedReport = {...base,readingTask:'compare',headerMetrics:[{value:'15 小时',label:'一线减少'}]};
  save('brief.json',whole);
  save('report.json',sharedReport);
  ok(prepare());
  const wholePlan = readPlan();
  assert.equal(wholePlan.wholePage,true);
  assert.deepEqual(wholePlan.candidates.map(choice=>choice.placement),['side-by-side','figure-first']);
  for(const choice of wholePlan.candidates) {
    const report=fetchReport(choice.id);
    assert.deepEqual(report.headerMetrics,sharedReport.headerMetrics);
    assert.equal(report.reportStyle,choice.reportStyle);
    assert.equal(report.palette,fetchReport('a').palette);
    assert.deepEqual(fetchHero(choice.id),encodeFigure(source.figures[0],choice.encoding));
  }
  save('brief.json',{...whole,candidates:externalCandidates});
  fails(prepare(),/one shared report or two explicit candidates/);
  save('brief.json',whole);
  if(process.argv.includes('--browser')){
    ok(cli('render','drafts/plan.json','whole'));
    const review = JSON.parse(fs.readFileSync(file('whole/render.json'),'utf8'));
    assert.deepEqual(review.records.map(record=>record.placement),['side-by-side','figure-first']);
    assert.ok(review.records.every(record=>!record.failures.length),JSON.stringify(review.records));
    const decision = {selected:'a',data:'核对原值',evidence:'保留两期读数',composition:'标题和证据并置',
      story:'先找变化再核对',motion:'原速终态读数完整',interaction:'字号控制'};
    const select = () => cli('select','drafts/plan.json','whole','decision.json','selected.html');
    save('decision.json',decision);
    fails(select(),/each rendered arrangement/);
    save('decision.json',{...decision,comparison:{a:'左文右图，先给结论',b:'通栏先给证据'}});
    ok(select());
    assert.deepEqual(fs.readFileSync(file('selected.html')),fs.readFileSync(file('drafts/a.html')));
  }

  const legacy = structuredClone(brief);
  delete legacy.primaryFigure;
  legacy.candidates.forEach(choice => { delete choice.encoding; });
  save('brief.json',legacy);
  save('report.json',{...base,heroChart:fixture.id,figures:[fixture]});
  ok(prepare());
  assert.deepEqual(fetchHero('a'),fixture);

  const comparison = {...fixture,id:'other-proof',title:'两期工时对比'};
  save('data.json',{...source,figures:[fixture,comparison]});
  const routes = {claim:'工时减少集中在哪些线',source:'data.json',compareReadingOrder:true,
    candidates:[
      {id:'a',file:'route-a.json',composition:'先看返工原值',evidence:[{id:'team',tokens:['一线']}]},
      {id:'b',file:'route-b.json',composition:'先看工时对比',evidence:[{id:'team',tokens:['二线']}]}
    ]};
  const pagePlan = heroChart => ({format:'report',title:'两期返工工时',heroChart,figureRefs:[fixture.id,comparison.id]});
  save('brief.json',routes);
  save('route-a.json',pagePlan(fixture.id));
  save('route-b.json',pagePlan(comparison.id));
  ok(prepare());
  assert.equal(readPlan().compareReadingOrder,true);
  assert.deepEqual(fetchHero('a'),fixture);
  assert.deepEqual(fetchHero('b'),comparison);
  save('route-b.json',{...pagePlan(comparison.id),figureRefs:[fixture.id,'missing',comparison.id]});
  fails(prepare(),/Unknown shared figure/);
  save('route-b.json',pagePlan(comparison.id));
  const badEvidence = structuredClone(routes);
  delete badEvidence.candidates[0].evidence;
  save('brief.json',badEvidence);
  fails(prepare(),/first-screen evidence for each reading order/);
  save('brief.json',routes);
  ok(prepare());
  if(process.argv.includes('--browser')){
    ok(cli('render','drafts/plan.json','routes'));
    const review = JSON.parse(fs.readFileSync(file('routes/render.json'),'utf8'));
    assert.deepEqual(review.records.map(record=>record.figureOrder),[[fixture.id,comparison.id],[comparison.id,fixture.id]]);
    assert.ok(review.records.every(record=>!record.failures.length),JSON.stringify(review.records));
    const decision={selected:'b',data:'复核两期表',evidence:'首图可读对象与工时',composition:'图与标题邻近',
      story:'从比较到分项',motion:'图形展开后停止',interaction:'字号控制'};
    const select=()=>cli('select','drafts/plan.json','routes','route-choice.json','readable.html');
    save('route-choice.json',decision);
    fails(select(),/reading interruptions for both reports/);
    save('route-choice.json',{...decision,firstRead:{
      a:{takeaway:'一线变动最大',evidence:'开篇图中的两期端点',interruptions:['需要回看第二图确认跨度']},
      b:{takeaway:'不同线方向有分化',evidence:'工时对比图中的同尺位置',interruptions:[]}
    }});
    ok(select());
    assert.deepEqual(fs.readFileSync(file('readable.html')),fs.readFileSync(file('drafts/b.html')));
    save('route-b.json',{...pagePlan(fixture.id),title:'另一张封面，同一证据顺序'});
    ok(prepare());
    ok(cli('render','drafts/plan.json','routes'));
    fails(select(),/distinct rendered sequences of evidence/);
  }
  console.log('Report source binding, distinct shared-report compositions, invalid evidence and legacy input passed.');
} finally {
  assert.equal(path.dirname(folder),path.resolve(os.tmpdir()));
  fs.rmSync(folder,{recursive:true,force:true});
}

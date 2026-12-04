'use strict';

const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const {compile}=require('./briefing_drafts.cjs');
const {encodeFigure}=require('./briefing-encodings.cjs');
const {resolveQuestionFigure}=require('./question-figure.cjs');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'jee-question-entry-'));
const out=name=>path.join(temp,name);
const save=(file,value)=>fs.writeFileSync(out(file),JSON.stringify(value));
const read=file=>JSON.parse(fs.readFileSync(out(file),'utf8'));
const run=(file,...args)=>execFileSync(process.execPath,[path.join(__dirname,file),...args],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
const digest=data=>createHash('sha256').update(JSON.stringify(data)).digest('hex');
const table={title:'检修工时',unit:'小时',labels:['上月','本月'],partition:true,whole:[32,40],
  data:[['甲线',12,18],['乙线',20,22]],source:'检修台账'};
const tables={service:table};
const ref={id:'hero',kind:'fromQuestion',table:'service',intent:'change',
  analysis:'甲线的增量占两条线总增量的 75%。'};
const deck={title:'检修工时',delivery:'briefing',comparisonTables:tables,slides:[{title:'两条线的变化',figures:[ref]},
  {title:'分项解释',figures:[{...ref,id:'parts',intent:'contribution'}]}]};
const directions={deck:'deck.json',motionPages:[1],directions:[
  {id:'first',pages:[{page:1,encoding:{figure:'hero',as:'connected-pair'}},{page:2,encoding:{figure:'parts',as:'part-band'}}]},
  {id:'second',pages:[{page:1,encoding:{figure:'hero',as:'delta-bars'}},{page:2,encoding:{figure:'parts',as:'part-bars'}}]}
]};
const report={title:'检修工时',format:'report',heroChart:'hero',figures:[],evidenceSpread:true};
const source={figures:[ref],comparisonTables:tables,source:{label:'检修台账'}};
const brief={claim:'两条线的工时均上升',source:'rows.json',primaryFigure:'hero',evidence:[{id:'line',tokens:['甲线']}],
  candidates:[{id:'first',file:'report.json',composition:'看两期位置',encoding:'connected-pair'},
    {id:'second',file:'report.json',composition:'比较差额长度',encoding:'delta-bars'}]};
const embedded=file=>JSON.parse(fs.readFileSync(out(file),'utf8').match(/<script type="application\/json" id="source-data">([\s\S]*?)<\/script>/)[1]);
try{
  const totals={labels:table.labels,values:table.whole,delta:8,digits:0};
  for(const [intent,encoding] of [['change','delta-bars'],['movement','connected-pair'],['contribution','part-band']]){
    assert.deepEqual(encodeFigure({...ref,intent},encoding,tables).comparisonTotals,totals);
  }
  for(const invalid of [
    {...table,whole:[32,41]},
    {...table,whole:[null,40]},
    {...table,partition:false},
    {...table,additive:false},
    {...table,unit:'%'},
    {...table,unit:'个百分点'},
    {...table,data:[['甲线',null,18],table.data[1]]}
  ]){
    assert.equal(resolveQuestionFigure(ref,{service:invalid}).comparisonTotals,undefined);
  }
  save('deck.json',deck);save('directions.json',directions);
  save('report.json',report);save('rows.json',source);save('brief.json',brief);
  const {plans}=compile(out('directions.json'));
  for(const plan of plans){
    for(const chosen of plan.encodings)assert.equal(chosen.tableHash,digest(table));
    const pieces=plan.plan.slides[1].figures[0];
    assert.equal(pieces.note.split('上月 → 本月 总增额 8 小时').length,2,'Do not duplicate the reported whole');
    assert.deepEqual(plan.plan.slides[0].figures[0].data,table.data);
  }
  assert.equal(plans[0].encodings[0].evidenceHash,plans[1].encodings[0].evidenceHash);
  const shifted=structuredClone(deck);
  shifted.comparisonTables.service.data=[['甲线',22,28],['乙线',30,32]];
  shifted.comparisonTables.service.whole=[52,60];
  save('deck.json',shifted);
  assert.notEqual(compile(out('directions.json')).plans[0].encodings[1].evidenceHash,plans[0].encodings[1].evidenceHash,
    'An identical share chart must still bind the changed source levels');
  save('deck.json',deck);
  for(const intent of ['level','relative-rate','rate'])assert.throws(()=>encodeFigure({...ref,intent},'connected-pair',tables),/relationship/);
  assert.throws(()=>encodeFigure({...ref,intent:'change'},'part-band',tables),/relationship/);
  const points=encodeFigure({...ref,intent:'rate'},'delta-bars',{service:{...table,unit:'%'}});
  assert.equal(points.unit,'%');assert.deepEqual(points.data,table.data);
  const singlePoint=encodeFigure({...ref,intent:'rate'},'connected-pair',{service:{...table,unit:'%',data:[['甲线',11,12]]}});
  assert.equal(singlePoint.unit,'%');assert.deepEqual(singlePoint.data,[['甲线',11,12]]);
  assert.throws(()=>encodeFigure({...ref,data:[]},'delta-bars',tables),/only/);
  assert.throws(()=>encodeFigure(ref,'delta-bars',{}),/table/);

  const legacy=structuredClone(deck);
  legacy.slides[0].figures[0]={kind:'paired',id:'hero',title:'原两期图',data:table.data,labels:table.labels,unit:table.unit};
  save('deck.json',legacy);
  assert.equal(compile(out('directions.json')).plans[0].encodings[0].evidenceHash,
    digest([legacy.slides[0].figures[0],legacy.source,legacy.sources,legacy.provenance]));
  save('deck.json',deck);

  run('first_draft.cjs','prepare',out('brief.json'),out('pages'));
  assert.equal(read('pages/plan.json').tableHash,digest(table));
  for(const [i,dir] of ['first','second'].entries()){
    const name='pages/'+dir+'.html';
    const reportPlan=embedded(name);
    assert.deepEqual(reportPlan.comparisonTables.service,table);
    assert.deepEqual(reportPlan.figures[0],plans[i].plan.slides[0].figures[0]);
    assert.equal(reportPlan.figures[0].analysis,ref.analysis);
    assert.ok(fs.readFileSync(out(name),'utf8').includes('<p class="figure-analysis">'+ref.analysis+'</p>'));
  }
  save('report.json',{...report,comparisonTables:{service:{...table,unit:'分钟'}}});
  assert.throws(()=>run('first_draft.cjs','prepare',out('brief.json'),out('conflict')),/changed the shared/);
  save('report.json',report);
  const rates={...ref,intent:'relative-rate'};
  const autoReport={...report,comparisonTables:tables,figures:[rates]};
  save('auto.json',autoReport);
  save('resolved.json',{...autoReport,figures:[resolveQuestionFigure(rates,tables)]});
  for(const flag of ['--forms','--styles']){
    const cmd=file=>run('build_editorial_report.cjs',out(file),flag);
    assert.deepEqual(JSON.parse(cmd('auto.json')),JSON.parse(cmd('resolved.json')));
  }
  save('bad.json',{...report,figures:[rates]});
  for(const flag of ['--forms','--styles'])assert.throws(()=>run('build_editorial_report.cjs',out('bad.json'),flag),/existing comparison table/);
  if(process.argv.includes('--browser')){
    run('first_draft.cjs','render',out('pages/plan.json'),out('shots'));
    const reportQA=read('shots/render.json');
    for(const item of reportQA.records){
      assert.equal(item.tableHash,digest(table));
      assert.deepEqual(item.failures,[]);
      assert.deepEqual(item.totals,[
        {label:'上月',value:'32',visible:true},
        {label:'本月',value:'40',visible:true},
        {label:'净变化',value:'+8',visible:true}
      ]);
      assert.deepEqual(item.prematureReadings,[]);
    }
    const decision={selected:'first',evidence:'两期原值共尺',composition:'端点对齐',motion:'核对终态',
      data:'同源分项',story:'从起点到终点',interaction:'核对字号控制'};
    save('choice.json',decision);
    run('first_draft.cjs','select',out('pages/plan.json'),out('shots'),out('choice.json'),out('selected-report.html'));
    run('briefing_drafts.cjs','render',out('directions.json'),out('decks'));
    const deckQA=read('decks/comparison.json');
    assert.ok(deckQA.alternatives.every(p=>p.slides.every(s=>s.geometry.tableHash===digest(table)&&!s.outside)));
    save('choice.json',{selected:'first',reason:'观察两条线起点和终点，两种构成边界清楚'});
    run('briefing_drafts.cjs','select',out('decks'),out('choice.json'),out('selected-deck.html'));
  }
  console.log('Passed shared-table encodings, raw-table hashes, closed-total notes, CLI forms/styles and legacy signature'+
    (process.argv.includes('--browser')?' including report/deck render and select':''));
}finally{fs.rmSync(temp,{recursive:true,force:true});}

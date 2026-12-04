'use strict';

const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {comparisonTableHash,encodeFigure,encodingCandidates}=require('./briefing-encodings.cjs');
const {resolveQuestionFigure}=require('./question-figure.cjs');
const {profiles}=require('../assets/report-style-profiles.json');
const {findPlotGridlines}=require('./plot-grid-check.cjs');
const {chartOnlyStyle,readVisualRows}=require('./visual-row-proof.cjs');

const read = file => JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
const write = (file,value) => fs.writeFileSync(file,JSON.stringify(value,null,2)+'\n');
const hash = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const isText = value => typeof value==='string' && value.trim().length>0;
const hasEvidence = items => Array.isArray(items)&&items.length>0&&items.every(item=>
  item&&isText(item.id)&&(item.row===undefined||isText(item.row))&&Array.isArray(item.tokens)&&
  item.tokens.length>0&&item.tokens.every(isText))&&
  new Set(items.map(item=>item.id)).size===items.length;
const viewport = {width:1120,height:820};
const boundFigure = (primary, encoding, tables) => encoding
  ? encodeFigure(primary,encoding,tables)
  : resolveQuestionFigure(primary,tables);

function planAt(file, allowSharedReport = false) {
  const plan = read(file);
  assert.ok(isText(plan.claim),'Write the first-screen claim');
  assert.ok(plan.compareReadingOrder===undefined||typeof plan.compareReadingOrder==='boolean',
    'Use a boolean to compare reading orders');
  if (plan.compareReadingOrder) {
    assert.ok(plan.source&&plan.report===undefined&&plan.primaryFigure===undefined,
      'Compare two reading orders from one source and two independent report plans');
  } else assert.ok(hasEvidence(plan.evidence),'Provide unique evidence ids and their visible text');
  const resolve = relative => path.resolve(path.dirname(file),relative);
  const source = plan.source&&resolve(plan.source);
  if (allowSharedReport && plan.report !== undefined) {
    assert.ok(isText(plan.report) && plan.candidates===undefined,'Give one shared report or two explicit candidates');
    return {...plan,source,report:resolve(plan.report),candidates:['a','b'].map(id=>({id}))};
  }
  assert.ok(Array.isArray(plan.candidates)&&plan.candidates.length===2&&plan.candidates.every(item=>
    /^[a-z0-9][a-z0-9-]*$/.test(item.id)&&isText(item.file)&&isText(item.composition))&&
    new Set(plan.candidates.map(item=>item.id)).size===2&&
    new Set(plan.candidates.map(item=>item.composition)).size===2,'Name two distinct compositions');
  if (plan.compareReadingOrder) assert.ok(plan.candidates.every(item=>hasEvidence(item.evidence)),
    'Identify the visible first-screen evidence for each reading order');
  return {...plan,source,
    candidates:plan.candidates.map(item=>({...item,file:resolve(item.file)}))};
}

function prepare(briefFile, folder) {
  const brief = planAt(briefFile,true);
  assert.ok(brief.source,'Give both candidates one reference data file');
  const source = read(brief.source);
  assert.ok(source!==null&&typeof source==='object','Use source rows or an input object');
  const compareReadingOrder = brief.compareReadingOrder===true;
  if (compareReadingOrder) assert.ok(isText(source.source?.label)&&Array.isArray(source.figures)&&
    source.figures.every(figure=>isText(figure.id))&&new Set(source.figures.map(figure=>figure.id)).size===source.figures.length,
    'Provide a common source label and unique source figures');
  const bound = brief.primaryFigure !== undefined;
  assert.ok(!brief.report || bound, 'Name one shared primaryFigure for the report');
  let primary, encodingSelection;
  let choices = brief.candidates.map(candidate => candidate.encoding);
  if (bound) {
    assert.ok(isText(brief.primaryFigure) && Array.isArray(source.figures), 'Name one primary figure in source.figures');
    const matches = source.figures.filter(figure => figure.id === brief.primaryFigure);
    assert.equal(matches.length, 1, 'The primary id must identify exactly one source figure');
    primary = matches[0];
    assert.ok(isText(source.source?.label), 'Provide a source label shared by both reports');
    if (choices.every(encoding => encoding === undefined)) {
      const candidates = encodingCandidates(primary,source.comparisonTables);
      if (candidates.eligible.length >= 2) {
        choices = candidates.eligible.slice(0,2).map(item => item.encoding);
      }
      encodingSelection = {...candidates, mode:choices[0]?'encoding':'layout'};
    } else {
      assert.ok(choices.every(isText) && new Set(choices).size === 2, 'Compare two different encodings of the primary evidence');
    }
  } else {
    assert.ok(brief.candidates.every(candidate => candidate.encoding === undefined), 'To compare encodings, bind primaryFigure to the shared source');
  }
  const reviewSourceHash = hash(brief.source);
  const {build,reportStyleChoices} = require('./build_editorial_report.cjs');
  const figures = bound ? choices.map(encoding=>boundFigure(primary,encoding,source.comparisonTables)) : [];
  const shared = brief.report ? read(brief.report) : null;
  let styles, palette;
  if (brief.report) {
    assert.ok(shared?.format==='report'||shared?.format==='article','Use a report or article plan for automatic compositions');
    const first = shared.reportStyle && shared.reportStyle!=='auto' ? shared.reportStyle : reportStyleChoices(shared,figures[0])[0];
    assert.ok(Object.hasOwn(profiles,first),'Use a known report style');
    styles = [first,reportStyleChoices(shared,figures[1],profiles[first].placement)[0]];
    palette = shared.palette || shared.direction || profiles[first].palette;
  }
  const pages = brief.candidates.map(({id,file,composition,reportStyle,evidence},index)=>{
    const encoding = choices[index];
    const report = shared ? structuredClone(shared) : read(file);
    if (compareReadingOrder) {
      assert.ok(['report','article'].includes(report.format)&&Array.isArray(report.figureRefs)&&
        report.figureRefs.length>1&&report.figureRefs.includes(report.heroChart)&&
        new Set(report.figureRefs).size===report.figureRefs.length&&report.figures===undefined,
        'Give each reading order a main figure and one or more other shared figure references');
      report.figures = report.figureRefs.map(ref=>{
        const figure = source.figures.find(item=>item.id===ref);
        assert.ok(figure,'Unknown shared figure '+ref);
        return figure;
      });
      delete report.figureRefs;
      report.provenance = source.source.label;
      report.source = source.source.url ?? '';
    }
    // Copy only tables referenced by this report. A candidate may not replace
    // observations in the common source under an already-bound table name.
    for(const ref of [primary,...(report.figures??[])]){
      if(ref?.kind!=='fromQuestion'||!Object.hasOwn(source.comparisonTables??{},ref.table))continue;
      if(Object.hasOwn(report.comparisonTables??{},ref.table))
        assert.deepEqual(report.comparisonTables[ref.table],source.comparisonTables[ref.table],'A candidate changed the shared comparison table');
      report.comparisonTables={...report.comparisonTables,[ref.table]:source.comparisonTables[ref.table]};
    }
    if (bound) {
      assert.ok(report.heroChart === undefined || report.heroChart === primary.id, 'The report must use the shared hero figure');
      assert.ok((report.figures ?? []).every(figure => figure.id !== primary.id), 'Keep primary data in the shared source only');
      report.heroChart = primary.id;
      report.figures = [figures[index], ...(report.figures ?? [])];
      report.provenance = source.source.label;
      report.source = source.source.url ?? '';
    }
    if (reportStyle !== undefined) report.reportStyle = reportStyle;
    const profile = styles && profiles[styles[index]];
    if (profile) {
      report.reportStyle = styles[index];
      report.palette = palette;
    }
    return {html:build(report,{reviewSourceHash}),format:report.format,
      candidate:{id,file:id+'.html',composition:profile?.intent??composition,...(encoding?{encoding}:{}),
        ...(compareReadingOrder?{evidence,figureRefs:report.figures.map(figure=>figure.id)}:{}),
        ...(profile?{reportStyle:styles[index],placement:profile.placement}:{})}};
  });
  assert.equal(pages[0].format,pages[1].format,'Compare the same report format');
  fs.mkdirSync(folder,{recursive:true});
  for (const {html,candidate} of pages) fs.writeFileSync(path.join(folder,candidate.file),html);
  write(path.join(folder,'plan.json'),{claim:brief.claim,evidence:brief.evidence,
    source:path.relative(folder,brief.source),primaryOnly:true,...(bound?{primaryFigure:primary.id}:{}),
    ...(compareReadingOrder?{compareReadingOrder:true}:{}),
    ...(shared?{wholePage:true}:{}),
    ...(encodingSelection?{encodingSelection}:{}),
    ...(primary?.kind==='fromQuestion'?{tableHash:comparisonTableHash(primary,source.comparisonTables)}:{}),
    candidates:pages.map(page=>page.candidate)});
  console.log(path.join(folder,'plan.json'));
}

function inspect({evidence,expectedSource,primaryOnly}) {
  const normalize = value => value.normalize('NFKC').replace(/\s+/g,'');
  const visible = node => node.checkVisibility({checkOpacity:true,checkVisibilityCSS:true});
  const box = node => {
    const {x,y,width,height} = node.getBoundingClientRect();
    return [x,y,width,height].map(Math.round);
  };
  const inFrame = ([x,y,width,height]) => width>0 && height>0 && x>=-1 && y>=-1 &&
    x+width<=innerWidth+1 && y+height<=innerHeight+1;
  const title = document.querySelector('h1');
  const main = document.querySelector('[data-draft-primary]');
  const marks = [];
  if(primaryOnly&&main){
    const walker=document.createTreeWalker(main,NodeFilter.SHOW_TEXT);
    for(let node=walker.nextNode();node;node=walker.nextNode()){
      const parent=node.parentElement, text=normalize(node.textContent);
      if(!text||!parent||parent.closest('title,desc,script,style,h2,.figure-note,.figure-analysis')||!visible(parent))continue;
      const range=document.createRange();
      range.selectNodeContents(node);
      const bounds=box(range);
      if(inFrame(bounds))marks.push({text,bounds});
    }
  }
  function hasToken(candidate,expected){
    const token=normalize(expected).replaceAll('−','-');
    const actual=candidate.replaceAll('−','-');
    if(!/^[+-]?\d[\d,.]*(?:%|‰)?$/.test(token))return actual.includes(token);
    return (actual.match(/[+-]?\d[\d,]*(?:\.\d+)?(?:%|‰)?/g)||[]).includes(token);
  }
  const nodes = [...document.querySelectorAll('[data-draft-evidence]')].filter(visible);
  const proof = evidence.map(item => {
    if(primaryOnly){
      const matches=item.tokens.map(token=>marks.find(mark=>hasToken(mark.text,token)));
      return {id:item.id,visible:matches.every(Boolean),boxes:matches.filter(Boolean).map(mark=>mark.bounds),
        missing:item.tokens.filter((_,i)=>!matches[i])};
    }
    const matches=nodes.filter(node=>node.dataset.draftEvidence===item.id&&inFrame(box(node)));
    const text=normalize(matches.map(node=>node.textContent).join(' '));
    return {id:item.id,visible:item.tokens.every(token=>text.includes(normalize(token))),
      boxes:matches.map(box)};
  });
  const source = document.getElementById(primaryOnly?'draft-source-hash':'draft-source');
  const totals = main ? [...main.querySelectorAll('.figure-totals > div')].map(item=>({
    label:item.querySelector('dt').textContent,
    value:item.querySelector('strong').textContent,
    visible:[...item.children].every(node=>visible(node)&&inFrame(box(node)))
  })) : [];
  return {
    title: title&&visible(title)&&inFrame(box(title))?box(title):null,
    primary:main&&visible(main)?box(main):null,
    primaryInFrame:Boolean(main&&visible(main)&&inFrame(box(main))),
    layout: [...document.querySelectorAll('[data-draft-region]')].filter(visible)
      .map(node=>({role:node.dataset.draftRegion,box:box(node)})),
    proof, totals, overflow:document.documentElement.scrollWidth>innerWidth+1,
    source:expectedSource===null?null:source?JSON.parse(source.textContent):null
  };
}

function measuredPlacement(regions) {
  const copy = regions.find(region=>region.role==='copy')?.box;
  const chart = regions.find(region=>region.role==='main')?.box;
  if (!copy || !chart) return null;
  const [copyX,copyY,copyWidth,copyHeight] = copy;
  const [chartX,chartY,,chartHeight] = chart;
  if (chartY >= copyY+copyHeight-1) return 'title-first';
  if (copyY >= chartY+chartHeight-1) return 'figure-first';
  if (chartX >= copyX+copyWidth-1) return 'side-by-side';
  return null;
}

async function captureReadingScenes(page, folder, allSections) {
  const positions = await page.evaluate(allSections => {
    const end = Math.max(0, document.scrollingElement.scrollHeight - innerHeight);
    if (end <= 1) return [];
    const headings = [...document.querySelectorAll('main h2, article h2')]
      .map(heading => heading.getBoundingClientRect())
      .filter(box => box.height > 0 && box.top >= innerHeight * .5);
    if(allSections) return [...new Set([...headings.map(box=>Math.min(Math.round(box.top-32),end)),end])].sort((a,b)=>a-b);
    const nextHeading = headings[0];
    const nextTop = nextHeading ? nextHeading.top - 32 : innerHeight * .85;
    return [...new Set([Math.min(Math.round(nextTop), end), end])];
  }, allSections);
  const scenes = [];
  for (const [index, top] of positions.entries()) {
    const name = 'reading-' + (index + 1);
    await page.evaluate(y => window.scrollTo({top:y,behavior:'instant'}), top);
    await page.screenshot({path:path.join(folder,name+'-entry.png')});
    await page.waitForTimeout(1350);
    await page.screenshot({path:path.join(folder,name+'.png')});
    scenes.push({top,entry:name+'-entry',settled:name});
  }
  return scenes;
}

async function render(planFile,folder) {
  const plan = planAt(planFile);
  const expectedSource = plan.source?(plan.primaryOnly?hash(plan.source):read(plan.source)):null;
  const readingSource = plan.compareReadingOrder&&read(plan.source);
  assert.notEqual(hash(plan.candidates[0].file),hash(plan.candidates[1].file),'Candidate files are identical');
  fs.mkdirSync(folder,{recursive:true});
  const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
  const options = {headless:true};
  if(process.env.JEE_BROWSER_PATH)options.executablePath=process.env.JEE_BROWSER_PATH;
  else if(process.platform==='win32')options.channel='chrome';
  const browser = await chromium.launch(options);
  const records=[];
  try {
    for(const candidate of plan.candidates) {
      const url=pathToFileURL(candidate.file).href;
      const folderFor=path.join(folder,candidate.id);
      fs.mkdirSync(folderFor,{recursive:true});
      const page=await browser.newPage({viewport,offline:true,reducedMotion:'reduce'});
      const errors=[], external=[];
      page.on('pageerror',error=>errors.push(error.message));
      page.on('request',request=>{if(/^https?:/i.test(request.url()))external.push(request.url());});
      await page.goto(url);
      await page.evaluate(()=>document.fonts.ready);
      const checks=plan.compareReadingOrder?candidate.evidence:plan.evidence;
      const rowChecks=checks.filter(item=>item.row!==undefined);
      const metric=await page.evaluate(inspect,{evidence:checks.filter(item=>item.row===undefined),
        expectedSource,primaryOnly:plan.primaryOnly});
      const plotGridlines=await page.evaluate(findPlotGridlines);
      let totalsExpected=false;
      if(expectedSource!==null)assert.deepEqual(metric.source,expectedSource,'Candidate source data changed');
      if (plan.primaryFigure !== undefined) {
        const source=read(plan.source);
        const raw=source.figures.find(figure=>figure.id===plan.primaryFigure);
        const expected=boundFigure(raw,candidate.encoding,source.comparisonTables);
        const shown=await page.locator('#source-data').evaluate(node=>JSON.parse(node.textContent));
        assert.deepEqual(shown.figures.find(f=>f.id===shown.heroChart),expected,'The rendered hero must match the bound source and encoding');
        if(raw.kind==='fromQuestion'){
          metric.tableHash=comparisonTableHash(raw,shown.comparisonTables);
          assert.equal(metric.tableHash,plan.tableHash,'The rendered comparison table changed');
        }
        assert.equal(await page.locator('[data-draft-primary] [data-geometry]').first().getAttribute('data-geometry'), expected.kind);
        totalsExpected=Boolean(expected.comparisonTotals&&!shown.single&&['report','article','a4'].includes(shown.format));
        metric.encoding = candidate.encoding;
      }
      if (readingSource) {
        const shown=await page.locator('#source-data').evaluate(node=>JSON.parse(node.textContent));
        const figures=candidate.figureRefs.map(ref=>boundFigure(readingSource.figures.find(figure=>figure.id===ref),undefined,readingSource.comparisonTables));
        assert.deepEqual(shown.figures,figures,'Every figure in the reading order must match the common source');
        metric.figureOrder=await page.locator('figure[data-geometry][id]').evaluateAll(nodes=>nodes.map(node=>node.id));
        assert.deepEqual([...metric.figureOrder].sort(),[...candidate.figureRefs].sort(),'Read every referenced figure in the report');
      }
      delete metric.source;
      await page.screenshot({path:path.join(folderFor,'screen.png')});
      const grayscale = await page.addStyleTag({content:'html{filter:grayscale(1)!important}'});
      await page.screenshot({path:path.join(folderFor,'hierarchy.png')});
      await grayscale.evaluate(style=>style.remove());
      await page.addStyleTag({content:chartOnlyStyle+' h1,[data-draft-intro]{visibility:hidden!important}'});
      if(rowChecks.length){
        const proof=await page.evaluate(readVisualRows,{scope:'[data-draft-primary]',items:rowChecks});
        metric.proof.push(...proof);
      }
      await page.screenshot({path:path.join(folderFor,'proof.png')});
      if(rowChecks.length)metric.chartOnlyHash=hash(path.join(folderFor,'proof.png'));
      await page.emulateMedia({reducedMotion:'no-preference'});
      await page.goto(url,{waitUntil:'domcontentloaded'});
      const started=Date.now();
      await page.screenshot({path:path.join(folderFor,'entry.png')});
      const entryMs=Date.now()-started;
      await page.waitForTimeout(Math.max(0,500-entryMs));
      await page.screenshot({path:path.join(folderFor,'motion.png')});
      const motionMs=Date.now()-started;
      await page.waitForTimeout(Math.max(0,1100-motionMs));
      await page.screenshot({path:path.join(folderFor,'arrival.png')});
      const arrivalMs=Date.now()-started;
      await page.waitForTimeout(Math.max(0,2300-arrivalMs));
      await page.screenshot({path:path.join(folderFor,'rest.png')});
      const missingReadings = await page.locator('[data-draft-primary] [data-jee-read]').evaluateAll(nodes =>
        nodes.filter(node => {
          const animations = node.getAnimations();
          return animations.length && animations.every(animation => animation.playState === 'finished') &&
            Number(getComputedStyle(node).opacity) < .05;
        }).map(node => node.textContent.trim().replace(/\s+/g, ' ').slice(0,120))
      );
      const prematureReadings = await page.locator('[data-draft-primary] .direct-bars .ed-bar').evaluateAll(rows =>
        rows.flatMap(row => {
          const draw = row.querySelector('.bar')?.getAnimations()[0]?.effect?.getComputedTiming();
          const readout = row.querySelector('.track b')?.getAnimations()[0]?.effect?.getComputedTiming();
          return draw&&readout&&readout.delay<draw.endTime-.5 ? [row.querySelector('b').textContent.trim()] : [];
        })
      );
      const readingScenes = await captureReadingScenes(page,folderFor,plan.compareReadingOrder===true);
      const failures=[];
      if(!metric.title||!metric.primaryInFrame||metric.overflow)failures.push('画布内检查标题及主图');
      if(totalsExpected&&(metric.totals.length!==3||metric.totals.some(item=>!item.visible)))failures.push('首屏未完整显示两期总额及净变化');
      if(plotGridlines.length)failures.push('绘图区有 '+plotGridlines.length+' 条或组网格线');
      if(plan.wholePage){
        metric.placement=measuredPlacement(metric.layout);
        if(metric.placement!==candidate.placement)failures.push('首屏图文位置与候选构图不符');
      }
      for(const item of metric.proof.filter(item=>!item.visible)){
        failures.push('首屏证据 '+item.id+(item.row?' · '+item.row:'')+
          (item.missing?.length?' 缺 '+item.missing.join(' / '):item.reason?' · '+item.reason:''));
      }
      for(const label of missingReadings)failures.push('终态缺读数 '+label);
      for(const label of prematureReadings)failures.push('读数早于图形完成 '+label);
      if(errors.length||external.length)failures.push('离线或脚本异常');
      records.push({id:candidate.id,composition:candidate.composition,hash:hash(candidate.file),
        ...metric,errors,external,entryMs,motionMs,arrivalMs,readingScenes,missingReadings,prematureReadings,plotGridlines,failures});
      await page.close();
    }
  }finally{await browser.close();}
  const geometry = record => JSON.stringify([record.title,record.primary,record.layout]);
  const sameGeometry=geometry(records[0])===geometry(records[1]);
  write(path.join(folder,'render.json'),{plan:hash(planFile),source:plan.source&&hash(plan.source),
    claim:plan.claim,viewport,sameGeometry,records});
  console.log(JSON.stringify(records.map(({id,failures})=>({id,failures}))));
  if(sameGeometry)console.log('两份首屏的区域坐标相同。请核实主图与叙事是否确实采用不同构图。');
}

function select(planFile,folder,decisionFile,output) {
  const plan = planAt(planFile);
  const rendered = read(path.join(folder,'render.json'));
  assert.equal(rendered.plan,hash(planFile),'Render the current plan first');
  if(plan.source)assert.equal(rendered.source,hash(plan.source),'Render the current source first');
  for(const item of plan.candidates) {
    const record=rendered.records.find(record=>record.id===item.id);
    assert.equal(record?.hash,hash(item.file),'Render the current candidate first');
    assert.ok(Array.isArray(record.plotGridlines),'Render with the current plot grid check first');
    const rowChecks=(plan.compareReadingOrder?item.evidence:plan.evidence).filter(check=>check.row!==undefined);
    if(rowChecks.length){
      assert.equal(record.chartOnlyHash,hash(path.join(folder,item.id,'proof.png')),'Render the current chart-only evidence first');
      assert.ok(rowChecks.every(check=>record.proof.some(result=>result.id===check.id&&result.row===check.row)),
        'The render must check all declared chart rows');
    }
    const reading=(record.readingScenes??[]).flatMap(scene=>[scene.entry,scene.settled]);
    for(const name of ['screen','proof','entry','motion','arrival','rest',...(plan.primaryOnly?['hierarchy']:[]),...reading]) {
      assert.ok(fs.statSync(path.join(folder,item.id,name+'.png')).size>0,'Missing render '+name);
    }
  }
  const decision=read(decisionFile);
  if(plan.compareReadingOrder){
    assert.notDeepEqual(rendered.records[0].figureOrder,rendered.records[1].figureOrder,
      'Compare two distinct rendered sequences of evidence');
    assert.ok(plan.candidates.every(({id})=>{
      const reading=decision.firstRead?.[id];
      return isText(reading?.takeaway)&&isText(reading.evidence)&&Array.isArray(reading.interruptions)&&reading.interruptions.every(isText);
    }),'Record the takeaway, supporting evidence, and reading interruptions for both reports');
  }
  if(plan.wholePage){
    const placements = new Set(rendered.records.map(record=>record.placement));
    assert.ok(placements.size===2&&plan.candidates.every(candidate=>
      rendered.records.some(record=>record.id===candidate.id&&record.placement===candidate.placement)),
      'Review two distinct rendered page arrangements before selecting');
    assert.ok(plan.candidates.every(candidate=>isText(decision.comparison?.[candidate.id])),
      'Record how each rendered arrangement leads the reader');
  }
  const chosen=plan.candidates.find(item=>item.id===decision.selected);
  const proof=rendered.records.find(item=>item.id===decision.selected);
  assert.ok(chosen&&proof.failures.length===0,'Choose a candidate whose evidence fits the first screen');
  assert.ok(['evidence','composition','motion'].every(key=>isText(decision[key])),
    'Record the actual visual decision for evidence, composition and motion');
  if(plan.primaryOnly) assert.ok(['data','story','interaction'].every(key=>isText(decision[key])),
    'Record the verified data, reading order, and the tested interaction or its absence');
  fs.mkdirSync(path.dirname(output),{recursive:true});
  fs.copyFileSync(chosen.file,output,fs.constants.COPYFILE_EXCL);
  write(path.join(folder,'selection.json'),{...decision,hash:proof.hash,output:path.basename(output)});
  console.log(chosen.id+' · '+proof.hash);
}

async function main() {
  const [mode,plan,folder,decision,output]=process.argv.slice(2);
  if(mode==='prepare'&&plan&&folder)prepare(plan,folder);
  else if(mode==='render'&&plan&&folder)await render(plan,folder);
  else if(mode==='select'&&plan&&folder&&decision&&output)select(plan,folder,decision,output);
  else throw Error('Usage: first_draft.cjs prepare brief.json drafts/ | render plan.json shots/ | select plan.json shots/ decision.json report.html');
}

if(require.main===module)main().catch(error=>{console.error(error.message);process.exitCode=1;});

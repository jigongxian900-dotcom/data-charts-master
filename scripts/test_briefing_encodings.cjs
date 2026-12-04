'use strict';

const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {compile,render,select}=require('./briefing_drafts.cjs');
const {encodeFigure}=require('./briefing-encodings.cjs');
const {draw}=require('./editorial-charts.cjs');
const {projectedPair,indexedCompare}=require('./briefing-figures.cjs');
const {build}=require('./build_editorial_deck.cjs');
const here=path.resolve(__dirname,'../examples/briefing');
const example=require(path.join(here,'encoding-directions.json'));
const source=require(path.join(here,example.deck));
const write=(file,value)=>fs.writeFileSync(file,JSON.stringify(value));

async function checkFocusAndPartMotion(temp,parts){
  const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
  const browser=await chromium.launch({headless:true,executablePath:process.env.JEE_BROWSER_PATH});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720},offline:true});
    const lead='收入增加 6,400 万英镑，运营成本增加 6,500 万英镑。两项相抵后利润减少 100 万英镑。';
    const slides=['full','focus'].map(briefingFrame=>({title:'收支变化',lead,briefingFrame,figures:[encodeFigure(parts,'part-band')]}));
    const file=path.join(temp,'focus.html');
    const scene=page.locator('.stage>.scene:not([hidden])');
    for(const styleProfile of ['exhibition','technical','modernist']){
      fs.writeFileSync(file,build({...source,styleProfile,briefingRhythm:true,slides}));
      await page.goto(pathToFileURL(file).href+'?look='+styleProfile+'#1');
      await page.keyboard.press('ArrowRight');
      await scene.locator('.dek').waitFor();
      const widths=await scene.locator('.dek').evaluate(lead=>[lead.getBoundingClientRect().width,lead.parentElement.getBoundingClientRect().width]);
      assert.ok(widths[0]>=widths[1]*.9,styleProfile+' focus slide must give its paragraph the full text column');
    }
    assert.deepEqual(await scene.locator('.dek .lead-quantity').allTextContents(),['6,400 万英镑','6,500 万英镑','100 万英镑']);
    const band=scene.locator('.part-band-segments');
    await page.waitForFunction(()=>document.querySelector('.scene:not([hidden]) .part-band-segments')?.getAnimations().some(a=>a.animationName==='part-band-reveal'));
    assert.equal(await band.evaluate(svg=>getComputedStyle(svg).animationName),'part-band-reveal');
    assert.ok(await band.locator('rect').evaluateAll(rects=>rects.every(rect=>getComputedStyle(rect).transform==='none')));
    await page.emulateMedia({reducedMotion:'reduce'});
    assert.equal(await band.evaluate(svg=>getComputedStyle(svg).clipPath),'none');
    const driver={kind:'bar',id:'cost',title:'成本变化',unit:'百万英镑',signed:true,data:[['公用事业及其他',20],['人工',-9]]};
    fs.writeFileSync(file,build({...source,slides:[slides[0],{title:'收入和成本的变化',layout:'feature',figureComposition:'lead-support',
      figures:[{...driver,id:'income'},driver]}]}));
    await page.reload();
    const sidebar=page.locator('.lead-support figure').nth(1);
    assert.equal(await sidebar.locator('.ed-bar>span').count(),2,'Supporting signed bars must keep labels as resizable text');
    assert.equal(await sidebar.locator('.ed-bar>span').first().evaluate(label=>getComputedStyle(label).textWrap),'balance');
  }finally{await browser.close();}
}

async function check(){
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'jee-encoding-test-'));
  try{
    const file=path.join(temp,'directions.json'), deck=path.join(temp,example.deck);
    write(deck,source);
    write(file,example);
    const {plans}=compile(file);
    const [pair,parts]=source.slides.map(slide=>slide.figures[0]);
    for(const [i,plan] of plans.entries()){
      for(const [j,slide] of plan.plan.slides.entries()){
        const f=slide.figures[0], original=source.slides[j].figures[0];
        assert.deepEqual(f.data,original.data);
        assert.equal(f.unit,original.unit);
        assert.equal(f.title,original.title);
        assert.ok(f.note.includes(original.note));
        assert.equal(plan.encodings[j].evidenceHash,plans[1-i].encodings[j].evidenceHash);
      }
      assert.equal(plan.plan.provenance,source.provenance);
    }
    const diffs=draw(encodeFigure(pair,'delta-bars'));
    const edgeParts={...parts,whole:100000,data:[['主段',99999],['小段',1],['零段',0]]};
    const band=draw(encodeFigure(edgeParts,'part-band'));
    assert.match(band,/class="part-band-label inside" data-part="主段"/);
    assert.match(band,/class="part-band-label outside" data-part="小段"/);
    assert.match(band,/data-part="零段" x="100" y="0" width="0"/);
    assert.match(band,/&lt;0\.1%/);
    assert.match(band,/&gt;99\.9%/);
    assert.doesNotMatch(draw(edgeParts),/labelled-part-band/);
    assert.match(diffs,/−8/);
    assert.match(diffs,/\+5/);
    assert.match(diffs,/尚未开线/);
    assert.match(diffs,/差额 —/);
    const rate={...pair,unit:'%',digits:1,data:[['一线',61.2,60],['二线',null,null]],missingReasons:{}};
    const plotted=draw(encodeFigure(rate,'delta-bars'));
    assert.match(plotted,/个百分点/);
    assert.match(plotted,/−1.2/);
    assert.match(plotted,/缺报/);
    assert.doesNotMatch(plotted,/合计|净变化/);
    const indexed=draw(encodeFigure({...rate,unit:'指数',data:[['收入',100,103],['件量',100,96.7]]},'delta-bars'));
    assert.match(indexed,/<span>指数<\/span><span>差额 · 指数点<\/span>/u);
    assert.doesNotMatch(indexed,/原值 · 指数/u);
    assert.match(projectedPair(encodeFigure(pair,'connected-pair')),/尚未开线/);
    assert.equal(pair.kind,'paired');
    assert.throws(()=>encodeFigure({...pair,domain:[0,40]},'delta-bars'),/custom scales/);
    assert.throws(()=>encodeFigure({...parts,data:[['一项',50],['另项',null]]},'part-band'),/nonnegative/);
    assert.throws(()=>encodeFigure({...parts,whole:100},'part-bars'),/sum/);
    assert.throws(()=>encodeFigure(rate,'part-band'),/relationship/);
    assert.throws(()=>encodeFigure({...pair,data:[['一项',null,10]]},'delta-bars'),/complete pair/);
    assert.throws(()=>encodeFigure({...pair,missingReasons:{'一线':['不应为空',null]}},'delta-bars'),/null observations/);
    const duplicate=structuredClone(example);
    duplicate.directions[1].pages=duplicate.directions[0].pages;
    duplicate.directions[1].palette='shop-blue';
    write(file,duplicate);
    assert.throws(()=>compile(file),/different encodings/);
    duplicate.directions[1].pages=[];
    write(file,duplicate);
    assert.throws(()=>compile(file),/same figure/);
    const layout={deck:example.deck,directions:[{id:'first'},{id:'second',pages:[{page:1,briefingFrame:'exhibit'}]}]};
    write(file,layout);
    for(const p of compile(file).plans){assert.equal(p.encodings.length,0);assert.ok(build(p.plan).includes('data-layout="feature"'));}

    const ordered=structuredClone(layout);
    ordered.directions[1]={id:'second',order:[2,1],pages:[{page:2,title:'先看工时分配'}]};
    write(deck,{...source,slides:source.slides.map((p,i)=>i===0?{...p,links:[['查看分配',2]]}:p)});
    write(file,ordered);
    const reordered=compile(file).plans[1];
    assert.equal(reordered.plan.slides[0].title,'先看工时分配');
    assert.deepEqual(reordered.plan.slides[0].figures,source.slides[1].figures);
    assert.deepEqual(reordered.plan.slides[1].links,[['查看分配',1]]);
    ordered.directions[1].order=[1,1];
    write(file,ordered);
    assert.throws(()=>compile(file),/every source page exactly once/);

    const index={kind:'indexedTrend',labels:['基期','本期'],unit:'小时',series:[['甲',[100,120]],['乙',[50,45]]]};
    assert.match(indexedCompare(index),/\+20\.0%/);
    assert.match(indexedCompare(index),/−10\.0%/);
    assert.match(indexedCompare({...index,series:[['甲',[100,120]],['乙',[50,60]]]}),/两组变化率相同/);
    assert.throws(()=>indexedCompare({...index,series:[['甲',[0,120]],['乙',[50,45]]]}),/positive observations/);

    if(process.argv.includes('--browser')){
      await checkFocusAndPartMotion(temp,parts);
      const deckWithSequence=structuredClone(source);
      deckWithSequence.slides.unshift({title:'前一组分项的增减',figures:[{kind:'periodContributions',title:'分项增减',
        labels:['第一季','第二季'],unit:'小时',presentation:'sequence',data:[['甲',1,-2],['乙',2,3]]}]});
      write(deck,deckWithSequence);
      const draft=structuredClone(example);
      draft.directions.forEach(d=>d.pages.forEach(edit=>edit.page++));
      draft.directions[1].order=[3,1,2];
      draft.motionPages=[3];
      write(file,draft);
      const comparison=await render(file,temp);
      assert.deepEqual(comparison.encodingPages,[3,4]);
      assert.deepEqual(comparison.alternatives[0].slides.map(s=>s.sourcePage),[1,1,2,3]);
      assert.deepEqual(comparison.alternatives[1].slides.map(s=>s.sourcePage),[3,1,1,2]);
      assert.deepEqual(comparison.encodingPairs,[{sourcePage:2,pages:[3,4]},{sourcePage:3,pages:[4,1]}]);
      const decision=path.join(temp,'decision.json'), final=path.join(temp,'selected.html');
      write(decision,{selected:'lengths',reason:'按共零线条长定位最大降额，再逐项核对两期原值。'});
      select(temp,decision,final);
      const selected=path.join(temp,'lengths','deck.html');
      assert.deepEqual(fs.readFileSync(final),fs.readFileSync(selected));
      fs.appendFileSync(selected,'changed');
      assert.throws(()=>select(temp,decision,final),/changed after rendering/);
    }
    console.log('Passed briefing encoding checks'+(process.argv.includes('--browser')?' including offline render, expanded pages and signed artifact':''));
  }finally{fs.rmSync(temp,{recursive:true,force:true});}
}
check().catch(error=>{console.error(error);process.exitCode=1;});

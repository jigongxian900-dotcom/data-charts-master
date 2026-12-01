'use strict';

const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {build} = require('./build_editorial_deck.cjs');
const {h} = require('./editorial-charts.cjs');
const read = file => JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
const write = (file,data) => fs.writeFileSync(file,JSON.stringify(data,null,2)+'\n');
const hash = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const idPattern = /^[a-z0-9][a-z0-9-]*$/;
const allowed = new Set(['page','layout','chartFirst','leadPlacement','briefingFrame','figureComposition','figureRelation']);
const directionStyle = ['styleProfile','palette','face'];

function compile(file){
  const brief = read(file);
  const dataFile = path.resolve(path.dirname(file),brief.deck);
  const original = read(dataFile);
  assert.equal(original.delivery,'briefing','Use the 16:9 briefing entry');
  assert.ok(Array.isArray(brief.directions)&&brief.directions.length===2,'Give two distinct visual directions');
  const ids = brief.directions.map(d=>d.id);
  assert.ok(ids.every(id=>typeof id==='string'&&idPattern.test(id))&&new Set(ids).size===2,'Use two local filenames');
  const plans = brief.directions.map(direction=>{
    const plan = structuredClone(original);
    for (const key of directionStyle) {
      if(direction[key]!==undefined)plan[key]=direction[key];
    }
    plan.briefingRhythm = true;
    const edits = direction.pages??[];
    assert.ok(Array.isArray(edits)&&new Set(edits.map(item=>item.page)).size===edits.length,'Each page can be arranged once per direction');
    for(const edit of edits){
      const {page,...placement}=edit;
      assert.ok(Number.isInteger(page)&&page>=1&&page<=plan.slides.length,'Give an existing page number');
      assert.ok(Object.keys(edit).every(key=>allowed.has(key)),'Composition may adjust layout and position; evidence comes from the shared deck');
      const slide=plan.slides[page-1];
      if(placement.layout&&placement.layout!==(slide.layout??'feature')){
        delete slide.chartFirst;
        delete slide.leadPlacement;
        delete slide.briefingFrame;
        delete slide.figureComposition;
      }
      Object.assign(slide,placement);
    }
    return {id:direction.id,plan,signature:JSON.stringify(plan.slides.map(slide=>[
      slide.layout??'feature',Boolean(slide.chartFirst),slide.leadPlacement??'aside',slide.briefingFrame??'auto',
      slide.figureComposition??'equal',slide.figureRelation??'auto'
    ]))};
  });
  assert.notEqual(plans[0].signature,plans[1].signature,'Change the composition of at least one page');
  return {plans,sourceHash:hash(dataFile),review:brief.motionPages??[1]};
}

function inspect(){
  const scene=document.querySelector('.stage>.scene:not([hidden])');
  const header=scene.querySelector('.slide-head');
  const title=header.querySelector('h2');
  const fig=scene.querySelector('.slide-pictures');
  const figures=[...(fig?.children??[])].filter(node=>node.tagName==='FIGURE');
  const footer=scene.querySelector('.editorial-slide-footer');
  const read=header.querySelector('.emphasis,.primary-number-read')||
    scene.querySelector('.signature-result>strong,.primary-number-read,.opening-fact strong');
  const bounds=node=>{
    if(!node)return null;
    const {x,y,width,height,right,bottom}=node.getBoundingClientRect();
    return {x,y,width,height,right,bottom};
  };
  const foot=bounds(footer);
  const regions=[header,fig,...scene.querySelectorAll('.slide-spread > :is(.action-list,.briefing-table,.evidence-pair,.primary-number,.kpi-overview,.opening-facts)')].filter(Boolean);
  const outside=regions.map(bounds).some(box=>box.height>0&&(box.x<-.5||box.right>innerWidth+.5||box.bottom>foot.y+1));
  return {layout:scene.dataset.layout,title:title.innerText,heading:bounds(title),chart:bounds(fig),
    figures:figures.map(bounds),footer:foot,
    number:read?{text:read.innerText,size:parseFloat(getComputedStyle(read).fontSize),bounds:bounds(read)}:null,
    outside};
}

function renderReview(alternatives, changedPages) {
  const pages=alternatives[0].slides.map((slide,index)=>{
    const number=index+1;
    const images=alternatives.map(({id,slides})=>{
      const file=id+'/page-'+number+'.png';
      return '<figure><a href="'+id+'/deck.html#'+number+'"><img alt="'+h(slides[index].title)+
        '" src="'+file+'" width="1600" height="900" loading="lazy"></a>'+
        '<figcaption>'+h(id)+' · '+h(slides[index].title)+'</figcaption></figure>';
    }).join('');
    return '<section><h2>第 '+number+' 页</h2><div class="pair">'+images+'</div></section>';
  }).join('');
  const links=alternatives.map(({id})=>'<a href="'+id+'/deck.html">'+h(id)+' 完整放映</a>').join(' · ');
  return '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<title>16:9 演示构图对照</title><style>body{margin:0;background:#f2f1ec;color:#24231f;font:16px/1.55 system-ui,sans-serif}'+
    'main{max-width:1600px;margin:auto;padding:32px}h1{font-size:clamp(27px,5vw,60px);line-height:1.12}'+
    'h2{font-size:18px}a{color:#355950;text-underline-offset:.2em}section{border-top:1px solid #b7b9b0;margin-block:28px}'+
    '.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}figure{margin:0}'+
    'img{display:block;width:100%;height:auto}figcaption{margin-top:6px}</style><main>'+
    '<h1>两种构图，同一组证据</h1><p>'+links+'</p>'+
    '<p>画面有可测位置变化的页：'+h(changedPages.join('、')||'无')+'。点缩略图按原速打开。</p>'+pages+'</main></html>';
}

async function render(file,folder){
  const {plans,sourceHash,review}=compile(file);
  fs.mkdirSync(folder,{recursive:true});
  const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
  const options={headless:true};
  if(process.env.JEE_BROWSER_PATH)options.executablePath=process.env.JEE_BROWSER_PATH;
  else if(process.platform==='win32')options.channel='chrome';
  const browser=await chromium.launch(options);
  try{
    const reports=await Promise.all(plans.map(async candidate=>{
      const directory=path.join(folder,candidate.id);
      fs.mkdirSync(directory,{recursive:true});
      const output=path.join(directory,'deck.html');
      fs.writeFileSync(output,build(candidate.plan));
      const url=pathToFileURL(output).href;
      const page=await browser.newPage({viewport:{width:1600,height:900},offline:true,reducedMotion:'reduce'});
      const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      page.on('request',request=>{if(/^https?:/.test(request.url()))errors.push('Remote resource: '+request.url());});
      try{
        await page.goto(url);
        await page.evaluate(()=>document.fonts.ready);
        const count=await page.locator('.stage>.scene').count();
        const slides=[];
        for(let i=1;i<=count;i++){
          slides.push(await page.evaluate(inspect));
          await page.screenshot({path:path.join(directory,'page-'+i+'.png')});
          if(i<count)await page.keyboard.press('ArrowRight');
        }
        for(const i of review)if(Number.isInteger(i)&&i>=1&&i<=count){
          await page.goto(url+'#'+i);
          const gray=await page.addStyleTag({content:'.stage{filter:grayscale(1)}'});
          await page.screenshot({path:path.join(directory,'gray-'+i+'.png')});
          await gray.evaluate(element=>element.remove());
        }
        await page.emulateMedia({reducedMotion:'no-preference'});
        for(const i of review)if(Number.isInteger(i)&&i>=1&&i<=count){
          await page.goto(url+'?view=motion#'+i);
          await page.waitForTimeout(420);
          await page.screenshot({path:path.join(directory,'entry-'+i+'.png')});
          await page.waitForTimeout(1440);
          await page.screenshot({path:path.join(directory,'rest-'+i+'.png')});
        }
        return {id:candidate.id,hash:hash(output),slides,errors};
      }finally{await page.close();}
    }));
    const anchors=slide=>[slide.heading,slide.chart,...slide.figures,slide.number?.bounds].map(box=>
      (box?[box.x,box.y,box.width,box.height]:[]).map(value=>Math.round(value/16)));
    const changedPages=reports[0].slides.flatMap((slide,i)=>
      JSON.stringify(anchors(slide))===JSON.stringify(anchors(reports[1].slides[i]))?[]:[i+1]);
    const report={sourceHash,review,changedPages,alternatives:reports};
    write(path.join(folder,'comparison.json'),report);
    fs.writeFileSync(path.join(folder,'review.html'),renderReview(reports,changedPages));
    return report;
  }finally{await browser.close();}
}

function select(folder,decisionFile,output){
  const decision=read(decisionFile);
  const report=read(path.join(folder,'comparison.json'));
  const chosen=report.alternatives.find(item=>item.id===decision.selected);
  assert.ok(chosen&&typeof decision.reason==='string'&&decision.reason.trim(),'Name the reviewed candidate and give the visual reason');
  assert.ok(report.changedPages.length,'The rendered candidates use the same composition');
  assert.ok(!chosen.errors.length&&!chosen.slides.some(p=>p.outside),'Resolve errors and clipping before signing the selected deck');
  const file=path.join(folder,chosen.id,'deck.html');
  assert.equal(hash(file),chosen.hash,'Selected deck changed after rendering');
  fs.copyFileSync(file,output);
  write(output+'.selection.json',{...decision,sourceHash:report.sourceHash,hash:chosen.hash});
}

if(require.main===module){
  const [mode,...args]=process.argv.slice(2);
  if(mode==='render'&&args.length===2)render(...args).then(report=>console.log(JSON.stringify(
    report.alternatives.map(({id,slides,errors})=>({id,pages:slides.length,outside:slides.map((p,i)=>p.outside?i+1:null).filter(Boolean),errors}))
  ))).catch(error=>{console.error(error);process.exitCode=1;});
  else if(mode==='select'&&args.length===3)select(...args);
  else {console.error('render <brief.json> <folder> | select <folder> <decision.json> <deck.html>');process.exitCode=1;}
}

module.exports={compile,render,select};

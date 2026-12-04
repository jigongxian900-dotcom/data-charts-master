'use strict';

const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {build} = require('./build_editorial_deck.cjs');
const {h} = require('./editorial-charts.cjs');
const {encode} = require('./briefing-encodings.cjs');
const {chartOnlyStyle,readVisualRows}=require('./visual-row-proof.cjs');
const read = file => JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
const write = (file,data) => fs.writeFileSync(file,JSON.stringify(data,null,2)+'\n');
const hash = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const idPattern = /^[a-z0-9][a-z0-9-]*$/;
const allowed = new Set(['page','title','lead','eyebrow','layout','chartFirst','leadPlacement','briefingFrame','figureComposition','figureRelation','coverComposition','encoding']);
const directionStyle = ['styleProfile','palette','face'];

function compile(file){
  const brief = read(file);
  const dataFile = path.resolve(path.dirname(file),brief.deck);
  const original = read(dataFile);
  assert.equal(original.delivery,'briefing','Use the 16:9 briefing entry');
  const figureEvidence=brief.figureEvidence??[];
  assert.ok(Array.isArray(figureEvidence)&&figureEvidence.every(item=>
    Number.isInteger(item?.page)&&typeof item.figure==='string'&&
    (original.slides[item.page-1]?.figures??[]).filter(figure=>figure.id===item.figure).length===1&&
    Array.isArray(item.rows)&&item.rows.length>0&&item.rows.every(row=>
      typeof row?.id==='string'&&row.id.trim()&&typeof row.row==='string'&&row.row.trim()&&
      Array.isArray(row.tokens)&&row.tokens.length>0&&row.tokens.every(value=>typeof value==='string'&&value.trim()))),
    'Give an existing source slide and figure for each visible row check');
  assert.ok(Array.isArray(brief.directions)&&brief.directions.length===2,'Give two distinct visual directions');
  const ids = brief.directions.map(d=>d.id);
  assert.ok(ids.every(id=>typeof id==='string'&&idPattern.test(id))&&new Set(ids).size===2,'Use two local filenames');
  const plans = brief.directions.map(direction=>{
    const plan = structuredClone(original);
    const encodings=[];
    for (const key of directionStyle) {
      if(direction[key]!==undefined)plan[key]=direction[key];
    }
    plan.briefingRhythm = true;
    const edits = direction.pages??[];
    assert.ok(Array.isArray(edits)&&new Set(edits.map(item=>item.page)).size===edits.length,'Each page can be arranged once per direction');
    for(const edit of edits){
      const {page,encoding,...placement}=edit;
      assert.ok(Number.isInteger(page)&&page>=1&&page<=plan.slides.length,'Give an existing page number');
      assert.ok(Object.keys(edit).every(key=>allowed.has(key)),'Adjust copy or layout while keeping the shared figures and source values');
      const slide=plan.slides[page-1];
      for(const key of ['title','lead','eyebrow'])if(Object.hasOwn(placement,key)){
        assert.ok(typeof placement[key]==='string'&&(key!=='title'||placement[key].trim()),'Give the edited '+key+' as text');
      }
      if(encoding!==undefined)encodings.push({page,...encode(slide,encoding,original)});
      if(placement.layout&&placement.layout!==(slide.layout??'feature')){
        delete slide.chartFirst;
        delete slide.leadPlacement;
        delete slide.briefingFrame;
        delete slide.figureComposition;
        delete slide.coverComposition;
      }
      Object.assign(slide,placement);
    }
    encodings.sort((a,b)=>a.page-b.page);
    const order=direction.order??plan.slides.map((_,index)=>index+1);
    assert.ok(Array.isArray(order)&&order.length===plan.slides.length&&new Set(order).size===order.length&&
      order.every(page=>Number.isInteger(page)&&page>=1&&page<=plan.slides.length),
    'List every source page exactly once in order');
    if(direction.order){
      const positions=new Map(order.map((source,i)=>[source,i+1]));
      plan.slides=order.map(source=>plan.slides[source-1]);
      for(const slide of plan.slides)if(slide.links){
        slide.links=slide.links.map(([label,source])=>{
          assert.ok(positions.has(source),'A reordered slide link must target a source page');
          return [label,positions.get(source)];
        });
      }
    }
    return {id:direction.id,plan,encodings,order,signature:JSON.stringify(plan.slides.map((slide,index)=>[
      order[index],
      slide.layout??'feature',Boolean(slide.chartFirst),slide.leadPlacement??'aside',slide.briefingFrame??'auto',
      slide.figureComposition??'equal',slide.figureRelation??'auto',slide.coverComposition??'split'
    ]))};
  });
  const [a,b]=plans.map(plan=>plan.encodings);
  assert.deepEqual(a.map(item=>[item.page,item.figure,item.evidenceHash]),b.map(item=>[item.page,item.figure,item.evidenceHash]),
    'Compare the same figure on the same source page in both directions');
  for(const [i,first] of a.entries())assert.notEqual(first.kind,b[i].kind,'Choose different encodings; color and layout alone do not change a mark');
  if(!a.length)assert.notEqual(plans[0].signature,plans[1].signature,'Change the composition of at least one page');
  return {plans,sourceHash:hash(dataFile),review:brief.motionPages??[1],figureEvidence};
}

function inspect({encodings,order}){
  const scene=document.querySelector('.stage>.scene:not([hidden])');
  const scenes=[...document.querySelectorAll('.stage>.scene')];
  // A staged contribution chart occupies two scenes but only one source slide.
  const sourceIndex=scenes.slice(0,scenes.indexOf(scene)+1).filter(item=>item.dataset.chainStep!=='1').length-1;
  const sourcePage=order[sourceIndex];
  const header=scene.querySelector('.slide-head');
  const title=header.querySelector('h2');
  const fig=scene.querySelector('.slide-pictures');
  const figures=[...(fig?.children??[])].filter(node=>node.tagName==='FIGURE');
  const choice=encodings.find(item=>item.page===sourcePage);
  const target=choice?figures[choice.index]:null;
  const geometry=choice?{
    ...choice,renderedKind:target?.dataset.geometry??null,markCount:target?.querySelectorAll(choice.marks).length??0
  }:null;
  const footer=scene.querySelector('.editorial-slide-footer');
  const read=header.querySelector('.emphasis,.primary-number-read')||
    scene.querySelector('.signature-result>strong,.primary-number-read,.opening-fact strong,.indexed-read');
  const bounds=node=>{
    if(!node)return null;
    const {x,y,width,height,right,bottom}=node.getBoundingClientRect();
    return {x,y,width,height,right,bottom};
  };
  const foot=bounds(footer);
  const regions=[header,fig,...scene.querySelectorAll('.slide-spread > :is(.action-list,.briefing-table,.evidence-pair,.primary-number,.kpi-overview,.opening-facts)')].filter(Boolean);
  const outside=regions.map(bounds).some(box=>box.height>0&&(box.x<-.5||box.right>innerWidth+.5||box.bottom>foot.y+1));
  const measured=regions.flatMap(region=>[...region.querySelectorAll('h2,h3,p,b,strong,th,td,svg text,svg rect,svg circle,svg path')])
    .filter(node=>node.getClientRects().length).map(bounds).filter(box=>box.height>0);
  const gap=measured.length?Math.round(foot.y-measured.reduce((y,box)=>Math.max(y,box.bottom),0)):null;
  return {sourcePage,geometry,layout:scene.dataset.layout,title:title.innerText,heading:bounds(title),chart:bounds(fig),
    figures:figures.map(bounds),footer:foot,bottomWhitespace:gap,
    number:read?{text:read.innerText,size:parseFloat(getComputedStyle(read).fontSize),bounds:bounds(read)}:null,
    outside};
}

function markState(choice){
  const scene=document.querySelector('.stage>.scene:not([hidden])');
  const target=scene.querySelectorAll('.slide-pictures > figure')[choice.index];
  const marks=[...target.querySelectorAll(choice.marks)].map(node=>{
    const r=node.getBoundingClientRect();
    let opacity=1;
    for(let el=node;el&&el!==scene;el=el.parentElement)opacity*=Number(getComputedStyle(el).opacity);
    return [r.x,r.y,r.width,r.height,opacity];
  });
  return {reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,marks,
    active:target.getAnimations({subtree:true}).filter(a=>a.playState==='running'&&Number.isFinite(a.effect.getComputedTiming().endTime)).length};
}

function renderReview(alternatives, changedPages, encodingPages) {
  const pages=alternatives[0].slides.map((slide,index)=>{
    const number=index+1;
    const images=alternatives.map(({id,slides})=>{
      const file=id+'/page-'+number+'.png';
      const geometry=slides[index].geometry;
      const blind=slides[index].evidenceOnly?'<a href="'+id+'/blind-'+number+'.png"><img alt="遮题实图" src="'+id+'/blind-'+number+'.png" width="1600" height="900"></a>'+
        (geometry?'<figcaption>'+h(id)+' · '+h(geometry.reading)+'</figcaption>':''):'';
      return '<figure>'+blind+'<a href="'+id+'/deck.html#'+number+'"><img alt="'+h(slides[index].title)+
        '" src="'+file+'" width="1600" height="900" loading="lazy"></a>'+
        '<figcaption>'+h(id)+' · '+h(slides[index].title)+'　证据页 '+slides[index].sourcePage+
        (slides[index].bottomWhitespace===null?'':'　内容下缘至页脚 '+slides[index].bottomWhitespace+' px')+'</figcaption></figure>';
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
    '<h1>同一组证据的两份实稿</h1><p>'+links+'</p>'+
    (encodingPages.length?'<p>图形编码改变的页：'+h(encodingPages.join('、'))+'。先看遮题实图，指出对象、关系和关键读数，再看完整页。</p>':'')+
    '<p>画面有可测位置变化的页：'+h(changedPages.join('、')||'无')+'。点缩略图按原速打开。</p>'+pages+'</main></html>';
}

async function render(file,folder){
  const {plans,sourceHash,review,figureEvidence}=compile(file);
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
          const slide=await page.evaluate(inspect,{encodings:candidate.encodings,order:candidate.order});
          slides.push(slide);
          await page.screenshot({path:path.join(directory,'page-'+i+'.png')});
          if(slide.geometry){
            assert.ok(slide.geometry.kind===slide.geometry.renderedKind&&slide.geometry.markCount>0,
              'Expected chart marks are missing on rendered page '+i);
            slide.geometry.reduced=await page.evaluate(markState,slide.geometry);
          }
          const checks=figureEvidence.filter(item=>item.page===slide.sourcePage);
          if(checks.length||slide.geometry||(review.includes(i)&&slide.figures.length)){
            const mask=await page.addStyleTag({content:chartOnlyStyle});
            const blindFile=path.join(directory,'blind-'+i+'.png');
            await page.screenshot({path:blindFile});
            slide.evidenceOnly=true;
            if(slide.geometry)slide.geometry.blindHash=hash(blindFile);
            if(checks.length){
              slide.visualRows=(await Promise.all(checks.map(item=>page.evaluate(readVisualRows,{
                scope:'.stage>.scene:not([hidden])',figure:item.figure,items:item.rows,
              })))).flat();
              slide.proofHash=hash(blindFile);
            }
            await mask.evaluate(node=>node.remove());
          }
          if(i<count)await page.keyboard.press('ArrowRight');
        }
        const reviewedPages=[...new Set([...review,...slides.flatMap((slide,i)=>slide.geometry?[i+1]:[])])];
        for(const i of reviewedPages)if(Number.isInteger(i)&&i>=1&&i<=count){
          await page.goto(url+'?review=gray-'+i+'#'+i);
          const gray=await page.addStyleTag({content:'.stage{filter:grayscale(1)}'});
          await page.screenshot({path:path.join(directory,'gray-'+i+'.png')});
          await gray.evaluate(element=>element.remove());
        }
        await page.emulateMedia({reducedMotion:'no-preference'});
        for(const i of reviewedPages)if(Number.isInteger(i)&&i>=1&&i<=count){
          await page.goto(url+'?review=motion-'+i+'#'+i);
          await page.evaluate(()=>document.fonts.ready);
          const geometry=slides[i-1].geometry;
          if(geometry)geometry.normalEntry=await page.evaluate(markState,geometry);
          await page.waitForTimeout(420);
          await page.screenshot({path:path.join(directory,'entry-'+i+'.png')});
          if(geometry){
            await page.waitForFunction(()=>document.querySelector('.stage>.scene:not([hidden])')
              .getAnimations({subtree:true}).every(a=>a.playState!=='running'||!Number.isFinite(a.effect.getComputedTiming().endTime)));
            const rest=await page.evaluate(markState,geometry);
            geometry.normalRest=rest;
            assert.ok(geometry.reduced.reduced&&!rest.reduced&&geometry.reduced.active===0&&rest.active===0&&
              rest.marks.length===geometry.reduced.marks.length&&rest.marks.every((mark,k)=>mark.every((value,j)=>
                Math.abs(value-geometry.reduced.marks[k][j])<=(j===4?.015:1))),
              'Normal-motion marks must settle on the reduced-motion evidence: '+candidate.id+' page '+i);
          }else await page.waitForTimeout(1440);
          await page.screenshot({path:path.join(directory,'rest-'+i+'.png')});
        }
        assert.equal(slides.filter(s=>s.geometry).length,candidate.encodings.length,'Each encoding must appear on one rendered scene');
        return {id:candidate.id,hash:hash(output),reviewedPages,order:candidate.order,slides,errors};
      }finally{await page.close();}
    }));
    const anchors=slide=>[slide.heading,slide.chart,...slide.figures,slide.number?.bounds].map(box=>
      (box?[box.x,box.y,box.width,box.height]:[]).map(value=>Math.round(value/16)));
    const changedPages=reports[0].slides.flatMap((slide,i)=>
      JSON.stringify(anchors(slide))===JSON.stringify(anchors(reports[1].slides[i]))?[]:[i+1]);
    const encodingPages=reports[0].slides.flatMap((slide,i)=>slide.geometry?[i+1]:[]);
    const encodingPairs=encodingPages.map(n=>{
      const left=reports[0].slides[n-1];
      const opposite=reports[1].slides.findIndex(page=>page.sourcePage===left.sourcePage&&page.geometry);
      const a=left.geometry,b=reports[1].slides[opposite]?.geometry;
      assert.ok(b&&a.evidenceHash===b.evidenceHash&&a.renderedKind!==b.renderedKind&&a.blindHash!==b.blindHash,
        'Compare visibly different rendered marks for the same evidence');
      return {sourcePage:left.sourcePage,pages:[n,opposite+1]};
    });
    const reordered=reports[0].order.some((page,i)=>page!==reports[1].order[i]);
    const report={sourceHash,review,changedPages,encodingPages,encodingPairs,reordered,figureEvidence,alternatives:reports};
    write(path.join(folder,'comparison.json'),report);
    fs.writeFileSync(path.join(folder,'review.html'),renderReview(reports,changedPages,encodingPages));
    return report;
  }finally{await browser.close();}
}

function select(folder,decisionFile,output){
  const decision=read(decisionFile);
  const report=read(path.join(folder,'comparison.json'));
  const chosen=report.alternatives.find(item=>item.id===decision.selected);
  assert.ok(chosen&&typeof decision.reason==='string'&&decision.reason.trim(),'Name the reviewed candidate and give the visual reason');
  assert.ok(report.reordered||report.changedPages.length||report.encodingPages?.length,'The rendered candidates use the same composition and encoding');
  const pairs=report.encodingPairs??(report.encodingPages??[]).map(page=>({pages:[page,page]}));
  for(const pair of pairs)for(const [i,item] of report.alternatives.entries()){
    const page=pair.pages[i],sample=item.slides[page-1];
    assert.ok(!sample.outside&&!item.errors.length,'Resolve the affected comparison page before selecting');
    assert.equal(hash(path.join(folder,item.id,'blind-'+page+'.png')),sample.geometry.blindHash,'Masked image changed after rendering');
  }
  assert.ok(!chosen.errors.length&&!chosen.slides.some(p=>p.outside),'Resolve errors and clipping before signing the selected deck');
  for(const check of report.figureEvidence??[]){
    assert.ok(check.rows.every(row=>chosen.slides.some(slide=>slide.sourcePage===check.page&&
      slide.visualRows?.some(result=>result.id===row.id&&result.row===row.row))),
      'Render all declared chart rows on source page '+check.page);
  }
  for(const [i,slide] of chosen.slides.entries()){
    if(!slide.visualRows)continue;
    assert.equal(hash(path.join(folder,chosen.id,'blind-'+(i+1)+'.png')),slide.proofHash,
      'Chart evidence image changed after rendering');
    const failed=slide.visualRows.find(item=>!item.visible);
    assert.ok(!failed,'Page '+(i+1)+': chart row '+(failed?.row??'')+' '+(failed?.reason??failed?.missing.join(', ')??''));
  }
  const file=path.join(folder,chosen.id,'deck.html');
  assert.equal(hash(file),chosen.hash,'Selected deck changed after rendering');
  fs.copyFileSync(file,output);
  const chosenIndex=report.alternatives.indexOf(chosen);
  write(output+'.selection.json',{...decision,sourceHash:report.sourceHash,hash:chosen.hash,order:chosen.order,
    encodings:pairs.map(pair=>{
      const page=pair.pages[chosenIndex];
      return {...chosen.slides[page-1].geometry,sourcePage:chosen.slides[page-1].sourcePage,page};
    })});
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

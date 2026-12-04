'use strict';

const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const [folder,...editions]=process.argv.slice(2);
assert.ok(folder&&[0,3].includes(editions.length),'test_comparison_editions_motion.cjs <proof-folder> [sheet.html article.html deck.html]');
fs.mkdirSync(folder,{recursive:true});
const output=name=>path.join(folder,name);
const media=fs.readFileSync(path.join(__dirname,'../assets/comparison-editions-motion.js'),'utf8');
const url=file=>pathToFileURL(path.resolve(file)).href;
const options={headless:true};
if(process.env.JEE_BROWSER_PATH)options.executablePath=process.env.JEE_BROWSER_PATH;
else if(process.platform==='win32')options.channel='chrome';
const row=(name,i)=>'<div class="row" data-ev-group="'+i+'"><span data-ev-step="reference">'+name+'</span>'+
  '<i data-ev-step="mark" data-ev-origin="'+(i?'right':'left')+'"></i><b data-ev-step="readout">'+(i?'−12':'+7')+'</b></div>';
const figure=(id,sequence=false)=>'<section id="'+id+'" data-edition-beat'+(sequence?' data-ev-order="sequence"':'')+'>'+row('甲线',0)+row('乙线',1)+'</section>';
const fixture='<!doctype html><html lang="zh"><meta charset="utf-8"><title>入场时序测试</title><style>'+
  'body{font:24px system-ui;margin:28px;background:white;color:#223}article{min-height:100vh}section{padding:14px}.row{display:flex;align-items:center;gap:18px;height:58px}'+
  '.row i{width:180px;height:20px;background:#28605a}.row:nth-child(2) i{width:235px;background:#905632}.row b{font-variant-numeric:tabular-nums}'+
  '[data-ev-sync]{display:flex;gap:16px}</style><article><h1>两组读数按同一基准比较</h1><div data-ev-sync>'+
  figure('left')+figure('right')+'</div>'+figure('sequence',true)+'</article><article>'+figure('far')+'</article><article>'+figure('last')+
  '</article><script>'+media+'</script></html>';
const fixtureFile=output('motion-fixture.html');
fs.writeFileSync(fixtureFile,fixture);

function trace(selector){
  window.__editionFrames=[];
  let first=null;
  function record(t){
    const node=document.querySelector(selector);
    if(node&&node.dataset.evState==='playing'&&first===null)first=t;
    if(node&&first!==null){
      const variants=kind=>[...node.querySelectorAll('[data-ev-step="'+kind+'"]')].slice(0,4).map(n=>({
        opacity:Number(getComputedStyle(n).opacity),clip:getComputedStyle(n).clipPath
      }));
      window.__editionFrames.push({ms:Math.round(t-first),state:node.dataset.evState,marks:variants('mark'),reads:variants('readout'),
        reference:variants('reference'),scrollY});
      if(node.dataset.evState==='done'||t-first>6000)return;
    }
    requestAnimationFrame(record);
  }
  requestAnimationFrame(record);
}
async function capture(page,selector,prefix,markForRead=0){
  const images=[];
  for(const [label,ms] of [['entry',0],['middle',420],['rest',null]]){
    if(ms===null)await page.waitForFunction(sel=>document.querySelector(sel)?.dataset.evState==='done',selector);
    else await page.waitForFunction(time=>window.__editionFrames?.at(-1)?.ms>=time,ms);
    const state=await page.evaluate(()=>window.__editionFrames.at(-1));
    await page.screenshot({path:output(prefix+'-'+label+'.png')});
    images.push({label,...state});
  }
  const frames=await page.evaluate(()=>window.__editionFrames);
  assert.ok(frames.some(s=>s.marks[0]?.opacity>0&&s.marks[0].opacity<1),'Observe a real intermediate mark');
  assert.ok(frames[0].reference[0].opacity>0,'Reference must be readable on the first frame');
  assert.ok(frames.every(f=>Math.abs(f.marks[markForRead].opacity-f.reads[0].opacity)<.011),'Mark and its direct readout must enter together');
  assert.equal(frames.at(-1).state,'done');
  assert.equal(frames.at(-1).marks[0].opacity,1);
  assert.ok(frames.every(f=>f.scrollY===frames[0].scrollY),'Motion must not scroll the page');
  return {images,frames};
}
async function main(){
  const browser=await chromium.launch(options);
  const faults=[];
  const open=async(viewport={width:1120,height:820},config={})=>{
    const p=await browser.newPage({viewport,offline:true,...config});
    p.on('pageerror',e=>faults.push(e.message));
    p.on('request',r=>{if(/^https?:/.test(r.url()))faults.push('Remote '+r.url());});
    return p;
  };
  const results={};
  try{
    const p=await open();
    await p.addInitScript(trace,'#sequence');
    await p.goto(url(fixtureFile));
    const sync=await p.evaluate(()=>['left','right'].map(id=>document.querySelector('#'+id+' [data-ev-step="mark"]').getAnimations()[0].startTime));
    assert.ok(sync[0]!==null&&sync[0]===sync[1]);
    results.fixture=await capture(p,'#sequence','fixture');
    const frames=results.fixture.frames;
    assert.ok(frames.some(f=>f.marks[0].opacity===1&&f.marks[1].opacity===0),'Keep a reading hold between explanatory groups');
    assert.ok(frames.some(f=>f.marks[0].clip!=='none'&&f.marks[0].opacity>.1&&f.marks[0].opacity<.9),'Observe a directional reveal');
    assert.equal(await p.locator('#far').getAttribute('data-ev-state'),'pending');
    await p.locator('#far').scrollIntoViewIfNeeded();
    await p.waitForFunction(()=>document.querySelector('#far').dataset.evState==='playing');
    await p.evaluate(()=>scrollTo(0,0));
    await p.waitForFunction(()=>document.querySelector('#far').dataset.evState==='done');
    await p.locator('#far').scrollIntoViewIfNeeded();
    assert.equal(await p.locator('#far [data-ev-step="mark"]').first().evaluate(n=>getComputedStyle(n).opacity),'1');
    await p.emulateMedia({media:'print'});
    await p.waitForFunction(()=>document.querySelectorAll('[data-ev-waiting]').length===0);
    assert.equal(await p.locator('#last [data-ev-step="mark"]').first().evaluate(n=>getComputedStyle(n).opacity),'1');
    results.fixture.synchronizedStart=sync;
    await p.close();
    for(const opts of [{reducedMotion:'reduce'},{javaScriptEnabled:false}]){
      const fallback=await open(undefined,opts);
      await fallback.goto(url(fixtureFile));
      assert.ok(await fallback.locator('[data-ev-step]').evaluateAll(nodes=>nodes.every(n=>Number(getComputedStyle(n).opacity)===1)));
      await fallback.close();
    }
    for(const [i,file] of editions.entries()){
      const name=['sheet','article','deck'][i],selector=i===2?'.stage>.scene:first-child [data-edition-beat]':'.comparison-answer[data-edition-beat]';
      const live=await open(i===2?{width:1600,height:900}:undefined);
      await live.addInitScript(trace,selector);
      await live.goto(url(file));
      const isProfile=await live.locator(selector).first().getAttribute('data-chart')==='profiles';
      results[name]=await capture(live,selector,name,isProfile?1:0);
      if(isProfile)assert.ok(results[name].frames.some(f=>f.marks[0].opacity===1&&f.marks[1].opacity===0&&f.reads[0].opacity===0),
        'Budget a reading pause for the prior-to-current connection before showing the new total');
      if(name==='article'){
        const proof='#proof-1 [data-edition-beat]';
        assert.equal(await live.locator(proof).first().getAttribute('data-ev-state'),'pending','An unvisited proof must not play');
        await live.evaluate(trace,proof);
        await live.locator(proof).first().scrollIntoViewIfNeeded();
        results.nativeProof=await capture(live,proof,'article-proof');
        const doubled=live.locator('#proof-1 [data-play-figure].playing,#proof-1 .awaiting-entry');
        assert.equal(await doubled.count(),0,'One animation owner per native chart');
      }
      if(name==='deck'){
        const carry = '[data-carry-key]';
        const currentScene = '.stage>.scene:not([hidden])';
        const keys = nodes => nodes.map(node => node.dataset.carryKey);
        const from = await live.locator(currentScene+' '+carry).evaluateAll(keys);
        await live.keyboard.press('ArrowRight');
        await live.waitForFunction(()=>document.querySelector('.stage>.scene:not([hidden]) [data-edition-beat]').dataset.evState==='playing');
        const into = await live.locator(currentScene+' '+carry).evaluateAll(keys);
        const shared = from.filter(key => into.includes(key)).sort();
        const carried = await live.locator('.ce-carry-plane '+carry).evaluateAll(keys);
        assert.deepEqual(carried.sort(),shared,'Carry only records that match across the two pages');
        await live.keyboard.press('ArrowRight');await live.keyboard.press('ArrowLeft');
        await live.waitForFunction(()=>!document.querySelector('.ce-carry-plane')&&
          document.querySelector('.stage>.scene:not([hidden]) [data-edition-beat]').dataset.evState==='done');
        const reentered=live.locator('.stage>.scene:not([hidden]) [data-ev-step="mark"]').first();
        assert.equal(await reentered.evaluate(n=>getComputedStyle(n).opacity),'1');
        assert.equal(await live.locator('.ce-carry-plane,[data-carry-incoming]').count(),0);
        await live.keyboard.press('ArrowLeft');
        assert.equal(await live.locator(selector).first().getAttribute('data-ev-state'),'done');
      }
      const reducedPage=await open(i===2?{width:1600,height:900}:undefined,{reducedMotion:'reduce'});
      await reducedPage.goto(url(file));
      assert.ok(await reducedPage.locator('[data-ev-step="mark"],[data-ev-step="readout"]').evaluateAll(nodes=>
        nodes.length>0&&nodes.every(n=>Number(getComputedStyle(n).opacity)===1)));
      await reducedPage.screenshot({path:output(name+'-reduced.png')});
      await reducedPage.close();
      await live.close();
    }
    assert.deepEqual(faults,[]);
    results.faults=faults;
    fs.writeFileSync(output('motion-validation.json'),JSON.stringify(results,null,2));
    console.log('Passed reference timing, same-frame values, left/right reveals, reading hold, lazy scroll, replay guards, print, reduced motion, no-script and '+editions.length+' real editions');
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});

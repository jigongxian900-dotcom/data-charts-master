'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {build} = require('./build_editorial_report.cjs');

const html = build({
  title:'两类订单的降幅', format:'report', layout:'brief', edition:'auto', heroChart:'changes',
  figures:[{id:'changes', kind:'growthCompare', title:'两类订单同比', measure:'relative', unit:'笔',
    periods:['上期','本期'], data:[['直销','笔',100,70],['分销','笔',100,80]]}]
});

function measure(){
  const chart=document.querySelector('#changes');
  const bars=Array.from(chart.querySelectorAll('.bar'));
  const scale=bar=>{const transform=getComputedStyle(bar).transform;return transform==='none'?1:new DOMMatrix(transform).a};
  return {
    state:chart.dataset.rateSequence, scales:bars.map(scale),
    original:Number(getComputedStyle(chart.querySelector('.ed-bar')).opacity),
    baseline:Number(getComputedStyle(chart.querySelector('.track'),'::before').opacity),
    endpoint:Number(getComputedStyle(chart.querySelector('.ed-bar b')).opacity),
    gap:Number(getComputedStyle(chart.querySelector('.rate-gap')).opacity)
  };
}

async function main(){
  const browser=await chromium.launch({headless:true,executablePath:process.env.JEE_BROWSER_PATH});
  try {
    const page=await browser.newPage({offline:true,viewport:{width:1440,height:900}});
    const observe='<script>window.framesRead=[];const measure='+measure.toString()+
      ';function sample(t){if(document.querySelector("#changes .rate-gap"))window.framesRead.push({t,...measure()});'+
      'if(!window.framesRead.some(f=>f.state==="complete"))requestAnimationFrame(sample)}requestAnimationFrame(sample);</script>';
    await page.setContent(html.replace('</head>',observe+'</head>'));
    assert.equal(await page.locator('#changes > .figure-unit').count(),0,'Raw order units belong beside inputs, not above the growth axis');
    assert.ok((await page.locator('#changes').innerText()).includes('相对基期变化 · %'));
    await page.waitForFunction(()=>window.framesRead?.some(f=>f.state==='complete'));
    const frames=await page.evaluate(()=>framesRead);
    assert.equal(frames[0].gap,0,'Gap should not flash before the evidence');
    assert.ok(frames.some(f=>f.original===1 && f.baseline<1 && f.scales[0]===0),'Read originals before marks');
    const middle=frames.find(f=>f.scales[0]>.2 && f.scales[0]<.9);
    assert.ok(middle && middle.baseline===1 && middle.gap===0,'Baseline precedes simultaneous movement');
    assert.ok(frames.every(f=>Math.abs(f.scales[0]-f.scales[1])<.01),'Both bars use the same clock');
    const arrived=frames.find(f=>f.scales[0]===1 && f.endpoint===1);
    const difference=frames.find(f=>f.gap>0);
    assert.ok(difference.t-arrived.t>=110,'Hold both rates before revealing the difference');
    const end=frames.at(-1);
    assert.ok(end.gap===1 && end.endpoint===1 && end.scales.every(x=>x===1));
    await page.evaluate(()=>{document.body.style.paddingBottom='150vh';window.scrollTo({top:2000,behavior:'instant'})});
    await page.waitForTimeout(100);
    await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
    assert.equal((await page.evaluate(measure)).state,'complete');

    // An unseen figure remains fully readable when printed or when motion is reduced.
    await page.setContent(html.replace('<main ','<div style="height:150vh"></div><main '));
    await page.waitForFunction(()=>document.querySelector('#changes').dataset.rateSequence==='pending');
    for(const mode of [{media:'print'},{media:'screen',reducedMotion:'reduce'}]){
      await page.emulateMedia(mode);
      const still=await page.evaluate(measure);
      assert.ok(still.gap===1 && still.endpoint===1 && still.scales.every(x=>x===1),JSON.stringify(mode));
    }
    console.log(JSON.stringify({first:frames[0],middle,arrived,difference,end,holdMs:Math.round(difference.t-arrived.t)},null,2));
  } finally {await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1});

'use strict';

const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {chartOnlyStyle,readVisualRows}=require('./visual-row-proof.cjs');

async function run(){
  const options={headless:true};
  if(process.env.JEE_BROWSER_PATH)options.executablePath=process.env.JEE_BROWSER_PATH;
  else if(process.platform==='win32')options.channel='chrome';
  const browser=await chromium.launch(options);
  try{
    const page=await browser.newPage({viewport:{width:800,height:480},offline:true});
    await page.setContent('<main id="scene"><figure id="drawn-net" data-evidence-figure="net" data-geometry="deltaBars">'+
      '<figcaption><h2>北区净增 +19.00，南区缺报</h2></figcaption>'+
      '<div data-evidence-row="北区"><b>北区</b><span>11.00</span> → <span>14.00</span><b>+3.00</b>'+
      '<span class="figure-analysis">+19.00</span><span style="position:absolute;left:820px">+7.00</span></div>'+
      '<div data-evidence-row="东区"><b>东区</b><span>21.00</span> → <span>40.00</span><b>+19.00</b></div>'+
      '<div data-evidence-row="南区"><b>南区</b><span>缺报</span><span>5.00</span><span>差额 —</span></div>'+
      '<svg viewBox="0 0 300 90" width="300" height="90"><g data-pair-row="西区"><title>+100.00</title>'+
      '<text x="10" y="24">西区</text><text x="95" y="24">−2.00</text><text x="303" y="40">−9.00</text></g></svg>'+
      '</figure><figure id="other" data-geometry="bar"><div data-evidence-row="北区">北区 +51.00</div></figure></main>');
    await page.addStyleTag({content:chartOnlyStyle});
    const items=[
      {id:'exact',row:'北区',tokens:['11.00','14.00','+3.00']},
      {id:'wrong',row:'北区',tokens:['+19.00']},
      {id:'offscreen',row:'北区',tokens:['+7.00']},
      {id:'unknown',row:'南区',tokens:['缺报','5.00','—']},
      {id:'other-figure',row:'北区',tokens:['+51.00']},
      {id:'sign',row:'西区',tokens:['−2.00']},
      {id:'svg-clip',row:'西区',tokens:['−9.00']},
      {id:'unsighted',row:'西区',tokens:['+100.00']},
    ];
    const proof=await page.evaluate(readVisualRows,{scope:'#scene',figure:'net',items});
    assert.deepEqual(proof.map(item=>item.visible),[true,false,false,true,false,true,false,false]);
    assert.equal(proof[1].missing[0],'+19.00');
    console.log('Chart-only row proof verifies attribution, sign and missing values; rejects copy, other charts and clipping.');
  }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});

'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const {draw} = require('./editorial-charts.cjs');
const asset = name => fs.readFileSync(path.join(__dirname,'../assets',name),'utf8');
const chart = data => draw({kind:'bar',title:'收入变化',unit:'万元',data,ordered:true,
  signed:true,scaleMin:-50,scaleMax:50});

async function check() {
  const browser=await chromium.launch({headless:true,executablePath:process.env.JEE_BROWSER_PATH});
  try {
    const page=await browser.newPage({viewport:{width:1000,height:640},offline:true});
    const start=chart([['直营',30],['批发',-40]]);
    const next=chart([['直营',15],['批发',5]]);
    await page.setContent('<style>'+asset('editorial-canvas.css')+asset('dashboard-evidence.css')+'</style><div id="chart">'+start+'</div>'+
      '<table data-evidence-table><thead><tr><th>类别</th><th>渠道</th><th data-number>收入</th></tr></thead>'+
      '<tbody><tr><th>甲</th><td>直营</td><td data-number>1,200</td></tr></tbody>'+
      '<tfoot><tr><th colspan="2">合计</th><td data-number>1,200</td></tr></tfoot></table>');
    await page.addScriptTag({content:asset('dashboard-evidence.js')});
    const frames=await page.evaluate(markup=>{
      const root=document.getElementById('chart');
      window.JeeDashboardEvidence.update(root,()=>{root.innerHTML=markup;},true);
      return [...root.querySelectorAll('.bar')].map(bar=>bar.getAnimations()[0].effect.getKeyframes().map(k=>[parseFloat(k.left),parseFloat(k.width)]));
    },next);
    const near=(a,b)=>Math.abs(a-b)<.1;
    assert.ok(near(frames[0][0][1],30)&&near(frames[0][1][1],15),'A comparable positive bar carries its old extent to its new value');
    assert.ok(near(frames[1][0][0],50)&&near(frames[1][0][1],0),'A change of sign starts from the shared zero');
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.waitForFunction(()=>!document.querySelector('#chart').getAnimations({subtree:true}).length);
    const aligned=await page.evaluate(markup=>{
      const root=document.getElementById('chart');
      window.JeeDashboardEvidence.update(root,()=>{root.innerHTML=markup;},false);
      return {motions:root.getAnimations({subtree:true}).length,
        values:[...root.querySelectorAll('.ed-bar b')].map(n=>n.textContent),
        number:[...document.querySelectorAll('[data-number]')].map(n=>getComputedStyle(n).textAlign)};
    },start);
    assert.equal(aligned.motions,0);
    assert.deepEqual(aligned.values,['+30','-40']);
    assert.ok(aligned.number.every(a=>a==='end'||a==='right'));
    console.log('Dashboard period changes, sign reversal, reduced motion and numeric total alignment passed.');
  } finally { await browser.close(); }
}
check().catch(e=>{console.error(e);process.exitCode=1;});

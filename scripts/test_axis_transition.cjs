'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const {axisTransition}=require('./axis-transition.cjs');
const spec=require('../examples/axis-transition/source.json').figures[0];
const asset=name=>fs.readFileSync(path.join(__dirname,'../assets',name),'utf8');
const html='<style>'+asset('axis-transition.css')+'</style>'+axisTransition(spec)+'<script>'+asset('axis-transition.js')+'</script>';
assert.throws(()=>axisTransition({...spec,items:[spec.items[0],spec.items[0]]}),/unique/);
assert.throws(()=>axisTransition({...spec,items:spec.items.map(item=>({...item,values:[0,0,0]}))}),/positive total/);
assert.throws(()=>axisTransition({...spec,focus:'missing'}),/Focus/);
async function run(){
  const browser=await chromium.launch({headless:true,executablePath:process.env.JEE_BROWSER_PATH});
  try{
    const page=await browser.newPage({viewport:{width:1000,height:760},offline:true});
    await page.setContent(html);
    const root=page.locator('[data-axis-transition]'),picked=root.locator('[data-axis-item="flows"]');
    const reading=root.locator('[data-axis-reading]');
    await root.locator('select').selectOption('flows');
    await page.evaluate(()=>window.originalPoint=document.querySelector('[data-axis-item="flows"]'));
    const transform=()=>picked.evaluate(el=>getComputedStyle(el).transform);
    const start=await transform();
    await root.getByRole('button',{name:'权重排名'}).click();
    await page.waitForTimeout(210);
    const mid=await transform();
    await page.waitForTimeout(600);
    assert.notEqual(start,mid);
    assert.notEqual(mid,await transform());
    assert.match(await reading.innerText(),/Flows.*352.*第3位/);
    await root.getByRole('button',{name:'权重构成'}).click();
    await root.getByRole('button',{name:'双维位置'}).click();
    await root.getByRole('button',{name:'权重构成'}).click();
    await page.waitForTimeout(800);
    const total=spec.items.reduce((a,x)=>a+x.values[2],0);
    assert.ok((await reading.innerText()).includes('352 / '+total.toLocaleString('zh-CN')));
    assert.ok((await reading.innerText()).includes((352/total*100).toFixed(2)+'%'));
    assert.ok(await picked.evaluate(el=>el===window.originalPoint && el.dataset.picked==='true'));
    const lengths=await root.locator('.axis-measure').evaluateAll(lines=>lines.map(l=>l.x2.baseVal.value-l.x1.baseVal.value));
    assert.ok(Math.abs(lengths.reduce((a,b)=>a+b,0)-598)<.01);
    await page.emulateMedia({reducedMotion:'reduce'});
    await root.getByRole('button',{name:'权重排名'}).click();
    assert.ok(await picked.evaluate(el=>getComputedStyle(el).transitionDuration==='0s'));
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.setContent(html);
    await page.waitForFunction(()=>document.querySelector('[data-axis-transition]').dataset.axisView==='1',null,{timeout:6500});
    const {pathToFileURL}=require('node:url');
    await page.setViewportSize({width:1440,height:900});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    for(const name of ['index.html','slides.html']){
      await page.goto(pathToFileURL(path.join(__dirname,'../examples/axis-transition',name)).href);
      if(name==='slides.html')await page.keyboard.press('ArrowRight');
      await root.locator('select').selectOption('hub');
      await root.getByRole('button',{name:'权重排名'}).click();
      assert.match(await reading.innerText(),/Hub.*118.*12位/);
      const box=await reading.boundingBox();
      assert.ok(box && box.y>=0 && box.y+box.height<=901,'Readout exceeds desktop viewport: '+name);
    }
    assert.deepEqual(errors,[]);
    console.log('Passed: 12 IDs retained, middle frame measured, rank 3, 352/'+total+', rapid reversal, reduced motion, automatic entry; report and deck samples operated offline at 1440×900.');
  } finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});

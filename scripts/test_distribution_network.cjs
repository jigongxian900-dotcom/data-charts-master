'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {draw} = require('./editorial-charts.cjs');
const {findPlotGridlines} = require('./plot-grid-check.cjs');

const seed={id:'test',kind:'beeswarm',title:'分布测试',unit:'件',data:[['甲','x','样本甲',4],['甲','y','样本乙',4],['乙','z','样本丙',4]]};
assert.equal(draw(seed),draw(seed));
assert.throws(()=>draw({...seed,data:[seed.data[0],seed.data[0]]}),/unique record ids/);
assert.throws(()=>draw({...seed,data:[['甲','x','缺测',null]]}),/finite value/);
assert.throws(()=>draw({...seed,domain:[6,9]}),/contain every observation/);
const crowded=Array.from({length:200},(_,i)=>['甲',String(i),'样本 '+i,4]);
assert.throws(()=>draw({...seed,data:crowded}),/use facets or a distribution summary/);
const graph={id:'test-net',kind:'network',title:'依赖测试',nodes:[['甲',0],['乙',1]],edges:[['甲','乙',3]],edgeUnit:'次'};
assert.match(draw({...graph,directed:true}),/marker-end="url\(#network-arrow-/);
assert.doesNotMatch(draw(graph),/marker-end/);
assert.match(draw(graph),/甲 — 乙 · 3 次/);
assert.throws(()=>draw({...graph,edges:[['甲','缺失点']]}),/known nodes/);
assert.throws(()=>draw({...graph,nodes:[['甲',1],['甲',2]]}),/unique labels/);

async function verifyPages() {
  const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
  const browser=await chromium.launch({executablePath:process.env.JEE_BROWSER_PATH});
  const errors=[], external=[];
  const examples=path.join(__dirname,'../examples/distribution-and-network');
  const page=await browser.newPage({viewport:{width:1440,height:960},offline:true});
  page.on('pageerror',error=>errors.push(error.message));
  page.on('request',request=>{if(/^https?:/i.test(request.url()))external.push(request.url());});
  const open=async name=>{
    await page.goto(pathToFileURL(path.join(examples,name+'.html')).href);
    await page.evaluate(()=>document.fonts.ready);
  };
  const shot=async name=>{
    if(process.env.JEE_REVIEW_DIR)await page.screenshot({path:path.join(process.env.JEE_REVIEW_DIR,name+'.png')});
  };
  try {
    await open('swarm');
    const plot=page.locator('#flipper-length');
    assert.deepEqual(await plot.locator('.swarm-summary').allTextContents(),
      ['中位数 190 · 151 条','中位数 196 · 68 条','中位数 216 · 123 条']);
    const data=await plot.locator('[data-swarm-point]').evaluateAll(nodes=>nodes.map(node=>{
      const circle=node.querySelector('circle');
      return [Number(node.dataset.value),...['cx','cy','r'].map(attr=>Number(circle.getAttribute(attr)))];
    }));
    assert.equal(data.length,342);
    const sorted=[...data].sort((a,b)=>a[0]-b[0]);
    const [small,,ySmall]=sorted[0],[large,,yLarge]=sorted.at(-1);
    const expected=value=>ySmall+(yLarge-ySmall)*(value-small)/(large-small);
    for(let i=0;i<data.length;i++){
      const [value,x,y,r]=data[i];
      assert.ok(Math.abs(expected(value)-y)<.003);
      for(const [,u,v,size] of data.slice(0,i))assert.ok(Math.hypot(x-u,y-v)>r+size);
    }
    assert.deepEqual(await page.evaluate(findPlotGridlines),[]);
    await page.waitForTimeout(620);
    await shot('蜂群报告');
    const p=plot.locator('[data-swarm-point]').first();
    await p.click();
    assert.equal(await plot.locator('[data-trace-read]').textContent(),await p.getAttribute('aria-label'));
    assert.equal(await p.getAttribute('aria-pressed'),'true');
    await p.press('Escape');
    assert.match(await plot.locator('[data-trace-read]').textContent(),/342 条观测/);
    const relation=page.locator('#sampling-links');
    assert.equal(await relation.locator('[data-source]').count(),5);
    const edge=relation.locator('[data-source]').first();
    await relation.locator('[data-trace-select]').selectOption(await edge.getAttribute('data-record'));
    assert.match(await relation.locator('[data-trace-read]').textContent(),/52 条采样记录/);
    await relation.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1100);
    await shot('采样关系');

    await open('dependencies');
    const fig=page.locator('#dispatch-network');
    const center=fig.locator('[data-label="工单中心"]');
    assert.equal(await fig.locator('[data-source] path[marker-end]').count(),7);
    await center.focus();
    await center.press('Enter');
    const neighbors=await fig.locator('[data-trace-read]').textContent();
    assert.match(neighbors,/上游：门店入口、复核台/);
    assert.match(neighbors,/下游：区域派单、消息通知/);
    assert.equal(await fig.locator('[data-source].picked').count(),4);
    const connection=fig.locator('[data-source].picked path').first();
    const before=await connection.getAttribute('d');
    await center.press('ArrowRight');
    assert.notEqual(await connection.getAttribute('d'),before);
    await shot('定向依赖');
    await fig.locator('[data-network-reset]').click();
    assert.equal(await fig.locator('[data-source] path').first().getAttribute('d'),before);
    assert.match(await fig.locator('[data-trace-read]').textContent(),/6 节点 · 7 条连接/);

    await page.setViewportSize({width:1600,height:900});
    await open('slides');
    await page.locator('[data-action="next"]:visible').first().click();
    await page.locator('.scene:not([hidden]) [data-geometry="beeswarm"]').waitFor({state:'visible'});
    await page.waitForTimeout(1000);
    await shot('演示分布');
    await page.locator('[data-action="next"]:visible').first().click();
    await page.locator('.scene:not([hidden]) [data-geometry="network"]').waitFor({state:'visible'});
    assert.deepEqual(errors,[]);
    assert.deepEqual(external,[]);
  } finally {
    await browser.close();
  }
}

if(process.argv.includes('--browser'))verifyPages().then(()=>console.log('PASS bee swarm geometry and exact readings; directed and undirected graphs; offline report and deck'))
  .catch(error=>{console.error(error);process.exitCode=1;});
else console.log('PASS bee swarm input, density fallback, edge direction and validation');

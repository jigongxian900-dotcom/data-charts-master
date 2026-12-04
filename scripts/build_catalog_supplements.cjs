'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {draw, select, names, esc} = require('./common-charts.cjs');
const root = path.resolve(__dirname, '..');
const dest = path.join(root, 'examples/common-charts');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const samples = JSON.parse(read('examples/common-charts/samples.json'));
const existing = {
  columns:'rankedbar', trend:'line', area:'area', composition:'percentstack', stack:'stacked',
  paired:'dumbbell', scatter:'scatter', matrix:'heatmap', waterfall:'waterfall', histogram:'histogram',
  funnel:'funnel', ring:'attainment-ring', value:'kpi-compare', tree:'treemap', boxplot:'box', bullet:'multi-bullet', gauge:'radial-progress'
};
const notes = {
  clock:'圆周走完一圈是 24 小时。点的位置给出交接时间，点选可读到具体事项。',
  fan:'从左往右读上线日期。每条线从同一内圈起算，伸得越远，当前服务的账户越多。',
  trace:'左侧每行是一条请求。选中编号，沿线可以一直读到右侧的责任组。',
  candles:'细线表示期内高低，实体两端是开盘与收盘。点选可核对四个原值。',
  stream:'每层的厚度对应一个渠道，最上方轮廓是合计。点选色带查看各期读数。'
};
const replacements={'#243550':'#30262d','#aa412c':'#a51d36','#526e91':'#287c82','#d9dfe3':'#dfd4d7'};
const type='text{fill:#30262d;font:15px Microsoft YaHei,sans-serif}.key{font:28px Georgia,serif}';
const colors=svg=>svg.replace(/#(?:243550|aa412c|526e91|d9dfe3)/g, c=>replacements[c]);
for(const d of samples){
  const id=select(d);
  if(existing[id]) continue;
  if(!notes[id]) throw Error('Missing catalog mapping: '+id);
  const svg=colors(draw(d));
  fs.writeFileSync(path.join(dest,id+'.svg'),svg.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ').replace(/(<svg[^>]*>)/,'$1<style>'+type+'</style>'));
  const css=read('assets/visual-language.css')+'\n'+read('assets/common-charts.css')+
    '\nbody{background:var(--paper);color:var(--ink)}main{max-width:880px}.mast{border-top:3px solid var(--ink)}h1{font:700 clamp(30px,5vw,48px)/1.2 var(--serif)}.mast a{color:var(--accent)}.plot{margin:30px 0}.plot svg{max-height:420px}.plot text{fill:var(--ink)}.basis{color:var(--muted)}';
  const html='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+names[id]+' · 见数</title><style>'+css+'</style><main><header class="mast"><a href="../../catalog.html#chart-'+id+'">见数 / 图表目录</a><small>'+names[id]+'</small></header><h1>'+esc(d.question)+'</h1><p>'+notes[id]+'</p><figure class="plot form-'+id+'" data-form="'+id+'">'+svg+'<figcaption class="controls"><output aria-live="polite" data-initial="点选记录查看原值">点选记录查看原值</output><button class="replay">重播</button></figcaption></figure><footer class="foot">见数示例数据'+(d.unit?' · 单位：'+esc(d.unit):'')+'</footer></main><script>'+read('assets/common-charts.js')+'</script></html>';
  fs.writeFileSync(path.join(dest,id+'.html'),html);
}
// Bookmarks from the retired gallery keep their chart destination.
const routes=Object.fromEntries(Object.keys(names).map(k=>[k,'chart-'+(existing[k]||k)]));
const redirect='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>见数图表目录</title><a href="../../catalog.html">打开见数图表目录</a><script>const routes='+JSON.stringify(routes)+';location.replace("../../catalog.html#"+(Object.hasOwn(routes,location.hash.slice(1))?routes[location.hash.slice(1)]:"library"));</script></html>';
fs.writeFileSync(path.join(dest,'index.html'),redirect);

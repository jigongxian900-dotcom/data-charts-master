'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {build} = require('./build_editorial_monthly.cjs');
const {styles} = require('../assets/brief-styles.json');
const sampleDir = path.join(__dirname, '../examples/editorial-monthly');
const fixtures = Object.fromEntries(['food', 'solar'].map(key => [key, JSON.parse(fs.readFileSync(path.join(sampleDir, key + '.json'), 'utf8'))]));
const looks = Object.entries(styles).map(([id, {name, use, colors, barShape, barLabel}]) => ({id, name, use, colors, barShape, barLabel}));
const pages = Object.fromEntries(Object.entries(fixtures).map(([key, input]) => [key, Object.fromEntries(looks.map(({id}) => [id, build({...input, style: id})]))]));
pages.shapes = Object.fromEntries(looks.map(({id, barShape}) => [id, build({...fixtures.solar, style:'paper', barShape})]));

const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>见数 · 成品风格选样</title>
<style>
*{box-sizing:border-box}[hidden]{display:none!important}
:root{color-scheme:light;font:16px/1.5 "Microsoft YaHei","PingFang SC",sans-serif;color:#252522;background:#f0ede6}
body{margin:0}main{width:min(1540px,calc(100% - 72px));margin:auto;padding:28px 0 30px}
header{display:flex;gap:12px 22px;align-items:baseline;justify-content:space-between;flex-wrap:wrap;border-block:2px solid #292822;border-bottom-width:1px;padding:17px 0 13px}
h1{margin:0;font:700 clamp(26px,3.1vw,48px)/1.06 SimSun,serif;letter-spacing:-.035em}
nav{display:flex;gap:7px}button{font:inherit;color:inherit;cursor:pointer}
nav button,.close{font-size:14px;border:1px solid #bdb5a6;background:transparent;padding:5px 11px}
nav [aria-pressed=true]{background:#292822;color:#fbf7ee;border-color:#292822}
.choices{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px 16px;margin-top:20px}
.look{position:relative;min-width:0}
.choice{position:absolute;inset:0;border:0;background:transparent;width:100%}
.look:hover .view,.look:focus-within .view{border-color:#76665b}
.view,.expanded{position:relative;overflow:hidden;width:100%;border:1px solid #c4bdb1}
.view{aspect-ratio:1440/860;pointer-events:none}
.choices[data-mode=shapes] .view{aspect-ratio:1440/520}
.choices[data-mode=shapes] .view iframe{height:520px}
.source-note{margin:18px 0 0;color:#625d55;font-size:14px}
.source-note a{color:inherit;text-underline-offset:3px}
iframe{display:block;position:absolute;inset:0;width:1440px;height:860px;border:0;transform-origin:0 0}
.caption{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:9px}
.caption strong{font-size:17px}.use{display:block;color:#625d55;font-size:13px;margin-top:3px}
.swatches{display:flex;flex-shrink:0;gap:4px}.swatches i{display:block;width:12px;height:12px;outline:1px solid #25252220}
dialog{max-width:none;width:min(1460px,calc(100% - 28px));max-height:calc(100% - 26px);padding:14px;background:#f0ede6;color:#292822;border:1px solid #8b8173}
dialog::backdrop{background:#24231fcc}.dialog-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px}
dialog h2{margin:0;font:700 23px/1.1 SimSun,serif}.expanded{aspect-ratio:1440/860}
:focus-visible{outline:2px solid #854831;outline-offset:3px}
@media(max-width:860px){main{width:calc(100% - 34px)}.choices{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:510px){.choices{grid-template-columns:1fr}.expanded{aspect-ratio:auto;height:calc(100dvh - 100px)}.expanded iframe{width:100%;height:100%;transform:none!important}}
</style></head><body><main>
<header><h1>见数 · 六种柱形对照</h1><nav aria-label="选择对照内容"><button type="button" data-case="shapes" aria-pressed="true">柱形对照</button><button type="button" data-case="food" aria-pressed="false">餐饮销售</button><button type="button" data-case="solar" aria-pressed="false">住宅光伏</button></nav></header>
<div class="choices">${looks.map(({id,name,use,colors,barLabel})=>`<article class="look" data-look="${id}" data-name="${name}" data-bar-label="${barLabel}" data-use="${use}"><div class="view" style="background:${colors.paper}"><iframe tabindex="-1" title="${name}预览" aria-hidden="true" sandbox="allow-scripts"></iframe></div><div class="caption"><strong>${name}</strong><span class="swatches" aria-hidden="true">${[colors.paper,colors.ink,colors.primary,colors.focus].map(color=>`<i style="background:${color}"></i>`).join('')}</span></div><span class="use">${use}</span><button class="choice" type="button" aria-label="打开${name}"></button></article>`).join('')}</div>
<p class="source-note">美国住宅小型光伏 · 2025 与 2026 年 1–8 月　<a href="https://www.eia.gov/electricity/monthly/epm_table_grapher.php?t=epmt_1_02_e">美国能源信息署</a></p>
</main><dialog aria-labelledby="display-title"><div class="dialog-head"><h2 id="display-title"></h2><form method="dialog"><button class="close">关闭</button></form></div><div class="expanded"><iframe title="成品" sandbox="allow-scripts allow-popups"></iframe></div></dialog>
<script type="application/json" id="samples">${JSON.stringify(pages).replaceAll('<', '\\u003c')}</script>
<script>
const samples=JSON.parse(document.getElementById('samples').textContent);
const tiles=[...document.querySelectorAll('[data-look]')];
const switches=[...document.querySelectorAll('[data-case]')];
const dialog=document.querySelector('dialog');
const full=dialog.querySelector('iframe');
let subject='shapes';
const resize=new ResizeObserver(entries=>{
  for(const {target} of entries) target.firstElementChild.style.transform='scale('+target.clientWidth/1440+')';
});
document.querySelectorAll('.view,.expanded').forEach(view=>resize.observe(view));
function show(caseId){
  subject=caseId;
  const isolate=subject==='shapes';
  document.querySelector('.choices').dataset.mode=subject;
  document.querySelector('.source-note').hidden=!isolate;
  for(const button of switches)button.setAttribute('aria-pressed',String(button.dataset.case===subject));
  document.querySelector('h1').textContent=isolate?'见数 · 六种柱形对照':'见数 · 成品风格选样';
  for(const tile of tiles){
    const name=isolate?tile.dataset.barLabel:tile.dataset.name;
    const preview=isolate?' data-shape-preview':'';
    tile.querySelector('iframe').srcdoc=samples[subject][tile.dataset.look].replace('<body ','<body data-preview'+preview+' ');
    tile.querySelector('strong').textContent=name;
    tile.querySelector('.swatches').hidden=isolate;
    tile.querySelector('.use').textContent=isolate?'':tile.dataset.use+' · '+tile.dataset.barLabel;
    tile.querySelector('.choice').setAttribute('aria-label','打开'+name);
  }
}
for(const button of switches)button.addEventListener('click',()=>show(button.dataset.case));
for(const tile of tiles)tile.querySelector('.choice').addEventListener('click',()=>{
  const name=tile.querySelector('strong').textContent;
  dialog.querySelector('h2').textContent=name;
  full.title=name;
  dialog.showModal();
  full.srcdoc=samples[subject][tile.dataset.look];
});
dialog.addEventListener('close',()=>{full.removeAttribute('srcdoc');});
show(subject);
</script></body></html>`;

const output = process.argv[2];
if (!output) throw new Error('Provide the output HTML path');
fs.writeFileSync(output, html);

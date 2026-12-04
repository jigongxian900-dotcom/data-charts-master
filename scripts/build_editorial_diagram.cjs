'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { h } = require('./editorial-charts.cjs');
const { themeVars,headline } = require('./build_editorial_report.cjs');
const { identityTokens } = require('./jee-identity.cjs');
const read = name => fs.readFileSync(path.join(__dirname, '..', 'assets', name), 'utf8');
const styles = read('diagram-atlas.html');
const svgStyles = styles.slice(styles.indexOf('  svg {'), styles.indexOf('  .figure-foot'));

function build(spec, staticSvg='') {
  assert.ok(spec.title && spec.claim && spec.kind && spec.model, 'Supply a titled diagram and semantic model');
  const title = h(spec.claim);
  const note = spec.input ? '<p class="lede">'+h(spec.input)+'</p>' : '';
  const sources = /^https?:[/][/]/.test(spec.source || '') ? '<a href="'+h(spec.source)+'">题目与来源</a>' : '';
  const identity = spec.visualIdentity === 'jee';
  const css = read('visual-language.css')+svgStyles+read('editorial-diagram.css')+(identity?read('jee-identity.css'):'');
  const runtime = read('diagram-atlas-render.js')+'\n'+read('editorial-diagram.js');
  const traceable=spec.kind==='graph' && spec.model.edges?.length>0;
  return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">'+
    '<meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+'</title>'+
    '<style>'+css+':root{'+(identity&&!spec.palette?identityTokens:themeVars(spec.palette||'ink-research'))+'}</style></head>'+
    '<body data-kind="'+h(spec.kind)+'" data-edition="'+h(spec.edition||'')+'"'+(identity?' data-identity="jee"':'')+'><main><header><p class="kind">'+
    (spec.edition?'<span class="diagram-signature">见数</span>':'')+h(spec.title)+'</p><h1>'+
    (identity?headline(spec.claim,[],spec.titlePhrases||[]):title)+'</h1>'+note+'</header><figure><svg id="diagram" viewBox="0 0 840 398" role="'+(traceable?'group':'img')+'" aria-label="'+title+'" tabindex="0">'+staticSvg+'</svg>'+
    (staticSvg?'':'<noscript><p>此图需要启用脚本。'+h(spec.input||'')+'</p></noscript>')+'</figure>'+
    (traceable?'<section id="trace-panel" hidden><p id="trace-status" role="status"></p><button type="button" id="trace-reset" hidden>查看全图</button></section>':'')+
    (sources?'<footer>'+(spec.provenance?'<span>'+h(spec.provenance)+'</span>':'')+sources+'</footer>':'')+'</main>'+
    '<script type="application/json" id="diagram-data">'+JSON.stringify(spec).replaceAll('<','\\u003c')+
    '</script><script>'+runtime.replace(/<\/script/gi,m=>m.replace('/','\\/'))+'</script></body></html>';
}

async function compile(spec, options={}) {
  const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
  const browser=await chromium.launch({headless:true,executablePath:options.executablePath});
  try {
    const page=await browser.newPage({offline:true,reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.setContent(build(spec));
    assert.deepEqual(errors,[],'Diagram must render before packaging');
    const svg=await page.locator('#diagram').evaluate(node=>{
      if(node.dataset.phase!=='complete'||!node.querySelector('title')||!node.querySelector('text'))
        throw new Error('Diagram has no settled readable SVG');
      return node.innerHTML;
    });
    return build(spec,svg);
  } finally {
    await browser.close();
  }
}

async function main() {
  const [input, output, mode] = process.argv.slice(2);
  assert.ok(input && output && (mode===undefined||mode==='--static'),
    'node build_editorial_diagram.cjs model.json output.html [--static]');
  const spec=JSON.parse(fs.readFileSync(input, 'utf8'));
  const html=mode==='--static'?await compile(spec,{executablePath:process.env.JEE_BROWSER_PATH}):build(spec);
  fs.mkdirSync(path.dirname(path.resolve(output)), { recursive: true });
  fs.writeFileSync(output,html);
}
if(require.main===module)main().catch(error=>{console.error(error);process.exitCode=1});
module.exports = {build,compile};

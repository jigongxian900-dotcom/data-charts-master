// Build an offline figure from an ECharts option and an explicitly supplied local distribution.
const fs = require('node:fs');
const path = require('node:path');

const core = new Set('bar boxplot candlestick chord custom effectScatter funnel gauge graph heatmap line lines map parallel pictorialBar pie radar sankey scatter sunburst themeRiver tree treemap'.split(' '));
const noGrid = new Set(['splitLine','minorSplitLine','splitArea']);
const color = ['#9d273c','#006d68','#465492','#a24b19','#626663'];
const escape = value => String(value).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const json = value => JSON.stringify(value).replaceAll('<','\\u003c');
const safeScript = value => value.replaceAll(/<\/script/gi,'<\\/script');

function cleanLayout(value) {
  if (!value || typeof value !== 'object') return;
  if (Array.isArray(value)) { value.forEach(cleanLayout); return; }
  for (const key of Object.keys(value)) {
    if (noGrid.has(key)) value[key] = {...value[key],show:false};
    else if(key!=='data' && key!=='source') cleanLayout(value[key]);
  }
}

function build(spec, engine, { customRenderer = '' } = {}) {
  if (typeof spec.title!=='string' || !spec.title.trim() || typeof spec.source!=='string' || !spec.source.trim())
    throw new Error('Provide a chart title and source');
  if (!spec.option || typeof spec.option!=='object') throw new Error('Provide an ECharts option');
  const option = structuredClone(spec.option);
  const series = Array.isArray(option.series) ? option.series : option.series ? [option.series] : [];
  if (!series.length) throw new Error('Provide at least one series');
  for(const {type} of series) {
    if (!core.has(type)) throw new Error('Unknown ECharts series '+type);
    if(type==='custom' && !customRenderer) throw new Error('Custom series requires a local renderers module');
  }
  for(const item of series) if(item.type==='effectScatter') item.showEffectOn ??= 'emphasis';
  for(const key of ['xAxis','yAxis','angleAxis','radiusAxis','radar','parallelAxis','singleAxis']) {
    if (option[key]) for(const axis of [].concat(option[key])) {
      axis.splitLine={...axis.splitLine,show:false};
      axis.minorSplitLine={...axis.minorSplitLine,show:false};
      axis.splitArea={...axis.splitArea,show:false};
    }
  }
  cleanLayout(option.geo);
  delete option.title;
  option.color = option.color || color;
  option.textStyle = {fontFamily:'Microsoft YaHei UI, PingFang SC, system-ui, sans-serif',fontSize:15,color:'#172b2a',...option.textStyle};
  option.backgroundColor = 'transparent';
  option.animationDuration ??= 720;
  option.animationDurationUpdate ??= 440;
  option.animationEasing ??= 'cubicOut';
  option.aria = {...option.aria,enabled:true};
  option.tooltip = {trigger:'item',...option.tooltip,renderMode:'richText'};
  if(series.some(s=>s.type==='map') && !(spec.maps && Object.keys(spec.maps).length))
    throw new Error('Map series requires explicitly supplied GeoJSON');
  const chartHeight=Math.max(360,Math.min(900,spec.height||540));
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(spec.title)} · 见数</title>
<style>body{margin:0;background:#f4f6f3;color:#172b2a;font:16px/1.55 "Microsoft YaHei UI",system-ui,sans-serif}
main{max-width:1190px;margin:auto;padding:22px 26px}header{border-bottom:1px solid #b8ccc4;padding-bottom:12px;font-weight:700;letter-spacing:.1em}
h1{font:600 clamp(32px,5.5vw,70px)/1.12 "Noto Serif SC","SimSun",serif;margin:24px 0 8px}p{color:#485c59}
#plot{min-height:${chartHeight}px;background:#fff;border:1px solid #dce5e0}footer{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:16px;color:#485c59}
button{font:inherit;background:none;border:1px solid #b8ccc4;color:inherit;padding:4px 9px;cursor:pointer}
#result{display:block;margin:9px 0;color:#485c59}button:focus-visible{outline:2px solid #9d273c} @media(max-width:700px){main{padding:15px} }</style></head>
<body><main><header>见数 / JEE CHARTS</header><h1>${escape(spec.title)}</h1>
<p>${escape(spec.description??'')}</p><div id="plot" role="img" aria-label="${escape(spec.title)}"></div>
<output id="result" aria-live="polite"></output><footer><span>${escape(spec.source)}</span><button type="button" id="export">下载 SVG</button></footer></main>
<script type="application/json" id="spec">${json({option,maps:spec.maps})}</script>
<script>${safeScript(engine)}</script>
${customRenderer?'<script>'+safeScript(customRenderer)+'</script>':''}
<script>
const {option,maps}=JSON.parse(document.getElementById('spec').textContent);
for(const [name,source] of Object.entries(maps||{})) echarts.registerMap(name,source);
for(const s of [].concat(option.series)) if(s.type==='custom'){
  s.renderItem=window.JeeEChartsRenderers?.[s.renderer];
  if(typeof s.renderItem!=='function') throw new Error('Invalid custom renderer: '+s.renderer);
  delete s.renderer;
}
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const animations=option.animation!==false;
option.animation=animations&&!reduce.matches;
const host=document.querySelector('#plot');
const chart=echarts.init(host,null,{renderer:'svg'});
chart.setOption(option);
reduce.addEventListener('change',()=>chart.setOption({animation:animations&&!reduce.matches},{silent:true}));
new ResizeObserver(()=>chart.resize()).observe(host);
chart.on('click',result=>{
  const name=result.name||result.seriesName||'';
  const value=Array.isArray(result.value)?result.value.join(' / '):result.value;
  document.querySelector('#result').textContent=name+(value==null?'':' · '+String(value));
});
document.querySelector('#export').onclick=()=>{
  const a=document.createElement('a');
  a.href=chart.getDataURL({type:'svg',pixelRatio:2,backgroundColor:'#fff'});
  a.download='jee-figure.svg';a.click();
};
</script></body></html>`;
}

module.exports = {build,core};
if(require.main===module){
  const [input, output, engineFile, customFlag, customFile, ...extra] = process.argv.slice(2);
  const requiresCustom = customFlag === '--renderers' || customFlag === '';
  if (!input || !output || !engineFile || extra.length ||
      (customFlag !== undefined && (!requiresCustom || !customFile))) {
    throw new Error('Usage: node build_engine_figure.cjs input.json output.html echarts.min.js [--renderers renderers.js]');
  }
  const read = file => fs.readFileSync(file, 'utf8');
  const spec = JSON.parse(read(input).replace(/^\uFEFF/, ''));
  const html = build(spec, read(engineFile), {customRenderer: customFile ? read(customFile) : ''});
  fs.mkdirSync(path.dirname(output),{recursive:true});
  fs.writeFileSync(output,html);
}

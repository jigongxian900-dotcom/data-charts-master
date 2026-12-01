
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const charts = require('./editorial-charts.cjs');
const {linkedPeriod} = require('./linked-period.cjs');
const evidence = require('./build_evidence_shapes.cjs');
const jee = require('./jee-identity.cjs');
const {h} = charts;
const asset = name => fs.readFileSync(path.join(__dirname,'../assets',name),'utf8');
const {themes} = require('../assets/editorial-palettes.json');
const {profiles,readingTasks} = require('../assets/report-style-profiles.json');
const {forms} = require('./expressive-evidence.cjs');
const {kinds:stageKinds} = require('./evidence-stage.cjs');
const {renderKpis} = require('./report-kpi.cjs');
const hasStageFrame = figure => stageKinds.has(figure.kind)||figure.evidenceFrame===true;
const formats = new Set(['report','article','a4','portrait','square','landscape']);
const faces = asset('visual-language.css');
const css = asset('editorial-canvas.css');
const formsCss = asset('editorial-forms.css');
const directions = new Set(['print-red','midnight-cyan','shop-blue']);
const directionStyles = asset('editorial-directions.css');
const editionStyles = asset('report-editions.css');
const runtime = asset('editorial-canvas.js');
const clock = asset('evidence-timeline.js');

const editions = {
  comparison:{palette:'ink-research', kinds:['growthCompare','precisionCompare','paired','periodShares']},
  register:{palette:'copper-retail', kinds:['bar','countedBars','lollipopRows','rankedTable']},
  trajectory:{palette:'midnight-cyan', kinds:['line','area','indexedTrend','facetColumns','trendDelta']},
  folio:{palette:'print-red', kinds:['sliceRing','composition','donut','stack','percentField','shareStrip']},
};

function reportStyleChoices(plan,mainFigure) {
  const kind=mainFigure?.kind==='views'?mainFigure.views?.[0]?.[1]?.kind:mainFigure?.kind;
  const matching=Object.keys(profiles).filter(id=>profiles[id].kinds.includes(kind));
  const requested=Object.hasOwn(readingTasks,plan.readingTask)?readingTasks[plan.readingTask]:[];
  return [...new Set([...requested.slice(0,1),...matching,...requested,'signal','chronicle'])].slice(0,2);
}

function figureFormChoices(figure,style) {
  if(!figure)return [];
  const compatible=forms(figure);
  const intent=figure.readingFocus || {survey:'exact',chronicle:'accumulation'}[style];
  if(intent==='exact'&&compatible.includes('share-rails')) return ['share-rails','share-hinge'];
  if(intent==='accumulation'&&compatible.includes('scope-ribbon')) return ['cumulative-edge','scope-ribbon'];
  return compatible;
}

function chooseEdition(plan,mainFigure) {
  if(!plan.edition){
    // An unstyled new desktop report can use its primary evidence as the brief.
    // Explicit layouts, series colours and fixed canvases retain their chosen design.
    if(plan.format!=='report'||plan.layout||plan.direction||plan.palette||!mainFigure)return '';
    return Object.keys(editions).find(key=>editions[key].kinds.includes(mainFigure.kind))||'';
  }
  assert.ok(mainFigure,'A report edition needs a heroChart');
  if(plan.edition!=='auto'){
    assert.ok(Object.hasOwn(editions,plan.edition),'Choose a supported edition');
    return plan.edition;
  }
  return Object.keys(editions).find(key=>editions[key].kinds.includes(mainFigure.kind))||'';
}

function themeVars(key) {
  const theme = themes.find(item=>item.id===key);
  assert.ok(theme,'Choose an existing Jee palette: '+key);
  const channels=theme.paper.slice(1).match(/../g).map(hex=>parseInt(hex,16));
  const dark=channels[0]*.2126+channels[1]*.7152+channels[2]*.0722<125;
  return ['paper','ink','muted','surface','grid','accent','accent2','neutral'].map(name=>'--'+name+':'+theme[name])
    .concat('--jee-loss-tone:'+(dark?'#efad9a':'#8e493a'),theme.categorical.map((value,i)=>'--cat-'+i+':'+value)).join(';');
}
function textControl() {
  return '<label class="mast-tools">字号 <select data-letter-control aria-label="字号">'+
    '<option value="small">较小</option><option value="standard" selected>标准</option><option value="large">放大</option></select></label>';
}
const summary=p=>p.metrics?.length?'<div class="summary">'+p.metrics.map(({value,label})=>
  '<div class="fact"><strong>'+h(value)+'</strong><span>'+h(label)+'</span></div>').join('')+'</div>':'';
function headline(text, figures, titlePhrases = []) {
  const segmenter = new Intl.Segmenter('zh-CN',{granularity:'word'});
  const segmentWords = part => Array.from(segmenter.segment(part), ({segment,isWordLike}) =>
    isWordLike && /\p{Script=Han}/u.test(segment) && segment.length > 1
      ? '<span class="title-word">'+h(segment)+'</span>' : h(segment)).join('');
  const units = ['个百分点','百分点','亿元','万元','亿美元','万元人民币','欧元','人次','万人','分钟','小时','公里','千米',
    '太瓦时','吉瓦时','兆瓦时','千瓦时','千瓦','千克','公斤','美元','美分','吨','枚','件','单','家','人','元','天','年','倍','%','％','‰',
    ...figures.flatMap(f=>f.unit ? [f.unit,f.unit.split(/\s+[·｜|]\s+/u)[0]] : [])];
  const escapePattern = s => s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  // A category in the chart is often a single business term made of several dictionary words.
  const labels = figures.flatMap(figure => (Array.isArray(figure.data) ? figure.data : [])
    .filter(Array.isArray).map(row => row[0]));
  const phrases = [...new Set([...titlePhrases, ...labels])]
    .filter(term => typeof term === 'string' && term.length >= 2 && term.length <= 10 && String(text).includes(term))
    .sort((a,b) => b.length-a.length);
  const phrasePattern = phrases.length ? new RegExp(phrases.map(escapePattern).join('|'),'gu') : null;
  const words = part => {
    if (!phrasePattern) return segmentWords(part);
    let result = '', start = 0;
    for (const match of part.matchAll(phrasePattern)) {
      result += segmentWords(part.slice(start,match.index)) + '<span class="title-quantity">'+h(match[0])+'</span>';
      start = match.index + match[0].length;
    }
    return result + segmentWords(part.slice(start));
  };
  const pattern = [...new Set(units)].sort((a,b)=>b.length-a.length).map(escapePattern).join('|');
  const amounts = new RegExp('(?:[+−-])?\\d+(?:,\\d{3})*(?:\\.\\d+)?[ \\t\\u00a0]*(?:'+pattern+')','gu');
  const protect = part => {
    let html='',start=0;
    for(const m of part.matchAll(amounts)){
      html+=words(part.slice(start,m.index))+'<span class="title-quantity">'+h(m[0])+'</span>';
      start=m.index+m[0].length;
    }
    return html+words(part.slice(start));
  };
  return String(text).split(/\r?\n/).map(line=>{
    const clauses=line.match(/[^，。；！？]+[，。；！？]*|[，。；！？]+/gu)||[];
    return clauses.length>1?clauses.map(part=>'<span class="title-clause">'+protect(part)+'</span>').join(''):protect(line);
  }).join('<br>');
}
function plate(f, role='', sideCaption=false) {
  const classes = role.split(' ').filter(v=>['span-4','span-5','span-6','span-7','span-8','feature','tonal','offset','tall'].includes(v));
  const title='<h2>'+h(f.title)+'</h2>';
  const note=f.note?'<p class="figure-note">'+h(f.note)+'</p>':'';
  const key=f.keyRead?'<div class="figure-key"><strong>'+h(f.keyRead.value)+'</strong><span>'+h(f.keyRead.label)+'</span></div>':'';
  if(hasStageFrame(f)) return '<figure class="ed-figure es-figure '+classes.join(' ')+'" id="'+h(f.id)+
    '" data-geometry="'+h(f.kind)+'" data-play-figure><figcaption>'+title+
    (f.context||f.unit?'<span class="es-context">'+h(f.context||f.unit)+'</span>':'')+
    '</figcaption>'+key+((f.visualIdentity==='jee'&&jee.render(f))||charts.draw(f))+note+'</figure>';
  const caption='<figcaption>'+title+(sideCaption?note:'')+'</figcaption>';
  return '<figure class="ed-figure '+classes.join(' ')+'" id="'+h(f.id)+'" data-geometry="'+h(f.kind)+'" data-play-figure>'+
    caption+key+
    (f.unit&&!['indexedTrend','rankedTable','trendDelta','shareStrip','rankConcentration'].includes(f.kind)?'<p class="figure-unit">'+h(f.unit)+'</p>':'')+
    ((f.visualIdentity==='jee'&&jee.render(f))||charts.draw(f))+
    (sideCaption?'':note)+'</figure>';
}
function table(input, heading) {
  const [head,...rows]=input;
  return '<section class="ed-figure"><figcaption><h2>'+h(heading)+'</h2></figcaption><div class="table-scroll">'+
    '<table class="ed-table"><thead><tr>'+head.map(v=>'<th scope="col">'+h(v)+'</th>').join('')+'</tr></thead><tbody>'+
    rows.map(row=>'<tr><th scope="row">'+h(row[0])+'</th>'+row.slice(1).map(v=>'<td>'+h(v)+'</td>').join('')+'</tr>').join('')+
    '</tbody></table></div></section>';
}
function build(p, {reviewSourceHash} = {}) {
  assert.ok(formats.has(p.format),'Choose a fixed page preset');
  assert.ok(!('width' in p || 'height' in p),'Use a page preset');
  const primary=p.figures?.find(f=>f.id===p.heroChart);
  const review=reviewSourceHash!==undefined;
  if(review) assert.ok(primary&&/^[a-f\d]{64}$/.test(reviewSourceHash),'Review requires a named primary figure and source hash');
  const stages=p.figures?.some(hasStageFrame);
  const kpis=p.evidenceKpis?renderKpis(p.evidenceKpis):'';
  const anonymous=p.anonymous===true;
  const evidenceSpread=p.evidenceSpread===true;
  const identity=evidenceSpread||p.visualIdentity==='jee'||p.figures?.some(f=>f.kind==='referenceSpan');
  const autoProfile=evidenceSpread&&p.format==='report'&&primary&&!p.layout&&!p.edition&&!p.direction;
  const styleId=p.reportStyle==='auto'||(!p.reportStyle&&autoProfile)?reportStyleChoices(p,primary)[0]:p.reportStyle;
  assert.ok(!styleId||Object.hasOwn(profiles,styleId),'Use a known report style');
  const style=profiles[styleId];
  const figures = new Map((p.figures||[]).map(f=>{
    const form = f.form==='auto' || (!f.form && evidenceSpread && f.readingFocus) ? figureFormChoices(f,styleId)[0] : f.form;
    return [f.id,{...f,form}];
  }));
  const layout = p.layout||'standard';
  const readingArticle=layout==='reading-article';
  if(readingArticle){
    assert.ok(p.format==='report'&&!p.single&&figures.get(p.heroChart)?.kind==='trendDelta',
      'Reading article uses the report preset and a trendDelta hero');
  }
  const edition=style&&primary&&!p.edition?style.edition:chooseEdition(p,primary);
  const used = new Set();
  const insert = (id, role='', sideCaption=false) => {
    const figure=figures.get(id);
    assert.ok(figure&&!used.has(id),'Missing or repeated figure '+id);
    used.add(id);
    const showRateGap=id===p.heroChart && edition==='comparison' && figure.kind==='growthCompare' &&
      figure.showRateGap===undefined && !figure.keyRead && !p.headerMetrics?.length;
    const planned=showRateGap?{...figure,showRateGap:true}:
      id===p.heroChart&&kpis&&stageKinds.has(figure.kind)?{...figure,compact:true}:figure;
    return plate(identity?{...planned,visualIdentity:'jee',evidenceSpread}:planned,role,sideCaption);
  };
  const blocks=(p.order||[...figures.values()].filter(f=>f.id!==p.heroChart).map(f=>[f.id,'feature'])).map(place=>{
    if(place[0]==='@')return '<section class="chapter-text"><h2>'+h(place[1])+'</h2><p>'+h(place[2]||'')+'</p></section>';
    if(place[0]==='@aside')return '<aside class="report-aside"><h2>'+h(place[1])+'</h2><p>'+h(place[2]||'')+'</p></aside>';
    if(place[0]==='@table')return table(p.table,place[1]);
    if(place[0]==='@metrics')return '<section class="chapter-metrics"><h2>'+h(place[1])+'</h2><dl>'+
      p.detailMetrics.map(({label,value,unit,context})=>'<div><dt>'+h(label)+'</dt><dd><strong>'+h(value)+
        '</strong> <span>'+h(unit)+'</span></dd><dd>'+h(context)+'</dd></div>').join('')+'</dl></section>';
    return insert(...place);
  }).join('');
  assert.ok(!p.periodComparison||(!p.heroChart&&!p.metrics?.length),'Use one primary evidence block');
  const heroChart=p.heroChart?'<div class="lead-plate"'+(review?' data-draft-primary data-draft-region="main"':'')+'>'+
    insert(p.heroChart,p.heroRole||'feature',readingArticle)+'</div>':
    p.periodComparison?'':summary(p);
  assert.equal(used.size,figures.size,'Include each figure in the reading plan');
  const src = /^https?:[/][/]/.test(p.source||'')?p.source:'';
  if(p.direction)assert.ok(directions.has(p.direction),'Choose a known editorial direction');
  const composition = p.single ? 'figure' :
    ['monthly','weekly','dashboard','brief'].includes(layout) ? 'overview' :
    ['story','journal','annual','almanac'].includes(layout) ? 'narrative' :
    ['research','collage','people','poster'].includes(layout) ? 'feature' : 'standard';
  const body='<main class="edition'+(p.single?' single':'')+(evidenceSpread?' jee-evidence-spread':'')+'"><header class="masthead">'+(anonymous?'':'<a class="signature" href="#" aria-label="见数，回到开头">见数</a>')+
    '<span class="mast-tools mast-label">'+h(p.chapter||'')+'</span>'+textControl()+'</header>'+
    '<div class="hero"><div class="hero-copy"'+(review?' data-draft-region="copy"':'')+'>'+ (p.scope&&p.scope!==p.chapter?'<p class="scope">'+h(p.scope)+'</p>':'')+
    '<h1>'+headline(p.title,p.figures||[],p.titlePhrases)+'</h1>'+
    (p.lead?'<p class="lead"'+(review?' data-draft-intro':'')+'>'+h(p.lead)+'</p>':'')+
    (p.headerMetrics?.length?summary({metrics:p.headerMetrics}):'')+'</div>'+heroChart+kpis+'</div>'+
    (p.periodComparison?linkedPeriod(p.periodComparison):'')+'<div class="spread">'+blocks+'</div>'+
    (p.closing?'<p class="closing">'+h(p.closing)+'</p>':'')+
    '<footer class="ed-foot">'+(p.provenance?'<span>'+h(p.provenance)+'</span>':'')+(src?'<a href="'+h(src)+'">数据出处</a>':'')+'</footer></main>';
  return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<title>'+h(p.title)+(anonymous?'':' · 见数')+'</title><style>'+faces+'\n'+evidence.style+'\n'+css+(p.direction?directionStyles:'')+'\n'+formsCss+
    (body.includes('data-axis-transition')?asset('axis-transition.css'):'')+
    (body.includes('data-rank-timeline')?asset('rank-timeline.css'):'')+
    (edition||readingArticle?'\n'+editionStyles:'')+(identity?asset('jee-identity.css'):'')+
    (evidenceSpread||stages||kpis||body.includes('class="expressive-proof"')?'\n'+asset('jee-evidence-spread.css'):'')+
    (body.includes('class="expressive-proof"')?'\n'+asset('expressive-evidence.css'):'')+
    (style?'\n'+asset('report-style-profiles.css'):'')+
    (stages?'\n'+asset('evidence-stage.css'):'')+
    (kpis?'\n'+asset('report-kpi.css'):'')+
    '\n:root{'+(identity&&!style&&!p.palette&&!p.direction?jee.identityTokens:themeVars(p.palette||p.direction||style?.palette||(readingArticle?'ink-research':editions[edition]?.palette)||'violet-editorial'))+'}</style></head><body data-format="'+p.format+
    '"'+(identity?' data-identity="jee"':'')+(style?' data-report-style="'+styleId+'"':'')+' data-layout="'+h(layout)+'" data-direction="'+h(p.direction||'')+'" data-edition="'+h(edition)+'" data-composition="'+composition+'" data-letter="standard">'+body+'<script type="application/json" id="source-data">'+
    JSON.stringify(p).replaceAll('<','\\u003c')+'</script>'+
    (review?'<script id="draft-source-hash" type="application/json">'+JSON.stringify(reviewSourceHash)+'</script>':'')+'<script>'+
    [clock,evidence.motion,runtime,evidenceSpread||stages||kpis||body.includes('class="expressive-proof"')?asset('jee-evidence-arrival.js'):'',
     body.includes('data-evidence-window')?asset('editorial-window.js'):'',
     body.includes('data-axis-transition')?asset('axis-transition.js'):'',
     body.includes('data-rank-timeline')?asset('rank-timeline.js'):''].join('\n').replace(/<\/script/gi, m=>m.replace('/','\\/'))+'</script></body></html>';
}
if(require.main===module){
  const [input,out,flag,id]=process.argv.slice(2);
  assert.ok(input&&out,'node scripts/build_editorial_report.cjs report.json report.html [--id ID] | report.json --styles | report.json --forms');
  const source=JSON.parse(fs.readFileSync(input,'utf8'));
  const plan=Array.isArray(source)&&flag==='--id'?source.find(item=>item.id===id):source;
  assert.ok(plan&&!Array.isArray(plan),'Choose one plan with --id ID');
  if(out==='--forms'){
    const mainFigure=plan.figures?.find(figure=>figure.id===plan.heroChart);
    const style=plan.reportStyle==='auto'?reportStyleChoices(plan,mainFigure)[0]:plan.reportStyle;
    console.log(JSON.stringify(figureFormChoices(mainFigure,style),null,2));
  }else if(out==='--styles'){
    const mainFigure=plan.figures?.find(figure=>figure.id===plan.heroChart);
    console.log(JSON.stringify(reportStyleChoices(plan,mainFigure).map(id=>({id,...profiles[id]})),null,2));
  }else{
    fs.mkdirSync(path.dirname(out),{recursive:true});
    fs.writeFileSync(out,build(plan));
  }
}
module.exports={build,plate,themeVars,textControl,headline,formats,reportStyleChoices,figureFormChoices};

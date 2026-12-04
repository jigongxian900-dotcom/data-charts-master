
'use strict';

const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {h}=require('./editorial-charts.cjs');
const {plate,themeVars,textControl,headline}=require('./build_editorial_report.cjs');
const shapes=require('./build_evidence_shapes.cjs');
const briefing=require('./briefing-figures.cjs');
const jee=require('./jee-identity.cjs');
const asset=name=>fs.readFileSync(path.join(__dirname,'../assets',name),'utf8');
const css=['visual-language.css','presentation-stage.css','editorial-canvas.css','editorial-deck.css','briefing-deck.css','editorial-forms.css'].map(asset).join('\n');
const scripts=['evidence-timeline.js','presentation-stage.js','editorial-canvas.js'].map(asset);
const faceOptions=new Set(['serif','sans','mixed']);
const directions=new Set(['print-red','midnight-cyan','shop-blue']);
const layoutOptions=new Set(['feature','split','result','profitBridge','chapter','toc','cover','overview','number','evidencePair','actions','reference','closing']);
const visualStyles={
  editorial:{palette:'wine-brief',face:'serif'},
  operating:{palette:'harbor-finance',face:'sans'},
  technical:{palette:'ink-research',face:'mixed'}
};
const topicLooks={
  product:{style:'editorial',palette:'wine-brief'},
  ecommerce:{style:'operating',palette:'copper-retail'},
  finance:{style:'operating',palette:'harbor-finance'},
  growth:{style:'operating',palette:'azure-growth'},
  research:{style:'technical',palette:'ink-research'}
};
const validSource=value=>/^https?:\/\//.test(value||'');
const briefingLead=text=>h(text).replace(
  /[+−-]?\d[\d,]*(?:\.\d+)?[ \u00a0]*(?:千件\/日|万件\/日|美元\/件|个百分点|(?:千万|百万|十万|亿|万|千|百)?(?:人民币|美元|英镑|欧元|日元|港元|元)|亿件|万件|%)/g,
  amount=>'<span class="lead-quantity">'+amount+'</span>'
);
function build(spec,edition=null){
  if(!edition&&require('./comparison-editions.cjs').matches(spec,'deck'))return require('./comparison-editions.cjs').deck(spec,build);
  const timingPages=Array.isArray(spec.slides) && spec.slides.some(p=>['precision','window','checkpoints'].includes(p.kind));
  if (spec.designSystem === 'finish-line' || (!spec.designSystem && Array.isArray(spec.timing?.rows) && timingPages))
    return require('./finish-line.cjs').build(spec);
  if (spec.designSystem === 'record-folio') return require('./record-folio.cjs').build(spec);
  assert.ok(Array.isArray(spec.slides));
  assert.ok(!('width' in spec || 'height' in spec));
  const identity=spec.visualIdentity==='jee'||spec.slides.some(page=>
    page.figures?.some(figure=>(figure.reuse?spec.sharedFigures?.[figure.reuse]:figure)?.kind==='referenceSpan'));
  const signature=spec.presentationLook==='signature';
  const profile=require('./deck-style-profiles.cjs').pick(spec);
  const story=identity||signature||spec.presentationLook==='feature-story'||Boolean(profile);
  const opening=signature?require('./signature-proof.cjs')(spec.signature):'';
  const storyKey=Symbol('shared figure');
  const title=spec.title,slides=[],destinations=[];
  const mastContext=spec.sourceTable?'<div class="mast-context"><span>'+h(spec.series||title)+
    '</span><button class="mast-source" type="button" data-action="sources">数据原值 <span aria-hidden="true">↗</span></button></div>':
    '<span>'+h(spec.series||title)+'</span>';
  for(const [i,original] of spec.slides.entries()){
    let page=original;
    if(story&&original.figures?.some(f=>f.reuse!==undefined)){
      const keys=new Set();
      page={...original,figures:original.figures.map(f=>{
        if(f.reuse===undefined)return f;
        assert.ok(typeof f.reuse==='string' && Object.keys(f).length===1 && Object.hasOwn(spec.sharedFigures||{},f.reuse),'Reference a complete shared figure with {reuse:key}');
        assert.ok(!keys.has(f.reuse),'Use each shared figure once per page');keys.add(f.reuse);
        const ref=spec.sharedFigures[f.reuse];
        assert.ok(ref?.kind&&!ref.presentation,'A shared figure must keep one chart and the same data between pages');
        const chart=ref.kind==='fromQuestion'?require('./question-figure.cjs').resolveQuestionFigure(ref,spec.comparisonTables):ref;
        return {...chart,[storyKey]:f.reuse,id:chart.id||f.reuse};
      })};
    }
    if(page.figures?.some(figure=>figure.kind==='fromQuestion')){
      const {resolveQuestionFigure}=require('./question-figure.cjs');
      page={...page,figures:page.figures.map(figure=>resolveQuestionFigure(figure,spec.comparisonTables))};
    }
    destinations.push(slides.length);
    const f=page.figures?.find(f=>f.kind==='periodContributions'&&f.presentation!==undefined);
    if(f)assert.ok(['parallel','sequence','auto'].includes(f.presentation),'Choose parallel, sequence or auto');
    if(!f || f.presentation==='parallel' || (f.presentation==='auto'&&spec.delivery!=='briefing')){
      slides.push(page);continue;
    }
    assert.ok((page.layout??'feature')==='feature'&&page.figures.length===1,'A period sequence needs a dedicated evidence page');
    for(const period of [0,1])slides.push({...page,chain:i+1,period,figures:[{...f,shownPeriod:period}]});
  }
  assert.ok(slides.length>1,'A deck needs at least two pages');
  const sources=(spec.sources||(spec.source?[{label:'打开数据出处',url:spec.source}]:[])).filter(item=>validSource(item.url));
  const topic=spec.topic;
  assert.ok(topic===undefined || Object.hasOwn(topicLooks,topic),'Choose a known deck topic');
  const look=topic===undefined?null:topicLooks[topic];
  const style=spec.visualStyle||profile?.visualStyle||look?.style||(story?'editorial':undefined);
  assert.ok(style===undefined || Object.hasOwn(visualStyles,style),'Choose a known deck visual style');
  const styleDefaults=style?visualStyles[style]:{};
  const palette=spec.palette||spec.direction||
    (identity?look?.palette||profile?.palette:profile?.palette||look?.palette);
  const isBriefing=spec.delivery==='briefing';
  const face=spec.face||(isBriefing?'sans':profile?.face||styleDefaults.face||'serif');
  assert.ok(faceOptions.has(face),'Unknown type treatment');
  assert.ok(!spec.direction||directions.has(spec.direction),'Choose a known editorial direction');
  const useRhythm=isBriefing&&spec.briefingRhythm===true;
  const styleCss=style?'\n'+asset('presentation-look.css'):'';
  const metric=key=>{
    assert.ok(spec.metrics && Object.hasOwn(spec.metrics,key),'Unknown repeated metric '+key);
    return spec.metrics[key];
  };
  const list=slides.map((p,index)=>{
    if(edition)return edition.scenes[index];
    const count=p.figures?.length||0;
    const layout=p.layout||(p.profitBridge?'profitBridge':'feature');
    const isProfitBridge=layout==='profitBridge';
    assert.ok(p.profitBridge===undefined||isProfitBridge,'Keep a profit bridge in its full-width layout');
    const attribution=isProfitBridge?briefing.profitAttribution(p.profitBridge):null;
    if(isProfitBridge)assert.ok(isBriefing&&!count&&!p.readout,'Give the profit bridge the full chart area');
    const chapter=layout==='chapter',toc=layout==='toc';
    assert.ok(layoutOptions.has(layout),'Unsupported slide role '+layout);
    assert.ok(!p.chartFirst || ((layout==='result'||(style&&layout==='split'))&&count),'Chart-first layout requires a split with evidence');
    assert.ok(p.leadPlacement===undefined||(layout==='feature'&&p.leadPlacement==='below'),'A close lead belongs to a feature page');
    assert.ok(layout!=='closing'||style,'Closing layout requires a visual style');
    const number=String(index+1).padStart(2,'0');
    const eyebrow=p.eyebrow||'';
    let placement=p.chartFirst?' chart-first':p.leadPlacement==='below'?' lead-below':'';
    const kpis=(p.kpis||[]).map(kpi=>typeof kpi==='string'?metric(kpi):kpi);
    const repeated=typeof p.readout==='string'?metric(p.readout):null;
    const ratio=p.resultRatio;
    if(ratio!==undefined)assert.ok(layout==='result'&&!p.readout&&ratio&&Number.isFinite(ratio.part)&&ratio.part>=0&&
      Number.isFinite(ratio.total)&&ratio.total>0&&[ratio.partLabel,ratio.totalLabel,ratio.unit].every(word=>typeof word==='string'&&word.trim()),
    'A ratio result needs comparable amounts, labels, and a positive denominator');
    const readout=ratio?[briefing.read(ratio.part/ratio.total*100,1),'%']:
      repeated?[briefing.read(repeated.value,repeated.digits),repeated.unit]:p.readout;
    const readoutLabel=p.readoutLabel??(ratio?ratio.partLabel+'占'+ratio.totalLabel:'');
    assert.ok(p.readoutLabel===undefined||(readout&&typeof readoutLabel==='string'&&readoutLabel.trim()),
      'Label an actual page readout');
    if(layout==='result')assert.ok(isBriefing&&count===1&&Array.isArray(readout)&&String(readout[0]??'').trim()&&readoutLabel,
      'A result page pairs one figure with a labelled briefing readout');
    const fitReadout=layout==='result'?' style="--read-chars:'+String(readout[0]).length+
      ';--unit-chars:'+String(readout[1]??'').length+'"':'';
    const highlight=readout?'<p class="emphasis"'+fitReadout+'>'+h(readout[0])+'<small>'+h(readout[1]||'')+'</small>'+
      (readoutLabel?'<span class="readout-label">'+h(readoutLabel)+'</span>':'')+'</p>':'';
    const ratioBasis=ratio?'<dl class="result-basis">'+[[ratio.partLabel,ratio.part],[ratio.totalLabel,ratio.total]]
      .map(([label,value])=>'<div><dt>'+h(label)+'</dt><dd>'+h(briefing.read(value,2))+' '+h(ratio.unit)+'</dd></div>').join('')+'</dl>':'';
    const renderFigure=(f,position)=>{
      if(f.kind==='metricProof')return briefing.metricFigure(metric(f.metric),f);
      if(f.kind==='parallelChanges'){
        assert.ok(isBriefing&&layout==='feature'&&count===1,'Give both changes a full-width briefing figure');
        return '<figure class="ed-figure" data-geometry="parallelChanges"><figcaption><h2>'+h(f.title)+
          '</h2><p class="figure-unit">各项按自身尺度</p></figcaption>'+briefing.parallelChanges(f)+
          (f.note?'<p class="figure-note">'+h(f.note)+'</p>':'')+'</figure>';
      }
      if(isBriefing&&f.kind==='indexedTrend'&&f.leadReadouts){
        assert.ok(count===1&&layout==='feature','Give two lead readings a full-width figure');
        return '<figure class="ed-figure" data-geometry="indexedTrend" data-indexed-lead><figcaption><h2>'+
          h(f.title)+'</h2></figcaption>'+briefing.indexedCompare(f)+(f.note?'<p class="figure-note">'+h(f.note)+'</p>':'')+'</figure>';
      }
      if(isBriefing&&f.kind==='paired'&&(f.pairStyle==='direct'||(
        useRhythm&&layout==='feature'&&count===1&&f.pairStyle===undefined&&f.data?.length<=6&&
        f.labels?.length===2&&f.compareTo===undefined&&!f.percentAxis&&f.axisMax===undefined))){
        return '<figure class="ed-figure" data-geometry="paired" data-pair-projection><figcaption><h2>'+
          h(f.title)+'</h2></figcaption>'+([f.measure,f.unit].some(Boolean)?
          '<p class="figure-unit">'+h([f.measure,f.unit].filter(Boolean).join(' · '))+'</p>':'')+
          briefing.projectedPair(f)+(f.note?'<p class="figure-note">'+h(f.note)+'</p>':'')+'</figure>';
      }
      if(['targetGap','flowCompare','periodContributions','shareBalance'].includes(f.kind))return '<figure class="ed-figure" data-geometry="'+f.kind+'"><figcaption><h2>'+
        h(f.title)+'</h2></figcaption>'+briefing[f.kind](f)+(f.note?'<p class="figure-note">'+h(f.note)+'</p>':'')+'</figure>';
      const wideWaterfall=f.kind==='waterfall'&&((layout==='feature'&&count===1)||(story&&f[storyKey]));
      const wideGrowthComparison=isBriefing&&layout==='feature'&&count===1&&!f[storyKey];
      const compactTrend=isBriefing&&hasSupportingFigure&&position===1&&f.kind==='line'&&
        f.endLabels&&f.directNames&&f.series?.length===2&&f.series.every(([name])=>String(name).length<=7)&&
        (f.labels?.length??Infinity)<=8&&(f.dateTicks?.length??f.labels?.length)<=5&&
        !f.focusObservation&&!f.endGap&&!f.linkedPeriods&&!f.changeFocus;
      const compactBars=isBriefing&&hasSupportingFigure&&position===1&&f.kind==='bar'&&f.signed===true;
      const clearColumns=isBriefing&&f.kind==='years'&&count===1&&f.data?.length<=6&&
        f.data.every((row,i)=>String(Array.isArray(row)?row[0]:f.labels?.[i]??i+1).length<=14);
      const chart=plate({...f,id:'p'+number+'-'+f.id,wideWaterfall,wideGrowthComparison,briefingCompact:compactTrend||compactBars,
        periodKey:f.kind==='paired',visualIdentity:identity?'jee':f.visualIdentity});
      const lettering=compactTrend?'trend':clearColumns?'columns':'';
      return lettering?chart.replace(/^<figure /,'<figure data-projection-labels="'+lettering+'" '):chart;
    };
    const answers=p.figures?.some(figure=>figure.briefAnswer);
    if(answers)assert.ok(isBriefing&&layout==='feature'&&count===2&&!readout&&p.figures.every(f=>f.briefAnswer),
      'Two group answers need separate figures and no competing page readout');
    const hasSupportingFigure=p.figureComposition==='lead-support';
    assert.ok(p.figureComposition===undefined||(isBriefing&&layout==='feature'&&count===2&&!answers&&
      (hasSupportingFigure||p.figureComposition==='equal')),
    'A two-figure composition needs two complementary briefing figures');
    const figureRelation=p.figureRelation??(answers||hasSupportingFigure?'sequence':'compare');
    assert.ok(p.figureRelation===undefined||(isBriefing&&count===2&&
      ['sequence','compare'].includes(figureRelation)), 'Give two figures a sequence or comparison');
    const stagedPair=count===2&&figureRelation==='sequence'&&(useRhythm||hasSupportingFigure||p.figureRelation==='sequence');
    const solo=layout==='feature'&&count===1&&!p.figures[0][storyKey];
    const sharedBridge=isBriefing&&solo&&p.figures[0].kind==='waterfall'&&Array.isArray(p.figures[0].domain);
    const focusKinds=['bar','line','growthCompare','periodContributions','shareBalance'];
    const previous=slides[index-1];
    const compactFigure=solo&&focusKinds.includes(p.figures[0].kind)&&
      (!Array.isArray(p.figures[0].data)||p.figures[0].data.length<=7);
    const canFocus=compactFigure&&!(p.title.length>28 || (p.lead?.length??0)>88);
    const frame=p.briefingFrame??(useRhythm&&canFocus&&previous?.figures?.length===2?'focus':'full');
    assert.ok(p.briefingFrame===undefined||(isBriefing&&['full','focus','exhibit'].includes(frame)&&solo),
      'A briefing frame is for one unshared feature figure');
    let view=count?'<div class="slide-pictures '+(count>2?'quartet':count===2?'duet':'')+(answers?' grouped-answers':'')+
      (hasSupportingFigure?' lead-support':'')+'">'+p.figures.map((f,position)=>{
      let figure=renderFigure(f,position);
      if(f.briefAnswer){
        const {before,after,unit,digits=2}=f.briefAnswer;
        assert.ok([before,after].every(Number.isFinite)&&typeof unit==='string'&&unit.trim()&&
          Number.isInteger(digits)&&digits>=0&&digits<=8,'Use actual group amounts in the same unit');
        const gap=after-before;
        const value=(gap>0?'+':'')+briefing.read(gap,digits).replace(/^-/, '−');
        const result='<p class="answer-value"><strong>'+h(value)+'</strong><small>'+h(unit)+'</small></p>';
        assert.ok(figure.includes('</figcaption>'),'Give each answer a captioned figure');
        figure=figure.replace('</figcaption>',()=>result+'</figcaption>');
      }
      const attributes=(f.id?' data-evidence-figure="'+h(f.id)+'"':'')+
        (f[storyKey]?' data-story-key="'+h(f[storyKey])+'"':'');
      return attributes?figure.replace(/^<figure\b/,()=>'<figure'+attributes):figure;
    }).join('')+'</div>':'';
    if(attribution)view='<div class="slide-pictures">'+plate({
      ...attribution.figure,id:'profit-bridge-'+number
    })+'</div>';
    if(layout==='overview')view=briefing.overview(kpis,p.kpiGroups);
    if(layout==='evidencePair'){
      view=briefing.evidencePair(p.evidence,profile?.id);
      const [first,second]=p.evidence;
      if(first.part!==undefined && (first.totalLabel!==second.totalLabel || first.unit!==second.unit)){
        placement+=' separate-bases';
      }
    }
    const signedCover=signature&&layout==='cover';
    const openingFacts=p.openingFacts;
    assert.ok(openingFacts===undefined||(isBriefing&&layout==='cover'&&!signedCover&&!count&&
      !p.heroNumber&&!readout&&!kpis.length),
    'Use the two opening comparisons as the cover evidence');
    const storyPlate=signedCover||story&&count&&['cover','closing'].includes(layout);
    if(storyPlate)assert.ok((signedCover?count===0:count===1)&&!p.heroNumber,'Give a story cover or closing one lead figure');
    if(signedCover)view='<div class="slide-pictures">'+opening+'</div>';
    const wideFigureCover=p.coverComposition==='wide-figure';
    assert.ok(p.coverComposition===undefined||(wideFigureCover&&storyPlate&&layout==='cover'&&count===1),
      'A wide figure cover needs one lead figure on a story cover');
    const coverPhrases=storyPlate&&layout==='cover'&&!wideFigureCover&&p.title.includes('\n');
    const heading=coverPhrases?p.title.split('\n').map(line=>'<span class="story-phrase">'+h(line)+'</span>').join(''):
      identity||profile?.id?headline(p.title,p.figures||[],p.titlePhrases||[]):p.title.split('\n').map(h).join('<br>');
    if(!storyPlate&&(layout==='number'||layout==='closing'||(layout==='cover'&&p.heroNumber)))view=briefing.primaryNumber(p.heroNumber);
    if(openingFacts!==undefined)view=briefing.openingFacts(openingFacts);
    if(layout==='actions'){
      const baselines=p.reviewBaselines?.map(key=>metric(key));
      view=briefing.actions(p.actions,p.heroNumber,p.reviewMetric,baselines,p.actionLayout);
      if(signature&&p.signatureClose) view+='<aside class="signature-recall">'+require('./signature-proof.cjs')(spec.signature,true)+'</aside>';
    }
    if(layout==='reference')view=briefing.referenceTable(p.table)+
      (p.table.totalRow&&p.table.note?'<p class="reference-note">'+h(p.table.note)+'</p>':'');
    const nav=(p.links||[]).length?'<div class="chapter-links">'+p.links.map(([label,page])=>
      '<button type="button" data-go="'+(destinations[page-1]??page-1)+'">'+(toc?'<span>'+h(label)+'</span><span class="toc-page">'+
        h(String((destinations[page-1]??page-1)+1).padStart(2,'0'))+'</span>':h(label)+' ↗')+'</button>').join('')+'</div>':'';
    return '<section class="scene '+(chapter?'chapter':toc?'toc':'')+(!look&&!spec.direction&&p.tone==='dark'?' dark-scene':'')+'" data-label="'+h(p.title.replaceAll('\n',' '))+
      '"'+(stagedPair?' data-figure-sequence':'')+(frame!=='full'?' data-briefing-frame="'+frame+'"':'')+
      (sharedBridge?' data-shared-bridge':'')+
      (wideFigureCover?' data-cover-composition="wide-figure"':'')+
      ' data-layout="'+layout+'"'+(p.chain?' data-chain="'+p.chain+'" data-chain-step="'+p.period+'"':'')+' data-motion="'+(signedCover||openingFacts||count||isProfitBridge||layout==='evidencePair'||kpis.some(k=>k.proof)||
        (isBriefing&&(p.heroNumber||p.reviewMetric||(layout==='actions'&&p.actionLayout==='agenda')))||(style&&readout)?'active':'idle')+'"'+(index?' hidden':'')+'>'+
      '<div class="deck-mast"><strong>见数</strong>'+mastContext+'</div>'+
      '<div class="slide-spread '+layout+placement+'"><header class="slide-head'+(style&&readout?' with-readout':'')+'">'+(eyebrow?'<p class="minute">'+h(eyebrow)+'</p>':'')+
      '<h2'+(coverPhrases?' data-cover-phrases':'')+'>'+heading+'</h2>'+highlight+ratioBasis+(attribution?.readout||'')+(p.lead?'<p class="dek">'+(isBriefing?briefingLead(p.lead):h(p.lead))+'</p>':'')+
      '</header>'+view+nav+'</div>'+
      '<footer class="editorial-slide-footer"><span>'+h(p.foot??'')+'</span>'+
      (isBriefing?'<button type="button" class="page-overview" data-action="overview" title="打开页面总览" aria-label="页面总览，第 '+number+' 页，共 '+slides.length+' 页">'+
        number+' / '+slides.length+'</button>':'<span>'+number+' / '+slides.length+'</span>')+'</footer></section>';
  }).join('');
  const pageTurns='<nav class="page-turns" aria-label="翻页"><button type="button" data-action="prev" aria-label="上一页">‹</button>'+
    '<button type="button" data-action="next" aria-label="下一页">›</button></nav>';
  const sourceTable=spec.sourceTable?'<div class="source-data-table" tabindex="0" role="region" aria-label="数据原值">'+
    (spec.sourceTable.note?'<p>'+h(spec.sourceTable.note)+'</p>':'')+briefing.referenceTable(spec.sourceTable)+
    (spec.sourceTable.details??[]).map(table=>'<details><summary>'+h(table.title)+'</summary>'+
      (table.note?'<p>'+h(table.note)+'</p>':'')+briefing.referenceTable(table)+'</details>').join('')+'</div>':'';
  const footer='<div class="dockbar"><div class="dock" aria-label="放映控制"><button id="prev" data-action="prev">上一页</button>'+
    '<span id="count" class="step-count"></span><button id="next" data-action="next">下一页</button><button data-action="overview">总览</button>'+
    '<button data-action="full">全屏</button><button data-action="sources">来源</button></div></div>'+
    '<button class="peek" type="button" data-action="overview">总览</button><p class="visually-hidden" id="announcement" aria-live="polite"></p>'+
    '<dialog class="tray" id="overview"><header><h2>全套演示</h2><form method="dialog"><button>关闭</button></form></header><div class="gallery"></div></dialog>'+
    '<dialog class="tray" id="sources"><header><h2>数据出处</h2><form method="dialog"><button>关闭</button></form></header>'+
    (spec.provenance?'<p>'+h(spec.provenance)+'</p>':'')+sourceTable+(edition?.details||'')+
    (sources.length?'<ul class="source-links">'+sources.map(item=>'<li><a href="'+h(item.url)+'" target="_blank" rel="noopener">'+h(item.label)+'</a></li>').join('')+'</ul>':'')+'</dialog>';
  return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<title>'+h(title)+' · 见数</title><style>'+shapes.style+'\n'+css+styleCss+(spec.direction?asset('editorial-directions.css'):'')+
    (list.includes('data-axis-transition')?asset('axis-transition.css'):'')+
    (list.includes('data-rank-timeline')?asset('rank-timeline.css'):'')+
    (story?asset('feature-story.css'):'')+(signature?asset('signature-deck.css'):'')+
    (profile?.id?asset('deck-style-profiles.css'):'')+(profile?.motionId?asset('deck-motion-profiles.css'):'')+(identity?asset('jee-identity.css'):'')+
    (edition?asset('comparison-editions.css')+'\n'+asset('comparison-story.css'):'')+
    '\n:root{'+(identity&&!palette?jee.identityTokens:themeVars(palette||styleDefaults.palette||'ink-research'))+
    (profile?.timing?';--story-flight:'+profile.timing.flight+';--story-hold:'+profile.timing.hold+';--story-easing:'+profile.timing.easing:'')+
    '}</style></head><body class="deck'+(isBriefing||style?' briefing-deck':'')+'"'+(story?' data-presentation-look="feature-story"':'')+(signature?' data-signature':'')+(style?' data-visual-style="'+style+'"':'')+
    (profile?.id?' data-style-profile="'+profile.id+'"':'')+(profile?.motionId?' data-motion-profile="'+profile.motionId+'"':'')+(identity?' data-identity="jee"':'')+
    (look&&!identity?' data-topic="'+topic+'"':'')+' data-direction="'+h(spec.direction||'')+'" data-face="'+face+'" data-letter="standard"><div class="editorial-type">'+textControl()+'</div>'+
    '<main class="viewport"><div class="frame"><div class="stage" tabindex="-1">'+list+'</div>'+pageTurns+'</div></main>'+footer+(edition?.noScript||'')+
    '<script type="application/json" id="source-data">'+JSON.stringify(edition?.source||spec).replaceAll('<','\\u003c')+
    '</script><script>'+[scripts[0],shapes.motion,scripts[1],scripts[2],
      list.includes('data-evidence-window')?asset('editorial-window.js'):'',
     list.includes('data-axis-transition')?asset('axis-transition.js'):'',
     list.includes('data-rank-timeline')?asset('rank-timeline.js'):'',
     edition?asset('comparison-editions-motion.js')+'\n'+asset('comparison-continuity.js'):''].concat(story?[asset('feature-story.js')]:[]).join('\n')
      .replace(/<\/script/gi, m=>m.replace('/','\\/'))+'</script></body></html>';
}
if(require.main===module){
  const [input,out,flag,id]=process.argv.slice(2);
  assert.ok(input&&out,'node scripts/build_editorial_deck.cjs input.json deck.html [--id ID]');
  const source=JSON.parse(fs.readFileSync(input,'utf8'));
  const plan=Array.isArray(source)&&flag==='--id'?source.find(item=>item.id===id):source;
  assert.ok(plan&&!Array.isArray(plan),'Choose one plan with --id ID');
  fs.mkdirSync(path.dirname(out),{recursive:true});
  fs.writeFileSync(out,build(plan));
}
module.exports={build};

'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {build} = require('./build_editorial_report.cjs');
const {h} = require('./editorial-charts.cjs');
const {compile,headings} = require('./chart-combinations.cjs');
const {profiles} = require('../assets/report-style-profiles.json');
const styles={trend:'chronicle',scale:'signal',mix:'folio',change:'chronicle',spread:'survey'};
const alternateStyles={trend:'folio',scale:'survey',mix:'chronicle',change:'survey',spread:'chronicle'};
const safeJson = value => JSON.stringify(value).replaceAll('<','\\u003c');

function reportPlan(input, compiled, recipe, alternate=false) {
  const main=compiled.trace.get(recipe.main), side=compiled.trace.get(recipe.side);
  const [headline,...rest]=main.claim.split('。').filter(Boolean);
  const style=styles[recipe.intent];
  return {
    format:'report',evidenceSpread:true,reportStyle:alternate?alternateStyles[recipe.intent]:style,
    palette:profiles[style].palette,
    chapter:input.title,scope:headings[recipe.intent],title:headline,
    lead:rest.length?rest.join('。')+'。':input.periods[0]+' 至 '+input.periods.at(-1)+' · '+input.groups.join('、'),
    source:input.source,provenance:input.sourceLabel||input.note,
    heroChart:main.id,figures:[{...main.spec,evidenceFrame:true},{...side.spec,note:side.claim,evidenceFrame:true}],
    order:[[side.id,'feature'],...(input.note?[['@aside','数据范围',input.note]]:[])]
  };
}

const galleryCss = `
  .combo-picker{margin:16px 0 21px;padding:14px 0 17px;border-block:1px solid var(--line)}
  .combo-picker .pickers{display:grid;grid-template-columns:minmax(135px,.68fr) minmax(0,1fr) minmax(0,1fr);gap:13px}
  .combo-picker label>span{display:block;margin-bottom:5px;color:var(--muted);font-size:var(--small)}
  .combo-picker select{width:100%;min-width:0;padding:7px 10px;border:1px solid var(--line);background:var(--paper)}
  .combo-picker a{color:var(--accent)}
  .combo-charts{display:grid;grid-template-columns:minmax(0,1.22fr) minmax(0,.78fr);gap:30px;align-items:start}
  .combo-charts>figure[hidden]{display:none!important}
  .edition .combo-charts>figure{grid-column:auto;margin:0;min-width:0}
  #combo-message{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,.7fr);gap:30px;margin:0 0 15px;color:var(--muted)}
  #combo-message>p{margin:0}#combo-claim{color:var(--ink)}
  .combo-charts>figure[data-combo-role="side"] .plate{max-height:290px}
  [data-format="report"] .combo-charts>figure[data-geometry="heat"]{grid-column:1/-1}
  @media(max-width:900px){.combo-charts,#combo-message{grid-template-columns:minmax(0,1fr);gap:14px}}
  @media(max-width:550px){.combo-picker .pickers{grid-template-columns:minmax(0,1fr)}}
`;

const galleryClient = `
  (() => {
    const data=JSON.parse(document.getElementById('combo-data').textContent);
    const chooser=document.getElementById('combo-intent'), mainView=document.getElementById('combo-main'), choices=document.getElementById('combo-choice');
    const frame=document.querySelector('.spread'), claim=document.getElementById('combo-claim'), side=document.getElementById('combo-side');
    const figures=new Map([...frame.querySelectorAll(':scope > figure')].map(figure=>[figure.id,figure]));
    frame.classList.add('combo-charts');
    function activate(id) {
      const selected=data.recipes.find(recipe=>recipe.id===id);
      if(!selected)return;
      for(const [key,figure] of figures){
        figure.hidden=key!==selected.main&&key!==selected.side;
        figure.dataset.comboRole=key===selected.main?'main':key===selected.side?'side':'';
      }
      frame.append(figures.get(selected.main),figures.get(selected.side));
      claim.textContent=data.claims[selected.main];
      side.textContent=data.claims[selected.side];
      frame.dataset.recipe=id;
    }
    function populateChoices() {
      const candidates=data.recipes.filter(recipe=>recipe.intent===chooser.value&&recipe.main===mainView.value);
      choices.replaceChildren(...candidates.map(recipe=>new Option(data.names[recipe.side],recipe.id)));
      activate(choices.value);
    }
    function populateMain() {
      const ids=[...new Set(data.recipes.filter(recipe=>recipe.intent===chooser.value).map(recipe=>recipe.main))];
      mainView.replaceChildren(...ids.map(id=>new Option(data.names[id],id)));
      populateChoices();
    }
    chooser.addEventListener('change',populateMain);
    mainView.addEventListener('change',populateChoices);
    choices.addEventListener('change',()=>activate(choices.value));
    populateMain();
  })();
`;

function gallery(input, compiled){
  assert.ok(compiled.recipes.length,'No two independent compatible readings are available');
  const used=new Set(compiled.recipes.flatMap(recipe=>[recipe.main,recipe.side]));
  const views=compiled.views.filter(view=>used.has(view.id));
  const figures=views.map(view=>({...view.spec,evidenceFrame:true}));
  const modeOptions=Object.entries(headings).filter(([key])=>compiled.recipes.some(recipe=>recipe.intent===key))
    .map(([key,title])=>'<option value="'+key+'">'+h(title)+'</option>').join('');
  const ui='<section class="combo-picker" aria-label="图形组合选择"><div class="pickers">'+
    '<label><span>想先读什么</span><select id="combo-intent">'+modeOptions+'</select></label>'+
    '<label><span>主图</span><select id="combo-main"></select></label>'+
    '<label><span>补哪条证据</span><select id="combo-choice"></select></label></div></section>'+
    '<div id="combo-message" aria-live="polite"><p id="combo-claim"></p><p id="combo-side"></p></div>';
  return build({format:'report',title:'一组数据，多种读法',chapter:input.title,
    lead:views.length+' 个数据视图 · '+compiled.recipes.length+' 种主图与旁证组合',
    figures,source:input.source,provenance:input.note||input.sourceLabel,palette:'tidal',evidenceSpread:true})
    .replace('</head>','<style>'+galleryCss+'</style></head>')
    .replace('<div class="spread">',ui+'<div class="spread">')
    .replace('</body>','<script id="combo-data" type="application/json">'+safeJson({
      recipes:compiled.recipes,names:Object.fromEntries(views.map(view=>[view.id,view.title])),
      claims:Object.fromEntries(views.map(view=>[view.id,view.claim]))
    })+'</script><script>'+galleryClient+'</script></body>');
}

if(require.main===module){
  const [input,output,flag,value] = process.argv.slice(2);
  assert.ok(input&&output,'node scripts/build_combinations.cjs series.json explorer.html | series.json report.html --intent trend | series.json report.html --recipe <id> | series.json folder --drafts trend');
  assert.ok(flag===undefined||['--intent','--recipe','--drafts'].includes(flag),'Use --intent, --recipe or --drafts');
  const source=JSON.parse(fs.readFileSync(input,'utf8').replace(/^\uFEFF/,''));
  const compiled=compile(source);
  let html;
  if(flag==='--drafts'){
    const short=compiled.shortlist(value);
    assert.ok(short.length,'No compatible candidate for this reading');
    fs.mkdirSync(output,{recursive:true});
    for(const [i,recipe] of short.entries()){
      const plan=reportPlan(source,compiled,recipe,i===1);
      const name=path.join(output,'candidate-'+(i+1));
      fs.writeFileSync(name+'.json',JSON.stringify(plan,null,2)+'\n');
      fs.writeFileSync(name+'.html',build(plan));
    }
    fs.writeFileSync(path.join(output,'candidates.json'),JSON.stringify(short,null,2));
    console.log(short.length+' 个同题候选');
    return;
  }
  if(flag){
    const recipe=flag==='--intent'?compiled.shortlist(value)[0]:compiled.recipes.find(item=>item.id===value)
      ||Object.keys(headings).flatMap(intent=>compiled.shortlist(intent)).find(item=>item.id===value);
    assert.ok(recipe,'Select a compatible intent or a listed combination');
    html=build(reportPlan(source,compiled,recipe));
  }else html=gallery(source,compiled);
  fs.mkdirSync(path.dirname(output),{recursive:true});
  fs.writeFileSync(output,html);
  console.log(compiled.views.length+' 可用单图，'+compiled.recipes.length+' 个可运行组合');
}

module.exports = {reportPlan,gallery};

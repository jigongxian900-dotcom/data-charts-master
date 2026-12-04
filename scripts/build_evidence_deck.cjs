/* Jee Charts. Draw a 16:9 evidence presentation from a page plan. */
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const styles={
  briefing:{name:'朱印',use:'先看结果，再看幅度。适合商务演示与决策汇报。'},
  narrative:{name:'夜潮',use:'让观众跟上数据的变化。适合专题讲述与作品集。'},
  audit:{name:'经纬',use:'让数字、口径和分项对得上。适合复盘与决策质询。'},
};
const layouts={
  poster:{name:'问题封面',charts:['trend']},
  trajectory:{name:'证据轨迹',charts:['trend']},
  compare:{name:'一尺对照',charts:['bars']},
  bridge:{name:'起点、增量、结果',charts:['bridge']},
  parallel:{name:'同基期变化',charts:['paired']},
  rank:{name:'取舍排序',charts:['bars']},
  structure:{name:'构成剖面',charts:['share']},
  ledger:{name:'口径账页',charts:['ledger']},
  decision:{name:'行动收束',charts:[]},
};
const assets=name=>fs.readFileSync(path.join(root,'assets',name),'utf8');
const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const cn=new Intl.NumberFormat('zh-CN',{maximumFractionDigits:2});
const allowed=['int','number','rate','delta'];
function valueOf(fact){
  if(fact.format==='rate') return cn.format(fact.value)+'%';
  if(fact.format==='delta') return (fact.value>0?'+':'')+cn.format(fact.value);
  return cn.format(fact.value);
}
function headlineNumber(fact){
  if(fact.unit==='英镑'&&Math.abs(fact.value)>=100000){
    return {value:valueOf({...fact,value:fact.value/10000}),unit:'万英镑',exact:valueOf(fact)+' 英镑'};
  }
  return {value:valueOf(fact),unit:fact.format==='rate'?'':fact.unit,exact:valueOf(fact)};
}
function ensure(ok,msg){
  if(!ok)throw Error(msg);
}
function small(value,max){return typeof value==='string'&&value.trim().length>0&&value.length<=max}
function validate(spec){
  ensure(spec?.source&&small(spec.source.label,120)&&/^https:\/\/[^\s]+$/.test(spec.source.url),'source needs an HTTPS URL and a label');
  ensure(small(spec.source.note,1100),'source needs scope and units');
  ensure(small(spec.title,55),'title needs 1–55 characters');
  ensure(!!styles[spec.style||'narrative'],'style is unknown');
  ensure(spec.facts&&typeof spec.facts==='object'&&spec.charts&&typeof spec.charts==='object','facts and charts are required');
  for(const [key,f] of Object.entries(spec.facts)){
    ensure(/^[a-zA-Z0-9_-]+$/.test(key)&&Number.isFinite(f.value)&&allowed.includes(f.format)&&small(f.unit,22)&&small(f.label,49),'invalid fact: '+key);
    if(f.format==='int')ensure(Number.isInteger(f.value),'expected count: '+key);
    if(f.format==='rate')ensure(f.value>=0&&f.value<=100,'rate outside 0–100: '+key);
  }
  for(const [key,chart] of Object.entries(spec.charts)){
    const max={trend:14,bars:6,share:5,ledger:5,bridge:6,paired:6}[chart.kind];
    ensure(max,'unknown chart: '+key);
    ensure(Array.isArray(chart.rows)&&chart.rows.length>1&&chart.rows.length<=max,'invalid row count: '+key);
    ensure(chart.rows.every(row=>small(row.label,28)&&Object.hasOwn(spec.facts,row.fact)),'unknown row fact or long label: '+key);
    ensure(!chart.mark||chart.rows.some(r=>r.fact===chart.mark),'chart mark must occur in its rows: '+key);
    if(chart.interval!==undefined||chart.rows.some(row=>row.x!==undefined)){
      ensure(chart.kind==='trend'&&Number.isFinite(chart.interval)&&chart.interval>0&&
        chart.rows.every((row,i)=>Number.isFinite(row.x)&&(!i||row.x>chart.rows[i-1].x)),
      'dated trends need an interval and increasing row x values: '+key);
    }
    const values=chart.rows.map(r=>spec.facts[r.fact]);
    if(['trend','bars','share','bridge'].includes(chart.kind))
      ensure(new Set(values.map(f=>f.unit)).size===1,'one chart needs one unit: '+key);
    if(['trend','bars','share'].includes(chart.kind))
      ensure(values.every(f=>f.value>=0)&&values.some(f=>f.value>0),'chart expects nonnegative values and at least one positive: '+key);
    if(chart.kind==='bridge'){
      const after=values.at(-1).value;
      let total=values[0].value;
      ensure(values.length>=3&&total>=0&&values.slice(1,-1).every(f=>(total+=f.value)>=0)
        &&Math.abs(total-after)<1e-7&&values.some(f=>f.value>0),'bridge must reconcile to the ending value: '+key);
    }
    if(chart.kind==='paired'){
      ensure(values.length>=4&&values.length%2===0&&chart.periods?.length===2&&chart.periods.every(p=>small(p,12)),
        'paired chart needs two periods and two or three row pairs: '+key);
      ensure(values.every((f,i)=>i%2
        ? f.value>=0&&Number.isFinite(f.value/values[i-1].value)&&f.unit===values[i-1].unit&&chart.rows[i].label===chart.rows[i-1].label
        : f.value>0),'paired chart needs a positive baseline and the same measure within each pair: '+key);
    }
  }
  ensure(Array.isArray(spec.pages)&&spec.pages.length>=2&&spec.pages.length<=24,'provide 2–24 pages');
  ensure(spec.pages[0].layout==='poster'&&spec.pages.at(-1).layout==='decision','start with poster and end with decision');
  spec.pages.forEach((page,i)=>{
    const layout=layouts[page.layout],chart=spec.charts[page.chart];
    ensure(layout&&small(page.title,42)&&small(page.topic,20)&&small(page.note,100)&&Object.hasOwn(spec.facts,page.fact),'invalid page labels or primary fact on page '+(i+1));
    if(page.titleLines!==undefined){
      ensure(Array.isArray(page.titleLines)&&page.titleLines.length>=2&&page.titleLines.length<=3&&
        page.titleLines.every(s=>small(s,22))&&page.titleLines.join('')===page.title,
      'titleLines must reproduce the title: page '+(i+1));
    }
    if(page.layout==='decision'){
      ensure(!page.chart&&Array.isArray(page.actions)&&page.actions.length>=2&&page.actions.length<=3&&page.actions.every(x=>small(x,64)),'decision needs 2–3 short actions');
    }else ensure(chart&&layout.charts.includes(chart.kind),'unsupported chart/layout on page '+(i+1));
  });
  return spec;
}
const text=(x,y,label,cls='sm',anchor='start')=>`<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}">${esc(label)}</text>`;
const line=(x1,y1,x2,y2)=>`<line x1="${x1}" x2="${x2}" y1="${y1}" y2="${y2}" class="gloss"/>`;
const rect=(x,y,w,h,cls)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${cls}"/>`;
const dot=(x,y,r,cls)=>`<circle cx="${x}" cy="${y}" r="${r}" class="point ${cls}"/>`;
const beat=(cls,at,body)=>`<g class="${cls}" style="--at:${at}s">${body}</g>`;
const wrap=(w,h,alt,body)=>`<svg class="plot" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(alt)}">${body}</svg>`;
function plot(chart,facts,poster,hero){
  const rows=chart.rows.map(row=>({...row,value:facts[row.fact].value,display:valueOf(facts[row.fact])}));
  const alt=rows.map(row=>row.label+' '+row.display+' '+facts[row.fact].unit).join('；');
  const max=Math.max(...rows.map(x=>x.value));
  const selected=rows.findIndex(r=>r.fact===chart.mark);
  const mark=(i)=>i===selected;
  if(chart.kind==='trend'){
    const w=poster?770:1300,end=w-90,begin=56, baseline=354;
    const dated=chart.interval!==undefined;
    const position=i=>dated?(rows[i].x-rows[0].x)/(rows.at(-1).x-rows[0].x):i/(rows.length-1);
    const points=rows.map((r,i)=>[begin+(end-begin)*position(i),baseline-245*r.value/max]);
    const trace=points.map(([X,Y],i)=>{
      const joined=i&&(!dated||rows[i].x-rows[i-1].x<=chart.interval);
      return (joined?'L':'M')+X+' '+Y;
    }).join(' ');
    return wrap(w,455,alt,line(begin,baseline,end,baseline)+
      text(begin,425,'0 · '+facts[rows[0].fact].unit)+
      `<path class="evidence-line path-line" pathLength="1" d="${trace}"/>`+
      rows.map((r,i)=>{const [X,Y]=points[i];return `<g class="plot-pin" style="--arrival:${position(i).toFixed(4)}">`+dot(X,Y,mark(i)?10:5,mark(i)?'main':'data')+
        (mark(i)&&r.fact!==hero?text(X,Y-26,r.display,'major','middle'):'')+
        (!poster||i===0||i===rows.length-1||mark(i)?text(X,394,r.label,mark(i)?'label':'sm','middle'):'')+'</g>';
      }).join(''));
  }
  if(chart.kind==='bars'){
    const start=26,span=568,rowH=370/rows.length;
    return wrap(850,460,alt,rows.map((r,i)=>{
      const y=46+i*rowH,width=span*r.value/max,color=mark(i)?'main':'data';
      return text(start,y,r.label,mark(i)?'label':'sm')+
        beat('score-bar upper',.14+i*.15,
          rect(start,y+14,width,20,'broad-bar '+color)+rect(start,y+21,width,5,'slender-bar '+color))+
        beat('score-label',.14+i*.15,
          dot(start+width,y+23,6,'bar-dot '+color)+
          rect(start+width-1,y+12,2,22,'bar-tick '+color)+
          text(826,y+30,r.display,mark(i)?'read':'label','end'));
    }).join('')+text(start,443,'从 0 起 · '+facts[rows[0].fact].unit));
  }
  if(chart.kind==='bridge'){
    let current=0;
    const bars=rows.map((row,i)=>{
      const base=i===rows.length-1?0:current;
      current=base+row.value;
      return {row,base,end:current,x:60+1180*(i+.5)/rows.length};
    });
    const ceiling=Math.max(...bars.map(b=>Math.max(b.base,b.end)));
    const y=value=>351-276*value/ceiling;
    const width= Math.min(150,610/rows.length);
    const columns=line(60,351,1240,351)+text(35,359,'0','sm')+bars.map((bar,i)=>{
      const left=bar.x-width/2, barTop=y(Math.max(bar.base,bar.end)), height=Math.abs(y(bar.end)-y(bar.base));
      const link=i?line(bars[i-1].x+width/2,y(bars[i-1].end),left,y(bars[i-1].end)):'';
      const color=mark(i)?'main':i===0||i===bars.length-1?'data':'ink';
      const at=.07+i*.26;
      return text(bar.x,402,bar.row.label,'label','middle')+
        beat('bridge-rise'+(bar.row.value<0?' down':''),at,rect(left,barTop,width,height||1,color))+
        beat('bridge-note',at,text(bar.x,barTop-21,bar.row.display,mark(i)?'read':'label','middle')+link);
    }).join('')+text(1242,439,facts[rows[0].fact].unit,'sm','end');
    if(rows.length!==3)return wrap(1300,460,alt,columns);
    const [start,delta,end]=rows, yStart=y(start.value), yEnd=y(end.value), top=Math.min(yStart,yEnd);
    const slope=line(60,351,1220,351)+text(36,359,'0','sm')+
      `<path class="evidence-line path-line" d="M 166 ${yStart} L 903 ${yEnd}"/>`+
      `<g class="plot-pin" style="--arrival:0">${dot(166,yStart,9,'data')+text(166,yStart-27,start.display,'label','middle')}</g>`+
      `<g class="plot-pin" style="--arrival:1">${dot(903,yEnd,12,'main')+text(903,yEnd-30,end.display,'read','middle')+
        line(903,yEnd,1057,yEnd)+line(1020,yStart,1057,yStart)+rect(1053,top,4,Math.max(1,Math.abs(yEnd-yStart)),'main')+
        text(1075,top+Math.max(16,Math.abs(yEnd-yStart)/2)+8,delta.display,'label')}</g>`+
      text(166,402,start.label,'label','middle')+text(903,402,end.label,'label','middle')+text(1242,438,facts[start.fact].unit,'sm','end');
    const x=value=>359+615*value/ceiling;
    const reconciliation=line(x(0),76,x(0),349)+bars.map((bar,i)=>{
      const y=113+i*108, left=x(Math.min(bar.base,bar.end)), width=Math.abs(x(bar.end)-x(bar.base));
      return text(55,y+7,bar.row.label,'label')+
        beat('score-bar '+(bar.row.value<0?'paired-bar negative':'upper'),.10+i*.24,rect(left,y-5,Math.max(1,width),10,i===1?'main':'data'))+
        beat('score-label',.10+i*.24,text(1242,y+9,bar.row.display,i===1?'read':'label','end'))+
        (i===0?line(x(bar.end),y+8,x(bar.end),y+89):'');
    }).join('')+text(1242,429,facts[start.fact].unit,'sm','end');
    return wrap(1300,460,alt,
      '<g class="bridge-standard">'+columns+'</g><g class="bridge-slope">'+slope+'</g><g class="bridge-recon">'+reconciliation+'</g>');
  }
  if(chart.kind==='paired'){
    const pairs=rows.filter((_,i)=>i%2===0).map((before,i)=>{
      const after=rows[i*2+1];
      return {before,after,change:(after.value/before.value-1)*100};
    });
    const extent=Math.max(10,...pairs.map(p=>Math.abs(p.change)))*1.12;
    const baseline=805, x=change=>baseline+322*change/extent;
    const pairingAlt=pairs.map(({before,after})=>before.label+' '+chart.periods[0]+' '+before.display+' '+facts[before.fact].unit+
      '，'+chart.periods[1]+' '+after.display+' '+facts[after.fact].unit).join('；');
    return wrap(1300,450,pairingAlt,text(57,55,chart.periods.join(' → ')+' · '+chart.periods[0]+'为基期','sm')+
      text(baseline,55,'0%','sm','middle')+line(baseline,80,baseline,395)+pairs.map((p,i)=>{
        const y=131+i*101, end=x(p.change), left=Math.min(baseline,end), width=Math.abs(end-baseline);
        const color=p.after.fact===chart.mark?'main':'data';
        const change=(p.change>0?'+':'')+cn.format(p.change)+'%';
        const label=p.before.display+' → '+p.after.display+' '+facts[p.after.fact].unit;
        return text(57,y-15,p.before.label,'label')+text(57,y+24,label,'sm')+
          beat('score-bar paired-bar '+(p.change<0?'negative':'upper'),.1+i*.22,rect(left,y-7,width,14,color))+
          beat('score-label',.1+i*.22,dot(end,y,10,color)+text(end+(p.change>=0?21:-21),y+10,change,'read',p.change>=0?'start':'end'));
      }).join(''));
  }
  if(chart.kind==='share'){
    const total=rows.reduce((sum,x)=>sum+x.value,0),start=74,w=1152,y=163;
    let cursor=start;
    return wrap(1300,445,alt,rows.map((r,i)=>{
      const width=w*r.value/total,x=cursor;
      cursor+=width;
      return beat('score-bar upper',.17+i*.20,rect(x,y,width,83,mark(i)?'main':i%2?'context':'data'));
    }).join('')+rows.map((r,i)=>{
      const x=74+i*(1152/rows.length);
      return beat('score-label',.17+i*.20,text(x,331,r.label,'label')+
        text(x,381,r.display+' '+facts[r.fact].unit,'read'));
    }).join('')+text(start,108,'全体 · '+cn.format(total)+' '+facts[rows[0].fact].unit,'sm'));
  }
  return wrap(1300,435,alt,rows.map((r,i)=>{
    const y=72+i*70;
    return line(57,y+26,1244,y+26)+beat('receipt',.17+i*.22,text(60,y,r.label,'label')+
      text(1241,y,r.display+' '+facts[r.fact].unit,mark(i)?'read':'label','end'));
  }).join(''));
}
function assemble(input){
  const spec=validate(input), initial=spec.style||'narrative';
  const scenes=spec.pages.map((p,i)=>{
    const f=spec.facts[p.fact],chart=spec.charts[p.chart];
    const hero=headlineNumber(f);
    const note=p.note;
    const mark=chart?.rows.findIndex(row=>row.fact===chart.mark)??0;
    const offset=chart?.kind==='bars'?(.20+.15*Math.max(0,mark)):chart?.kind==='share'?(.23+.20*Math.max(0,mark)):.24;
    const arrival=chart?.kind==='trend'&&mark>=0
      ? (chart.interval!==undefined ? (chart.rows[mark].x-chart.rows[0].x)/(chart.rows.at(-1).x-chart.rows[0].x)
        : mark/(chart.rows.length-1))
      : 1;
    const at=p.layout==='decision'?'.2s':p.layout==='ledger'?'.87s':
      chart?.kind==='trend'?`calc(.18s + var(--slow) * ${arrival.toFixed(4)})`:
      chart?.kind==='bridge'?`${(.63+.26*Math.max(0,mark)).toFixed(2)}s`:`calc(${offset.toFixed(2)}s + var(--slow))`;
    const chartHtml=chart?'<div class="chart-area">'+plot(chart,spec.facts,p.layout==='poster',p.fact)+'</div>':'<div class="actions">'+p.actions.map(step=>'<p>'+esc(step)+'</p>').join('')+'</div>';
    const title=p.titleLines?p.titleLines.map(part=>'<span>'+esc(part)+'</span>').join(''):esc(p.title);
    return `<section class="scene scene-${p.layout}" data-layout="${p.layout}" data-motion="evidence" data-page="${i+1}" data-label="${esc(p.title)}" data-tone="${['ledger','structure','decision'].includes(p.layout)?'counter':'paper'}"${i?' hidden':''}>`+
      `<header class="page-head"><p class="topic">${esc(p.topic)}</p><h2>${title}</h2><p class="note">${esc(note)}</p></header>`+
      `<div class="dominant headline-data" data-primary="${esc(p.fact)}" title="${esc(hero.exact)}" style="--fact-at:${at};--digit-count:${hero.value.length}"><b>${esc(hero.value)}</b><span>${esc([hero.unit,f.label].filter(Boolean).join(' · '))}</span></div>`+
      chartHtml+`<footer class="frame-foot"><span>${esc(spec.source.label)}</span><time>${String(i+1).padStart(2,'0')} / ${spec.pages.length}</time></footer></section>`;
  }).join('');
  const choices=Object.entries(styles).map(([id,item])=>`<button type="button" data-design="${id}" aria-pressed="${id===initial}">${item.name}</button>`).join('');
  const switcher='document.addEventListener("click",event=>{const button=event.target.closest("[data-design]");if(!button)return;document.body.dataset.style=button.dataset.design;document.querySelectorAll("[data-design]").forEach(el=>el.setAttribute("aria-pressed",String(el===button)));const scene=document.querySelector(".stage > .scene:not([hidden])");document.querySelector(".viewport").style.setProperty("--stage-surround",getComputedStyle(scene).backgroundColor);});';
  const help=`<dialog class="tray" id="sources"><header><h2>数据与版式</h2><form method="dialog"><button>关闭</button></form></header><p>${esc(spec.source.note)}</p><a href="${esc(spec.source.url)}">${esc(spec.source.label)}</a><div class="style-choices" aria-label="视觉风格">${choices}</div></dialog>`;
  const nav='<nav class="dockbar"><div class="dock"><button id="prev" data-action="prev" aria-label="上一页">←</button><span id="count"></span><button id="next" data-action="next" aria-label="下一页">→</button><button data-action="overview">总览</button><button data-action="replay">重播</button><button id="auto" data-action="auto">连播</button><button data-action="sources">数据与版式</button><button data-action="full">全屏</button></div></nav>';
  const shell='<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+esc(spec.title)+'</title>';
  return shell+'<style>'+assets('presentation-stage.css')+assets('evidence-deck.css')+'</style></head><body class="kit" data-style="'+initial+'">'+
    '<main class="viewport"><div class="frame"><div class="stage" tabindex="-1">'+scenes+'</div></div></main>'+
    '<span class="visually-hidden" id="announcement" aria-live="polite"></span><button class="peek" data-action="overview">总览</button>'+nav+
    '<dialog class="tray" id="overview"><header><h2>演示总览</h2><form method="dialog"><button>关闭</button></form></header><div class="gallery"></div></dialog>'+help+
    '<script type="application/json" id="page-plan">'+JSON.stringify(spec).replaceAll('<','\\u003c')+'</script>'+
    '<script>'+assets('presentation-stage.js')+'\n'+switcher+'</script></body></html>\n';
}
if(require.main===module){
  try{
    const [input,output]=process.argv.slice(2);
    ensure(input&&output,'usage: node build_evidence_deck.cjs input.json output.html');
    const spec=JSON.parse(fs.readFileSync(input,'utf8').replace(/^\uFEFF/,''));
    fs.mkdirSync(path.dirname(path.resolve(output)),{recursive:true});
    fs.writeFileSync(output,assemble(spec));
    console.log(JSON.stringify({pages:spec.pages.length,style:spec.style||'narrative',output}));
  }catch(e){console.error(e.message);process.exitCode=1}
}
module.exports={styles,layouts,validate,assemble,valueOf};

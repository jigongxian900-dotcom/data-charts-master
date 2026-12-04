"use strict";
const $=id=>document.getElementById(id);
const library=JeeVisual;
const palette=JSON.parse($("palette-data").textContent);
const data=JSON.parse($("business-data").textContent);
const mode=document.body.dataset.format;
const state=library.defaults(palette,data.readingTask??(mode==="brief"?"result":"process"));
const period=data.periods[0],prior=data.periods[1];
const main=$("main");
const motionPreference=matchMedia("(prefers-reduced-motion: reduce)");
const peak=Math.max(...period.dailyPeak),delta=peak-period.limit;
const snapshotTotal=period.sites.reduce((sum,site)=>sum+site.actual,0);
const snapshotDelta=snapshotTotal-period.limit;
const overAllocation=period.sites.reduce((sum,site)=>sum+Math.max(site.actual-site.allocation,0),0);
const pct=(part,total)=>(100*part/total).toFixed(1);
const avail=pct(period.availability.online,period.availability.planned);
const share=pct(period.energy.offPeak,period.energy.total);
const revenue=period.dailyRevenue.reduce((a,b)=>a+b,0);
const beforeRevenue=prior.dailyRevenue.reduce((a,b)=>a+b,0);
const mainTitle=delta>0?"先错峰，再加推":"先核对各站余量";
const coverTitle=delta>0?"<span>先错峰，</span><span>再加推</span>":mainTitle;
const thesis=delta>0?`五站峰值 ${peak} kW，超过总上限 ${delta} kW。先调峰时用电，再决定是否全场加推优惠。`:
  `五站峰值 ${peak} kW，总上限 ${period.limit} kW。核对站点配额后再决定优惠范围。`;
const stamp="2026 年 · "+period.label+" · "+data.scope;
const captions={
  capacity:period.snapshot+" · 五站同时点实测。",
  trend:"逐日峰值；虚线为五站总上限。",
  sites:period.snapshot+" · 同一时点，五站实际与各自配额之差。",
  targets:"可用率按排班枪位小时计算。非峰占比按全部充电量计算，目标 "+period.offPeakGoal+"%。"
};
const chapters=[
  ["cover","本周判断"],
  ["trend","峰值变化"],
  ["sites","场站配额"],
  ["targets","运营背景"],
  ["actions","处理与复核"]
];
let current=0,observer=null,queue=0,focusedSite="";

function escape(value){
  return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
}
const graphic=(kind,title,compact=false)=>`<figure class="plate" data-picture="${kind}">
  ${title?`<h3>${escape(title)}</h3>`:""}${library.picture(kind,period,state.style,{compact})}
  <figcaption>${escape(captions[kind])}</figcaption></figure>`;
function metrics(){
  return `<div class="metric-band">
    <div class="metric"><span class="label">收费收入</span><strong>${(revenue/10000).toFixed(2)}<small>万</small></strong><span class="minor">较上周 +${((revenue-beforeRevenue)/10000).toFixed(2)} 万</span></div>
    <div class="metric"><span class="label">设备可用率</span><strong>${avail}<small>%</small></strong><span class="minor">${period.availability.online.toLocaleString("zh-CN")} / ${period.availability.planned.toLocaleString("zh-CN")} 枪位小时</span></div>
    <div class="metric"><span class="label">非峰充电量占比</span><strong>${share}<small>%</small></strong><span class="minor">目标 ${period.offPeakGoal}%</span></div>
  </div>`;
}
function actions(){
  return `<ol class="decision-list">
    <li><h3>先检查北园、会展站</h3><p>场站运营核对功率限制和实际峰时排队。</p></li>
    <li><h3>把优惠放在非峰</h3><p>活动运营先采用非峰时段优惠，保留本周非峰充电量基线。</p></li>
    <li><h3>下周复核</h3><p>五站峰值以 ${period.limit} kW 为上限，逐站对回当时的配额和实际值。</p></li>
  </ol>`;
}
function shortPage(){
  return `<article aria-label="园区充电周报一页简报">
    <header class="lead brief-hero">
      <div><p class="period">${escape(stamp)}</p><h1>${mainTitle}</h1><p>${thesis}</p></div>
      <div class="key-stat"><div class="label">峰值 / kW</div><strong>${peak}</strong><div class="label">上限 ${period.limit} kW</div></div>
    </header>
    <div class="duet">${graphic("trend","峰值在哪天越线",true)}${graphic("sites","同一峰时，哪些场站超配",true)}</div>
    <div class="action-line"><strong>下周复核</strong><p>场站运营核对北园和会展站的峰时限制。优惠先放非峰，下一周以五站总峰值 ${period.limit} kW 为复核上限。</p></div>
    ${metrics()}
  </article>`;
}
function longPage(){
  return `<article aria-label="园区充电连续周报">
    <header id="cover" class="cover">
      <div><p class="period">${escape(stamp)}</p><h1>${coverTitle}</h1><p class="supporting">${thesis}</p></div>
      ${graphic("trend","五站每日峰值")}
    </header>
    <nav class="chapters" aria-label="报告章节">
      <a href="#sites">场站配额</a><a href="#targets">运营背景</a><a href="#actions">处理与复核</a><button type="button" data-open-detail>查每日原值</button>
    </nav>
    <section id="sites" class="chapter">
      <div class="chapter-split">
        <div><h2>北园、会展站同一峰时超配</h2><p class="explanation">北园超 8 kW、会展站超 5 kW，其余三站合计低于配额 5 kW。</p>${graphic("sites","实际功率与配额差额")}
          <div class="site-tools"><label>查单站 <select id="site-focus"><option value="">五站概览</option>${period.sites.map(site=>`<option value="${escape(site.id)}">${escape(site.name)}</option>`).join("")}</select></label><output id="site-reading" for="site-focus" aria-live="polite"></output></div></div>
        <aside><h3>五站合计差额</h3><div class="poster-value">${delta>0?"+":""}${delta}<small>kW</small></div><p>下周复核五站合计是否回到 ${period.limit} kW 以内。</p></aside>
      </div>
    </section>
    <section id="targets" class="chapter">
      <h2>优惠优先放在非峰时段</h2><p class="explanation">本周非峰充电量占比 ${share}%，离 ${period.offPeakGoal}% 目标差 ${(period.offPeakGoal-Number(share)).toFixed(1)} 个百分点。</p>
      ${metrics()}
      <div class="chapter-split" style="margin-top:12px">
        ${graphic("targets","可用率与非峰占比")}
        <div class="profit-note"><h3>收入与用电分开看</h3><p>收入较上周增加 ${((revenue-beforeRevenue)/10000).toFixed(2)} 万。现有数据可以对照收入与负荷，优惠效果仍需按试行时段复核。</p></div>
      </div>
    </section>
    <section id="actions" class="chapter">
      <h2>先调峰时限制，再复核优惠</h2>${actions()}
    </section>
  </article>`;
}
function slideContent(){
  return [
    `<div class="stage-cover"><div><p class="period">${escape(stamp)}</p><h1>${coverTitle}</h1><p>${delta>0?"优惠先放非峰。五站峰时用电回到总上限以内，再评估全场加推。":thesis}</p></div>
      <div class="cover-proof"><p class="small">峰时实测与总上限之差 / kW</p><div class="poster-value">${snapshotDelta>0?"+":""}${snapshotDelta}</div>${graphic("capacity","")}</div></div>`,
    `<h2>11 月 15 日越过总上限</h2><p>${period.snapshot} 达到 ${peak} kW，超过上限 ${delta} kW。</p>${graphic("trend","每日峰值",true)}`,
    `<div class="stage-evidence"><div><h2>先处理北园<br>与会展站</h2><div class="poster-value">+${overAllocation}<small>kW</small></div><p>两站合计超配。其他三站合计余 5 kW。</p></div>${graphic("sites","同一峰时站点差额",true)}</div>`,
    `<h2>把优惠放在非峰</h2>${metrics()}${graphic("targets","运营读数",true)}`,
    `<h2>下周以 420 kW 为复核上限</h2>${actions()}`
  ];
}
function deck(){
  const slides=slideContent().map((content,i)=>`<section class="slide" id="slide-${i+1}" ${i===current?"":"hidden"}>
      ${content}<div class="stage-mark"><span>${escape(period.label)}</span><span>${chapters[i][1]} · ${i+1} / ${chapters.length}</span></div></section>`).join("");
  return `<div class="stage-wrap">
    <div class="stage-tools"><label>跳到 <select id="jump">${chapters.map((chapter,i)=>`<option value="${i}">${chapter[1]}</option>`).join("")}</select></label>
      <div class="stage-buttons"><button id="previous">上一页</button><span id="slide-counter" aria-live="polite"></span><button id="next">下一页</button><button id="repeat">重看本页</button><button id="project" aria-pressed="false">放映</button></div>
    </div>
    <div class="stage" aria-label="园区充电周报 16:9">${slides}</div>
  </div>`;
}

function animateVisible(){
  if(mode==="slides"){
    const figure=document.querySelector(".slide:not([hidden]) [data-picture]");
    if(figure)library.play(figure);
  }else if(mode==="brief"){
    const figures=[...main.querySelectorAll("[data-picture]")];
    library.play(figures[0]);
    clearTimeout(queue);
    if(!motionPreference.matches)queue=setTimeout(()=>library.play(figures[1]),state.style==="story"?1530:870);
  }else if("IntersectionObserver" in window){
    observer=new IntersectionObserver(entries=>{
      const visible=entries.filter(entry=>entry.isIntersecting&&entry.intersectionRatio>=.5)
        .sort((a,b)=>b.intersectionRatio-a.intersectionRatio);
      if(!visible.length)return;
      playReportFigure(visible[0].target);
    },{threshold:[.5,.84]});
    main.querySelectorAll("[data-picture]").forEach(node=>observer.observe(node));
  }
}
function playReportFigure(figure){
  if(!figure)return;
  observer?.unobserve(figure);
  if(motionPreference.matches)return;
  library.settle(main);
  library.play(figure);
}
function stageNavigation(){
  const slides=[...document.querySelectorAll(".slide")];
  function changeSlide(next,animate=true){
    if(next<0||next>=slides.length)return;
    library.settle(main);
    current=next;
    slides.forEach((slide,i)=>{slide.hidden=i!==current});
    $("jump").value=String(current);
    $("slide-counter").textContent=(current+1)+" / "+slides.length;
    $("previous").disabled=current===0;
    $("next").disabled=current===slides.length-1;
    $("repeat").disabled=!slides[current].querySelector("[data-picture]");
    if(animate)animateVisible();
  }
  $("previous").onclick=()=>changeSlide(current-1);
  $("next").onclick=()=>changeSlide(current+1);
  $("repeat").onclick=()=>changeSlide(current);
  $("jump").onchange=e=>changeSlide(Number(e.target.value));
  $("project").onclick=()=>setProjection(!document.body.hasAttribute("data-projecting"));
  changeSlide(current,false);
}
function setProjection(active){
  document.body.toggleAttribute("data-projecting",active);
  const control=$("project");
  control.setAttribute("aria-pressed",String(active));
  control.textContent=active?"退出放映":"放映";
  control.focus({preventScroll:true});
}
function showSite(){
  const chart=$("sites").querySelector("[data-picture]");
  for(const row of chart.querySelectorAll("[data-site-highlight]"))row.toggleAttribute("data-active",row.dataset.siteHighlight===focusedSite);
  const site=period.sites.find(item=>item.id===focusedSite);
  $("site-reading").textContent=site?`${site.name}实测 ${site.actual} kW · 配额 ${site.allocation} kW · 差额 ${site.actual>=site.allocation?"+":""}${site.actual-site.allocation} kW`:"同一时点 · 五站同轴比较";
}
function buildContent(){
  const visible=mode==="report"?[...main.querySelectorAll("header[id],section[id]")].find(node=>node.getBoundingClientRect().bottom>100):null;
  const restore=visible?{id:visible.id,top:visible.getBoundingClientRect().top}:null;
  observer?.disconnect();observer=null;
  clearTimeout(queue);library.settle(main);
  main.innerHTML=mode==="brief"?shortPage():mode==="report"?longPage():deck();
  if(mode==="slides")stageNavigation();
  if(mode==="report"){
    $("site-focus").value=focusedSite;
    $("site-focus").onchange=event=>{focusedSite=event.target.value;showSite()};
    showSite();
  }
  if(restore){
    const next=$(restore.id);
    window.scrollBy(0,next.getBoundingClientRect().top-restore.top);
  }
  for(const button of main.querySelectorAll("[data-open-detail]"))button.onclick=()=>openDetails(button);
  for(const anchor of main.querySelectorAll(".chapters a"))anchor.onclick=event=>{
    const figure=$(event.currentTarget.hash.slice(1))?.querySelector("[data-picture]");
    requestAnimationFrame(()=>{
      if(figure?.isConnected)playReportFigure(figure);
    });
  };
  animateVisible();
}
function applyAppearance(){
  library.apply(palette,state);
  document.querySelector(".signature").href=library.link("../../catalog.html",state);
  for(const anchor of document.querySelectorAll("[data-route]")){
    anchor.href=library.link(anchor.dataset.route+".html",state);
    if(anchor.dataset.route===mode)anchor.setAttribute("aria-current","page");
  }
}
function selectMenu(control,items,value){
  control.replaceChildren(...items.map(([id,name])=>new Option(name,id)));
  control.value=value;
}
selectMenu($("theme"),palette.map(item=>[item.id,item.name]),state.theme);
selectMenu($("style"),[["","自动选用"+library.styles[state.autoStyle]],...Object.entries(library.styles)],state.styleOverride??"");
function rememberView(){
  history.replaceState(null,"",library.link(location.href,state));
}
$("theme").onchange=e=>{state.theme=e.target.value;applyAppearance();rememberView()};
$("style").onchange=e=>{
  const previous=state.style;
  state.styleOverride=e.target.value||null;
  applyAppearance();
  rememberView();
  if(state.style!==previous)buildContent();
};

const dialog=$("data-dialog");
let openedBy;
function openDetails(button){openedBy=button;dialog.showModal()}
$("data-open").onclick=()=>openDetails($("data-open"));
$("data-close").onclick=()=>dialog.close();
dialog.addEventListener("close",()=>openedBy?.focus({preventScroll:true}));
const rows=period.dates.map((day,i)=>`<tr><td>${escape(day)}</td><td>${period.dailyPeak[i]}</td><td>${period.dailyRevenue[i]}</td></tr>`).join("");
const stations=period.sites.map(site=>`<tr><td>${escape(site.name)}</td><td>${site.actual}</td><td>${site.allocation}</td><td>${site.actual-site.allocation}</td></tr>`).join("");
$("data-detail").innerHTML=`<p class="caption">${escape(stamp)} · 合成样例</p>
  <div class="table-wrap"><table><caption>逐日观测</caption><thead><tr><th scope="col">日期</th><th scope="col">峰值 / kW</th><th scope="col">收费收入 / 样例金额单位</th></tr></thead><tbody>${rows}</tbody></table>
  <table><caption>${escape(period.snapshot)} · 五站同一时点</caption><thead><tr><th scope="col">场站</th><th scope="col">实测 / kW</th><th scope="col">配额 / kW</th><th scope="col">差额 / kW</th></tr></thead><tbody>${stations}</tbody></table></div>
  <p class="caption">可用率分子 ${period.availability.online}、分母 ${period.availability.planned} 枪位小时。非峰充电量 ${period.energy.offPeak}、全部充电量 ${period.energy.total} kWh。</p>`;
$("download").onclick=()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
  const a=document.createElement("a");a.href=url;a.download="园区充电周报原值.json";a.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
};
document.addEventListener("keydown",e=>{
  if(mode!=="slides"||dialog.open||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==="Escape"&&document.body.hasAttribute("data-projecting")){setProjection(false);return}
  if(e.target.closest("select,input,textarea"))return;
  const commands={ArrowRight:"next",PageDown:"next",ArrowLeft:"previous",PageUp:"previous",r:"repeat",R:"repeat"};
  if(commands[e.key]){e.preventDefault();$(commands[e.key]).click()}
  if(e.key==="Home"||e.key==="End"){
    e.preventDefault();$("jump").value=String(e.key==="Home"?0:chapters.length-1);$("jump").dispatchEvent(new Event("change"));
  }
});
motionPreference.addEventListener("change",event=>{if(event.matches)clearTimeout(queue)});
addEventListener("beforeprint",()=>clearTimeout(queue));
$("source-note").textContent="来源："+data.source+" · "+period.label+"。";
applyAppearance();
buildContent();

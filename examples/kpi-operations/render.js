"use strict";
const source=JSON.parse(document.getElementById("source").textContent);
const $=id=>document.getElementById(id);
const whole=new Intl.NumberFormat("zh-CN",{maximumFractionDigits:0});
const one=new Intl.NumberFormat("zh-CN",{maximumFractionDigits:1});
const sum=numbers=>numbers.reduce((a,b)=>a+b,0);
const round1=value=>Math.round(value*10)/10;
const signed=(value,formatted=one)=> (value>0?"+":"")+formatted.format(value);
const money=value=>(value/10000).toFixed(2);
const rate=(part,total)=>round1(part/total*100);
const modes={priority:"异常优先",overview:"同排监测",drill:"诊断拆解"};
const preference=matchMedia("(prefers-reduced-motion: reduce)");
let periodIndex=0,manualMode=null,activeEffects=[];

function escapeText(value){
  return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
}
function line(x1,y1,x2,y2,cls="scale"){
  return `<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
}
function label(x,y,value,align="start"){
  return `<text x="${x}" y="${y}" text-anchor="${align}">${escapeText(value)}</text>`;
}
function shape(x,y,width,height,cls){
  return `<rect class="${cls}" x="${x}" y="${y}" width="${Math.max(width,0)}" height="${Math.max(height,0)}"/>`;
}
function circle(x,y,r,cls="point"){
  return `<circle class="${cls}" cx="${x}" cy="${y}" r="${r}"/>`;
}
function graphic(title,axis,marks,w=330,h=66,anchor=""){
  return `<svg viewBox="0 0 ${w} ${h}" class="chart" role="img" aria-label="${escapeText(title)}">${axis}<g data-evidence>${marks}</g>${anchor}</svg>`;
}
function spark(values,{min=0,max=Math.max(...values),guard=null,name,labels,large=false}){
  const w=large?525:330,h=large?132:64,left=large?33:13,right=w-(large?42:13);
  const bottom=h-21,top=large?12:5;
  const x=i=>left+i*(right-left)/(values.length-1);
  const y=v=>bottom-(v-min)/(max===min?1:max-min)*(bottom-top);
  let axis=line(left,bottom,right,bottom);
  if(guard!==null)axis+=line(left,y(guard),right,y(guard),"guide")+
    label(right+4,y(guard)+3,guard);
  if(labels)labels.forEach((day,i)=>{axis+=label(x(i),h-5,day,"middle")});
  const d=values.map((v,i)=>(i===0?"M":"L")+x(i)+","+y(v)).join(" ");
  const peak=values.indexOf(Math.max(...values));
  const marks=`<path d="${d}" class="signal"/>`+values.map((v,i)=>large&&i===peak?"":circle(x(i),y(v),i===values.length-1?4.6:2.8)).join("");
  const anchor=large?`<g data-anchor="peak-value">${circle(x(peak),y(values[peak]),5)}${label(x(peak)-8,y(values[peak])-6,values[peak],"end")}</g>`:"";
  return graphic(name,axis,marks,w,h,anchor);
}
function microBars(values,name){
  const max=Math.max(1,...values),baseline=52,band=44;
  const axis=line(10,baseline,321,baseline);
  const marks=values.map((v,i)=>shape(13+i*band,baseline-v/max*44,27,v/max*44,i===values.length-1?"fill-main":"fill-soft")).join("");
  return graphic(name,axis,marks);
}
function paired(value,reference,min,max,name,suffix="",targetLabel="基准"){
  const x=v=>16+(v-min)/(max-min)*296;
  const left=x(value), right=reference===null?null:x(reference);
  const axis=line(x(min),25,x(max),25)+label(x(min),50,one.format(min)+suffix,"middle")+label(x(max),50,one.format(max)+suffix,"middle");
  const marks=(right===null?"":line(left,25,right,25,"signal")+circle(right,25,4.5,"dotref"))+circle(left,25,5);
  return graphic(name+(reference===null?"":"，"+targetLabel+one.format(reference)+suffix),axis,marks,330,55);
}
function comparisonBars(actual,target,name){
  const max=Math.max(actual,target)*1.16,x=v=>14+v/max*304;
  return graphic(name,line(14,6,14,53),shape(14,9,x(target)-14,13,"fill-soft")+
    shape(14,30,x(actual)-14,13,"fill-main")+label(x(target)+4,20,target)+label(x(actual)+4,42,actual),330,52);
}
function deviation(value,limit,name){
  const x=165+Math.min(Math.abs(value)/limit,1)*145*(value<0?-1:1);
  return graphic(name,line(20,25,311,25)+line(165,9,165,40,"guide")+label(165,52,"0","middle"),
    shape(Math.min(x,165),17,Math.abs(x-165),16,value>0?"fill-main":"fill-other")+label(x+(value>=0?5:-5),14,signed(value),value>=0?"start":"end"),330,59);
}
function shareRing(share){
  return graphic("非峰占总充电量 "+share+"%",
    `<circle cx="87" cy="36" r="24" fill="none" stroke="var(--rule)" stroke-width="8"/>`,
    `<circle cx="87" cy="36" r="24" fill="none" stroke="var(--accent)" stroke-width="8"
        pathLength="100" stroke-dasharray="${share} 100" transform="rotate(-90 87 36)"/>`+
        label(122,37,"占全部充电量"),240,74);
}
function shareBar(share,goal){
  const axis=shape(15,17,300,14,"fill-soft")+line(15+goal*3,12,15+goal*3,45,"guide")+label(15+goal*3,57,"目标 "+goal+"%","middle");
  return graphic("非峰充电量占比 "+share+"%，目标 "+goal+"%",axis,shape(15,17,share*3,14,"fill-main"),330,63);
}
function facts(period,reference){
  const peak=Math.max(...period.dailyPeak), revenue=sum(period.dailyRevenue);
  const availability=rate(period.availability.online,period.availability.planned);
  const nonPeak=rate(period.energy.offPeak,period.energy.total);
  return {
    peak,revenue,availability,nonPeak,
    powerGap:peak-period.limit,
    priorRevenue:reference?sum(reference.dailyRevenue):null,
    priorAvailability:reference?rate(reference.availability.online,reference.availability.planned):null
  };
}
function renderCard({id,title,value,unit,comparison,note,figure},className=""){
  return `<article class="metric ${className}" data-metric="${id}">
      <div class="metric-top"><div><h3>${escapeText(title)}</h3>
      <div class="metric-reading"><div class="metric-value">${escapeText(value)}<span>${escapeText(unit)}</span></div></div></div>
      <p class="metric-detail ${comparison.tone??""}">${escapeText(comparison.text)}</p></div>
      <figure class="evidence-figure">${figure}<figcaption class="figure-note">${escapeText(note)}</figcaption></figure>
    </article>`;
}
function metrics(period,reading,mode){
  const missing="未提供更早一周";
  const peakCompare=reading.powerGap>0?"超上限 "+reading.powerGap+" kW":reading.powerGap===0?"等于上限":"距上限还有 "+(-reading.powerGap)+" kW";
  const power={
    id:"peak",title:"峰时功率",value:reading.peak,unit:"kW",
    comparison:{text:peakCompare+" · 上限 "+period.limit+" kW",tone:reading.powerGap>0?"alert":""},
    note:mode==="priority"?"每日峰值 · 虚线为配额上限":mode==="overview"?"相对总配额 · 零表示等于上限":"浅条为上限，深条为实际",
    figure:mode==="priority"?spark(period.dailyPeak,{
      min:Math.floor((Math.min(...period.dailyPeak,period.limit)-9)/10)*10,
      max:Math.ceil((Math.max(...period.dailyPeak,period.limit)+8)/10)*10,
      guard:period.limit,name:"每日峰时功率（千瓦），上限 "+period.limit,labels:period.dates,large:true
    }):mode==="overview"?deviation(reading.powerGap,Math.max(20,Math.abs(reading.powerGap)*1.1),"峰时功率距上限 "+reading.powerGap+" kW"):
      comparisonBars(reading.peak,period.limit,"实际峰值 "+reading.peak+" 千瓦与上限 "+period.limit+" 千瓦")
  };
  const revenueDiff=reading.priorRevenue===null?null:reading.revenue-reading.priorRevenue;
  const moneyComparison=revenueDiff===null?missing:"较上周 "+(revenueDiff>0?"+":"")+money(revenueDiff)+" 万";
  const revenue={id:"revenue",title:"收费收入",value:money(reading.revenue),unit:"万",
    comparison:{text:moneyComparison},
    note:mode==="drill"?(reading.priorRevenue===null?"本周收入 · 未提供基期":"本周与上周收入"):"本周每日收入 · 样例金额单位",
    figure:mode==="priority"?spark(period.dailyRevenue,{name:"每日收费收入",min:Math.min(...period.dailyRevenue)*.91}):
      mode==="overview"?microBars(period.dailyRevenue,"每日收费收入，柱从零起"):
      paired(reading.revenue/10000,reading.priorRevenue===null?null:reading.priorRevenue/10000,0,
        Math.max(reading.revenue,reading.priorRevenue??0)/10000*1.12,"收费收入"," 万","上周")
  };
  const qualityChange=reading.priorAvailability===null?null:round1(reading.availability-reading.priorAvailability);
  const available={id:"availability",title:"设备可用率",value:reading.availability.toFixed(1),unit:"%",
    comparison:{text:qualityChange===null?missing:"较上周 "+signed(qualityChange)+" 个百分点",tone:qualityChange!==null&&qualityChange<0?"alert":""},
    note:whole.format(period.availability.online)+" / "+whole.format(period.availability.planned)+" 枪位小时",
    figure:mode==="drill"&&qualityChange!==null?deviation(qualityChange,Math.max(2,Math.abs(qualityChange)*1.2),"可用率周差，单位百分点"):
      paired(reading.availability,reading.priorAvailability,Math.min(94,reading.availability,reading.priorAvailability??100),100,"设备可用率","%","上周")
  };
  const offPeakGap=round1(reading.nonPeak-period.offPeakGoal);
  const offPeak={id:"offPeak",title:"非峰充电量占比",value:reading.nonPeak.toFixed(1),unit:"%",
    comparison:{text:"目标 "+period.offPeakGoal+"% · "+signed(offPeakGap)+" 个百分点",tone:offPeakGap<0?"alert":""},
    note:whole.format(period.energy.offPeak)+" / "+whole.format(period.energy.total)+" kWh",
    figure:mode==="overview"?shareRing(reading.nonPeak):shareBar(reading.nonPeak,period.offPeakGoal)
  };
  return [power,revenue,available,offPeak];
}

function stations(period,style){
  const sites=period.sites.map(site=>({...site,delta:site.actual-site.allocation})).sort((a,b)=>b.delta-a.delta);
  const spread=Math.max(1,...sites.map(site=>Math.abs(site.delta)));
  const peakSites=sites.filter(site=>site.delta>0);
  const influence=peakSites.length
    ? peakSites.map(site=>site.name+" "+signed(site.delta)+" kW").join("、")
    : "各站均在配额内";
  const header=`<div class="site-head"><h2>峰时场站配额</h2><p class="muted">${escapeText(period.snapshot)} · 同一时点 · kW</p></div>`;
  const rows=style==="priority"?`<div class="site-grid">${sites.map(site=>
    `<div class="site-row" data-site="${site.id}"><h3>${escapeText(site.name)}</h3><strong class="${site.delta>0?"alert":""}">${signed(site.delta)}<span class="muted"> kW</span></strong><p class="muted">实际 ${site.actual} / 配额 ${site.allocation}</p></div>`
  ).join("")}</div>`:
  `<table class="site-comparison"><thead><tr><th scope="col">场站</th><th scope="col">实际</th><th scope="col">配额</th><th scope="col">差额</th><th scope="col">相对配额</th></tr></thead>
      <tbody>${sites.map(site=>{
    const width=Math.abs(site.delta)/spread*47, left=site.delta<0?50-width:50;
    return `<tr data-site="${site.id}"><th scope="row">${escapeText(site.name)}</th><td>${site.actual}</td><td>${site.allocation}</td><td class="${site.delta>0?"alert":""}">${signed(site.delta)}</td>
    <td><div class="site-bar" aria-hidden="true"><i class="${site.delta<0?"neg":""}" style="left:${left}%;width:${width}%"></i></div></td></tr>`;
  }).join("")}</tbody></table>`;
  return `<section class="site-panel">${header}<p class="site-summary">${escapeText(influence)}</p>${rows}</section>`;
}
function sourceTable(period){
  const headers="<tr><th>日期</th><th>峰时功率 / kW</th><th>收费收入 / 样例金额单位</th></tr>";
  const rows=period.dates.map((day,i)=>`<tr><td>${escapeText(day)}</td><td>${period.dailyPeak[i]}</td><td>${whole.format(period.dailyRevenue[i])}</td></tr>`).join("");
  $("raw").innerHTML=`<table class="source-table"><thead>${headers}</thead><tbody>${rows}</tbody></table>
    <p class="muted">可用率 = 可用枪位小时 ÷ 排班枪位小时。非峰占比 = 非峰充电量 ÷ 全部充电量。</p>`;
}
function stopEffects(){
  for(const effect of activeEffects)effect.cancel();
  activeEffects=[];
}
function playEvidence(mode){
  if(preference.matches)return;
  const marks=Array.from(document.querySelectorAll("#dashboard [data-evidence]"));
  activeEffects=marks.map((node,i)=>node.animate(mode==="priority"&&i===0
    ? [{clipPath:"inset(0 100% 0 0)"},{clipPath:"inset(0)"}]
    : [{opacity:.28},{opacity:1}],
    {duration:mode==="priority"&&i===0?650:380,delay:i*38,fill:"backwards",easing:"cubic-bezier(.23,.67,.29,1)"}));
}
function render(animate=true){
  stopEffects();
  const period=source.periods[periodIndex], reference=source.periods[periodIndex+1];
  const reading=facts(period,reference);
  const recommended=selectKpiLayout({task:"decision",levels:[{role:"operating-limit",direction:"upper",current:reading.peak,limit:period.limit}]});
  const mode=manualMode??recommended;
  const cards=metrics(period,reading,mode);
  $("scope").textContent="2026 年 · "+period.label+" · "+source.scope;
  $("mode-note").textContent="按所选周推荐："+modes[recommended];
  $("auto").setAttribute("aria-pressed",String(manualMode===null));
  for(const button of document.querySelectorAll("[data-view]"))button.setAttribute("aria-pressed",String(button.dataset.view===manualMode));
  const over=period.sites.filter(site=>site.actual>site.allocation);
  const exceptions=over.map(site=>site.name+" "+signed(site.actual-site.allocation)+" kW").join("、");
  $("decision").textContent=reading.powerGap>0?"暂缓全场加推，先把峰时功率降到上限内":
    reading.powerGap===0?"全场峰值已到上限，优惠优先错峰":"全场峰值低于总上限，先核各站余量";
  $("decision-evidence").textContent=reading.powerGap>0
    ? period.snapshot+" 达到 "+reading.peak+" kW，超总上限 "+reading.powerGap+" kW。该峰时至少需削减或错峰 "+reading.powerGap+" kW。"
    : period.snapshot+" 达到 "+reading.peak+" kW，"+(reading.powerGap===0?"等于总上限":"距总上限还有 "+(-reading.powerGap)+" kW")+"。"+
      (exceptions?"仍有场站超配："+exceptions+"。":"");
  $("dashboard").dataset.layout=mode;
  if(mode==="priority"){
    $("dashboard").innerHTML=`<section class="grid priority-grid">${renderCard(cards[0],"peak-hero")}
      <div class="support">${cards.slice(1).map(card=>renderCard(card)).join("")}</div></section>`+stations(period,mode);
  }else if(mode==="overview"){
    $("dashboard").innerHTML=`<section class="grid overview-grid">${cards.map(card=>renderCard(card)).join("")}</section>`+stations(period,mode);
  }else{
    $("dashboard").innerHTML=`<div class="grid drill-grid"><section class="drill-cards">${cards.map(card=>renderCard(card)).join("")}</section>${stations(period,mode)}</div>`;
  }
  sourceTable(period);
  if(animate)playEvidence(mode);
}
source.periods.forEach((period,index)=>$("period").append(new Option(period.label,index)));
$("auto").onclick=()=>{manualMode=null;render()};
$("period").onchange=event=>{periodIndex=Number(event.target.value);render()};
for(const button of document.querySelectorAll("[data-view]"))button.onclick=()=>{manualMode=button.dataset.view;render()};
$("data-download").onclick=()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify({source:source.source,scope:source.scope,period:source.periods[periodIndex],reference:source.periods[periodIndex+1]??null},null,2)],
    {type:"application/json"}));
  const link=document.createElement("a");link.href=url;link.download="充电周报原值.json";link.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
};
preference.addEventListener("change",event=>{if(event.matches)stopEffects()});
addEventListener("beforeprint",stopEffects);
render(true);

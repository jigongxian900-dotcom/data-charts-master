(function(root){
"use strict";
const styles={scan:"速读",story:"叙事",check:"核查"};
const readingStyles={result:"scan",process:"story",lookup:"check"};
const colorRoles=["paper","surface","ink","muted","grid","accent","accent2","neutral","positive","negative"];
const fmt=new Intl.NumberFormat("zh-CN",{maximumFractionDigits:1});
const n=value=>fmt.format(value);
const sign=value=>(value>0?"+":"")+n(value);
const safe=value=>String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const sum=items=>items.reduce((a,b)=>a+b,0);
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
const running=new Map();

function defaults(palettes, task="process"){
  const params=new URLSearchParams(location.search);
  const allowed=palettes.find(theme=>theme.id===params.get("theme"));
  const requested=params.get("style");
  return {
    theme:allowed?.id??palettes[0].id,
    task,
    styleOverride:Object.hasOwn(styles,requested)?requested:null,
    get autoStyle(){return Object.hasOwn(readingStyles,this.task)?readingStyles[this.task]:"story"},
    get style(){return this.styleOverride??this.autoStyle}
  };
}
function apply(palettes,state,element=document.documentElement){
  const theme=palettes.find(item=>item.id===state.theme)??palettes[0];
  element.dataset.theme=theme.id;
  element.dataset.style=Object.hasOwn(styles,state.style)?state.style:"story";
  for(const role of colorRoles)element.style.setProperty("--"+role,theme[role]);
  element.style.setProperty("--accent-mark",theme.accentMark??theme.accent);
  element.style.setProperty("--accent-mark-outline",theme.accentMark?theme.accent:"none");
}
function link(href,state){
  const target=new URL(href,location.href);
  target.searchParams.set("theme",state.theme);
  if(state.styleOverride)target.searchParams.set("style",state.styleOverride);
  else target.searchParams.delete("style");
  return target.href;
}
function frame(w,h,title,axis,marks,anchors=""){
  return `<svg class="jee-chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${safe(title)}">${axis}${marks}${anchors}</svg>`;
}
function line(x1,y1,x2,y2,kind="vg-axis"){
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${kind}"/>`;
}
function text(x,y,label,align="start",kind=""){
  return `<text x="${x}" y="${y}" text-anchor="${align}" class="${kind}">${safe(label)}</text>`;
}
function rect(x,y,w,h,kind){
  return `<rect x="${x}" y="${y}" width="${Math.max(0,w)}" height="${Math.max(0,h)}" class="${kind}"/>`;
}
function dot(x,y,r,kind="vg-highlight"){
  return `<circle cx="${x}" cy="${y}" r="${r}" class="${kind}"/>`;
}
function mark(motion,markup){
  return `<g data-visual-motion="${motion}">${markup}</g>`;
}
function evidenceBeats(count,{stops=[],segmentMs=150,holdMs=380}={}){
  const holdAfter=new Set(stops);
  let at=70;
  return Array.from({length:count},(_,i)=>{
    const start=at;
    if(i>0)at+=segmentMs;
    const reached=at;
    if(holdAfter.has(i))at+=holdMs;
    return {start,reached};
  });
}
function arrived(at,markup){
  return `<g data-visual-motion="arrival" data-visual-start="${at}">${markup}</g>`;
}
function trend(period,style,compact){
  const values=period.dailyPeak,cap=period.limit,peak=Math.max(...values),which=values.indexOf(peak);
  const w=760,h=compact?254:300,l=52,right=641,top=32,b=h-47;
  const x=i=>72+(right-72)*i/(values.length-1);
  const lo=style==="scan"?0:Math.floor((Math.min(...values,cap)-10)/10)*10;
  const hi=Math.ceil((Math.max(peak,cap)+12)/10)*10;
  const y=v=>b-(v-lo)/(hi-lo)*(b-top);
  const guide=y(cap);
  let axis=style==="story"?rect(l,top,right+32-l,guide-top,"vg-zone"):"";
  axis+=text(l,18,"日峰值 / kW","start","vg-muted")+line(l,b,right+32,b)+
    text(l-8,b+4,lo,"end","vg-muted")+line(l,guide,right+32,guide,"vg-base")+
    text(right+42,guide+5,"上限 "+cap,"start","vg-muted");
  period.dates.forEach((date,i)=>{axis+=text(x(i),h-16,date,"middle","vg-muted")});
  let marks="",anchors="";
  if(style==="scan"){
    marks=values.map((v,i)=>mark("appear",rect(x(i)-19,y(v),38,b-y(v),i===which?"vg-highlight":"vg-quiet"))).join("");
  }else if(style==="story"){
    const crossing=values.findIndex(value=>value>cap);
    const before=crossing>0?crossing-1:-1;
    const beats=evidenceBeats(values.length,{stops:[before]});
    marks=values.map((value,i)=>{
      const beat=beats[i];
      const segment=i===0?"":`<path class="vg-trace" data-visual-motion="trace" data-visual-start="${beat.start}"
        data-visual-duration="${beat.reached-beat.start}" pathLength="1" d="M${x(i-1)},${y(values[i-1])} L${x(i)},${y(value)}"/>`;
      let label=i===which?`<g data-visual-anchor="peak">${dot(x(i),y(value),4.5)}${text(x(i)-9,y(value)-9,value,"end","vg-key")}</g>`:
        dot(x(i),y(value),3.1,"vg-dot");
      if(i===before&&i!==which)label+=text(x(i)-6,y(value)+20,n(value),"end","vg-muted");
      return segment+arrived(beat.reached,label);
    }).join("");
  }else{
    marks=values.map((v,i)=>line(x(i),b,x(i),y(v),"vg-soft-line")+
      (i===which?"":mark("appear",dot(x(i),y(v),4.1,"vg-refer")+text(x(i),y(v)-12,v,"middle","vg-mono")))).join("");
  }
  if(style!=="story")anchors=`<g data-visual-anchor="peak">${dot(x(which),y(peak),4.5)}${text(x(which)-9,y(peak)-9,peak,"end","vg-key")}</g>`;
  return frame(w,h,"各日峰值 "+values.join("、")+" 千瓦，上限 "+cap+" 千瓦",axis,marks,anchors);
}
function sites(period,style,compact){
  const list=period.sites.map(site=>({...site,delta:site.actual-site.allocation})).sort((a,b)=>b.delta-a.delta);
  const w=compact?620:760,h=compact?246:300,top=compact?46:57,s=compact?34:42;
  const sx=value=>value*w/760;
  const maximum=Math.max(1,...list.map(site=>Math.abs(site.delta))),zero=sx(377),scale=sx(190)/(maximum+1);
  const ceiling=Math.ceil(Math.max(...list.flatMap(site=>[site.actual,site.allocation]))/20)*20;
  const x=value=>sx(152+value/ceiling*336);
  let axis=list.map((site,i)=>`<rect x="0" y="${top+i*s-s/2}" width="${sx(730)}" height="${s}" class="vg-focus" data-site-highlight="${safe(site.id)}"/>`).join("");
  axis+=text(7,18,"场站","start","vg-muted")+text(sx(719),18,"差额 / kW","end","vg-muted");
  if(style==="check"){
    axis+=text(sx(156),18,"配额与实际 / kW","start","vg-muted")+text(sx(570),18,"实际 / 配额","middle","vg-muted");
  }else{
    axis+=line(zero,30,zero,h-18,"vg-base")+text(zero,18,"0","middle","vg-muted");
  }
  let marks="";
  list.forEach((site,i)=>{
    const y=top+i*s;
    const color=site.delta>0?"vg-key":"vg-muted";
    axis+=text(7,y+4,site.name)+text(sx(719),y+4,sign(site.delta),"end",color)+line(7,y+s/2,sx(723),y+s/2);
    const end=zero+site.delta*scale;
    if(style==="scan"){
      if(site.delta!==0)axis+=rect(Math.min(zero,end),y-9,Math.abs(end-zero),18,"vg-outline");
      marks+=site.delta===0?dot(zero,y,4,"vg-refer"):mark(site.delta>0?"right":"left",
        rect(Math.min(zero,end),y-9,Math.abs(end-zero),18,site.delta>0?"vg-highlight":"vg-quiet"));
    }else if(style==="story"){
      axis+=dot(end,y,3.1,"vg-refer");
      marks+=mark(site.delta>0?"right":"left",line(zero,y,end,y,"vg-soft-line")+
        dot(end,y,5.3,site.delta>0?"vg-highlight":"vg-refer"));
    }else{
      axis+=text(sx(570),y+4,site.actual+" / "+site.allocation,"middle","vg-mono");
      marks+=line(x(0),y,x(ceiling),y)+line(x(site.allocation),y-8,x(site.allocation),y+8,"vg-base")+
        mark("appear",dot(x(site.actual),y,5,"vg-highlight"));
    }
  });
  return frame(w,h,list.map(site=>site.name+" "+site.actual+" 比 "+site.allocation+" 千瓦").join("；"),axis,marks);
}
function targets(period,style,compact){
  const avail=period.availability.online/period.availability.planned*100;
  const off=period.energy.offPeak/period.energy.total*100,goal=period.offPeakGoal;
  const w=760,h=compact?193:230,x=v=>188+v*4.8,a=57,b=h-70;
  let axis=text(7,a+4,"设备可用率")+text(7,b+4,"非峰充电量占比")+
    text(x(0),h-18,"0%","middle","vg-muted")+text(x(100),h-18,"100%","middle","vg-muted");
  const track=(y)=>style==="scan"?rect(x(0),y-7,480,14,"vg-quiet"):line(x(0),y,x(100),y);
  axis+=track(a)+track(b)+line(x(goal),b-18,x(goal),b+13,"vg-base")+
    text(x(goal),b-21,"目标 "+n(goal)+"%","middle","vg-muted");
  let marks="";
  for(const [y,value] of [[a,avail],[b,off]]){
    marks+=style==="scan"?mark("right",rect(x(0),y-7,x(value)-x(0),14,"vg-highlight")):
      style==="story"?mark("right",line(x(0),y,x(value),y,"vg-trace")+dot(x(value),y,5)):
        mark("appear",dot(x(value),y,5,"vg-dot"));
  }
  const anchors=text(x(100)+15,a+4,n(avail)+"%","start","vg-key")+
    text(x(100)+15,b+4,n(off)+"%","start","vg-key");
  return frame(w,h,"设备可用率 "+n(avail)+"%，非峰充电量 "+n(off)+"%，目标 "+n(goal)+"%",axis,marks,anchors);
}
function capacity(period,style){
  const actual=sum(period.sites.map(site=>site.actual)),cap=period.limit;
  const w=730,h=style==="story"?222:210,start=98,end=635,a=58,b=137;
  const x=value=>start+value/Math.max(actual,cap)*(end-start);
  const limit=x(cap),point=x(actual);
  let axis=text(start,16,"五站合计功率 / kW","start","vg-muted")+line(limit,27,limit,165,"vg-base")+
    text(0,a+5,"总上限")+text(0,b+5,"峰时实测")+text(w-2,a+8,n(cap),"end","vg-total vg-mono")+
    text(w-2,b+8,n(actual),"end","vg-total vg-key")+text(start,182,"0","middle","vg-muted");
  let marks="";
  if(style==="story"){
    axis+=rect(start,a-17,limit-start,34,"vg-outline")+rect(start,b-23,point-start,46,"vg-outline");
    const step=Math.max(10,Math.ceil(cap/500)*10);
    for(let tick=step;tick<cap;tick+=step)axis+=line(x(tick),a-17,x(tick),a+17,tick%(5*step)===0?"vg-soft-line":"vg-axis");
    axis+=text(start,a+36,"上限刻线每格 "+step+" kW","start","vg-muted");
    let offset=0;
    period.sites.forEach((site,index)=>{
      const left=x(offset);
      offset+=site.actual;
      const right=x(offset);
      marks+=mark("appear",rect(left,b-23,right-left,46,index%2===0?"vg-quiet":"vg-zone"));
      const center=(left+right)/2;
      axis+=`<g data-visual-site="${safe(site.id)}">${text(center,182,site.name,"middle","vg-muted")}${text(center,204,n(site.actual),"middle","vg-mono")}</g>`;
      if(index<period.sites.length-1)axis+=line(right,b+21,right,162,"vg-axis");
    });
  }else if(style==="scan"){
    axis+=rect(start,a-13,limit-start,26,"vg-quiet")+rect(start,b-20,point-start,40,"vg-outline");
    marks=mark("appear",rect(start,b-20,point-start,40,"vg-quiet"));
  }else{
    axis+=line(start,a,end,a)+line(start,b,end,b)+dot(limit,a,5,"vg-refer")+dot(point,b,6);
    marks=mark("appear",line(start,b,point,b,"vg-soft-line"));
  }
  const excess=actual>cap?text(limit-9,100,"合计超出","end","vg-key")+
    mark("appear",rect(limit,93,point-limit,7,"vg-highlight")):"";
  const details=style==="story"?"。"+period.sites.map(site=>site.name+" "+n(site.actual)+" 千瓦").join("，"):"";
  return frame(w,h,"同一时点五站合计实测 "+actual+" 千瓦，总上限 "+cap+" 千瓦"+details,axis,marks+excess,
    line(point,91,point,b+25,"vg-base"));
}
const pictures={trend,sites,targets,capacity};
function picture(kind,period,style,{compact=false}={}){
  if(!Object.hasOwn(pictures,kind))throw new Error("Unknown picture: "+kind);
  return pictures[kind](period,Object.hasOwn(styles,style)?style:"story",compact);
}
function settle(scope=document){
  for(const [element,effect] of running){
    if(scope.contains(element)||!element.isConnected){effect.cancel();running.delete(element)}
  }
}
function play(scope){
  settle(scope);
  if(reduced.matches||!Element.prototype.animate)return;
  const frames={
    trace:[{strokeDasharray:"1 1",strokeDashoffset:1},{strokeDasharray:"1 1",strokeDashoffset:0}],
    right:[{clipPath:"inset(0 100% 0 0)"},{clipPath:"inset(0)"}],
    left:[{clipPath:"inset(0 0 0 100%)"},{clipPath:"inset(0)"}],
    appear:[{opacity:.08},{opacity:1}],
    arrival:[{opacity:0},{opacity:1}],
  };
  const nodes=[...scope.querySelectorAll("[data-visual-motion]")];
  nodes.forEach((element,i)=>{
    const mode=element.dataset.visualMotion;
    const effect=element.animate(frames[mode],{
      duration:Number(element.dataset.visualDuration??(mode==="arrival"?160:mode==="trace"?960:mode==="appear"?350:520)),
      delay:Number(element.dataset.visualStart??(mode==="trace"?70:Math.min(8,i)*(mode==="appear"?58:43))),fill:"backwards",
      easing:mode==="trace"&&element.hasAttribute("data-visual-start")?"linear":"cubic-bezier(.22,.63,.24,1)"
    });
    running.set(element,effect);
    effect.addEventListener("finish",()=>{if(running.get(element)===effect)running.delete(element)},{once:true});
  });
}
reduced.addEventListener("change",event=>{if(event.matches)settle()});
addEventListener("beforeprint",()=>settle());
root.JeeVisual={styles,defaults,apply,link,picture,play,settle,evidenceBeats};
})(globalThis);

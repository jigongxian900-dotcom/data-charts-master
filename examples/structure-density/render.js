"use strict";
const data=JSON.parse(document.getElementById("source-data").textContent);
const $=id=>document.getElementById(id);
const svgNS="http://www.w3.org/2000/svg";
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
const ink="#30262d", muted="#695d62", accent="#a51d36", grid="#dfd4d5", white="#fffdfa";
const digits=new Intl.NumberFormat("zh-CN",{maximumFractionDigits:1});
const fmt=value=>value===null?"未报":digits.format(value);
const percent=(value,base)=>base?fmt(value/base*100)+"%":"—";
const sum=values=>values.reduce((total,value)=>total+(value??0),0);
const shifts={day:"日班",night:"夜班"};

function svg(root,tag,attrs={},value){
  const node=document.createElementNS(svgNS,tag);
  for(const [k,v] of Object.entries(attrs))node.setAttribute(k,String(v));
  if(value!==undefined)node.textContent=value;
  root.append(node);
  return node;
}
function line(root,x1,y1,x2,y2,stroke=grid,options={}){
  return svg(root,"line",{x1,y1,x2,y2,stroke,...options});
}
function text(root,x,y,string,align="start",options={}){
  return svg(root,"text",{x,y,"text-anchor":align,...options},string);
}
function table(target,headings,rows){
  const head=document.createElement("thead"), body=document.createElement("tbody");
  const header=head.insertRow();
  for(const heading of headings){
    const cell=document.createElement("th");cell.scope="col";cell.textContent=heading;header.append(cell);
  }
  for(const values of rows){
    const row=body.insertRow();
    for(const value of values){
      const cell=row.insertCell();cell.textContent=value??"未报";
      if(value===null)cell.dataset.missing="true";
    }
  }
  target.replaceChildren(head,body);
}
function replaceOptions(select,choices,value){
  select.replaceChildren(...choices.map(([key,label])=>new Option(label,key)));
  select.value=String(value);
}
function list(target,rows){
  target.replaceChildren(...rows.map(([label,measure])=>{
    const item=document.createElement("li"), name=document.createElement("span"), value=document.createElement("strong");
    name.textContent=label;value.textContent=measure;item.append(name,value);return item;
  }));
}
function pick(node,label,activate){
  node.classList.add("mark");
  node.setAttribute("role","button");
  node.setAttribute("tabindex","-1");
  node.setAttribute("aria-label",label);
  node.addEventListener("click",activate);
  node.addEventListener("keydown",event=>{
    if(event.key==="Enter"||event.key===" "){event.preventDefault();activate()}
  });
}
const effects=new Map();
function stopEffect(key){
  effects.get(key)?.cancel();effects.delete(key);
}
function signal(key,node,frames,duration){
  stopEffect(key);
  if(reduced.matches)return;
  const effect=node.animate(frames,{duration,easing:"cubic-bezier(.22,.72,.25,1)"});
  effects.set(key,effect);
  effect.addEventListener("finish",()=>{
    if(effects.get(key)===effect)effects.delete(key);
  },{once:true});
}
reduced.addEventListener("change",event=>{
  if(event.matches)for(const key of effects.keys())stopEffect(key);
});
addEventListener("beforeprint",()=>{for(const key of effects.keys())stopEffect(key)});

// The regular pointy-top grid is fixed in plot coordinates for all cohorts.
const hexBox={x:62,y:27,w:637,h:267,r:18};
const xHex=value=>hexBox.x+value/100*hexBox.w;
const yHex=value=>hexBox.y+(1-value/30)*hexBox.h;
const shades=["#efdee1","#deb4bf","#c06b81","#922840","#67192d"];
const bands=["1–4","5–12","13–25","26–45","46 以上"];
const band=value=>value<5?0:value<13?1:value<26?2:value<46?3:4;
const hexSVG=$("hex-plot");
let hexState={mode:"bin",selection:null,record:null,bins:[],points:[],marks:new Map()};

function hexCell(px,py){
  const x=(px-hexBox.x)/hexBox.r,y=(py-hexBox.y)/hexBox.r;
  const rawQ=Math.sqrt(3)/3*x-y/3, rawR=2/3*y, rawS=-rawQ-rawR;
  let q=Math.round(rawQ), r=Math.round(rawR), s=Math.round(rawS);
  const dq=Math.abs(q-rawQ), dr=Math.abs(r-rawR), ds=Math.abs(s-rawS);
  if(dq>dr&&dq>ds)q=-r-s;
  else if(dr>ds)r=-q-s;
  return {id:q+":"+r,x:hexBox.x+hexBox.r*Math.sqrt(3)*(q+r/2),y:hexBox.y+hexBox.r*1.5*r};
}
function polygon(x,y,radius){
  return Array.from({length:6},(_,i)=>{
    const angle=Math.PI*(i/3-.5);
    return [x+Math.cos(angle)*radius,y+Math.sin(angle)*radius].join(",");
  }).join(" ");
}
function selectRecord(id){
  const point=hexState.points.find(item=>item.row.id===id&&item.bin===hexState.selection);
  hexState.record=point?.row.id??null;
  $("hex-record").value=hexState.record??"";
  const read=$("hex-record-read");
  read.hidden=!point;
  read.textContent=point?point.row.id+" · 响应 "+fmt(point.row.response)+" 分钟 · 解决 "+fmt(point.row.resolution)+" 小时":"";
  for(const mark of hexSVG.querySelectorAll("[data-point]")){
    const chosen=mark.dataset.point===hexState.record;
    mark.setAttribute("r",chosen?4.6:2.1);
    mark.setAttribute("stroke",chosen?ink:"none");
    mark.setAttribute("stroke-width","1.5");
    if(chosen)mark.parentNode.append(mark);
  }
}
function selectHex(id){
  const bin=hexState.bins.find(item=>item.id===id);
  if(!bin)return;
  hexState.selection=id;
  $("hex-bin").value=id;
  for(const [key, mark] of hexState.marks){
    const current=key===id;
    mark.setAttribute("aria-pressed",String(current));
    mark.setAttribute("stroke",current?ink:white);
    mark.setAttribute("stroke-width",current?2.3:.8);
    if(current)mark.parentNode.append(mark);
  }
  for(const point of hexSVG.querySelectorAll("[data-point]")){
    point.setAttribute("fill",point.dataset.bin===id?accent:"#71676c");
    point.setAttribute("fill-opacity",point.dataset.bin===id?".86":".29");
  }
  const reading=fmt(bin.rows.length)+" 件 · 占已配对工单 "+percent(bin.rows.length,hexState.paired);
  $("hex-selected").textContent=reading;
  $("hex-interval").textContent="记录范围 · 响应 "+recordRange(bin.rows,"response")+" 分钟，解决 "+recordRange(bin.rows,"resolution")+" 小时";
  table($("hex-data"),["工单","班次","首次响应 / 分钟","解决时长 / 小时"],
    bin.rows.map(row=>[row.id,shifts[row.shift],fmt(row.response),fmt(row.resolution)]));
  $("hex-record-control").hidden=false;
  replaceOptions($("hex-record"),[["","查看本箱汇总"],...bin.rows.map(row=>[row.id,row.id])],hexState.record??"");
  selectRecord(hexState.record);
}
function recordRange(rows,key){
  let lo=Infinity,hi=-Infinity;
  for(const row of rows){lo=Math.min(lo,row[key]);hi=Math.max(hi,row[key])}
  return fmt(lo)+(lo===hi?"":"–"+fmt(hi));
}
function hexAxes(root){
  const {x,y,w,h}=hexBox;
  line(root,x,y+h,x+w,y+h,muted);
  line(root,x,y,x,y+h,muted);
  for(const value of [0,20,40,60,80,100]){
    const xx=xHex(value);
    line(root,xx,y+h,xx,y+h+5,muted);
    text(root,xx,y+h+23,value,"middle");
  }
  for(const value of [0,5,10,15,20,25,30]){
    const yy=yHex(value);
    line(root,x-5,yy,x,yy,muted);
    text(root,x-9,yy+5,value,"end");
  }
  text(root,x,18,"解决时长 / 小时");
  text(root,x+w,y+h+47,"首次响应 / 分钟","end");
}
function renderHex(animate=false){
  const scope=$("shift").value;
  const rows=data.tickets.filter(row=>scope==="all"||row.shift===scope);
  const partial=rows.filter(row=>row.response===null||row.resolution===null);
  const cells=new Map();
  const points=rows.filter(row=>row.response!==null&&row.resolution!==null).map(row=>{
    const x=xHex(row.response),y=yHex(row.resolution),cell=hexCell(x,y);
    if(!cells.has(cell.id))cells.set(cell.id,{...cell,rows:[]});
    cells.get(cell.id).rows.push(row);
    return {row,x,y,bin:cell.id};
  });
  const bins=[...cells.values()].sort((a,b)=>b.rows.length-a.rows.length||a.id.localeCompare(b.id));
  const retained=points.find(point=>point.row.id===hexState.record);
  const selected=retained?.bin??(cells.has(hexState.selection)?hexState.selection:bins[0]?.id);
  hexState={mode:hexState.mode,selection:selected,record:retained?.row.id??null,bins,points,paired:points.length,marks:new Map()};
  stopEffect("hex");
  hexSVG.replaceChildren();
  const defs=svg(hexSVG,"defs"), clip=svg(defs,"clipPath",{id:"hex-bounds"});
  const {x,y,w,h,r}=hexBox;
  svg(clip,"rect",{x,y,width:w,height:h});
  hexAxes(hexSVG);
  const layer=svg(hexSVG,"g",{"clip-path":"url(#hex-bounds)","data-layer":"hex"});
  if(hexState.mode==="raw"){
    for(const point of points){
      const mark=svg(layer,"circle",{cx:point.x,cy:point.y,r:2.1,"data-point":point.row.id,"data-bin":point.bin});
      svg(mark,"title",{},point.row.id+" · "+point.row.response+" 分钟 · "+point.row.resolution+" 小时");
    }
  }else{
    for(const cell of bins){
      const label="响应 "+recordRange(cell.rows,"response")+" 分钟，解决 "+recordRange(cell.rows,"resolution")+" 小时，"+cell.rows.length+" 件";
      const mark=svg(layer,"polygon",{points:polygon(cell.x,cell.y,r-.23),fill:shades[band(cell.rows.length)],"data-bin":cell.id,"data-count":cell.rows.length});
      svg(mark,"title",{},label);
      pick(mark,label,()=>selectHex(cell.id));
      hexState.marks.set(cell.id,mark);
    }
  }
  $("hex-legend").style.visibility=hexState.mode==="raw"?"hidden":"visible";
  $("hex-legend").setAttribute("aria-hidden",String(hexState.mode==="raw"));
  $("hex-toggle").textContent=hexState.mode==="raw"?"查看分箱":"查看原始点";
  $("hex-toggle").setAttribute("aria-pressed",String(hexState.mode==="raw"));
  $("hex-caption").textContent=hexState.mode==="raw"
    ?"每个点来自一条配对工单。深红点属于选中的分箱；横纵轴保持相同。"
    :"色深表示各箱工单数。换班次时保持相同的坐标范围、分箱网格和计数图例。";
  $("hex-total").textContent=fmt(points.length)+" 件";
  $("hex-coverage").textContent="班次内 "+fmt(rows.length)+" 件 · "+fmt(partial.length)+" 件缺配对";
  const choices=bins.map(cell=>[cell.id,fmt(cell.rows.length)+" 件 · "+recordRange(cell.rows,"response")+" 分钟"]);
  replaceOptions($("hex-bin"),choices,selected);
  $("hex-bin").disabled=!bins.length;
  if(selected!==undefined)selectHex(selected);
  else{
    $("hex-selected").textContent="没有可配对工单";
    $("hex-interval").textContent="";
    $("hex-record-control").hidden=true;
    selectRecord(null);
    table($("hex-data"),["工单","班次","首次响应 / 分钟","解决时长 / 小时"],[]);
  }
  table($("hex-missing"),["工单","班次","首次响应 / 分钟","解决时长 / 小时"],
    partial.map(row=>[row.id,shifts[row.shift],row.response,row.resolution]));
  if(animate)signal("hex",layer,[{opacity:.18},{opacity:1}],560);
}
bands.forEach((name,i)=>{
  const label=document.createElement("span"), sample=document.createElement("i");
  sample.className="swatch";sample.style.background=shades[i];label.append(sample,name+" 件");$("hex-legend").append(label);
});
$("hex-bin").onchange=event=>selectHex(event.target.value);
$("hex-record").onchange=event=>selectRecord(event.target.value);
hexSVG.addEventListener("click",event=>{
  if(hexState.mode!=="raw")return;
  const matrix=hexSVG.getScreenCTM();
  if(!matrix)return;
  const local=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
  const {x,y,w,h}=hexBox;
  if(local.x<x||local.y<y||local.x>x+w||local.y>y+h)return;
  const point=JeeScatterFocus.nearestObserved(hexState.points,{x:event.clientX,y:event.clientY},matrix);
  if(point){
    hexState.record=point.row.id;
    selectHex(point.bin);
  }
});
$("shift").onchange=()=>renderHex(true);
$("hex-toggle").onclick=()=>{
  hexState.mode=hexState.mode==="bin"?"raw":"bin";
  renderHex(true);
};
renderHex();

// Each leaf is booked once. Internal amounts and coordinates derive from leaves.
function makeTree(source,parent=null){
  const node={id:source.id,label:source.label,parent,depth:parent?parent.depth+1:0};
  node.children=(source.children??[]).map(child=>makeTree(child,node));
  node.amount=node.children.length?sum(node.children.map(child=>child.amount)):source.amount;
  return node;
}
function arrange(node,left){
  node.left=left;
  let next=left;
  for(const child of node.children){
    arrange(child,next);
    next+=child.amount;
  }
}
function flatten(node){
  return [node,...node.children.flatMap(flatten)];
}
function ancestry(node){
  return node.parent?[...ancestry(node.parent),node]:[node];
}
const tree=makeTree(data.costs);
arrange(tree,0);
const nodes=flatten(tree), byId=new Map(nodes.map(node=>[node.id,node]));
const treeSVG=$("tree-plot");
const treeMarks=new Map();
const treeWidth=700,treeLeft=15;
const treePalette=[
  ["#ad3950","#e1a0ae","#f2d4d9"],["#a8613f","#dec0a9","#efded0"],["#696272","#c4bbc8","#e3dbe4"]
];
function sceneFor(focus){
  const unit=treeWidth/(focus.amount||1), right=focus.left+focus.amount;
  const fit=value=>treeLeft+(Math.min(right,Math.max(focus.left,value))-focus.left)*unit;
  return Object.fromEntries(nodes.map(node=>{
    const level=node.depth-focus.depth, inside=ancestry(node).includes(focus);
    return [node.id,{x:fit(node.left),width:fit(node.left+node.amount)-fit(node.left),
      y:14+Math.max(0,level)*63,op:inside&&node.amount>0?1:0}];
  }));
}
function nodeColors(node){
  const branch=ancestry(node)[1];
  if(!branch)return {fill:ink,label:white};
  const palette=treePalette[tree.children.indexOf(branch)%treePalette.length];
  const level=Math.min(node.depth-1,palette.length-1);
  return {fill:palette[level],label:level===0?white:ink};
}
function nodePath(node){return ancestry(node).map(part=>part.label).join(" / ")}
let currentTree=tree;
for(const node of nodes){
  const colors=nodeColors(node);
  const group=svg(treeSVG,"g",{"data-node":node.id});
  const rect=svg(group,"rect",{height:60,fill:colors.fill,stroke:white,"stroke-width":1});
  const title=text(group,0,0,node.label);
  const amount=text(group,0,0,fmt(node.amount)+" 元","start",{class:"amount"});
  title.style.fill=amount.style.fill=colors.label;
  svg(group,"title",{},nodePath(node)+" · "+fmt(node.amount)+" 元");
  if(node.children.length)pick(rect,nodePath(node)+"，"+fmt(node.amount)+" 元",()=>chooseTree(node.id));
  treeMarks.set(node.id,{group,rect,title,amount});
}
function drawTree(scene,info){
  const settled=info.phase==="settled";
  treeSVG.dataset.phase=info.phase;
  for(const [id,geometry] of scene){
    const {group,rect,title,amount}=treeMarks.get(id);
    const node=byId.get(id);
    group.setAttribute("opacity",geometry.op);
    group.setAttribute("visibility",geometry.op<.001?"hidden":"visible");
    group.style.pointerEvents=settled&&geometry.op>.999&&id!==currentTree.id?"auto":"none";
    rect.setAttribute("x",geometry.x);
    rect.setAttribute("y",geometry.y);
    rect.setAttribute("width",geometry.width);
    // SVG text stays actual. Narrow branches retain labels in the table.
    const labelFits=geometry.width>=node.label.length*14+16;
    const amountFits=geometry.width>=fmt(node.amount).length*8+28;
    title.setAttribute("visibility",labelFits&&geometry.op>.96?"visible":"hidden");
    amount.setAttribute("visibility",labelFits&&amountFits&&geometry.op>.96?"visible":"hidden");
    title.setAttribute("x",geometry.x+8);title.setAttribute("y",geometry.y+23);
    amount.setAttribute("x",geometry.x+8);amount.setAttribute("y",geometry.y+44);
  }
  $("tree-caption").textContent=settled
    ?"每一层横向长度按当前范围内金额编码。总额和明细随分支切换。"
    :"正在展开选中的分支。右侧显示所选分支的实际金额。";
}
const treeMotion=ChartMotion.create({scene:sceneFor(tree),duration:690,paint:drawTree});

function chooseTree(id,animate=true){
  const focus=byId.get(id);
  if(!focus)return;
  currentTree=focus;
  $("tree-focus").value=id;
  const path=$("tree-path");
  path.replaceChildren();
  for(const node of ancestry(focus)){
    if(node!==tree)path.append(document.createTextNode("›"));
    if(node===focus){
      const label=document.createElement("span");
      label.setAttribute("aria-current","location");label.textContent=node.label;path.append(label);
    }else{
      const button=document.createElement("button");
      button.type="button";button.textContent=node.label;
      button.onclick=()=>{chooseTree(node.id);$("tree-focus").focus({preventScroll:true})};
      path.append(button);
    }
  }
  $("tree-label").textContent=focus.label;
  $("tree-value").textContent=fmt(focus.amount)+" 元";
  $("tree-scope").textContent=focus===tree?"三类支出合计":"占售后支出 "+percent(focus.amount,tree.amount);
  list($("tree-list"),focus.children.map(node=>[node.label,fmt(node.amount)+" 元 · "+percent(node.amount,focus.amount)]));
  table($("tree-data"),["支出路径","金额 / 元","占当前范围"],
    flatten(focus).filter(node=>!node.children.length).map(node=>[nodePath(node),fmt(node.amount),percent(node.amount,focus.amount)]));
  treeMotion.to(sceneFor(focus),{duration:animate?690:0});
}
replaceOptions($("tree-focus"),nodes.map(node=>[node.id,nodePath(node)]),tree.id);
$("tree-focus").onchange=event=>chooseTree(event.target.value);
chooseTree(tree.id,false);

const matrix=data.matrix, matrixSVG=$("matrix-plot");
const matrixBox={x:103,y:113,w:53,h:35};
const mx=col=>matrixBox.x+col*matrixBox.w;
const my=row=>matrixBox.y+row*matrixBox.h;
const byRow=matrix.rows.map(row=>row.values);
const byColumn=matrix.weeks.map((_,col)=>byRow.map(values=>values[col]));
const totals=rows=>rows.map(values=>({total:sum(values),known:values.filter(value=>value!==null).length,size:values.length}));
const rowTotals=totals(byRow), colTotals=totals(byColumn);
const rowMax=Math.max(1,...rowTotals.map(row=>row.total));
const colMax=Math.max(1,...colTotals.map(col=>col.total));
const cellsMatrix=[];
const withMissing=item=>item.known===0?"—":fmt(item.total)+(item.known<item.size?"*":"");
const withCoverage=item=>fmt(item.total)+" 件 · "+item.known+"/"+item.size+" 有数据";

const matrixDefs=svg(matrixSVG,"defs");
const hatch=svg(matrixDefs,"pattern",{id:"matrix-missing",width:6,height:6,patternUnits:"userSpaceOnUse",patternTransform:"rotate(45)"});
svg(hatch,"rect",{width:6,height:6,fill:"#f3eeeb"});
line(hatch,0,0,0,6,"#bdafb2",{"stroke-width":2});
text(matrixSVG,103,17,"周合计 / 件");
text(matrixSVG,541,102,"队列合计 / 件");
for(let col=0;col<matrix.weeks.length;col++){
  const item=colTotals[col], x=mx(col), height=item.total/colMax*41;
  svg(matrixSVG,"rect",{x:x+10,y:83-height,width:33,height,fill:"#aa919b","data-column-total":col});
  text(matrixSVG,x+matrixBox.w/2,77-height,withMissing(item),"middle");
  text(matrixSVG,x+matrixBox.w/2,104,matrix.weeks[col],"middle");
}
for(const [row,branch] of matrix.rows.entries()){
  const y=my(row), item=rowTotals[row];
  text(matrixSVG,92,y+22,branch.label,"end");
  svg(matrixSVG,"rect",{x:543,y:y+10,width:item.total/rowMax*107,height:15,fill:"#aa919b","data-row-total":row});
  text(matrixSVG,691,y+22,withMissing(item),"end");
  for(const [column,value] of branch.values.entries()){
    const background=value===null?"url(#matrix-missing)":value===0?"#f9f5f3":shades[band(value)];
    const marker=svg(matrixSVG,"rect",{x:mx(column)+1,y:y+1,width:matrixBox.w-2,height:matrixBox.h-2,fill:background,
      "data-row":row,"data-column":column,"data-value":value});
    pick(marker,branch.label+"，"+matrix.weeks[column]+" 周，"+(value===null?"未报":value+" 件"),()=>chooseCell(row,column));
    cellsMatrix.push(marker);
    const label=text(matrixSVG,mx(column)+matrixBox.w/2,y+22,value===null?"—":value,"middle",{"pointer-events":"none"});
    label.style.fill=value!==null&&value>=26?white:ink;
  }
}
const matrixGuide=svg(matrixSVG,"g",{"pointer-events":"none",fill:"none",stroke:accent,"stroke-width":1.5});
const rowGuide=svg(matrixGuide,"rect",{x:matrixBox.x,y:0,width:592,height:matrixBox.h});
const colGuide=svg(matrixGuide,"rect",{x:0,y:19,width:matrixBox.w,height:304});
const focusGuide=svg(matrixGuide,"rect",{x:mx(3)+2,y:my(0)+2,width:matrixBox.w-4,height:matrixBox.h-4,"stroke-width":2.7});
const focusMotion=ChartMotion.create({scene:{focus:{x:mx(3),y:my(0)}},duration:410,paint(scene,info){
  const {x,y}=scene.get("focus");
  rowGuide.setAttribute("y",y);colGuide.setAttribute("x",x);
  const opacity=info.phase==="settled"?1:.32;
  rowGuide.setAttribute("opacity",opacity);colGuide.setAttribute("opacity",opacity);
  matrixSVG.dataset.phase=info.phase;
}});
function chooseCell(row,column,animate=true){
  $("matrix-row").value=String(row);$("matrix-week").value=String(column);
  const topic=matrix.rows[row], value=topic.values[column];
  $("matrix-label").textContent=topic.label+" · "+matrix.weeks[column]+" 起的一周";
  $("matrix-value").textContent=value===null?"未报":fmt(value)+" 件";
  const previous=topic.values[column-1];
  const delta=column>0&&value!==null&&previous!==null?value-previous:null;
  const figures=[
    ["队列累计",withCoverage(rowTotals[row])],
    ["本周已知合计",withCoverage(colTotals[column])]
  ];
  if(column>0)figures.splice(1,0,["队列较上周",delta===null?"缺同口径值":(delta>0?"+":"")+fmt(delta)+" 件"]);
  list($("matrix-summary"),figures);
  for(const marker of cellsMatrix){
    const selected=Number(marker.dataset.row)===row&&Number(marker.dataset.column)===column;
    marker.setAttribute("aria-pressed",String(selected));
  }
  focusGuide.setAttribute("x",mx(column)+2);
  focusGuide.setAttribute("y",my(row)+2);
  focusMotion.to({focus:{x:mx(column),y:my(row)}},{duration:animate?410:0});
}
replaceOptions($("matrix-row"),matrix.rows.map((row,i)=>[i,row.label]),0);
replaceOptions($("matrix-week"),matrix.weeks.map((week,i)=>[i,week]),3);
function changeCell(){chooseCell(Number($("matrix-row").value),Number($("matrix-week").value))}
$("matrix-row").onchange=changeCell;$("matrix-week").onchange=changeCell;
const matrixTable=matrix.rows.map((row,i)=>[row.label,...row.values,withMissing(rowTotals[i]),rowTotals[i].known+"/"+rowTotals[i].size]);
matrixTable.push(["周合计",...colTotals.map(withMissing),"—","—"]);
matrixTable.push(["周覆盖",...colTotals.map(item=>item.known+"/"+item.size),"—","—"]);
table($("matrix-data"),["队列",...matrix.weeks,"队列合计","覆盖"],matrixTable);
chooseCell(0,3,false);

$("download").onclick=()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
  const link=document.createElement("a");link.href=url;link.download="售后图型样例源数据.json";link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
};

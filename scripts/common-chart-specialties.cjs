'use strict';
const assert=require('node:assert/strict');
const names={tree:'矩形树图',boxplot:'箱线',candles:'开高低收',stream:'堆叠面积',bullet:'多目标子弹图',gauge:'阈值仪表'};
function choose(d){
 if(d.thresholds && 'target' in d && Number.isFinite(d.target) && d.target>0 && d.thresholds.length) return 'gauge';
 for(const [field,name] of [['hierarchy','tree'],['fiveNumbers','boxplot'],['ohlc','candles'],['seriesTotals','stream'],['targets','bullet']]) if(d[field]) return name;
}
function render(id,d,{esc,fmt,tx,line,box,dot,mark,svg,colors,ink,red,blue,pale}){
 const scope=nums=>{assert.ok(nums.length&&nums.every(Number.isFinite));const lo=Math.min(...nums),hi=Math.max(...nums);return v=>(v-lo)/(hi-lo||1)};
 if(id==='gauge'){
   const range=scope([0,d.target]);assert.ok(Number.isFinite(d.actual)&&d.actual>=0 && d.thresholds.every(v=>Number.isFinite(v)&&v>=0&&v<=d.target));const pos=v=>{const a=Math.PI*(1-Math.min(1,range(v)));return [300+142*Math.cos(a),177-142*Math.sin(a)]};
   const [x,y]=pos(d.actual);
   return svg(225,'<path d="M158 177A142 142 0 0 1 442 177" fill="none" stroke="'+pale+'" stroke-width="10"/>'+d.thresholds.map(v=>{const [x,y]=pos(v);return dot(x,y,5,ink)+tx(x,y-12,fmt(v),'middle')}).join('')+mark(1,line(300,177,x,y,red,3)+dot(x,y,6,red),fmt(d.actual))+tx(300,211,fmt(d.actual)+' / '+fmt(d.target),'middle','key'),d.question);
 }
 if(id==='bullet'){
   const rows=d.targets;assert.ok(rows.every(r=>r.slice(1).every(v=>Number.isFinite(v)&&v>=0)));const k=scope([0,...rows.flatMap(r=>r.slice(1))]);
   return svg(45+rows.length*43,tx(580,19,'实际 / 目标','end')+rows.map(([name,v,t],i)=>{const y=43+i*43,x=121+315*k(t);return mark(i,tx(98,y+4,name,'end')+box(121,y-6,315*k(v),12,blue)+line(x,y-11,x,y+11,red,3)+tx(580,y+5,fmt(v)+' / '+fmt(t),'end'),name+' '+v+' / '+t)}).join(''),d.question);
 }
 if(id==='tree'){
   const rows=d.hierarchy;assert.ok(rows.every(r=>Number.isFinite(r[2])&&r[2]>0));const groups=[...new Set(rows.map(r=>r[0]))],total=rows.reduce((s,r)=>s+r[2],0);let x=10;
   return svg(205,groups.map((g,i)=>{const sub=rows.filter(r=>r[0]===g),s=sub.reduce((a,r)=>a+r[2],0),width=580*s/total;let y=42;const title=tx(x+4,28,g);
    const blocks=sub.map(([_,name,v],j)=>{const h=153*v/s;const b=box(x,y,width,h,colors[i%colors.length]);const lab=width>55&&h>21?'<text x="'+(x+8)+'" y="'+(y+18)+'" style="fill:white">'+esc(name)+' '+fmt(v)+'</text>':'';const sep=line(x,y,x+width,y,'white',1);y+=h;return mark(j,b+lab+sep,g+' · '+name+' '+v,true)}).join('');x+=width;return title+blocks;}).join(''),d.question);
 }
 const rows=d.fiveNumbers||d.ohlc||d.seriesTotals;
 if(id==='boxplot'){
   assert.ok(rows.every(r=>r.length===6 && r.slice(2).every((v,i)=>v>=r[i+1])));const scale=scope(rows.flatMap(r=>r.slice(1))),x=v=>105+320*scale(v);
   return svg(40+rows.length*43,rows.map(([name,min,q1,med,q3,max],i)=>{const y=32+i*43;return mark(i,tx(88,y+4,name,'end')+line(x(min),y,x(max),y,blue)+line(x(min),y-5,x(min),y+5)+line(x(max),y-5,x(max),y+5)+box(x(q1),y-9,x(q3)-x(q1),18,pale)+line(x(med),y-10,x(med),y+10,red,3)+tx(570,y+4,'中位 '+fmt(med),'end'),[name,min,q1,med,q3,max].join(' · '),true)}).join(''),d.question);
 }
 if(id==='candles'){
  const k=scope(rows.flatMap(r=>r.slice(1))),y=v=>162-132*k(v);assert.ok(rows.every(([n,o,h,l,c])=>h>=Math.max(o,c)&&l<=Math.min(o,c)));
  return svg(206,rows.map(([n,o,h,l,c],i)=>{const x=45+(i+.5)*510/rows.length,w=Math.min(32,260/rows.length);return mark(i,line(x,y(h),x,y(l),ink)+box(x-w/2,Math.min(y(o),y(c)),w,Math.max(1,Math.abs(y(o)-y(c))),c>=o?blue:red)+tx(x,190,n,'middle'),n+' · 开 '+o+' 高 '+h+' 低 '+l+' 收 '+c,true)}).join(''),d.question);
 }
 assert.ok(d.labels.length>1 && rows.length>1 && rows.every(r=>r.length===d.labels.length+1 && r.slice(1).every(v=>Number.isFinite(v)&&v>=0)));
 const peaks=rows.map(r=>r.slice(1).reduce((a,b)=>a+b,0)),max=Math.max(1,...peaks),x=i=>32+530*i/(rows.length-1),y=v=>170-133*v/max,base=rows.map(()=>0);
 const layers=d.labels.map((name,j)=>{const top=rows.map((r,i)=>base[i]+r[j+1]),points=top.map((v,i)=>[x(i),y(v)]).concat(base.map((v,i)=>[x(i),y(v)]).reverse());base.splice(0,base.length,...top);return mark(j,'<polygon fill="'+colors[j%colors.length]+'" points="'+points.map(p=>p.join(',')).join(' ')+'"/>',name+' · '+rows.map(r=>r[0]+' '+r[j+1]).join('，'),true);}).join('');
 return svg(203,layers+rows.map((r,i)=>tx(x(i),194,r[0],'middle')+tx(x(i),y(peaks[i])-7,fmt(peaks[i]),'middle')).join(''),d.question);
}
module.exports={choose,render,names};

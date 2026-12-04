'use strict';

const assert = require('node:assert/strict');
const specialties = require('./common-chart-specialties.cjs');
const {ring, funnel} = require('./build_evidence_shapes.cjs');
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = value => Number(value.toFixed(1)).toLocaleString('zh-CN');
const sum = rows => rows.reduce((a,b)=>a+b,0);
const ink = '#243550', red = '#aa412c', blue = '#526e91', pale = '#d9dfe3';
const colors = [red,blue,'#b1945d','#537668','#83697d','#959aa3'];
const tx = (x,y,label,anchor='start',cls='') => `<text x="${x}" y="${y}" text-anchor="${anchor}" class="${cls}">${esc(label)}</text>`;
const line = (x,y,endX,endY,color=ink,width=2) => `<line x1="${x}" y1="${y}" x2="${endX}" y2="${endY}" stroke="${color}" stroke-width="${width}"/>`;
const box = (x,y,w,h,fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
const dot = (x,y,r,c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const mark = (i,body,label,focus=false) => `<g class="mark" style="--i:${i}" ${focus?'tabindex="0" role="button"':''} data-read="${esc(label)}" aria-label="${esc(label)}"><title>${esc(label)}</title>${body}</g>`;
function svg(height,body,label) {return `<svg role="group" aria-label="${esc(label)}" viewBox="0 0 600 ${height}">${body}</svg>`;}
function select(d) {
  const specific = specialties.choose(d);
  if (specific) return specific;
  if ('denominator' in d || 'target' in d) {
    const target = 'target' in d;
    if(d[target?'target':'denominator']>0 && Number.isFinite(d.actual) && d.actual>=0 && (target || d.actual<=d.denominator)) return 'ring';
    return 'value';
  }
  if(d.stages) return d.cohort && d.nested===true && d.stages[0]?.[1]>0 && d.stages.every((r,i)=>Number.isSafeInteger(r[1]) && r[1]>=0 && (!i || r[1]<=d.stages[i-1][1]))?'funnel':'columns';
  if(d.events) return 'clock';
  if(d.launches) return 'fan';
  if(d.assignments) return 'trace';
  if(d.changes) return 'waterfall';
  if(d.cells) return 'matrix';
  if(d.bins) return 'histogram';
  if(d.points) return 'scatter';
  if(d.pairs) return d.partsOfWhole?'stack':'paired';
  if(d.periods) return d.volume && d.periods.every(r=>r[1]===null || r[1]>=0)?'area':'trend';
  if(d.categories) return d.exhaustive?'composition':'columns';
  if(Number.isFinite(d.actual)) return 'value';
  throw Error('缺少可核对的数据关系');
}
const names={columns:'分类条形',trend:'趋势折线',area:'面积趋势',composition:'构成带',stack:'分组堆叠',paired:'哑铃对比',scatter:'散点',matrix:'热力矩阵',waterfall:'瀑布',histogram:'直方',funnel:'阶段漏斗',ring:'单项圆环',clock:'24 小时事件环',fan:'上线时间扇',trace:'逐条归属',value:'主数字'};
function draw(d) {
 const id=select(d), title=d.question || names[id];
 if (specialties.names[id]) return specialties.render(id,d,{esc,fmt,tx,line,box,dot,mark,svg,colors,ink,red,blue,pale});
 const checkNumbers=(values,positive=false)=>assert.ok(values.every(v=>Number.isFinite(v)&&(!positive || v>=0)),'数值缺失或超出适用范围');
 if(id==='funnel') return funnel({label:title,cohort:d.cohort,stages:d.stages,unit:d.unit});
 if(id==='ring') return ring({label:title,numerator:d.actual,denominator:d.target??d.denominator,mode:'target' in d?'progress':'share',unit:d.unit});
 if(id==='value') return svg(160,mark(0,tx(24,106,Number.isFinite(d.actual)?fmt(d.actual)+' '+(d.unit||''):'缺报','start','big'),title),title);
 if(id==='clock'){
   assert.ok(d.events.length && d.zone,'注明时区'); const taken=new Map();
   const marks=d.events.map(([hh,label],i)=>{
    assert.match(hh,/^(?:[01]\d|2[0-3]):[0-5]\d$/); const [h,m]=hh.split(':').map(Number);
    const a=(h+m/60)*Math.PI/12-Math.PI/2,slot=Math.floor((h*60+m)/10);
    const lane=taken.get(slot)||0;taken.set(slot,lane+1);
    assert.ok(lane<6,'同一时段记录密集，改用分时矩阵');
    const radius=116-lane*10, x=300+radius*Math.cos(a), y=160+radius*Math.sin(a);
    return mark(i,line(300+84*Math.cos(a),160+84*Math.sin(a),x,y,pale)+dot(x,y,4,red),hh+' · '+label,true);
   }).join('');
   return svg(315,'<circle cx="300" cy="160" r="116" fill="none" stroke="'+pale+'"/>'+tx(300,25,'00','middle')+tx(445,165,'06')+tx(300,306,'12','middle')+tx(154,165,'18','end')+tx(300,161,d.events.length+' 次','middle','key')+tx(300,184,d.zone,'middle')+marks,title);
 }
 if(id==='fan'){
   const rows=d.launches.map(([name,date,v])=>[name,Date.parse(date),v,date]).sort((a,b)=>a[1]-b[1]);
   checkNumbers(rows.map(r=>r[1]));checkNumbers(rows.map(r=>r[2]),true);
   const lo=rows[0][1],span=rows.at(-1)[1]-lo||1, max=Math.max(1,...rows.map(r=>r[2]));
   return svg(280,rows.map(([label,t,v,date],i)=>{
    const a=Math.PI+Math.PI*(t-lo)/span, radius=68+125*v/max;
    const x=300+radius*Math.cos(a), y=223+radius*Math.sin(a);
    const title=label+' · '+date+' · '+fmt(v)+(d.unit||'');
    return mark(i,line(300+68*Math.cos(a),223+68*Math.sin(a),x,y,blue,3)+dot(x,y,5,red)+tx(x,y-10,label,'middle'),title,true);
   }).join('')+tx(300,258,'角度按上线日期推进 · 线长表示当前规模','middle'),title);
 }
 if(id==='trace'){
   const rows=d.assignments, groups=[...new Set(rows.map(r=>r[1]))];
   assert.equal(new Set(rows.map(r=>r[0])).size,rows.length,'记录 ID 须唯一');
   const h=Math.max(120,rows.length*32+28),dest=g=>h*(groups.indexOf(g)+1)/(groups.length+1);
   return svg(h,rows.map(([label,g],i)=>{
    const y=24+i*32, end=dest(g),curve='M170 '+y+' C290 '+y+' 315 '+end+' 442 '+end;
    return mark(i,box(4,y-13,156,27,'transparent')+tx(155,y+5,label,'end')+'<path d="'+curve+'" fill="none" stroke="'+colors[groups.indexOf(g)%colors.length]+'" stroke-width="2"/><path d="'+curve+'" fill="none" stroke="transparent" stroke-width="14"/>',label+' → '+g,true);
   }).join('')+groups.map(g=>dot(445,dest(g),5,ink)+tx(460,dest(g)+5,g)).join(''),title);
 }
 if(id==='matrix'){
   const xs=[...new Set(d.cells.map(r=>r[0]))], ys=[...new Set(d.cells.map(r=>r[1]))],w=460/xs.length;
   checkNumbers(d.cells.map(r=>r[2]),true);
   const max=Math.max(1,...d.cells.map(r=>r[2]));
   return svg(50+ys.length*42,xs.map((x,i)=>tx(110+(i+.5)*w,21,x,'middle')).join('')+ys.map((y,i)=>tx(95,60+42*i,y,'end')).join('')+d.cells.map(([a,b,v],i)=>{
    const x=110+xs.indexOf(a)*w,y=34+ys.indexOf(b)*42;
    return mark(i,box(x,y,w-3,37,'hsl(214 25% '+(94-31*v/max)+'%)')+tx(x+w/2,y+24,fmt(v),'middle'),[a,b,v].join(' · '));
   }).join(''),title);
 }
 if(id==='scatter'){
   const rows=d.points;checkNumbers(rows.flatMap(r=>r.slice(1)));const axis=(i,v)=>{const vs=rows.map(r=>r[i]);return (v-Math.min(...vs))/(Math.max(...vs)-Math.min(...vs)||1)};
   const labels=d.labels||['X','Y'];
   return svg(248,tx(22,22,labels[1])+line(50,195,567,195,pale)+tx(567,235,labels[0],'end')+rows.map(([name,x,y],i)=>mark(i,dot(65+480*axis(1,x),175-128*axis(2,y),6,red)+tx(65+480*axis(1,x),161-128*axis(2,y),name,'middle'),name+' · '+labels[0]+' '+x+' · '+labels[1]+' '+y,true)).join(''),title);
 }
 if(id==='trend'||id==='area'){
   const rows=d.periods; const values=rows.map(r=>r[1]).filter(v=>v!==null); checkNumbers(values);assert.ok(values.length);
   const min=Math.min(id==='area'?0:Infinity,...values), max=Math.max(...values), x=i=>38+i*512/Math.max(1,rows.length-1),y=v=>169-124*(v-min)/(max-min||1);
   let last=null; const body=rows.map(([label,v],i)=>{
    if(v===null){last=null;return tx(x(i),198,'缺报','middle');}
    let segment='';if(last){const [lx,ly]=last;if(id==='area')segment='<path d="M'+lx+' 169 L'+lx+' '+ly+' L'+x(i)+' '+y(v)+' V169Z" fill="'+pale+'"/>';segment+=line(lx,ly,x(i),y(v),blue,3);}
    last=[x(i),y(v)];return mark(i,segment+dot(x(i),y(v),4,red)+tx(x(i),y(v)-12,fmt(v),'middle')+tx(x(i),220,label,'middle'),label+' · '+v);
   }).join('');return svg(234,body,title);
 }
 if(id==='composition'){
   const rows=d.categories;checkNumbers(rows.map(r=>r[1]),true); const total=sum(rows.map(r=>r[1]));assert.ok(total>0);let left=15;
   return svg(82+rows.length*25,rows.map(([name,v],i)=>{const w=570*v/total;const b=box(left,22,w,36,colors[i%colors.length]);left+=w;return mark(i,b+dot(22,85+i*25,4,colors[i%colors.length])+tx(38,90+i*25,name)+tx(580,90+i*25,fmt(v)+' · '+fmt(100*v/total)+'%','end'),name+' '+v);}).join(''),title);
 }
 if(id==='paired'||id==='stack'){
   const rows=d.pairs;checkNumbers(rows.flatMap(r=>r.slice(1)),id==='stack');const labels=d.labels||['甲','乙'];
   const vals=rows.flatMap(r=>r.slice(1)), lo=Math.min(0,...vals), hi=id==='stack'?Math.max(...rows.map(r=>r[1]+r[2])):Math.max(d.unit==='%'?100:0,...vals);
   const scale=v=>121+310*(v-lo)/(hi-lo||1);
   return svg(48+rows.length*40,rows.map(([name,a,b],i)=>{
    const y=49+i*40, left=scale(a),right=scale(b);
    const geometry=id==='stack'?box(121,y-7,left-121,14,blue)+box(left,y-7,scale(a+b)-left,14,red):line(left,y,right,y,pale,4)+dot(left,y,6,blue)+dot(right,y,4,red);
    return mark(i,tx(98,y+5,name,'end')+geometry+tx(584,y+5,fmt(a)+' / '+fmt(b),'end'),name+' · '+labels[0]+' '+fmt(a)+' · '+labels[1]+' '+fmt(b),true);
   }).join(''),title);
 }
 if(id==='histogram'){
   const rows=d.bins;assert.ok(rows.every(([a,b,n],i)=>b>a && (!i || rows[i-1][1]===a) && Number.isSafeInteger(n)&&n>=0));
   const lo=rows[0][0],span=rows.at(-1)[1]-lo,density=rows.map(([a,b,n])=>n/(b-a)),max=Math.max(1,...density);
   return svg(220,rows.map(([a,b,n],i)=>{const x=36+520*(a-lo)/span,w=520*(b-a)/span,h=128*density[i]/max;return mark(i,box(x,163-h,w-.8,h,blue)+tx(x+w/2,154-h,n,'middle')+tx(x,184,a,'middle'),a+'–'+b+' · '+n);}).join('')+tx(556,184,rows.at(-1)[1],'middle')+tx(556,211,'柱面积对应频数','end'),title);
 }
 if(id==='waterfall'){
   let cur=d.opening;checkNumbers([cur,...d.changes.map(r=>r[1])]);
   const rows=[[d.startLabel||'期初',0,cur],...d.changes.map(([n,v])=>{const prev=cur;cur+=v;return [n,prev,cur];}),[d.endLabel||'期末',0,cur]];
   const vals=rows.flatMap(r=>r.slice(1)),lo=Math.min(...vals),hi=Math.max(...vals),y=v=>168-128*(v-lo)/(hi-lo||1),w=540/rows.length;
   return svg(210,rows.map(([n,a,b],i)=>{const x=26+w*i;return mark(i,(i?line(x-.46*w,y(i===rows.length-1?b:a),x,y(i===rows.length-1?b:a),pale):'')+box(x,Math.min(y(a),y(b)),.54*w,Math.abs(y(a)-y(b)),i===0||i===rows.length-1?ink:b<a?red:blue)+tx(x+.27*w,Math.min(y(a),y(b))-9,fmt(b-a),'middle')+tx(x+.27*w,197,n,'middle'),n+' · '+fmt(b-a));}).join(''),title);
 }
 const rows=d.stages||d.categories;checkNumbers(rows.map(r=>r[1]));const lo=Math.min(0,...rows.map(r=>r[1])),hi=Math.max(d.unit==='%'?100:0,...rows.map(r=>r[1])),x=v=>130+315*(v-lo)/(hi-lo||1);
 return svg(26+rows.length*38,rows.map(([name,v],i)=>{const y=18+i*38;const color=d.seriesOrder?[blue,red][i%2]:i===0?red:blue;return mark(i,tx(112,y+6,name,'end')+box(Math.min(x(0),x(v)),y-6,Math.abs(x(v)-x(0)),12,color)+tx(568,y+6,fmt(v),'end'),name+' · '+v);}).join(''),title);
}
module.exports={select,draw,names:{...names,...specialties.names},esc,fmt};

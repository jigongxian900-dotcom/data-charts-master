'use strict';
const dataset=JSON.parse(document.getElementById('observations').textContent);
const rows=dataset.records;
const names={
  Adelie:'阿德利企鹅',Chinstrap:'帽带企鹅',Gentoo:'巴布亚企鹅',
  Biscoe:'比斯科岛',Dream:'梦岛',Torgersen:'托格森岛',
};
const order=['Adelie','Chinstrap','Gentoo'];
const groups=order.map((key,index)=>({key,index,label:names[key],rows:rows.filter(row=>row.species===key)}));
const paired=rows.filter(row=>row.flipper!==null&&row.mass!==null);
const points=rows.filter(row=>row.mass!==null);
const value=(n,unit='')=>n===null?'未记录':n.toLocaleString('zh-CN',{maximumFractionDigits:2})+unit;
const labelFor=r=>`${r.id} · ${names[r.species]} · ${r.year} · ${names[r.island]}`;
const median=values=>{
  const sorted=[...values].sort((a,b)=>a-b);
  return (sorted[Math.floor((sorted.length-1)/2)]+sorted[Math.ceil((sorted.length-1)/2)])/2;
};
const bodyMedian=median(points.map(r=>r.mass));
const groupMedian=key=>median(points.filter(row=>row.species===key).map(row=>row.mass));
const years=[2007,2008,2009].map(year=>({year,n:rows.filter(row=>row.year===year).length}));
const islands=['Biscoe','Dream','Torgersen'];
const state={kind:'distribution',style:'specimen',palette:'graphite',icon:'line',report:'brief',selected:'',view:'charts'};
const app=document.getElementById('studio');
let reportPlayback=null;
const displays={
  swiss:{name:'瑞士商务',source:'国际主义平面设计',use:'中轴对齐与少量实色，经营信息容易扫读',mark:'solid'},
  specimen:{name:'自然志图谱',source:'博物学版画与科学图版',use:'逐条记录、侧边小注和精确读数',mark:'ring'},
  bauhaus:{name:'包豪斯几何',source:'Bauhaus',use:'圆、方、三角建立稳定类别',mark:'geometry'},
  deco:{name:'装饰艺术',source:'Art Deco',use:'双线边界、竖向节奏与阶差',mark:'frame'},
  woodcut:{name:'木版套色',source:'浮世绘木版印刷',use:'平涂的块面与不对称留白',mark:'lozenge'},
  sparse:{name:'极简点线',source:'极简主义',use:'缩减描绘，只留端点、基准和读数',mark:'end'},
  construct:{name:'构成主义',source:'Constructivism',use:'海报式比例与有力的句首对齐',mark:'flag'},
  stijl:{name:'风格派网格',source:'De Stijl',use:'直角、矩形和共用尺度',mark:'square'},
  scroll:{name:'水墨册页',source:'中国手卷与册页',use:'横向留白，读数像题注一样靠近对象',mark:'brush'},
  tessellation:{name:'多边形拼嵌',source:'伊斯兰几何装饰',use:'等大的多边形承载真实重复记录',mark:'hex'},
  nouveau:{name:'新艺术曲线',source:'Art Nouveau',use:'流动的线条与轻盈的轮廓',mark:'petal'},
};
// Paper, plot surface, ink, muted text, rule, accent and three categorical inks.
const palettes={
  graphite:['石墨纸','#f1efeb','#fffefa','#252423','#55514c','#c4c1b9','#50524d','#3c413f','#82533d','#696477'],
  navy:['海军蓝','#e6eef4','#f8fcff','#142b43','#364f62','#aec0cd','#204878','#284d82','#9a542e','#457265'],
  warm:['暗红印记','#f0d9d5','#fff6f3','#37221e','#694632','#c6a09b','#a42437','#a22834','#365c66','#7a5726'],
  ink:['宣纸松烟','#e9dfcd','#fbf3e3','#25271b','#535340','#c7b79a','#4a5538','#394629','#a24130','#49617b'],
  cobalt:['群青档案','#dce4ff','#f4f6ff','#141e47','#3c4c78','#aab8f1','#3146bb','#3345bb','#963356','#4f662f'],
  deco:['铜绿与赭石','#e2e6d8','#f4f2e0','#222e2c','#43594f','#a6b3a0','#1e6e67','#226b62','#924820','#5d4c87'],
  wood:['靛青与柿朱','#ecd3ab','#faf0dc','#24303c','#514a3d','#bb9d79','#923627','#2e4c76','#a83624','#55602c'],
  plum:['墨梅与灰藤','#2f2130','#422b3f','#f8eafd','#e5c9dc','#785a71','#f3bcce','#f8b0ca','#efcc8c','#94cbd2'],
  moss:['苔绿与矿蓝','#dce7c7','#f6fae8','#243021','#4c5941','#a9b395','#435d33','#47612f','#904b21','#274e6d'],
  night:['夜场蓝黑','#121d26','#1b2933','#eff7f3','#acc4ce','#465f65','#cbe997','#b7e782','#9cc7fc','#ffad91'],
};
const iconStyles={line:'极细描线',geometric:'几何端点',solid:'实心剪影',round:'圆弧线',stamp:'图章轮廓',carved:'木版断线',corner:'直角构件',signal:'反白符号'};
const directions={
  briefing:{label:'商务 · 钢蓝',hint:'瑞士商务与描线，突出量级和变化',style:'swiss',palette:'navy',icon:'line'},
  atlas:{label:'研究 · 纸墨',hint:'自然志与几何端点，逐条核读',style:'specimen',palette:'graphite',icon:'geometric'},
  print:{label:'艺术 · 靛朱',hint:'纵向木版与细刻，强调样本轮廓',style:'woodcut',palette:'wood',icon:'carved'},
  exhibition:{label:'展讯 · 深梅',hint:'装饰艺术配反白图章',style:'deco',palette:'plum',icon:'stamp'},
  operations:{label:'监控 · 夜场',hint:'对齐的矩形与高反差信号',style:'stijl',palette:'night',icon:'signal'},
};
const reportStyles={
  brief:{name:'商务决策简报',hint:'一个判断与两项证据',title:'巴布亚企鹅的典型体重更高',dek:'三种企鹅放在同一把秤上。中位数概括典型体重，逐条观测显示三个物种的体重范围仍有重叠。',charts:['ranking','distribution'],art:'swiss'},
  feature:{name:'编辑部专题',hint:'章节递进与宽窄变化',title:'企鹅的尺度',dek:'从体重的细小差别出发，再跟着两个尺度一起变化。最后回到观测发生的岛屿。',charts:['distribution','correlation','spatial'],art:'specimen'},
  paper:{name:'研究图版',hint:'方法栏、分图与单位',title:'体尺的组间对照',dek:'样本范围、单位和配对数先交代，再查看体重分布、鳍长与体重的对应以及样本构成。',charts:['correlation','distribution','composition'],art:'sparse'},
  poster:{name:'数据艺术海报',hint:'一张主图占最大篇幅',title:'一粒点，一条南极观测',dek:'每一粒点都来自一条真实称重记录。颜色和固定图带区分物种。',charts:['distribution','composition','ranking'],art:'woodcut'},
  dashboard:{name:'样本监测台',hint:'覆盖首排、结构与时段',title:'这批样本覆盖了什么',dek:'从样本量开始，查看三年的记录数、物种构成以及每个岛的实际观测组合。',charts:['time','composition','spatial'],art:'bauhaus'},
  chronicle:{name:'田野年鉴',hint:'时间轴与地点编目',title:'三个年份留下的观测',dek:'2007 至 2009 年的记录按年陈列。岛屿矩阵说明采样组合，体重分布保留观测细节。',charts:['time','spatial','distribution'],art:'deco'},
  gallery:{name:'展览图录',hint:'大幅图版加两张小图',title:'三组有重叠的体尺',dek:'鳍长与体重放在同一张图上，旁边的图解释样本构成和典型体重。',charts:['correlation','composition','ranking'],art:'stijl'},
  explainer:{name:'证据说明书',hint:'问题、基准、原值、核对',title:'一个中位数能说明多少',dek:'先对照各物种相对于总体中位数的偏差，再用全部原始称重揭示共同范围。',charts:['deviation','magnitude','distribution'],art:'construct'},
};
const refs=[
  ['调研一页纸','把调查的主要结论提到开头，再依次放三项证据。','1080 px · 3 图'],
  ['年度里程碑','以阶段节点推进，适合回顾进展与关键变化。','980 px · 3 图'],
  ['年度数据海报','适合单张版面并读多项年度统计，密度较高。','1080 px · 4 图'],
  ['月度运营','把周期读数、差异与明细集中在一个报告。','1080 px · 4 图'],
  ['影响力故事','窄版留出篇幅解释少数证据，适合有前后变化的故事。','760 px · 2 图'],
  ['产品八年年鉴','给多年的规模、里程碑和分项安排层次。','980 px · 4 图'],
  ['调研拼贴海报','调查维度可并置，适合展览与横向浏览。','980 px · 5 图'],
  ['单位人群一页','用人群单位解释总体与分组，控制密度。','880 px · 2 图'],
  ['数据故事仪表盘','指标先说明大局，再下看各图。','1080 px · 4 图与指标'],
  ['旅行手记','用地点或主题组织图文，表格保存记录。','980 px · 4 图与表'],
  ['研究简报卡','固定长幅，只突出一项判断及少量证据。','600×1000 · 2 图 · CDN'],
  ['周报速览','当期结论和可重复读取的证据槽位。','1080 px · 4 图 · CDN'],
];
const categories={
  distribution:{name:'分布',title:'逐只看体重落在哪里',note:`${points.length} 个点对应 ${points.length} 条真实称重记录，另有 ${rows.length-points.length} 条体重缺失。横坐标是实测体重，组内纵向错开仅为防重叠。`},
  ranking:{name:'排名',title:'哪个物种的体重中位数更高',note:'按体重中位数排序，长度从零开始。相同读数并列，每组附有效样本量。'},
  correlation:{name:'相关',title:'体重和鳍长怎样一起变化',note:`${paired.length} 条记录同时有体重和鳍长。一点对应一条配对记录；点击或按编号查看原值。`},
  time:{name:'时间变化',title:'三年各记录了多少条',note:'横向位置是采样年份，纵向是记录数。各年的采样构成可能不同。'},
  composition:{name:'部分与整体',title:'344 条记录由三个物种组成',note:'分母为全部 344 条记录，分段宽度按样本占比，不用于估计野外占比。'},
  magnitude:{name:'量级',title:'三个物种各有多少样本',note:'每条记录只归入一个物种；保留固定分类顺序，条长从零计。'},
  deviation:{name:'偏差',title:'中位数离总体中位数多远',note:`以全部有效称重的中位数 ${value(bodyMedian,' 克')}为参照，左侧低于参照，右侧高于参照。`},
  spatial:{name:'空间',title:'三个岛记录了哪些物种',note:'按真实观测岛屿交叉计数。位置为表格行列，样本没有逐只经纬度。'},
  flow:{name:'流向',title:'追踪路径需要起点、去向和同一条记录',note:'企鹅数据只提供采样岛屿。流向示例另看有实际关联键的数据。'},
};
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const text=(x,y,t,cls='',anchor='start')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" class="${cls}">${esc(t)}</text>`;
const line=(x1,y1,x2,y2,cls='guide')=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}"/>`;
const rect=(x,y,w,h,cls,extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${cls}" ${extra}/>`;
const anim=(at,markup,cls='')=>`<g class="${cls}" data-beat style="--beat:${at.toFixed(2)}s">${markup}</g>`;
const axis=(scale,ticks,y,unit)=>line(scale(ticks[0]),y,scale(ticks.at(-1)),y,'axis')+
  ticks.map(t=>line(scale(t),y,scale(t),y+6,'axis')+text(scale(t),y+27,value(t),'axis-text','middle')).join('')+
  text(934,y+47,unit,'axis-text','end');
const canvas=(height,alt,content)=>`<svg class="chart" viewBox="0 0 960 ${height}" role="img" aria-label="${esc(alt)}">${content}</svg>`;

function mark(x,y,r,cls,style,group){
  const kind=displays[style].mark;
  if(kind==='geometry' && group===2)return `<path d="M${x} ${y-r}l${r} ${r*1.8}h${-2*r}z" class="${cls}"/>`;
  if(kind==='lozenge')return `<path d="M${x} ${y-r}l${r} ${r}l${-r} ${r}l${-r} ${-r}z" class="${cls}"/>`;
  if(kind==='flag')return `<path d="M${x-r} ${y+r}l${r} ${-2*r}l${r} ${2*r}z" class="${cls}"/>`;
  if(kind==='hex')return `<polygon points="${Array.from({length:6},(_,i)=>[x+r*Math.cos(i*Math.PI/3),y+r*Math.sin(i*Math.PI/3)].join(',')).join(' ')}" class="${cls}"/>`;
  if(kind==='end')return `<path d="M${x-r} ${y}h${2*r}m${-r} ${-r}v${2*r}" class="${cls}"/>`;
  if(kind==='frame')return rect(x-r*.86,y-r*.86,r*1.72,r*1.72,cls,'style="fill:var(--surface)"');
  if(kind==='brush'||kind==='petal')return `<ellipse cx="${x}" cy="${y}" rx="${kind==='brush'?r*1.15:r*.78}" ry="${kind==='brush'?r*.63:r*1.12}" class="${cls}" ${kind==='petal'?'style="fill:var(--surface)"':''}/>`;
  if(kind==='square'||(kind==='geometry'&&group===1))return rect(x-r*.86,y-r*.86,r*1.72,r*1.72,cls);
  return `<circle cx="${x}" cy="${y}" r="${r}" class="${cls}" ${['ring','frame'].includes(kind)?'style="fill:var(--surface)"':''}/>`;
}
function recordMark(record,x,y,r,index,style,at,interactive){
  const pinned=record.id===state.selected?' selected':'';
  return `<g class="record series-${index}${pinned}" ${interactive?`data-record="${record.id}"`:''} data-beat style="--beat:${at.toFixed(2)}s">${mark(x,y,r,'mark dot',style,index)}<title>${esc(labelFor(record)+' · '+value(record.mass,' 克')+' · 鳍长 '+value(record.flipper,' 毫米'))}</title></g>`;
}
function swarms(group,base,scale,style,interactive,vertical=false){
  const placed=[];
  const visible=group.rows.filter(row=>row.mass!==null).sort((a,b)=>a.mass-b.mass);
  return visible.map((row,i)=>{
    const x=scale(row.mass);
    let y=base;
    for(let step=0;placed.some(p=>Math.hypot(p.x-x,p.y-y)<7.6);step++){
      y=base+Math.ceil((step+1)/2)*8*(step%2?-1:1);
    }
    placed.push({x,y});
    return recordMark(row,vertical?y:x,vertical?x:y,3.2,group.index,style,.18+i*.004+group.index*.12,interactive);
  }).join('');
}
function distribution(style,interactive){
  if(style==='woodcut'){
    const scale=weight=>342-(weight-2500)*273/4000;
    const ticks=[2500,3500,4500,5500,6500];
    const guide=line(128,scale(6500),128,scale(2500),'axis')+ticks.map(weight=>line(122,scale(weight),128,scale(weight),'axis')+
      text(111,scale(weight)+5,value(weight),'axis-text','end')).join('')+text(70,46,'体重 · 克','axis-text');
    const plate=groups.map((group,i)=>{
      const center=275+250*i, measured=group.rows.filter(r=>r.mass!==null), mid=groupMedian(group.key);
      return line(center-104,358,center+104,358)+text(center,386,group.label,'','middle')+
        text(center,419,`n = ${measured.length}`,'axis-text','middle')+swarms(group,center,scale,style,interactive,true)+
        anim(.94+i*.1,line(center+80,scale(mid),center+97,scale(mid),'axis')+text(center+103,scale(mid)+5,value(mid,' g'),'axis-text'));
    }).join('');
    return canvas(451,`三个物种的逐条体重分布，${points.length} 条观测，纵轴为体重`,guide+plate);
  }
  const x=n=>200+(n-2500)*686/4000;
  const chart=groups.map((g,i)=>{
    const y=71+139*i, n=g.rows.filter(r=>r.mass!==null).length, m=groupMedian(g.key);
    return text(12,y-5,g.label)+text(12,y+24,`n = ${n}`,'axis-text')+
      swarms(g,y,x,style,interactive)+anim(.94+i*.1,line(x(m),y-61,x(m),y-39,'axis')+
        text(x(m),y-65,value(m,' g'),'axis-text','middle'));
  }).join('');
  return canvas(445,`三个物种的逐条体重分布，${points.length} 条观测`,chart+axis(x,[2500,3500,4500,5500,6500],382,'克'));
}
function correlation(style,interactive){
  const x=v=>97+(v-170)*763/70, y=v=>341-(v-2500)*260/4000;
  const keys=groups.map((g,i)=>`<g class="series-${i}">${mark(120+i*235,28,5,'mark',style,i)}${text(137+i*235,34,g.label)}</g>`).join('');
  const observed=groups.map(g=>g.rows.filter(r=>r.flipper!==null&&r.mass!==null)
    .map((r,i)=>recordMark(r,x(r.flipper),y(r.mass),3.6,g.index,style,.13+i*.004+g.index*.12,interactive)).join('')).join('');
  return canvas(405,`鳍长与体重散点图，${paired.length} 条成对观测`,keys+
    line(97,81,97,341,'axis')+text(25,65,'体重 · 克','axis-text')+
    [2500,3500,4500,5500,6500].map(v=>line(91,y(v),97,y(v),'axis')+text(83,y(v)+5,value(v),'axis-text','end')).join('')+
    axis(x,[170,180,190,200,210,220,230,240],341,'鳍长 · 毫米')+observed);
}
function barGeometry(x0,y,w,style,index){
  const k=displays[style].mark;
  if(['end','ring','brush','petal'].includes(k))return line(x0,y,x0+w,y,'connector')+mark(x0+w,y,6,'mark',style,index);
  const h={solid:28,geometry:19,frame:31,lozenge:26,flag:15,square:24,hex:22}[k];
  return rect(x0,y-h/2,w,h,k==='frame'?'band':'mark',k==='geometry'?'rx="8"':'');
}
function bars(kind,style){
  const items=groups.map(g=>({...g,n:kind==='ranking'?groupMedian(g.key):g.rows.length}));
  if(kind==='ranking')items.sort((a,b)=>b.n-a.n);
  const max=kind==='ranking'?6000:160, x=n=>200+613*n/max;
  return canvas(330,categories[kind].title,items.map((g,i)=>{
    const y=57+i*76,at=.13+i*.14;
    return `<g class="series-${g.index}">${text(12,y+8,g.label)}${anim(at,barGeometry(x(0),y,x(g.n)-x(0),style,g.index),'length-mark')}
    ${anim(at+.47,text(x(g.n)+15,y+8,value(g.n),'value')+(kind==='ranking'?text(928,y+8,'n = '+g.rows.filter(r=>r.mass!==null).length,'axis-text','end'):''))}</g>`;
  }).join('')+axis(x,kind==='ranking'?[0,1500,3000,4500,6000]:[0,40,80,120,160],272,kind==='ranking'?'克':'条记录'));
}
function deviation(style){
  const x=v=>515+v*310/1600;
  const entries=groups.map(g=>({...g,d:groupMedian(g.key)-bodyMedian}));
  return canvas(321,'各物种中位体重偏离总体中位数',line(x(0),24,x(0),249,'axis')+
    entries.map((g,i)=>{
      const y=51+75*i, left=x(Math.min(0,g.d)),w=Math.abs(x(g.d)-x(0));
      return `<g class="series-${g.index}">${text(11,y+7,g.label)}${anim(.1+i*.16,rect(left,y-8,w,16,'mark'))}
      ${anim(.41+i*.16,mark(x(g.d),y,6,'mark',style,g.index)+text(x(g.d)+(g.d<0?-16:16),y+7,(g.d>0?'+':'')+value(g.d),'value',g.d<0?'end':'start'))}</g>`;
    }).join('')+axis(x,[-1000,-500,0,500,1000,1500],259,'偏差 · 克'));
}
function composition(style){
  let x=54;
  const marks=groups.map(g=>{
    const w=854*g.rows.length/rows.length, left=x, center=x+w/2;
    x+=w;
    const type=displays[style].mark;
    return `<g class="series-${g.index}">${anim(.13+g.index*.20,rect(left,56,w,74,type==='frame'||type==='ring'?'band':'mark'),'length-mark')}
    ${anim(.68+g.index*.20,text(center,180,g.label,'','middle')+text(center,217,`${g.rows.length} 条 · ${value(100*g.rows.length/rows.length,'%')}`,'value','middle'))}</g>`;
  }).join('');
  return canvas(264,'三个物种的样本构成，分母 '+rows.length,marks);
}
function time(style){
  const xs=[130,475,820], y=n=>246-n*169/130;
  const route=years.map((d,i)=>(i?'L':'M')+xs[i]+' '+y(d.n)).join(' ');
  return canvas(316,'2007 至 2009 年的样本数',line(xs[0],246,xs[2],246,'axis')+
    text(xs[0]-15,252,'0','axis-text','end')+`<path class="connector trace" pathLength="1" d="${route}"/>`+
    years.map((d,i)=>anim(i*.43,`<g class="series-0">${mark(xs[i],y(d.n),8,'mark',style,0)}${text(xs[i],y(d.n)-19,value(d.n,' 条'),'value','middle')}</g>`)+
      text(xs[i],280,d.year,'axis-text','middle')).join(''));
}
function spatial(){
  const matrix=islands.map(island=>groups.map(g=>g.rows.filter(r=>r.island===island).length));
  return canvas(318,'三个岛屿和三个物种的样本计数矩阵',groups.map((g,i)=>text(374+235*i,34,g.label,'axis-text','middle')).join('')+
    islands.map((name,i)=>{
      const y=89+i*78;
      return text(14,y+9,names[name])+line(14,y+33,925,y+33)+matrix[i].map((n,j)=>{
        const x=361+235*j;
        return `<g class="series-${j}">${anim(.12+i*.18,n?`<circle class="mark" cx="${x-29}" cy="${y}" r="${Math.sqrt(n)*1.7}"/>`+text(x,y+8,value(n),'value'):text(x,y+8,'0','axis-text'))}</g>`;
      }).join('');
    }).join(''));
}
const chartRenderers={distribution,correlation,ranking:style=>bars('ranking',style),magnitude:style=>bars('magnitude',style),deviation,composition,time,spatial};

function icon(subject,style){
  const filled={
    distribution:'M3 17h18v3H3zM6 12h3v3H6zM11 8h3v7h-3zM16 11h3v4h-3z',
    ranking:'M4 5h16v3H4zM4 11h11v3H4zM4 17h6v3H4z',
    correlation:'M4 4h2v14h14v2H4zM8 14h3v3H8zM12 10h3v3h-3zM16 6h3v3h-3z',
    time:'M3 17h18v3H3zM4 12l6-6 4 3 6-5 1.5 2-7.5 6L10 9l-4 5z',
    composition:'M3 6h6v12H3zM10 6h7v12h-7zM18 6h3v12h-3z',
    magnitude:'M4 12h4v8H4zM10 8h4v12h-4zM16 4h4v16h-4z',
    deviation:'M11 4h2v16h-2zM4 11h6v4H4zM14 7h7v4h-7z',
    spatial:'M12 21s-7-8-7-12a7 7 0 1 1 14 0c0 4-7 12-7 12zM12 6a3 3 0 1 0 0 6 3 3 0 1 0 0-6z',
    flow:'M3 11h7l6-6h5v3h-4l-4 4 4 4h4v3h-5l-6-6H3z',
  };
  if(style==='solid')return `<svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16"><path d="${filled[subject]}" fill-rule="evenodd" fill="currentColor"/></svg>`;
  const lines={
    distribution:'M4 16h16M6 12h.1M10 8h.1M10 12h.1M14 8h.1M14 12h.1M18 12h.1',
    ranking:'M5 5v14m0-12h13M5 12h9m-9 5h5',
    correlation:'M5 5v14h14M8 15h.1M12 12h.1M15 8h.1M18 6h.1',
    time:'M3 17h18M5 13l5-5 4 3 5-6',
    composition:'M4 7h16v10H4zM10 7v10m5-10v10',
    magnitude:'M4 17h16M6 17V9h4v8m4 0V6h4v11',
    deviation:'M12 4v16m-7-6h7m0-5h7',
    spatial:'M6 9a6 6 0 1 1 12 0c0 4-6 10-6 10s-6-6-6-10zM12 9h.1',
    flow:'M4 12h7m0 0 6-6m-6 6 6 6m-1-12h4m-4 12h4',
  };
  const thick={line:1.2,geometric:1.5,round:1.8,stamp:1.4,carved:1.65,corner:1.75,signal:1.8}[style];
  const enclosing=style==='stamp'?'<circle cx="12" cy="12" r="11" fill="none" stroke="currentColor" opacity=".45"/>':
    style==='signal'?'<rect x="1" y="1" width="22" height="22" rx="3" fill="var(--ink)"/>':'';
  const fg=style==='signal'?'var(--surface)':'currentColor';
  const dash=style==='carved'?' stroke-dasharray="4 1.8"':'';
  const term=style==='geometric'?'<rect x="18" y="3" width="2.5" height="2.5" fill="currentColor"/>':'';
  return `<svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16">${enclosing}
    <path d="${lines[subject]}" fill="none" stroke="${fg}" stroke-width="${thick}" stroke-linejoin="${style==='corner'?'miter':'round'}" stroke-linecap="${style==='corner'?'square':'round'}"${dash}/>${term}</svg>`;
}
const intro=(kicker,title,desc)=>`<header class="intro"><div><div class="kicker">${kicker}</div><h1>${title}</h1></div><p>${desc}</p></header>`;
const choice=(key,selected,label,inner)=>`<button type="button" data-${key}="${label}" aria-pressed="${selected===label}">${inner}</button>`;
const about=r=>`<b>${labelFor(r)}</b>　体重 ${value(r.mass,' 克')}　鳍长 ${value(r.flipper,' 毫米')}　喙长 ${value(r.bill,' 毫米')}　喙深 ${value(r.depth,' 毫米')}　性别 ${r.sex===null?'未记录':r.sex==='female'?'雌':'雄'}`;
function table(){
  const columns=['样本编号','物种','岛屿','年份','体重（克）','鳍长（毫米）','喙长（毫米）','喙深（毫米）','性别'];
  return `<div class="record-table"><table><thead><tr>${columns.map(h=>'<th scope="col">'+h+'</th>').join('')}</tr></thead><tbody>${
    rows.map(r=>'<tr>'+[r.id,names[r.species],names[r.island],r.year,value(r.mass),value(r.flipper),value(r.bill),value(r.depth),
      r.sex===null?'未记录':r.sex==='female'?'雌':'雄'].map(s=>'<td>'+s+'</td>').join('')+'</tr>').join('')
  }</tbody></table></div>`;
}
function recordPanel(kind){
  const options=rows.map(r=>`<option value="${r.id}" ${state.selected===r.id?'selected':''}>${labelFor(r)}</option>`).join('');
  const row=rows.find(r=>r.id===state.selected);
  const plotted=row&&(kind==='correlation'?row.flipper!==null&&row.mass!==null:row.mass!==null);
  return `<div class="selection"><label for="record">查看观测</label><select id="record"><option value="">选择原始行</option>${options}</select>
    <output id="record-detail" aria-live="polite">${row?about(row)+(plotted?'':'　当前图的测量项缺失'):'点击图中标记，或选择样本编号。'}</output></div>`;
}
function toolbox(){
  const swatches=Object.entries(palettes).map(([k,[name,paper,surface,ink,muted,rule,accent,a,b,c]])=>
    choice('palette-option',state.palette,k,`<span class="chips">${[paper,ink,a,b,c].map(hex=>`<i style="--chip:${hex}"></i>`).join('')}</span><b>${name}</b>`)).join('');
  const icons=Object.entries(iconStyles).map(([k,name])=>choice('icon-option',state.icon,k,
    `<span class="icon-sample">${['ranking','time','spatial','flow'].map(type=>icon(type,k)).join('')}</span><b>${name}</b>`)).join('');
  return `<details class="toolbox" id="settings"><summary>配色与图标选样</summary><h3>配色</h3><div class="swatches">${swatches}</div>
     <p class="small">颜色始终对应同一物种。图标用于导航与提示。</p><h3>图标</h3><div class="icons-grid">${icons}</div></details>`;
}
function figure(kind,style,interactive=false,head=false){
  const c=categories[kind];
  const positioned=kind==='distribution'&&style==='woodcut'
    ? c.note.replace('横坐标是实测体重，组内纵向错开仅为防重叠。','纵坐标是实测体重，组内横向错开仅为防重叠。')
    : c.note;
  const note=kind==='correlation'&&!interactive
    ? positioned.replace('点击或按编号查看原值。','原始观测可在图形馆逐条核对。')
    : positioned;
  return `<figure data-chart="${kind}">${head?'<h3>'+c.title+'</h3>':''}
    ${chartRenderers[kind](style,interactive)}<figcaption>${note}</figcaption></figure>`;
}
function chartPage(){
  const c=categories[state.kind];
  const groupsMenu=Object.entries(categories).map(([k,item])=>choice('category',state.kind,k,icon(k,state.icon)+' '+item.name)).join('');
  const styleButtons=Object.entries(displays).map(([k,item])=>choice('style-option',state.style,k,
    `<b>${item.name}</b><small>${item.use}</small>`)).join('');
  const directionId=Object.keys(directions).find(key=>['style','palette','icon'].every(prop=>directions[key][prop]===state[prop]));
  const directionButtons=Object.entries(directions).map(([key,d])=>choice('direction-option',directionId,key,
    `<b>${d.label}</b><small>${d.hint}</small>`)).join('');
  const hasRecords=['distribution','correlation'].includes(state.kind);
  const styleSelect=`<label class="face-menu">图形表现 <select id="preview-style">${Object.entries(displays)
    .map(([key,d])=>`<option value="${key}" ${key===state.style?'selected':''}>${d.name}</option>`).join('')}</select></label>`;
  return `<div class="app">${intro('图形样式库','企鹅的尺度','同一份南极观测，按九种数据关系浏览。<br><button type="button" data-open-settings>试选配色与图标</button>')}
    <div class="matrix" role="group" aria-label="按数据关系选图">${groupsMenu}</div>
    <section class="showcase" aria-label="${c.name}">
      <header><div><div class="kicker">${c.name} · ${displays[state.style].name}</div><h2>${c.title}</h2></div>
      ${state.kind==='flow'?'':`<div class="chart-actions">${styleSelect}<button type="button" class="action" data-play>播放证据</button></div>`}</header>
      ${state.kind==='flow'?`<p>${c.note}</p><a href="../../catalog.html#combinations">查看有同批次与路径键的流向专题</a>`:figure(state.kind,state.style,hasRecords)}
      ${hasRecords?recordPanel(state.kind):''}
    </section>
    <section class="chart-style"><h2>成套方向</h2><div class="direction-grid" role="group" aria-label="成套方向">${directionButtons}</div></section>
    <section class="chart-style"><h2>图形表现</h2><p class="context">当前参考 ${displays[state.style].source}</p><div class="direction-grid" role="group" aria-label="图形表现">${styleButtons}</div></section>
    ${toolbox()}
    <details class="toolbox"><summary>全部观测与数据口径</summary><p>样本编号按原始 CSV 行顺序生成，方便交叉核对。数据中保留缺失。观测样本的构成不用于估计野外种群。</p><button type="button" data-download>下载原始 CSV</button>${table()}</details>
    <nav class="category-links" aria-label="相关图库"><a href="../../catalog.html">全部图表目录</a>
    <a href="legacy.html">原图形参数样例</a><a href="#reports">查看同数据的整页报告</a>
    <a href="https://public.tableau.com/app/profile/andy.kriebel/viz/VisualVocabulary/VisualVocabulary">Tableau 分类原作</a></nav></div>`;
}
function reportsPage(){
  const r=reportStyles[state.report];
  const selectors=Object.entries(reportStyles).map(([k,item])=>choice('report-option',state.report,k,`<b>${item.name}</b><small>${item.hint}</small>`)).join('');
  const facts={
    brief:[[groupMedian('Gentoo')-groupMedian('Adelie'),'克 · 巴布亚与阿德利的中位体重差']],
    feature:[[groups.length,'个物种'],[islands.length,'个采样岛屿']],
    paper:[[rows.length,'条观测'],[paired.length,'条完整配对']],
    poster:[[points.length,'个点，对应实际称重']],
    dashboard:[[rows.length,'条观测'],[paired.length,'条完整配对'],[groups.length,'个物种'],[islands.length,'个采样岛屿']],
    chronicle:years.map(y=>[y.n,y.year+' 年记录']),
    gallery:[],
    explainer:[[bodyMedian,'克 · 总体中位数']],
  }[state.report];
  const hero=`<header class="hero"><div class="kicker">${r.name} · 2007–2009</div><h1>${r.title}</h1><p class="dek">${r.dek}</p></header>`;
  const stats=facts.length?`<div class="stats">${facts.map(([n,t])=>`<div><strong>${value(n)}</strong><span>${t}</span></div>`).join('')}</div>`:'';
  return `<div class="app">${intro('整页报告选样','同一份观测，八种报告','每一套都包含完整的主张、证据和样本范围。选择版式来比较图表主次、阅读顺序和信息密度。')}
    <div class="report-select direction-grid" role="group" aria-label="整页报告">${selectors}</div>
    <p><button type="button" data-play>随阅读播放图表</button> <a href="#references">看 Lieflat 的 12 套整页原作</a></p>
    <article class="report report-${state.report}">${state.report==='paper'?'<aside class="report-side">'+hero+stats+'</aside>':hero+stats}
    <div class="sections">${r.charts.map(k=>figure(k,r.art,false,true)).join('')}</div>
    <p class="method">数据来自 Horst、Hill、Gorman 整理的 <a href="https://allisonhorst.github.io/palmerpenguins/">Palmer Penguins</a>。按实际观测样本计算，完整配对图排除缺失测量，三年样本数不用于推断种群规模。</p></article>
    ${toolbox()}</div>`;
}
function referencePage(){
  const host='https://larashero3-dotcom.github.io/lieflat-charts/templates/reports/';
  const repo='https://github.com/larashero3-dotcom/lieflat-charts/blob/main/templates/reports/';
  return `<div class="app">${intro('版式参考','Lieflat 的 12 套整页原作','版心、密度和叙事顺序决定怎么读。以下每个入口可打开上游原页和源文件。')}
    <div class="reference-list">${refs.map(([name,idea,spec],i)=>{
      const n=String(i+1).padStart(2,'0'),file='report-'+n+'.zh.html';
      return `<article><span class="kicker">R${n} · ${spec}</span><h2>${name}</h2><p>${idea}</p>
      <a href="${host+file}">打开中文原作 ↗</a><a href="${repo+file}">查看 GitHub 源文件 ↗</a>
      <a href="https://github.com/larashero3-dotcom/lieflat-charts/blob/main/docs/assets/reports/report-${n}.png">查看整页截图 ↗</a></article>`;
    }).join('')}</div>
    <p><a href="https://github.com/larashero3-dotcom/lieflat-charts/blob/main/report-catalog.md">官方模板目录及中英版本说明 ↗</a></p></div>`;
}
function usePalette(){
  const props=['paper','surface','ink','muted','rule','accent','series-a','series-b','series-c'];
  const [, ...colors]=palettes[state.palette];
  props.forEach((prop,i)=>document.body.style.setProperty('--'+prop,colors[i]));
  document.body.style.colorScheme=['night','plum'].includes(state.palette)?'dark':'light';
}
function render(focus){
  reportPlayback?.disconnect();
  const settings=app.querySelector('#settings')?.open;
  document.body.dataset.style=state.style;
  document.querySelectorAll('[data-view]').forEach(link=>{
    if(link.dataset.view===state.view)link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
  usePalette();
  app.innerHTML=state.view==='reports'?reportsPage():state.view==='references'?referencePage():chartPage();
  if(settings&&app.querySelector('#settings'))app.querySelector('#settings').open=true;
  if(focus)app.querySelector(focus)?.focus({preventScroll:true});
}
function selectRecord(id){
  state.selected=id;
  const selected=rows.find(r=>r.id===id);
  const matches=app.querySelectorAll('.record');
  let visible=false;
  matches.forEach(el=>{
    const active=el.dataset.record===id;
    el.classList.toggle('selected',active);
    if(active){visible=true;el.parentNode.appendChild(el);}
  });
  app.querySelector('#record').value=id;
  app.querySelector('#record-detail').innerHTML=selected?about(selected)+(visible?'':'　当前图的测量项缺失'):'点击图中标记，或选择样本编号。';
}
function play(){
  const view=app.querySelector('.showcase');
  if(!view){
    reportPlayback?.disconnect();
    reportPlayback=new IntersectionObserver((entries,observer)=>{
      for(const entry of entries){
        if(!entry.isIntersecting)continue;
        entry.target.classList.add('playing');
        observer.unobserve(entry.target);
      }
    },{threshold:.2});
    for(const figure of app.querySelectorAll('.report figure')){
      figure.classList.remove('playing');
      reportPlayback.observe(figure);
    }
    return;
  }
  view.classList.remove('playing');
  void view.offsetWidth;
  view.classList.add('playing');
}
function download(){
  const url=URL.createObjectURL(new Blob([dataset.csv],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');
  link.href=url;link.download='palmer-penguins.csv';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
app.addEventListener('click',event=>{
  const record=event.target.closest('[data-record]');
  if(record){selectRecord(record.dataset.record);return;}
  const button=event.target.closest('button');
  if(!button)return;
  if(button.hasAttribute('data-play')){play();return;}
  if(button.hasAttribute('data-download')){download();return;}
  if(button.dataset.directionOption){
    const key=button.dataset.directionOption;
    const {style,palette,icon}=directions[key];
    Object.assign(state,{style,palette,icon});
    render('[data-direction-option="'+key+'"]');
    return;
  }
  if(button.hasAttribute('data-open-settings')){
    const panel=app.querySelector('#settings');
    panel.open=true;
    panel.querySelector('summary').focus();
    return;
  }
  const keyMap={category:'kind','style-option':'style','palette-option':'palette','icon-option':'icon','report-option':'report'};
  for(const [attr,key] of Object.entries(keyMap)){
    const item=button.getAttribute('data-'+attr);
    if(!item)continue;
    state[key]=item;
    render('[data-'+attr+'="'+item+'"]');
    if(key==='report')history.replaceState(null,'','#reports/'+item);
    break;
  }
});
app.addEventListener('change',event=>{
  if(event.target.id==='record')selectRecord(event.target.value);
  if(event.target.id==='preview-style'){
    state.style=event.target.value;
    render('#preview-style');
  }
});
function route(){
  const [view,report]=location.hash.slice(1).split('/');
  state.view=['reports','references'].includes(view)?view:'charts';
  if(view==='reports'&&Object.hasOwn(reportStyles,report))state.report=report;
  render();
}
window.addEventListener('hashchange',route);
route();

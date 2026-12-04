const model = JSON.parse(document.querySelector('#source').textContent);
const node = id => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const svg = 'http://www.w3.org/2000/svg';
const fmt = new Intl.NumberFormat('zh-CN',{maximumFractionDigits:1});
const modes = { rate:'巡检覆盖', volume:'签收量', both:'覆盖 × 签收量' };
if (model.periods.some(p=>(p.links||[]).length)) modes.routes='调拨关系';
const rateColors = ['#d2e6db','#9abdb0','#5d8d80','#275f54'];
const bothColors = ['#dfebe4','#a7cdc0','#59998a','#eaccc0','#b2a59b','#698681','#d08b81','#a97169','#46645d'];
const geometry = new Map(model.geometry.map(g => [g.id,g]));
const preferredMode = location.hash.slice(1);
const rate = row => row.planned === null ? null : 100*row.inspected/row.planned;
const reported = v => v === null ? '未回传' : fmt.format(v);
const classOf = (v,breaks) => breaks.filter(bound => v>=bound).length;
const markAmount = (v,unit) => v === null ? '未回传' : fmt.format(v)+unit;
const state = { mode:Object.hasOwn(modes,preferredMode) ? preferredMode : 'rate', period:0, region:model.geometry[0].id, link:null };
const marks = new Map();

function part(name, attrs, parent) {
  const n = document.createElementNS(svg,name);
  Object.entries(attrs).forEach(([key,value]) => n.setAttribute(key,value));
  parent.append(n);
  return n;
}
for (const d of model.context_paths||[]) part('path',{d,'fill-rule':'evenodd'},node('context'));
function bind(node,label,select) {
  node.setAttribute('aria-label',label);
  node.addEventListener('click',select);
  node.addEventListener('keydown',event => {
    if (!['Enter',' '].includes(event.key)) return;
    event.preventDefault();
    select();
  });
}
function choice(label,handler,parent) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('click',handler);
  parent.append(button);
  return button;
}
function press(button,value) {
  button.setAttribute('aria-pressed',String(value));
}
function openRegion(id) {
  state.region=id;
  state.link=null;
  render();
}

const modeButtons = Object.keys(modes).map(key => choice(modes[key],() => {
  state.mode=key;
  state.link=null;
  render(true);
},node('modes')));
const timeButtons = model.periods.map((p,index) => choice(p.period,() => {
  state.period=index;
  state.link=null;
  render(true);
},node('periods')));

for (const g of model.geometry) {
  const [x,y]=g.anchor;
  const target = part('g',{class:'country',tabindex:0,role:'button'},node('countries'));
  const shape = part('path',{d:g.path,'fill-rule':'evenodd'},target);
  const bubble = part('circle',{cx:x,cy:y,r:0,fill:'#a83b52','fill-opacity':.78,stroke:'#fff','stroke-width':1.4,'pointer-events':'none'},target);
  const text = part('text',{x:x+10,y:y+5},node('labels'));
  text.textContent = g.name;
  const title = part('title',{},target);
  bind(target,g.name,() => openRegion(g.id));
  const li = document.createElement('li');
  node('regions').append(li);
  const button = choice(g.name,() => openRegion(g.id),li);
  const val = document.createElement('b');
  button.append(val);
  marks.set(g.id,{ target,shape,bubble,title,button,val });
}
function leg(color,label) {
  const el = document.createElement('span');
  const swatch = document.createElement('i');
  swatch.className = 'swatch';
  swatch.style.background = color;
  el.append(swatch,label);
  node('legend').append(el);
}
function legend() {
  const el = node('legend');
  el.replaceChildren();
  if (state.mode==='rate') {
    const [a,b,c]=model.rate_breaks;
    [`低于 ${a}%`,`${a}–不足 ${b}%`,`${b}–不足 ${c}%`,`${c}% 以上`]
      .forEach((label,i)=>leg(rateColors[i],label));
    leg('repeating-linear-gradient(135deg,#edf2f0 0px,#edf2f0 2px,#8ca49c 3px,#edf2f0 4px)','未回传');
  } else if (state.mode==='both') {
    const key=document.createElement('span');
    key.className='matrix-key';
    [...bothColors.slice(6),...bothColors.slice(3,6),...bothColors.slice(0,3)].forEach(color => {
      const swatch=document.createElement('i');
      swatch.style.background=color;
      key.append(swatch);
    });
    el.append(key,'横向覆盖率（<60%、60–不足80%、≥80%）；向上签收量（<40、40–不足100、≥100 万件）');
    leg('repeating-linear-gradient(135deg,#edf2f0 0px,#edf2f0 2px,#8ca49c 3px,#edf2f0 4px)','至少一项未回传');
  } else {
    el.textContent=state.mode==='volume' ? '圆面积按签收量绘制。周次共尺，0 无圆。' : '箭头指去向，线宽按调拨批次绘制。弧线连接区域代表点。';
    if (state.mode==='volume') {
      if (model.max_volume) {
        const key=part('svg',{width:85,height:33,viewBox:'0 0 85 33',
          'aria-label':`${fmt.format(model.max_volume/4)} 和 ${fmt.format(model.max_volume)} 万件的四分之一面积和全面积`},el);
        part('circle',{cx:13,cy:20,r:7,fill:'#a83b52','fill-opacity':.78},key);
        part('circle',{cx:39,cy:15,r:14,fill:'#a83b52','fill-opacity':.78},key);
        part('text',{x:57,y:21,fill:'#4a625e','font-size':13},key).textContent=fmt.format(model.max_volume);
      }
      leg('repeating-linear-gradient(135deg,#edf2f0 0px,#edf2f0 2px,#8ca49c 3px,#edf2f0 4px)','未回传');
    }
  }
}
function addRoute(link,active,animate) {
  const a=geometry.get(link.from),b=geometry.get(link.to);
  const [x,y]=a.anchor,[u,v]=b.anchor;
  const width=13*link.value/model.max_link;
  const d=`M${x} ${y} Q${(x+u)/2+(v-y)*.21} ${(y+v)/2-(u-x)*.21} ${u} ${v}`;
  const path=part('g',{class:'route'+(active?' is-selected':''),tabindex:0,role:'button'},node('routes'));
  part('path',{d,fill:'none',stroke:'transparent','stroke-width':Math.max(15,width)},path);
  const line=part('path',{d,class:'route-ink',fill:'none',stroke:'#963c51','stroke-width':width,'stroke-linecap':'round','marker-end':'url(#route-arrow)','pointer-events':'none'},path);
  bind(path,`${a.name}到${b.name} · ${link.value} 批`,() => {
    state.link=link;
    state.region=link.from;
    render();
    node('routes').querySelector('.is-selected')?.focus({preventScroll:true});
  });
  if (animate && !reduced.matches) {
    const length=line.getTotalLength();
    line.style.strokeDasharray=String(length);
    const motion=line.animate([{strokeDashoffset:length,opacity:0},{strokeDashoffset:0,opacity:1}],
      {duration:710,easing:'cubic-bezier(.24,.72,.25,1)'});
    motion.onfinish=()=>{ line.style.strokeDasharray=''; };
  }
}
function render(animate=false) {
  const p=model.periods[state.period];
  Object.keys(modes).forEach((key,i)=>press(modeButtons[i],key===state.mode));
  timeButtons.forEach((button,i)=>press(button,i===state.period));
  node('routes').replaceChildren();
  for (const row of p.rows) {
    const {region_id:id,volume}=row;
    const r=rate(row);
    const m=marks.get(id);
    let fill='#d1e0da';
    if (state.mode==='rate') fill=r===null?'url(#missing)':rateColors[classOf(r,model.rate_breaks)];
    if (state.mode==='both') fill=r===null||volume===null?'url(#missing)':bothColors[classOf(volume,model.volume_breaks)*3+classOf(r,model.rate_breaks.slice(0,2))];
    if (state.mode==='volume' && volume===null) fill='url(#missing)';
    m.shape.setAttribute('fill',fill);
    const radius=state.mode==='volume' && model.max_volume && volume!==null ? 28*Math.sqrt(volume/model.max_volume) : 0;
    m.bubble.setAttribute('r',radius);
    if (animate && !reduced.matches) {
      const focus=m.shape;
      focus.getAnimations().forEach(a=>a.cancel());
      focus.animate([{opacity:.62},{opacity:1}],{duration:360,easing:'ease-out'});
      if(radius){
        m.bubble.getAnimations().forEach(a=>a.cancel());
        m.bubble.animate([{opacity:0},{opacity:1}],{delay:105,duration:320,fill:'backwards',easing:'ease-out'});
      }
    }
    m.target.classList.toggle('is-selected',id===state.region);
    press(m.target,id===state.region);
    press(m.button,id===state.region);
    m.title.textContent=`${geometry.get(id).name} · ${markAmount(r,'%')} · ${markAmount(volume,' 万件')}`;
    m.val.textContent={rate:markAmount(r,'%'),volume:markAmount(volume,' 万件'),both:`${markAmount(r,'%')} / ${reported(volume)}`,
      routes:`${(p.links||[]).filter(l=>l.from===id||l.to===id).length} 条`}[state.mode];
  }
  if (state.mode==='routes') (p.links||[]).forEach(link => addRoute(link,link===state.link,animate));
  const focus=p.rows.find(row=>row.region_id===state.region);
  node('focus-name').textContent=state.link ? `${geometry.get(state.link.from).name} → ${geometry.get(state.link.to).name}` : geometry.get(state.region).name;
  node('value').textContent=state.link ? markAmount(state.link.value,' 批') :
    state.mode==='volume' ? markAmount(focus.volume,' 万件') : markAmount(rate(focus),'%');
  node('detail').textContent=state.link ? `${p.period}调拨批次` :
    (focus.planned===null ? '巡检未回传' : `${focus.inspected} / ${focus.planned} 个站点已巡检`) + ' · 签收 '+markAmount(focus.volume,' 万件');
  node('route-note').textContent=state.mode==='routes' ? '选择连线读批次，选择区域回到汇总。' : '';
  if (animate && !reduced.matches) {
    const output=node('value');
    output.getAnimations().forEach(a=>a.cancel());
    output.animate([{transform:'translateY(4px)',opacity:.25},{transform:'translateY(0)',opacity:1}],
      {delay:state.mode==='routes'?270:110,duration:340,fill:'backwards',easing:'ease-out'});
  }
  legend();
}
reduced.addEventListener('change',()=>{ if(reduced.matches) document.getAnimations().forEach(a=>a.finish()); });
node('lead').textContent=model.lead || '在同一张图上查覆盖、签收量和跨区调拨。切换周次，保留当前区域。';
node('provenance').textContent=model.source+' · 边界 Natural Earth · '+(model.projection==='equal-earth'?'Equal Earth 等面积投影':'区域代表点与相邻地理背景');
node('data').onclick=()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify(model,null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='jee-map-source.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
};
render(true);

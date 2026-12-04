'use strict';

const q = id => document.getElementById(id);
const raw = q('source').textContent;
const data = JSON.parse(raw);
const themes = JSON.parse(q('themes').textContent);
const sum = values => values.reduce((a,b) => a+b,0);
const esc = value => String(value).replace(/[&<>"']/g, char => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[char]);
const pct = (num, den) => den > 0 ? (100 * num / den).toFixed(1) + '%' : '无分母';
const pctSigned = n => (n > 0 ? '+' : '') + n.toFixed(1);

function chart(name, width, height, body) {
  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(name)}">${body}</svg>`;
}
function line(x1,y1,x2,y2,cls) {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}"/>`;
}
function text(x,y,label,cls='',anchor='start') {
  return `<text x="${x}" y="${y}" text-anchor="${anchor}" class="${cls}">${esc(label)}</text>`;
}
function dot(x,y,r,cls,extra='') {
  return `<circle cx="${x}" cy="${y}" r="${r}" class="${cls}" ${extra}/>`;
}
function poly(points, cls, extra='') {
  if (points.length < 2) return '';
  return `<polyline points="${points.map(p=>p.join(',')).join(' ')}" class="${cls}" ${extra}/>`;
}
function paths(values, point, cls, extra='') {
  let chunk = [];
  let drawn = '';
  values.forEach((n,i) => {
    if (n === null) {
      drawn += poly(chunk, cls, extra);
      chunk = [];
    } else chunk.push(point(n,i));
  });
  return drawn + poly(chunk,cls,extra);
}
function useTheme(id) {
  const theme = themes[id];
  if (!theme) return;
  const style = document.documentElement.style;
  for (const role of ['paper','surface','ink','muted','grid','accent','accent2','neutral','positive','negative']) {
    style.setProperty('--'+role,theme[role]);
  }
  theme.sequential.slice(1,4).forEach((color,i)=>style.setProperty('--seq'+(i+1),color));
  document.documentElement.dataset.theme = id;
}
q('theme').onchange = event => useTheme(event.target.value);
useTheme(q('theme').value);
q('download').href = 'data:application/json;charset=utf-8,' + encodeURIComponent(raw);
document.querySelectorAll('[data-action]').forEach(node => { node.hidden = false; });

const capacity = data.capacity;
capacity.periods.forEach((period,i)=>q('week').add(new Option(period,i)));
q('week').value = '3';
function renderCapacity(i) {
  const x = n => 72 + (n-60)*12.8;
  const y = n => 260-n*5.05;
  const scatter = [
    '<defs><marker id="arrow" markerWidth="6" markerHeight="6" refX="2" refY="2" orient="auto"><path d="M0,0 L4,2 L0,4 Z" fill="var(--accent)"/></marker></defs>',
    text(8,17,'P90 等待（分钟）','small')
  ];
  for (const n of [0,10,20,30,40]) {
    scatter.push(line(72,y(n),584,y(n),'grid'),text(63,y(n)+4,n,'small','end'));
  }
  for (const n of [60,70,80,90,100]) {
    scatter.push(line(x(n),44,x(n),260,'grid'),text(x(n),281,n+'%','small','middle'));
  }
  scatter.push(line(72,y(capacity.limit),584,y(capacity.limit),'baseline'),
    text(78,y(capacity.limit)-8,'30 分钟服务线','small'),
    text(589,303,'服务负荷','small','end'));
  scatter.push(paths(capacity.wait,(n,j)=>[x(capacity.load[j]),y(n)],'series','marker-mid="url(#arrow)" marker-end="url(#arrow)"'));
  capacity.wait.forEach((n,j) => {
    if (n === null) return;
    const isChosen = j === i;
    scatter.push(dot(x(capacity.load[j]),y(n),isChosen?7:4,isChosen?'selected':'dot',`data-week="${j+1}"`),
      text(x(capacity.load[j])+7,y(n)-7,String(j+1),isChosen?'label-active':'small'));
  });
  q('scatter').innerHTML = chart('每个点是同一周的一对观测。第三周没有 P90 点。',620,312,scatter.join(''));

  const tx = j => 66 + j*51;
  const ly = n => 111-(n-60)*1.63;
  const wy = n => 261-n*1.63;
  const time = [text(8,17,'负荷 · %','small'),text(8,157,'P90 等待 · 分钟','small')];
  for (const [ticks, fy] of [[[60,80,100],ly],[[0,25,50],wy]]) {
    ticks.forEach(n=>time.push(line(65,fy(n),372,fy(n),'grid'),text(54,fy(n)+4,n,'small','end')));
  }
  time.push(line(65,wy(capacity.limit),372,wy(capacity.limit),'baseline'),
    line(tx(i),41,tx(i),261,'baseline'),
    poly(capacity.load.map((n,j)=>[tx(j),ly(n)]),'series secondary'),
    paths(capacity.wait,(n,j)=>[tx(j),wy(n)],'series'),
    dot(tx(i),ly(capacity.load[i]),5,'selected'));
  capacity.periods.forEach((_,j)=>time.push(text(tx(j),284,String(j+1),'small','middle')));
  time.push(capacity.wait[i] === null ? text(tx(i),217,'未上报','small','middle') : dot(tx(i),wy(capacity.wait[i]),5,'selected'));
  if (i !== 2) time.push(text(tx(2),255,'缺报','small','middle'));
  q('timelines').innerHTML=chart('两个量按周对齐，使用各自的范围与单位。',404,312,time.join(''));
  const wait = capacity.wait[i];
  q('week-status').value = capacity.periods[i] + ' · 负荷 ' + capacity.load[i] + '% · ' +
    (wait === null ? 'P90 等待未上报' : 'P90 等待 '+wait+' 分钟' + (wait > capacity.limit?'，超线':''));
}
q('week').onchange = event => renderCapacity(Number(event.target.value));
renderCapacity(Number(q('week').value));

function renderCohort(age) {
  const calendar = q('cohort-axis').value === 'calendar';
  const eligible = data.cohorts.filter(item=>item.n>0 &&
    Number.isFinite(item.counts[age-1]) && Number.isFinite(item.counts[age]));
  const base = sum(eligible.map(row=>row.n));
  const previous = sum(eligible.map(row=>row.counts[age-1]));
  const current = sum(eligible.map(row=>row.counts[age]));
  const mixed = data.cohorts.filter(row=>row.n>0&&Number.isFinite(row.counts[age-1]));
  const mixedBase = sum(mixed.map(row=>row.n));
  const mixedCount = sum(mixed.map(row=>row.counts[age-1]));
  const pressed = document.activeElement?.dataset.matrixAge;
  const ages = [0,1,2,3].map(i=>`<th scope="col">${calendar ? esc(data.cohorts[i].month) : i===0?'M0':
    `<button type="button" data-matrix-age="${i}" aria-label="比较到 M${i}" aria-pressed="${i===age}">M${i}</button>`}</th>`).join('');
  const table = data.cohorts.map((row,offset)=>`<tr><th scope="row">${esc(row.month)} · ${row.n} 人</th>${
    [0,1,2,3].map(col=>{
      const i = calendar ? col-offset : col;
      if (i<0) return '<td class="unready">尚未入组</td>';
      const n = row.counts[i];
      if (n===null) return `<td class="unready">${calendar?'未上报':'未成熟'}</td>`;
      const active = eligible.includes(row) && (i===age || i===age-1);
      const fill = n/row.n >= .8 ? 'seq3' : n/row.n >= .6 ? 'seq2' : 'seq1';
      return `<td data-age="${i}" class="${active?'in-scope':''}" style="background:color-mix(in srgb,var(--${fill}),var(--surface) 60%)">${pct(n,row.n)}</td>`;
    }).join('')}</tr>`).join('');
  q('matrix').innerHTML = `<div class="matrix-wrap"><table><thead><tr><th scope="col">加入批次</th>${ages}</tr></thead><tbody>${table}</tbody></table></div>`;
  q('cohort-caption').textContent = calendar ? '同一组回访结果按日历月重排' : '加入后各月的原始回访率';
  q('ret-rate').textContent = base ? pct(previous,base) + ' → ' + pct(current,base) : '暂无可比';
  q('ret-detail').textContent = eligible.length
    ? eligible.map(row=>row.month).join('、') + ' · M'+(age-1)+' → M'+age+' · ' +
      previous+' → '+current+' 人，分母同为 '+base+' 人'
    : '两端没有共同可比、已上报且分母有效的批次。';
  q('ret-alt').textContent = mixedBase ? '如果把所有成熟并上报到 M'+(age-1)+' 的批次放在一起，会读到 '+pct(mixedCount,mixedBase)+
    '（'+mixedCount+'/'+mixedBase+'）。' + (mixedBase!==base?'覆盖范围不同。':'此处覆盖范围相同。') : '';
  q('age').value = age;
  if (pressed) q('matrix').querySelector(`[data-matrix-age="${pressed}"]`)?.focus();
}
q('age').onchange = event => renderCohort(Number(event.target.value));
q('matrix').onclick = event => {
  const button = event.target.closest('[data-matrix-age]');
  if (button) renderCohort(Number(button.dataset.matrixAge));
};
q('cohort-axis').onchange = () => renderCohort(Number(q('age').value));
renderCohort(Number(q('age').value));

const flowTotal = sum(data.routes.map(row=>row.n));
const positions = [150,430,710];
const nodeLabels = ['入口','核验','期末状态'];
const unit = 2.15;
const lanes = positions.map((x,i)=>{
  const map = new Map();
  const nodes = [...new Set(data.routes.map(row=>row.steps[i]))];
  let y = 52;
  nodes.forEach(name=>{
    const count = sum(data.routes.filter(row=>row.steps[i]===name).map(row=>row.n));
    map.set(name,{x,y,cursor:y,count});
    y += count*unit+27;
  });
  return map;
});
const flows = data.routes.map(row=>{
  const height = row.n*unit;
  const coords = row.steps.map((stage,i)=>{
    const node = lanes[i].get(stage);
    const point = [node.x,node.cursor+height/2];
    node.cursor += height;
    return point;
  });
  const [[x0,y0],[x1,y1],[x2,y2]] = coords;
  const route = `M${x0},${y0} C${x0+110},${y0} ${x1-110},${y1} ${x1},${y1} C${x1+110},${y1} ${x2-110},${y2} ${x2},${y2}`;
  q('route').add(new Option(row.steps.join(' → ')+' · '+row.n+' 件',row.id));
  const group = row.steps[1]==='人工核验'?'group-b':'';
  return `<path class="route-stroke ${group}" d="${route}" stroke-width="${height}" data-id="${row.id}" data-count="${row.n}"><title>${esc(row.steps.join(' → '))} · ${row.n} 件</title></path>`;
});
const nodeMarks = lanes.flatMap((map,i)=>{
  const labels = [text(positions[i],25,nodeLabels[i],'label-active','middle')];
  for (const [name,n] of map) {
    const left = i===0;
    labels.push(`<rect class="flow-node" x="${n.x-4}" y="${n.y}" width="8" height="${n.count*unit}"/>`,
      text(n.x+(left?-12:13),n.y+(i===1?15:Math.max(10,n.count*unit/2)),name+' '+n.count,'small',left?'end':'start'));
  }
  return labels;
});
q('flow').innerHTML = chart('三阶段路径，带宽是完整路径组的工单数。',882,338,flows.join('')+nodeMarks.join(''));
function renderRoute(id) {
  const row = data.routes.find(r=>r.id===id);
  q('flow').querySelectorAll('.route-stroke').forEach(path=>{
    path.classList.toggle('active-route',path.dataset.id===id);
    path.classList.toggle('muted-route',!!row&&path.dataset.id!==id);
  });
  q('route').value = id;
  q('route-status').value = row ? row.steps.join(' → ')+' · '+row.n+' / '+flowTotal+' 件' : '全部 '+flowTotal+' 件';
  q('route-clear').disabled = !row;
}
q('route').onchange = event => renderRoute(event.target.value);
q('route-clear').onclick = () => { renderRoute(''); q('route').focus(); };
renderRoute('');

function renderResearch(limit) {
  const x = n => 150 + (n+6)*34;
  const items = [
    `<rect class="forest-band" x="${x(limit)}" y="29" width="${x(10)-x(limit)}" height="169"/>`,
    text(x(0)-8,17,'0 · 无差值','small','end'),
    text(x(limit)+6,17,'门槛 '+limit+' pp','small'),
    text(720,17,'点估计 [95% 区间]','small'),
    line(x(0),26,x(0),198,'baseline'),
    line(x(limit),26,x(limit),198,'threshold')
  ];
  for (const n of [-6,-3,0,3,6,9]) items.push(text(x(n),218,n,'small','middle'));
  data.research.forEach((row,i)=>{
    const y=47+43*i;
    items.push(`<g class="${row.high<0?'negative':''}" data-material="${esc(row.material)}" data-effect="${row.effect}">`,
      text(4,y+4,row.material),text(4,y+20,'n='+row.pairs+' 对','small'),
      line(x(row.low),y,x(row.high),y,'interval'),line(x(row.low),y-4,x(row.low),y+4,'interval'),
      line(x(row.high),y-4,x(row.high),y+4,'interval'),dot(x(row.effect),y,5,'point'),
      text(720,y+4,pctSigned(row.effect)+' ['+pctSigned(row.low)+', '+pctSigned(row.high)+']'),
      text(720,y+20,row.low>=limit?'区间达到门槛':row.high<limit?'区间低于门槛':'区间跨实用门槛','small'),'</g>');
  });
  q('forest').innerHTML=chart('四组估计及其九十五百分比区间。虚线分别是零和当前实用门槛。',960,234,items.join(''));
  q('threshold-status').value = limit + ' 个百分点 · '+data.research.filter(row=>row.low>=limit).length+' 项区间达到门槛';
}
q('threshold').oninput = event => renderResearch(Number(event.target.value));
renderResearch(Number(q('threshold').value));

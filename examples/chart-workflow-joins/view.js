const $ = id => document.getElementById(id);
const source = JSON.parse($('source').textContent);
const ns = 'http://www.w3.org/2000/svg';
function attrs(el, values) {
  for (const [key, value] of Object.entries(values)) el.setAttribute(key, value);
}
function svg(parent, name, values, text) {
  const el = document.createElementNS(ns, name);
  attrs(el, values);
  if (text !== undefined) el.textContent = text;
  return parent.appendChild(el);
}
const ease = t => 1 - (1 - t) ** 3;
const monthDay = value => value.slice(5).replace('-', '/');

function checkpoints() {
  const {progress: rows, limits} = source;
  const plot = $('progress');
  const select = $('checkpoint');
  const date = row => Date.parse(row.date);
  const x = row => 85 + 570 * (date(row) - date(rows[0])) / (date(rows.at(-1)) - date(rows[0]));
  const y = pct => 242 - pct * 2.03;
  for (const tick of [0,25,50,75,100]) {
    svg(plot, 'line', {x1:71,x2:704,y1:y(tick),y2:y(tick),class:'grid'});
    svg(plot, 'text', {x:63,y:y(tick)+4,'text-anchor':'end',class:'tick'},tick+'%');
  }
  for (const [i, row] of rows.entries()) {
    select.add(new Option(monthDay(row.date), String(i)));
    svg(plot,'text',{x:x(row),y:267,'text-anchor':'middle',class:'tick'},monthDay(row.date));
  }
  for (const series of ['plan','actual']) {
    let open = false;
    let path = '';
    for (const row of rows) {
      const value = row[series];
      if (value === null) { open = false; continue; }
      path += (open?'L':'M') + x(row) + ' ' + y(value) + ' ';
      open = true;
    }
    svg(plot,'path',{class:series,d:path});
    for (const row of rows.filter(r=>r[series]!==null)) {
      svg(plot,'circle',{cx:x(row),cy:y(row[series]),r:4.5,class:series==='actual'?'measured':'datepoint',
        'data-series':series,'data-date':row.date});
    }
  }
  for (const [series,label,offset] of [['plan','计划',-7],['actual','已报实际',15]]) {
    const last=rows.findLast(row=>row[series]!==null);
    if(last) svg(plot,'text',{x:x(last)+9,y:y(last[series])+offset,class:'tick'},label);
  }
  const cursor = svg(plot,'line',{y1:34,y2:242,class:'cursor'});
  const gap = svg(plot,'line',{class:'gapline'});
  const routeLabels = {
    monitor: '差额小于 '+limits.investigate+' 个百分点 → 项目组跟踪',
    inspect: '差额达到 '+limits.investigate+'、低于 '+limits.escalate+' 个百分点 → 运营复核',
    escalate: '差额达到 '+limits.escalate+' 个百分点 → 交付负责人协调',
    unknown: '实际缺报 → 数据岗核对'
  };
  for (const [key,label] of Object.entries(routeLabels)) {
    const li = document.createElement('li');
    li.dataset.route = key;
    li.textContent = label;
    $('routes').append(li);
  }
  let selected = Math.max(0,rows.findLastIndex(row=>row.actual!==null));
  select.value = String(selected);
  function updateVerdict(row) {
    const delta=row.actual===null?null:row.plan-row.actual;
    const route=delta===null?'unknown':delta>=limits.escalate?'escalate':delta>=limits.investigate?'inspect':'monitor';
    plot.dataset.route=route;
    plot.dataset.date=row.date;
    for (const li of $('routes').children) li.classList.toggle('active',li.dataset.route===route);
    const lead=`${monthDay(row.date)} 计划 ${row.plan}%，`;
    if(delta===null||delta===0) {
      $('verdict').textContent=lead+(delta===null?'实际未报。':`实际 ${row.actual}%，与计划持平。`);
    } else {
      const amount=document.createElement('span');
      amount.textContent=`${delta>0?'落后':'领先'} ${Math.abs(delta)} 个百分点。`;
      $('verdict').replaceChildren(lead+`实际 ${row.actual}%，`,amount);
    }
  }
  const motion = ChartMotion.create({
    scene:{cursor:{x:x(rows[selected])}},
    paint(scene,info) {
      const row=rows[selected];
      const px=scene.get('cursor').x;
      attrs(cursor,{x1:px,x2:px});
      attrs(gap,{x1:x(row),x2:x(row),y1:y(row.plan),y2:y(row.actual??row.plan),
        visibility:row.actual!==null&&info.phase==='settled'?'visible':'hidden'});
      plot.dataset.phase=info.phase;
      if(info.phase==='settled') updateVerdict(row);
      else if(info.progress===0) {
        delete plot.dataset.route;
        delete plot.dataset.date;
        for(const li of $('routes').children) li.classList.remove('active');
        $('verdict').textContent='定位到 '+monthDay(row.date)+'…';
      }
    }
  });
  function selectRow() {
    selected=Number(select.value);
    const row=rows[selected];
    motion.to({cursor:{x:x(row)}},{duration:350,ease});
  }
  select.addEventListener('change',selectRow);
  selectRow();
}

function calculateSchedule(tasks) {
  const byId = new Map(tasks.map(t=>[t.id,t]));
  const visiting = new Set();
  const ordered = new Map();
  function visit(id) {
    if (ordered.has(id)) return ordered.get(id);
    if (visiting.has(id) || !byId.has(id)) throw new Error('排期存在循环或缺少前置任务');
    visiting.add(id);
    const task = byId.get(id);
    const start = Math.max(0, ...task.after.map(parent=>visit(parent).end));
    const result = {start,end:start+task.duration,task};
    ordered.set(id,result);
    visiting.delete(id);
    return result;
  }
  tasks.forEach(task=>visit(task.id));
  const finish = Math.max(...[...ordered.values()].map(row=>row.end));
  const successors = new Map(tasks.map(t=>[t.id,[]]));
  for (const row of tasks) for (const parent of row.after) successors.get(parent).push(row.id);
  for (const [id,row] of [...ordered].reverse()) {
    const latestEnd = Math.min(finish, ...successors.get(id).map(next=>ordered.get(next).latestStart));
    row.latestStart = latestEnd - row.task.duration;
    row.critical = row.start === row.latestStart;
  }
  return {finish,ordered};
}

function schedule() {
  const plot=$('schedule'), tasks=source.tasks, x=day=>142+52*day, y=i=>56+i*53;
  const base=calculateSchedule(tasks);
  const scene=result=>new Map([...result.ordered].map(([id,row])=>[id,{start:row.start,end:row.end}]));
  let selected=base;
  const indices=new Map(tasks.map((row,i)=>[row.id,i]));
  const bars=new Map(), connections=[];
  for (let day=0;day<=10;day++) {
    svg(plot,'line',{x1:x(day),x2:x(day),y1:28,y2:253,class:'grid'});
    svg(plot,'text',{x:x(day),y:20,'text-anchor':'middle',class:'tick'},day);
  }
  svg(plot,'text',{x:705,y:20,'text-anchor':'end',class:'tick'},'天');
  for (const task of tasks) {
    for (const parent of task.after) {
      connections.push({from:parent,to:task.id,path:svg(plot,'path',{class:'joint','data-link':parent+':'+task.id})});
    }
  }
  for (const [i,task] of tasks.entries()) {
    const initial=base.ordered.get(task.id);
    svg(plot,'text',{x:14,y:y(i)+5},task.name);
    svg(plot,'rect',{x:x(initial.start),y:y(i)+11,width:x(initial.end)-x(initial.start),height:10,class:'baseline'});
    const bar=svg(plot,'rect',{y:y(i)-11,height:19,class:'activity','data-task':task.id});
    const value=svg(plot,'text',{y:y(i)-15,class:'tick duration'});
    bars.set(task.id,{bar,value});
  }
  const motion=ChartMotion.create({
    scene:scene(base),
    paint(geometry,info) {
      const settled=info.phase==='settled';
      plot.dataset.phase=info.phase;
      for (const [id, track] of geometry) {
        const {bar,value}=bars.get(id);
        attrs(bar,{x:x(track.start),width:x(track.end)-x(track.start),
          'data-critical':settled&&selected.ordered.get(id).critical});
        attrs(value,{x:x(track.end)+7,visibility:settled?'visible':'hidden'});
        if(settled) value.textContent=(track.end-track.start)+' 天';
      }
      for (const edge of connections) {
        const a=geometry.get(edge.from),b=geometry.get(edge.to);
        const from=indices.get(edge.from),to=indices.get(edge.to),ya=y(from),yb=y(to);
        const mid=x(a.end)+(x(b.start)-x(a.end))*.48;
        const intervening=tasks.slice(Math.min(from,to)+1,Math.max(from,to)).map(task=>geometry.get(task.id));
        const blocked=intervening.some(track=>mid>=x(track.start)-1&&mid<=x(track.end)+1);
        let elbow=mid;
        if(blocked) {
          const left=Math.min(...intervening.map(track=>x(track.start)));
          const right=Math.max(...intervening.map(track=>x(track.end)));
          elbow=Math.abs(mid-left)<Math.abs(right-mid)?left-9:right+9;
        }
        attrs(edge.path,{d:`M${x(a.end)} ${ya} H${elbow} V${yb} H${x(b.start)}`,
          visibility:settled?'visible':'hidden',
          'data-critical':settled && selected.ordered.get(edge.from).critical &&
            selected.ordered.get(edge.to).critical && a.end===b.start});
      }
      if (settled) {
        plot.dataset.finish=selected.finish;
        const branches=['cooling','probe'].filter(id=>selected.ordered.get(id).critical);
        const labels=branches.map(id=>selected.ordered.get(id).task.name);
        $('status').textContent=`第 ${selected.finish} 天验收完成。关键分支：${labels.join('、')}${labels.length>1?'并列':''}。`;
        const probe=selected.ordered.get('probe');
        const float=probe.latestStart-probe.start;
        $('slack').textContent=float>0?`探头校准还可延长 ${float} 天，验收日期不变。`:'探头校准已没有工期余量。';
      } else if(info.progress===0) {
        delete plot.dataset.finish;
        $('status').textContent='按选定工期重新排期…';
        $('slack').textContent='';
      }
    }
  });
  $('delay').addEventListener('change',event=>{
    const extra=Number(event.target.value);
    selected=calculateSchedule(tasks.map(task=>task.id==='probe'?{...task,duration:task.duration+extra}:task));
    motion.to(scene(selected),{duration:510,ease});
  });
}

checkpoints();
schedule();

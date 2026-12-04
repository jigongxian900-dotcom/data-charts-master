(()=>{
  'use strict';
  const $=(s)=>document.querySelector(s), all=(s)=>[...document.querySelectorAll(s)];
  const {snapshots,maturities}=JSON.parse($('#source-data').textContent);
  const root=document.documentElement;
  const buttons=all('[data-period]'), curves=all('[data-curve]'), marks=all('[data-marks]'), rows=all('[data-snapshot]');
  const rateRows=all('[data-rate-tenor]');
  const play=$('#play-snapshots'), trace=$('#active-trace'), tip=$('#chart-tooltip');
  const tenor=$('#tenor-select'), readings=$('#tenor-readings');
  const shapes=JSON.parse($('#shape-data').textContent);
  const holder=$('.chart-holder');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const clock=EvidenceTimeline.create();
  const i2=maturities.indexOf('2年'), i10=maturities.indexOf('10年');
  const bp=(a,b)=>Math.round((a-b)*100);
  const signed=(v)=>v>0?'+'+v:v<0?'−'+Math.abs(v):'0';
  const pct=(v)=>v.toFixed(2)+'%';
  const spreads=snapshots.map(([,v])=>bp(v[i10],v[i2]));
  let current=snapshots.length-1, requested=current, playing=false;
  function pin(value){
    tenor.value=value;
    const selected=value===''?-1:Number(value);
    for(const node of all('.yield-node'))node.classList.toggle('pinned',+node.dataset.node===selected);
    for(const row of rateRows)row.classList.toggle('pinned',Number(row.dataset.rateTenor)===selected);
    readings.hidden=selected<0;
    readings.replaceChildren();
    if(selected<0)return;
    snapshots.forEach(([date,values],i)=>{
      const row=document.createElement('div'), day=document.createElement('dt'), rate=document.createElement('dd');
      day.textContent=date;
      rate.textContent=pct(values[selected]);
      if(i===current)row.setAttribute('aria-current','true');
      row.append(day,rate);
      readings.append(row);
    });
  }
  function publish(i){
    current=i;
    const [date,values]=snapshots[i], spread=spreads[i];
    tip.hidden=true;
    for(const [j,button] of buttons.entries()){
      button.setAttribute('aria-pressed',String(i===j));
      marks[j].toggleAttribute('hidden',i!==j);
      curves[j].classList.toggle('is-active',i===j);
      curves[j].classList.toggle('is-base',j===0&&i!==0);
      curves[j].classList.toggle('is-context',i!==j&&j!==0);
    }
    for(const cell of rows)cell.classList.toggle('current',Number(cell.dataset.snapshot)===i);
    trace.setAttribute('d',curves[i].getAttribute('d'));
    trace.setAttribute('stroke-dasharray',curves[i].getAttribute('stroke-dasharray'));
    $('#spot-date').textContent=date;
    $('#spot-spread').textContent=signed(spread)+' bp';
    $('#spot-2').textContent=pct(values[i2]);$('#spot-10').textContent=pct(values[i10]);
    if(!readings.hidden)for(const [j,row] of [...readings.children].entries()){
      if(j===current)row.setAttribute('aria-current','true');else row.removeAttribute('aria-current');
    }
  }
  const curveMotion=ChartMotion.create({scene:shapes[current],meta:{index:current},duration:680,ease:t=>t*t*(3-2*t),
    paint(scene,info){
      const d=maturities.map((name,i)=>(i?'L':'M')+shapes[0][name][0]+' '+scene.get(name)[1]).join(' ');
      trace.setAttribute('d',d);
      const moving=info.phase==='transition';
      root.classList.toggle('curve-moving',moving);
      if(moving) {
        trace.removeAttribute('stroke-dasharray');
        marks.forEach(group=>group.hidden=true);
        tip.hidden=true;
        return;
      }
      $('.spread-detail').removeAttribute('aria-busy');
      publish(info.meta.index);
      $('#curve-change-state').textContent='';
    }
  });
  function switchDate(i,immediate=false){
    if(i===requested&&!curveMotion.isRunning())return;
    requested=i;
    $('.spread-detail').setAttribute('aria-busy','true');
    $('#curve-change-state').textContent=snapshots[i][0];
    curveMotion.to(shapes[i],{meta:{index:i}});
    if(immediate)curveMotion.finish();
  }
  function reset(){
    clock.stop();
    playing=false;
    play.textContent=motion.matches?'下一期':'▶ 播放四期';
  }
  function launch(){
    reset();
    if(motion.matches){switchDate((current+1)%snapshots.length,true);return;}
    playing=true;
    play.textContent='■ 停在此期';
    switchDate(0,true);
    clock.start(snapshots.map((_,i)=>({move:i?680:0,hold:spreads[i-1]<0&&spreads[i]>0?1100:850})),({index})=>{
      if(requested!==index)switchDate(index);
    },()=>{curveMotion.finish();reset();});
  }
  for(const [i,button] of buttons.entries()){
    button.addEventListener('click',()=>{reset();switchDate(i);});
  }
  play.addEventListener('click',()=>{if(playing){curveMotion.finish();reset();}else launch();});
  function motionChanged(){
    reset();
  }
  motion.addEventListener('change',motionChanged);
  addEventListener('beforeprint',reset);
  tenor.addEventListener('change',()=>pin(tenor.value));
  for(const mark of all('.yield-node')){
    mark.addEventListener('click',()=>pin(mark.dataset.node));
    mark.addEventListener('pointerenter',()=>{
      const pos=mark.querySelector('circle').getBoundingClientRect(), base=holder.getBoundingClientRect();
      const i=+mark.dataset.node;
      tip.textContent=maturities[i]+' · '+pct(snapshots[current][1][i]);
      tip.style.left=Math.min(base.width-45,Math.max(45,pos.left-base.left+pos.width/2))+'px';
      tip.style.top=pos.top-base.top-7+'px';
      tip.hidden=false;
    });
    mark.addEventListener('pointerleave',()=>{tip.hidden=true;});
  }
  root.classList.add('has-js');
  motionChanged();
})();

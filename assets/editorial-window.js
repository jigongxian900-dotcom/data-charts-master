// The initial plot and subsequent brush selections use the same original coordinates.
(()=>{
  function geometry(spec){
    const {data, x, domain:[lo,hi], interval}=spec;
    const left=Math.max(40,Math.max(number(lo,spec.digits??2).length,number(hi,spec.digits??2).length)*8+14);
    const xp=i=>left+(640-left)*(x[i]-x[0])/(x.at(-1)-x[0]);
    const yp=v=>152-120*(v-lo)/(hi-lo);
    const xy=i=>[+xp(i).toFixed(2),+yp(data[i]).toFixed(2)];
    function trace(start,end){
      let items=[],group=[];
      for(let i=start;i<=end;i++){
        if(data[i]===null || (interval && i>start && x[i]-x[i-1]>interval*1.000001)){
          if(group.length)items.push(group);
          group=[];
        }
        if(data[i]!==null)group.push(xy(i));
      }
      if(group.length)items.push(group);
      return {
        line:items.filter(g=>g.length>1).map(g=>'M'+g.map(p=>p.join(' ')).join('L')).join(''),
        dots:items.filter(g=>g.length===1).map(g=>g[0])
      };
    }
    return {xy,trace,left};
  }
  const number=(value,digits)=>new Intl.NumberFormat('zh-CN',{maximumFractionDigits:digits}).format(value);
  function appendPoint(spec,observation){
    if(spec.appendMode!=='follow-end')throw new Error('Enable appendMode before appending observations');
    if(!observation || typeof observation!=='object')throw new TypeError('Supply x, label and value');
    const {x,label,value}=observation,last=spec.x.length-1;
    if(!Number.isFinite(x)||typeof label!=='string'||!label.trim()||(value!==null&&!Number.isFinite(value)))
      throw new TypeError('Supply a finite time, a unique period label and a finite value or null');
    if(x===spec.x[last]&&label===spec.labels[last]&&value===spec.data[last])return false;
    if(x<=spec.x[last]||spec.labels.includes(label))throw new RangeError('The new time must increase and the period label must be unique');
    if(value!==null&&(value<spec.domain[0]||value>spec.domain[1]))throw new RangeError('Observation outside the fixed scale');
    spec.x.push(x);spec.labels.push(label);spec.data.push(value);
    return true;
  }
  if(typeof module==='object' && module.exports){module.exports={geometry,number,appendPoint};return;}
  document.querySelectorAll('[data-evidence-window]').forEach(panel=>{
    if(panel.dataset.windowReady)return;
    panel.dataset.windowReady='1';
    const spec=JSON.parse(panel.querySelector('[data-window-spec]').textContent);
    const model=geometry(spec), plot=panel.querySelector('svg'), selected=plot.querySelector('[data-selected]');
    const [a,b]=panel.querySelectorAll('select');
    const observed=Array.from(a.options,o=>+o.value);
    const point=(x,y,r)=>{const c=document.createElementNS('http://www.w3.org/2000/svg','circle');
      c.setAttribute('cx',x);c.setAttribute('cy',y);c.setAttribute('r',r);return c;};
    let entrance, lastStart, lastEnd, followSpan=spec.x[+b.value]-spec.x[+a.value];
    function update(start,end){
      if(start===lastStart && end===lastEnd)return;
      entrance?.cancel();
      lastStart=start;lastEnd=end;
      a.value=String(start);b.value=String(end);
      for(const o of a.options)o.disabled=+o.value>=end;
      for(const o of b.options)o.disabled=+o.value<=start;
      const [x1,y1]=model.xy(start),[x2,y2]=model.xy(end);
      const {line,dots}=model.trace(start,end);
      selected.querySelector('path').setAttribute('d',line);
      selected.querySelector('[data-dots]').replaceChildren(...dots.map(([x,y])=>point(x,y,2.8)),point(x1,y1,4.3),point(x2,y2,4.3));
      const band=plot.querySelector('rect');
      band.setAttribute('x',x1);band.setAttribute('width',x2-x1);
      const fmt=v=>number(v,spec.digits),delta=spec.data[end]-spec.data[start];
      const reads=panel.querySelectorAll('[data-window-read]');
      reads[0].textContent=fmt(spec.data[start]);reads[1].textContent=fmt(spec.data[end]);reads[2].textContent=(delta>0?'+':'')+fmt(delta);
      panel.querySelector('[data-window-status]').textContent=spec.labels[start]+'至'+spec.labels[end]+'，从'+reads[0].textContent+spec.unit+'到'+reads[1].textContent+spec.unit+'，相差'+reads[2].textContent+spec.deltaUnit;
    }
    const controls=panel.querySelector('[data-window-controls]');
    function selectWindow(start,end){
      update(start,end);
      followSpan=spec.x[end]-spec.x[start];
    }
    controls.addEventListener('change',()=>selectWindow(+a.value,+b.value));
    controls.addEventListener('keydown',e=>e.stopPropagation());
    panel.addEventListener('pointerdown',e=>e.stopPropagation());
    panel.addEventListener('pointerup',e=>e.stopPropagation());
    let anchor=null;
    function nearest(e){
      const pt=plot.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;
      const pos=pt.matrixTransform(plot.getScreenCTM().inverse()).x;
      return observed.reduce((best,i)=>Math.abs(model.xy(i)[0]-pos)<Math.abs(model.xy(best)[0]-pos)?i:best,observed[0]);
    }
    plot.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;anchor=nearest(e);plot.setPointerCapture(e.pointerId);});
    function stretch(e){
      if(anchor===null||!e.isPrimary)return;
      const end=nearest(e);
      if(end!==anchor)selectWindow(Math.min(anchor,end),Math.max(anchor,end));
    }
    plot.addEventListener('pointermove',stretch);
    plot.addEventListener('pointerup',e=>{stretch(e);anchor=null;});
    plot.addEventListener('lostpointercapture',()=>{anchor=null;});
    update(+a.value,+b.value);
    if(spec.appendMode==='follow-end'){
      panel.appendObservation=function(observation){
        const start=lastStart,end=lastEnd,follow=end===observed.at(-1)&&anchor===null;
        if(!appendPoint(spec,observation))return false;
        const next=spec.x.length-1,full=model.trace(0,next);
        plot.querySelector('[data-window-full]').setAttribute('d',full.line);
        plot.querySelector('[data-window-full-dots]').replaceChildren(...full.dots.map(([x,y])=>point(x,y,2.8)));
        plot.querySelector('[data-window-time-end]').textContent=spec.labels[next];
        if(observation.value!==null){
          observed.push(next);
          for(const control of [a,b])control.add(new Option(observation.label,String(next)));
        }
        // A longer time axis changes the horizontal geometry even when a historical window stays pinned.
        lastStart=undefined;
        if(follow&&observation.value!==null){
          const lower=spec.x[next]-followSpan;
          const earliest=observed.find(i=>i<next && spec.x[i]>=lower);
          update(earliest??observed.at(-2),next);
        }else update(start,end);
        return true;
      };
    }
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window){
      const observer=new IntersectionObserver(entries=>{
        if(!entries.some(entry=>entry.isIntersecting))return;
        observer.disconnect();
        const path=selected.querySelector('path');
        if(path.getAttribute('d'))entrance=path.animate([
          {strokeDasharray:'1',strokeDashoffset:'1'},{strokeDasharray:'1',strokeDashoffset:'0'}
        ],{duration:720,easing:'cubic-bezier(.25,.55,.25,1)'});
      });
      observer.observe(plot);
    }
  });
})();

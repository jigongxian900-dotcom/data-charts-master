(() => {
  'use strict';
  const stage=document.querySelector('.stage');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let anchor=null,live=null,animations=[],separationFrame=0;
  function finishRoll() {
    cancelAnimationFrame(separationFrame);
    animations.forEach(a=>a.cancel());
    animations=[];
    if(live){
      live.querySelectorAll('.old-tail').forEach(e=>e.remove());
      live.querySelectorAll('.clock-value').forEach(el=>{el.style.removeProperty('visibility');el.style.removeProperty('opacity');});
      if(anchor) [...live.querySelectorAll('.tail')].forEach((el,i)=>el.textContent=anchor.querySelectorAll('.clock-id')[i].dataset.tail);
    }
  }
  function capture(el){
    const r=el.getBoundingClientRect(),css=getComputedStyle(el);
    return {x:r.x,y:r.y,size:parseFloat(css.fontSize),color:css.color};
  }
  function travel(el,from,zoom,{label=false,reverse=false}={}){
    const to=capture(el),ratio=from.size/to.size;
    const start='translate('+((from.x-to.x)/zoom)+'px,'+((from.y-to.y)/zoom)+'px) scale('+ratio+')';
    el.style.visibility='visible';
    const movement=el.animate([
      {transform:start,color:from.color,offset:0},
      {transform:start,color:from.color,offset:label?.06:.18},
      {transform:'none',color:to.color,offset:1}
    ],{duration:label?545:770,easing:'cubic-bezier(.22,.15,.23,1)',fill:'both'});
    if(reverse)animations.push(el.animate([{opacity:1},{opacity:0,offset:.31},{opacity:0}],{duration:770,fill:'both'}));
    movement.finished.then(()=>el.style.removeProperty('visibility')).catch(()=>{});
    animations.push(movement);
  }
  function revealWhenClear(cells,dest,zoom){
    const first=cells[0].querySelector('.clock-value'),second=cells[1].querySelector('.clock-value');
    const started=performance.now();
    second.style.opacity='0';
    function check(){
      if(performance.now()-started<530){separationFrame=requestAnimationFrame(check);return;}
      const tail=first.querySelector('.tail'),before=tail.textContent;
      tail.textContent=dest[0].dataset.tail;
      const left=cells[1].querySelector('.steady').getBoundingClientRect().left;
      const right=cells[0].querySelector('.seconds').getBoundingClientRect().right;
      if(left<right+22*zoom){
        tail.textContent=before;
        separationFrame=requestAnimationFrame(check);return;
      }
      animations.push(tail.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],{duration:170,easing:'ease-out',fill:'both'}));
      second.style.opacity='1';
      animations.push(second.animate([{clipPath:'inset(0 0 91% 0)',opacity:0},{clipPath:'inset(0)',opacity:1}],{duration:210,easing:'ease-out',fill:'both'}));
    }
    separationFrame=requestAnimationFrame(check);
  }
  function update(){
    const next=stage.querySelector('.scene:not([hidden]) .ident-anchor');
    if(next===anchor)return;
    finishRoll();
    if(!next){live?.remove();live=null;anchor=null;stage.classList.remove('has-identity');return;}
    if(!live){
      live=next.cloneNode(true);
      live.className='ident-live';
      stage.append(live);
    }else{
      const linked=anchor!==null&&!reduced.matches;
      const wasShared=live.dataset.shared==='true';
      const split=linked && (wasShared || next.dataset.shared==='true');
      const separating=split && wasShared && next.dataset.shared!=='true';
      const oldCells=[...live.querySelectorAll('.clock-id')];
      const poses=split?oldCells.map(c=>({number:capture(c.querySelector('.clock-value')),label:capture(c.querySelector('.clock-label'))})):[];
      const zoom=stage.getBoundingClientRect().width/1600;
      live.classList.toggle('linked',linked&&!split);
      live.classList.toggle('articulating',split);
      const oldValues=[...live.querySelectorAll('.tail')].map(el=>el.textContent);
      const dest=[...next.querySelectorAll('.clock-id')];
      live.dataset.detail=next.dataset.detail;
      live.dataset.shared=next.dataset.shared;
      [...live.querySelectorAll('.clock-id')].forEach((cell,i)=>{
        const prefix=cell.querySelector('.steady'),tail=cell.querySelector('.tail'),box=cell.querySelector('.tail-box');
        prefix.textContent=dest[i].dataset.prefix;
        tail.textContent=separating && i===0?oldValues[i]:dest[i].dataset.tail;
        if(split){
          travel(cell.querySelector('.clock-value'),poses[wasShared?0:i].number,zoom,{reverse:!wasShared&&i===1});
          travel(cell.querySelector('.clock-label'),poses[i].label,zoom,{label:true});
        }
        if(separating||!linked||tail.textContent===oldValues[i])return;
        const old=tail.cloneNode(false);
        old.className='old-tail';old.setAttribute('aria-hidden','true');old.textContent=oldValues[i];box.append(old);
        const timing={duration:480,delay:split?230:0,easing:'cubic-bezier(.25,.03,.2,1)',fill:'both'};
        const rollOut=old.animate([{transform:'translateY(0)'},{transform:'translateY(-105%)'}],timing);
        const rollIn=tail.animate([{transform:'translateY(105%)'},{transform:'translateY(0)'}],timing);
        animations.push(rollOut,rollIn);
        rollOut.finished.then(()=>old.remove()).catch(()=>{});
      });
      if(separating)revealWhenClear(oldCells,dest,zoom);
    }
    anchor=next;stage.classList.add('has-identity');
  }
  new MutationObserver(update).observe(stage,{attributes:true,subtree:true,attributeFilter:['hidden']});
  reduced.addEventListener('change',()=>{if(reduced.matches){finishRoll();live?.classList.remove('linked');}});
  function focusPoint(point){
    const current=point.getAttribute('aria-pressed')==='true';
    const chart=point.closest('.crossover,svg');
    chart.querySelectorAll('.checkpoint').forEach(g=>g.setAttribute('aria-pressed',String(g===point&&!current)));
    chart.querySelectorAll('.observed-dot,.lens-observation').forEach(g=>g.dataset.focused=String(!current && g.dataset.check===point.dataset.check));
  }
  stage.addEventListener('click',e=>{const point=e.target.closest('.checkpoint');if(point)focusPoint(point);});
  stage.addEventListener('keydown',e=>{
    if(!['Enter',' '].includes(e.key))return;
    const point=e.target.closest('.checkpoint');if(!point)return;
    e.preventDefault();e.stopPropagation();focusPoint(point);
  });
  update();
})();

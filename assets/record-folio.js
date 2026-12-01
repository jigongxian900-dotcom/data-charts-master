(() => {
  'use strict';
  const stage=document.querySelector('.stage');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const layer=document.createElement('div');
  layer.className='disc-layer';
  layer.hidden=true;
  stage.append(layer);
  let previousKey='', previousAnchor=null, animation;
  function showDisc() {
    const anchor=stage.querySelector('.scene:not([hidden]) .disc-anchor');
    if (!anchor) {
      animation?.cancel(); if (!layer.hidden) layer.hidden=true; previousKey=''; previousAnchor=null;
      stage.classList.remove('has-disc');
      return;
    }
    if(anchor===previousAnchor) return;
    const key=anchor.dataset.disc;
    const continuous=key===previousKey && !layer.hidden;
    const scene=anchor.closest('.scene');
    scene.toggleAttribute('data-arriving-disc',continuous && previousAnchor.closest('.scene').classList.contains('folio-sleeve'));
    const start=continuous?getComputedStyle(layer).transform:null;
    animation?.cancel();
    if (!continuous) layer.replaceChildren(anchor.querySelector('svg').cloneNode(true));
    const target='translate('+anchor.offsetLeft+'px,'+anchor.offsetTop+'px) scale('+anchor.offsetWidth/500+')';
    layer.style.transform=target;
    layer.hidden=false;
    stage.classList.add('has-disc');
    if (!reduce.matches) {
      if(continuous) animation=layer.animate([{transform:start},{transform:target}],{duration:850,easing:'cubic-bezier(.34,.01,.16,1)'});
      else animation=layer.animate([{clipPath:'inset(0 0 0 16%)',translate:'18px 0'},{clipPath:'inset(0)',translate:'0 0'}],{duration:720,easing:'cubic-bezier(.18,.65,.22,1)'});
    }
    previousKey=key; previousAnchor=anchor;
  }
  // Keep only the dimensionless endpoint alive. Raw units and values stay inside their own page.
  const pointer=document.createElement('div');
  pointer.className='ratio-layer';pointer.hidden=true;pointer.setAttribute('aria-hidden','true');
  pointer.innerHTML='<svg viewBox="0 0 920 270"><g></g></svg>';
  const carrier=pointer.querySelector('g');
  stage.append(pointer);
  let lastRatio=null, ratioAnimation, epoch=0;
  function showRatio(){
    const anchor=stage.querySelector('.scene:not([hidden]) .ratio-anchor');
    if(anchor===lastRatio)return;
    const stamp=++epoch;
    const linked=anchor && lastRatio && lastRatio.dataset.ratioGroup===anchor.dataset.ratioGroup;
    const from=linked?getComputedStyle(carrier).transform:null;
    ratioAnimation?.cancel();ratioAnimation=null;
    if(!anchor){
      pointer.hidden=true;lastRatio=null;stage.classList.remove('has-ratio');return;
    }
    const target='translateX('+anchor.dataset.end+'px)';
    const final=anchor.querySelector('.ratio-mark');
    const replace=()=>carrier.replaceChildren(final.cloneNode(true));
    carrier.style.transform=target;stage.classList.add('has-ratio');pointer.hidden=false;
    if(linked && !reduce.matches){
      const old=carrier.querySelector('text');
      if(old)old.style.opacity='0';
      ratioAnimation=carrier.animate([{transform:from},{transform:target}],{duration:720,easing:'cubic-bezier(.27,.07,.23,1)'});
      ratioAnimation.finished.then(()=>{if(stamp===epoch)replace();}).catch(()=>{});
    }else replace();
    lastRatio=anchor;
  }
  function sync(){showDisc();showRatio();}
  new MutationObserver(sync).observe(stage,{subtree:true,attributes:true,attributeFilter:['hidden']});
  reduce.addEventListener('change',()=>{if(reduce.matches){
    animation?.cancel();ratioAnimation?.cancel();
    if(lastRatio) carrier.replaceChildren(lastRatio.querySelector('.ratio-mark').cloneNode(true));
  }});
  sync();
})();

(() => {
  'use strict';

  const beatSelector='[data-edition-beat]';
  const beats=[...document.querySelectorAll(beatSelector)].filter(beat=>!beat.closest('.thumb-frame,.gallery,[inert]'));
  if(!beats.length||!Element.prototype.animate||!window.IntersectionObserver)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const print=matchMedia('print');
  if(reduced.matches||print.matches)return;

  const referenceHold=200, reveal=600, readingHold=220;
  const session=new Map();
  const waitingStyle=document.createElement('style');
  waitingStyle.textContent='@media screen and (prefers-reduced-motion:no-preference){'+
    '[data-ev-waiting]:not(.thumb-frame *,.gallery *,[inert] *){opacity:0!important}}';
  document.head.append(waitingStyle);
  const withinView=beat=>{
    if(beat.closest('[hidden],[inert]'))return false;
    const r=beat.getBoundingClientRect();
    return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth;
  };
  const observer=new IntersectionObserver(entries=>{
    const now=document.timeline.currentTime;
    for(const {target,isIntersecting} of entries){
      const record=session.get(target);
      if(record.state==='playing'&&!withinView(target))finish(target);
      else if(isIntersecting&&withinView(target))playWithNeighbors(target,now);
    }
  });
  function finish(beat){
    const r=session.get(beat);
    if(!r||r.state==='done')return;
    r.state='done';
    beat.dataset.evState='done';
    observer.unobserve(beat);
    for(const node of r.nodes)node.removeAttribute('data-ev-waiting');
    for(const animation of r.animations)animation.cancel();
    r.animations.length=0;
  }
  function groupOf(node,beat){
    const owner=node.closest('[data-ev-group]');
    return owner&&beat.contains(owner)?owner.dataset.evGroup:'0';
  }
  const cuts={left:'0 100% 0 0',right:'0 0 0 100%',bottom:'100% 0 0 0',top:'0 0 100% 0'};
  function start(beat,now){
    const r=session.get(beat);
    if(!r||r.state!=='pending')return;
    if(reduced.matches||print.matches){finish(beat);return;}
    r.state='playing';
    beat.dataset.evState='playing';
    const order=beat.dataset.evOrder;
    const sequence=order==='sequence', direct=order==='direct', cascade=order==='cascade';
    const groups=[...new Set(r.nodes.map(n=>groupOf(n,beat)))];
    const spacing=cascade ? Math.min(190,820/Math.max(1,groups.length-1)) : sequence ? reveal+readingHold : 0;
    const arrival=Number(beat.dataset.carryUntil);
    const afterFlight=Number.isFinite(arrival)&&now!==null?Math.max(0,arrival-now-100):0;
    for(const node of r.nodes){
      node.removeAttribute('data-ev-waiting');
      const role=node.dataset.evStep;
      // References stay readable while both the mark and its direct value enter.
      if(role==='reference')continue;
      if(role==='mark'&&node.querySelector('[data-carry-incoming]'))continue;
      const native=getComputedStyle(node);
      const from={opacity:0},to={opacity:native.opacity};
      const cut=cuts[node.dataset.evOrigin];
      if(role==='mark'&&cut&&native.clipPath==='none'){
        const box=node instanceof SVGElement?' fill-box':'';
        const clipped='inset('+cut+')'+box;
        if(CSS.supports('clip-path',clipped)){
          from.clipPath=clipped;
          to.clipPath='inset(0)'+box;
        }
      }
      const delay=Math.max(direct?90:referenceHold,afterFlight)+groups.indexOf(groupOf(node,beat))*spacing;
      const duration=cascade?320:afterFlight?380:direct?340:reveal;
      const animation=node.animate([from,to],{duration,delay,easing:'cubic-bezier(.3,.04,.24,1)',fill:'both'});
      if(now!==null)animation.startTime=now;
      r.animations.push(animation);
    }
    Promise.allSettled(r.animations.map(a=>a.finished)).then(()=>finish(beat));
  }
  function playWithNeighbors(beat,now){
    const sync=beat.closest('[data-ev-sync]');
    if(!sync){start(beat,now);return;}
    for(const other of sync.querySelectorAll(beatSelector)){
      if(other.closest('[data-ev-sync]')===sync&&withinView(other))start(other,now);
    }
  }
  function mapNativeChart(beat){
    // Native chart builders also serve other media. Attach roles only inside
    // proof figures specifically entrusted to the editions timeline.
    const identify=(selector,role)=>{
      for(const node of beat.querySelectorAll(selector))if(!node.dataset.evStep)node.dataset.evStep=role;
    };
    identify('figcaption,.ed-bar > span,.growth-periods,.jee-name,.jee-reference,.jee-axis,.projected-key,.projected-before,.projected-value.before,.projected-name,.projected-axis','reference');
    identify('.ed-bars .bar,.jee-measure-body,.jee-growth-shape rect,.jee-slope-line,.jee-slope-end circle,.projected-link,.projected-after,.part-band-segments rect,.part-band-leaders','mark');
    identify('.ed-bar b,.jee-comparison-read .jee-read,.growth-delta,.jee-slope-end text,.projected-delta,.projected-value.after,.part-band-label','readout');
    for(const bar of beat.querySelectorAll('.ed-bars .bar,.jee-measure-body,.jee-growth-shape rect')){
      if(bar.closest('.jee-growth-shape'))bar.dataset.evOrigin=bar.classList.contains('down')?'top':'bottom';
      else bar.dataset.evOrigin=bar.closest('.negative')||bar.classList.contains('down')?'right':'left';
    }
  }
  for(const beat of beats){
    if(beat.hasAttribute('data-ev-native'))mapNativeChart(beat);
    const nodes=[...beat.querySelectorAll('[data-ev-step]')].filter(n=>
      n.closest(beatSelector)===beat&&['mark','reference','readout'].includes(n.dataset.evStep));
    session.set(beat,{state:'pending',nodes,animations:[]});
    beat.dataset.evState='pending';
    for(const node of nodes)if(node.dataset.evStep!=='reference')node.setAttribute('data-ev-waiting','');
    observer.observe(beat);
  }
  const stage=document.querySelector('.stage');
  if(stage){
    const sceneBeats=new Map();
    for(const beat of beats){
      const scene=beat.closest('.stage>.scene');
      if(scene)sceneBeats.set(scene,[...(sceneBeats.get(scene)??[]),beat]);
    }
    const navigation=new MutationObserver(records=>{
      const now=document.timeline.currentTime;
      for(const scene of new Set(records.map(r=>r.target))){
        for(const beat of sceneBeats.get(scene)??[]){
          if(!scene.hidden&&withinView(beat))playWithNeighbors(beat,now);
          else if(session.get(beat).state==='playing')finish(beat);
        }
      }
    });
    for(const scene of sceneBeats.keys())navigation.observe(scene,{attributes:true,attributeFilter:['hidden']});
  }
  const finishAll=()=>{for(const beat of beats)finish(beat);};
  reduced.addEventListener('change',()=>{if(reduced.matches)finishAll();});
  print.addEventListener('change',()=>{if(print.matches)finishAll();});
  addEventListener('beforeprint',finishAll);
  addEventListener('pagehide',()=>{for(const [beat,r] of session)if(r.state==='playing')finish(beat);});
  document.addEventListener('focusin',event=>{
    const beat=event.target.closest?.(beatSelector);
    if(beat)finish(beat);
  });
  // Inline at the end of the document: arm the landed slide or visible report
  // figures before the first paint, including navigation directly to a fragment.
  const now=document.timeline.currentTime;
  for(const beat of beats)if(withinView(beat))playWithNeighbors(beat,now);
})();

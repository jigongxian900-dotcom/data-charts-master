(() => {
  'use strict';
  const stage=document.querySelector('.stage');
  if(!stage)return;
  const pages=[...stage.querySelectorAll(':scope > .scene')];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let current=null,oldPictures=new Map(),oldReadings=new Set();
  const movements=new Set();
  const shared=page=>[...page.querySelectorAll('.slide-pictures [data-story-key]')];
  const readKey=point=>JSON.stringify([point.dataset.jeeAnchor,point.dataset.jeeValue,point.dataset.jeeUnit]);

  function fitCover(page){
    const title=page?.querySelector('[data-cover-phrases]');
    if(!title||!title.offsetWidth)return;
    const spread=title.closest('.slide-spread'),lines=[...title.children];
    spread.style.removeProperty('--cover-copy-width');
    title.style.removeProperty('--cover-title-size');
    for(const line of lines)line.textContent=line.textContent;
    const baseSize=parseFloat(getComputedStyle(title).fontSize);
    const defaultWidth=title.clientWidth;
    const available=spread.clientWidth-parseFloat(getComputedStyle(spread).columnGap);
    // Leave space for the chart and allow a larger user-selected type size to borrow more room.
    const share={small:.45,standard:.49,large:.515}[document.body.dataset.letter]??.49;
    const limit=Math.max(defaultWidth,Math.floor(available*share));
    const widthOf=line=>line.getBoundingClientRect().width/(stage.getBoundingClientRect().width/stage.offsetWidth);
    title.setAttribute('data-measuring','');
    const natural=Math.max(...lines.map(widthOf));
    if(natural>defaultWidth-2){
      const width=Math.min(limit,Math.ceil(natural)+2);
      spread.style.setProperty('--cover-copy-width',width+'px');
      const size=Math.max(baseSize*.70,Math.min(baseSize,baseSize*(width-2)/natural));
      title.style.setProperty('--cover-title-size',size+'px');
      // Very long lines keep a projection-size floor and wrap at actual word boundaries.
      for(const line of lines.filter(line=>widthOf(line)>width-1)){
        if(typeof Intl.Segmenter!=='function')continue;
        const words=[];
        for(const {segment} of new Intl.Segmenter(document.documentElement.lang,{granularity:'word'}).segment(line.textContent)){
          if(words.length&&(segment==='的'||/^[，。！？、：；,.!?%）)]+$/u.test(segment)))words[words.length-1]+=segment;
          else words.push(segment);
        }
        line.replaceChildren(...words.map(word=>{
          if(!word.trim())return document.createTextNode(word);
          const el=document.createElement('span');el.className='phrase-word';el.textContent=word;return el;
        }));
      }
    }
    title.removeAttribute('data-measuring');
  }

  function position(figure){
    const box=figure.getBoundingClientRect();
    const drawing=figure.querySelector('svg.plate');
    const matrix=drawing?.getScreenCTM();
    return {figure,box,x:matrix?.e??box.left,y:matrix?.f??box.top,scale:matrix?.a??box.width};
  }
  function remember(){
    if(!current||current.hidden)return;
    oldPictures=new Map(shared(current).map(f=>[f.dataset.storyKey,position(f)]));
    oldReadings=new Set([...current.querySelectorAll('[data-jee-anchor][data-jee-opening="false"]')]
      .filter(point=>Number(getComputedStyle(point.closest('.jee-beat')).opacity)>.85)
      .map(readKey));
  }
  function stop(){
    movements.forEach(a=>a.cancel());movements.clear();
  }
  function move(figure,from,blocked){
    const styles=getComputedStyle(stage);
    const duration=Number(styles.getPropertyValue('--story-flight').trim()||790);
    if(duration<=0)return;
    const hold=Number(styles.getPropertyValue('--story-hold').trim()||.13);
    const easing=styles.getPropertyValue('--story-easing').trim()||'cubic-bezier(.27,.06,.18,1)';
    const to=position(figure),box=to.box;
    if(!from.scale||!to.scale||!box.width)return;
    const ratio=from.scale/to.scale;
    const dx=from.x-(box.left+(to.x-box.left)*ratio),dy=from.y-(box.top+(to.y-box.top)*ratio);
    const zoom=stage.getBoundingClientRect().width/1600;
    if(!zoom)return;
    // Reserve the incoming headline and its other figures throughout the measured path.
    // If the entire reverse path passes over copy, keep only the unobstructed segment.
    let begin=0;
    for(let i=0;i<24;i++){
      const t=i/24,r=1+(ratio-1)*(1-t),x=box.left+dx*(1-t),y=box.top+dy*(1-t);
      if(blocked.some(o=>x<o.right+4&&x+box.width*r>o.left-4&&y<o.bottom+4&&y+box.height*r>o.top-4))
        begin=(i+1)/24;
    }
    const remain=1-begin;
    if(remain<=0 || (Math.abs(dx*remain)+Math.abs(dy*remain)<1 && Math.abs((ratio-1)*remain)<.009))return;
    const start='translate('+dx*remain/zoom+'px,'+dy*remain/zoom+'px) scale('+(1+(ratio-1)*remain)+')';
    const anim=figure.animate([{transform:start,offset:0},{transform:start,offset:hold},{transform:'none',offset:1}],
      {duration,easing});
    movements.add(anim);
    anim.finished.then(()=>movements.delete(anim),()=>movements.delete(anim));
  }

  function sync(){
    const next=pages.find(p=>!p.hidden);
    if(!next||next===current)return;
    fitCover(next);
    const adjacent=current&&Math.abs(pages.indexOf(next)-pages.indexOf(current))===1;
    const had=oldPictures;
    const readings=oldReadings;
    const forward=current&&pages.indexOf(next)===pages.indexOf(current)+1;
    stop();
    for(const plot of next.querySelectorAll('[data-jee-arrival]'))plot.removeAttribute('data-jee-arrival');
    for(const incoming of shared(next)){
      incoming.removeAttribute('data-story-carried');
      const previous=adjacent&&had.get(incoming.dataset.storyKey);
      if(!previous)continue;
      const old=previous.figure,place=document.createComment('figure position');
      old.replaceWith(place);incoming.replaceWith(old);place.replaceWith(incoming);
      old.setAttribute('data-story-carried','');
      if(reduced.matches)continue;
      const head=next.querySelector('.slide-head');
      const other=[...next.querySelectorAll('.slide-pictures > figure')].filter(f=>f!==old);
      const blocked=[head,...other].filter(Boolean).map(e=>e.getBoundingClientRect());
      move(old,previous,blocked);
    }
    if(forward&&!reduced.matches&&document.body.dataset.motionProfile!=='inspect'){
      for(const point of next.querySelectorAll('[data-jee-opening="true"]:not([data-story-carried] *)')){
        if(readings.has(readKey(point)))point.closest('.jee-figure').setAttribute('data-jee-arrival','');
      }
    }
    current=next;remember();
  }
  // Capture current rendered coordinates before the common player hides the active page.
  for(const event of ['click','keydown','pointerup','hashchange'])window.addEventListener(event,remember,true);
  window.addEventListener('resize',()=>{stop();requestAnimationFrame(remember);});
  window.addEventListener('beforeprint',stop);
  reduced.addEventListener('change',()=>{if(reduced.matches)stop();remember();});
  const remeasure=()=>{fitCover(current);remember();};
  new MutationObserver(remeasure).observe(document.body,{attributes:true,attributeFilter:['data-letter','data-face']});
  document.fonts?.ready.then(remeasure);
  new MutationObserver(sync).observe(stage,{attributes:true,subtree:true,attributeFilter:['hidden']});
  sync();
})();

'use strict';

document.querySelectorAll('.doc-nav').forEach(nav=>{
  const entries=[...nav.querySelectorAll('a[href^="#"]')].map(link=>({
    link,chapter:document.getElementById(link.hash.slice(1)),
  })).filter(entry=>entry.chapter);
  if(!entries.length)return;
  let active,frame;
  const sync=()=>{
    frame=undefined;
    const readingLine=nav.offsetHeight+102;
    const entry=entries.findLast(item=>item.chapter.getBoundingClientRect().top<=readingLine)||entries[0];
    if(entry===active)return;
    active?.link.removeAttribute('aria-current');
    entry.link.setAttribute('aria-current','location');
    active=entry;
  };
  const request=()=>{
    if(frame===undefined)frame=requestAnimationFrame(sync);
  };
  addEventListener('scroll',request,{passive:true});
  addEventListener('resize',request);
  addEventListener('hashchange',request);
  sync();
});

/* ChartViewport 1.0.1 | optional viewport and narrative lifecycle | MIT */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.ChartViewport=factory()})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
function create(opts){
 if(!opts||!opts.element||typeof opts.enter!=='function'||typeof opts.finish!=='function')throw new TypeError('element, enter and finish are required');
 const element=opts.element,media=matchMedia('(prefers-reduced-motion: reduce)');
 let seen=false,destroyed=false,observer=null,playing=false,run=0;
 function complete(reason){if(destroyed)return;run++;playing=false;opts.finish(reason)}
 function start(reason){
  if(destroyed)return;
  if(media.matches){complete('reduced');return}
  const current=++run;
  playing=true;
  opts.enter(reason,()=>{if(current===run)playing=false});
 }
 function consumeEntrance(){seen=true;observer?.disconnect()}
 function visit(){if(destroyed||seen)return;consumeEntrance();start('viewport')}
 function preference(e){if(e.matches)complete('reduced-change')}
 media.addEventListener('change',preference);
 // Do not conceal content when observers are unavailable.
 if('IntersectionObserver' in globalThis){
   const threshold=opts.threshold??0.2;
   observer=new IntersectionObserver(entries=>{
    if(entries.some(e=>e.isIntersecting&&e.intersectionRatio>=threshold))visit();
   },{threshold});
   observer.observe(element);
 } else {seen=true;complete('unsupported')}
 return {
  replay(){if(destroyed)return;consumeEntrance();complete('restart');start('replay')},
  interrupt(){if(destroyed)return;consumeEntrance();complete('user')},
  finish:complete,
  state(){return {seen,playing,reduced:media.matches}},
  destroy(){if(destroyed)return;complete('destroy');destroyed=true;observer?.disconnect();media.removeEventListener('change',preference)}
 };
}
function story(opts){
 if(!opts||!Array.isArray(opts.steps)||!opts.steps.length||typeof opts.select!=='function')throw new TypeError('steps and select required');
 let locked=false,active=-1,observer=null,destroyed=false;
 const steps=opts.steps;
 function choose(i,source){if(destroyed||i<0||i>=steps.length||i===active)return;active=i;opts.select(i,source)}
 // Scroll chooses the best visible chapter, while explicit selection locks it.
 if('IntersectionObserver' in globalThis){
  const visible=new Map();
  observer=new IntersectionObserver(entries=>{
    entries.forEach(e=>e.isIntersecting?visible.set(e.target,e.intersectionRatio):visible.delete(e.target));
    if(locked||!visible.size)return;
    const top=[...visible.entries()].sort((a,b)=>b[1]-a[1])[0][0];choose(steps.indexOf(top),'scroll');
  },{threshold:[0,.2,.4,.6,.8,1],rootMargin:'-15% 0px -30% 0px'});
  steps.forEach(x=>observer.observe(x));
 }
 return {choose(i){locked=true;choose(i,'user')},resume(){locked=false;const center=innerHeight*.4;let best=0,dist=Infinity;steps.forEach((e,i)=>{const r=e.getBoundingClientRect(),d=Math.abs((r.top+r.bottom)/2-center);if(d<dist){dist=d;best=i}});choose(best,'resume')},state(){return{locked,active}},destroy(){destroyed=true;observer?.disconnect()}};
}
return {create,story};
});

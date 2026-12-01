(()=>{
  'use strict';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  for(const root of document.querySelectorAll('[data-axis-transition]')){
    const model=JSON.parse(root.querySelector('[data-axis-model]').textContent);
    const nodes=[...root.querySelectorAll('[data-axis-item]')];
    const choices=[...root.querySelectorAll('[data-axis-view-choice]')];
    const scales=[...root.querySelectorAll('[data-axis-scale]')];
    const select=root.querySelector('[data-axis-selection]');
    const reading=root.querySelector('[data-axis-reading]');
    let view=0, selected=model.selected, timer, widthFrame, consumed=false;
    function report(){
      const current=model.marks.find(m=>m.id===selected);
      const name=document.createElement('strong');
      name.textContent=current.label;
      reading.replaceChildren(name,document.createTextNode('　'+current.notes[view]));
      select.value=selected;
      nodes.forEach(node=>node.dataset.picked=String(node.dataset.axisItem===selected));
    }
    function change(next){
      view=next;
      root.dataset.axisView=String(view);
      choices.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===view)));
      scales.forEach((group,i)=>group.style.display=i===view?'':'none');
      cancelAnimationFrame(widthFrame);
      const segments=model.marks.map((item,i)=>{
        const node=nodes[i], [x,y]=item.pos[view], width=item.width[view];
        node.style.transform='translate('+x+'px,'+y+'px)';
        const line=node.querySelector('line');
        return {line,previous:[Number(line.getAttribute('x1')),Number(line.getAttribute('x2'))],next:[view===1?-width:-width/2,view===2?width/2:0]};
      });
      const start=performance.now();
      function resize(now){
        const t=reduced.matches?1:Math.min(1,(now-start)/720), eased=t*t*(3-2*t);
        for(const segment of segments)for(let i=0;i<2;i++){
          segment.line.setAttribute('x'+(i+1),segment.previous[i]+(segment.next[i]-segment.previous[i])*eased);
        }
        if(t<1)widthFrame=requestAnimationFrame(resize);
      }
      resize(start);
      report();
    }
    function takeControl(){consumed=true;clearTimeout(timer)}
    choices.forEach((button,i)=>button.addEventListener('click',()=>{takeControl();change(i)}));
    nodes.forEach(node=>node.addEventListener('click',()=>{takeControl();selected=node.dataset.axisItem;report()}));
    select.addEventListener('change',()=>{takeControl();selected=select.value;report()});
    root.addEventListener('focusin',takeControl,{once:true});
    if(!model.auto || !('IntersectionObserver' in window))continue;
    const observer=new IntersectionObserver(([entry])=>{
      clearTimeout(timer);
      if(consumed){observer.disconnect();return}
      if(entry.intersectionRatio>=.55 && !reduced.matches){
        timer=setTimeout(()=>{
          if(!consumed&&!reduced.matches&&!document.hidden&&root.getClientRects().length){change(1);consumed=true;observer.disconnect()}
        },3200);
      }
    },{threshold:[0,.55]});
    observer.observe(root);
  }
})();

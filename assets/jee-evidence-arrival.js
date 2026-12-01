(() => {
  'use strict';
  if(!('IntersectionObserver' in window))return;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  if(motion.matches)return;
  const root=document.documentElement;
  root.dataset.jeeEvidenceMotion='';
  const mount=()=>{
    const proofs=Array.from(document.querySelectorAll('[data-jee-proof]'));
    if(!proofs.length){delete root.dataset.jeeEvidenceMotion;return;}
    const makeComplete=proof=>{
      observer.unobserve(proof);
      proof.dataset.jeeState='complete';
    };
    const observer=new IntersectionObserver(entries=>{
      for(const {target,isIntersecting} of entries){
        if(!isIntersecting)continue;
        observer.unobserve(target);
        target.dataset.jeeState=motion.matches?'complete':'playing';
      }
    },{threshold:.18});
    for(const proof of proofs){
      if(motion.matches)makeComplete(proof);
      else observer.observe(proof);
      // A deliberate user change should show the new evidence in one frame.
      proof.addEventListener('click',event=>{
        if(event.target.closest('button, [role="button"], [role="tab"]'))makeComplete(proof);
      });
      proof.addEventListener('change',event=>{
        if(event.target.matches('select, input'))makeComplete(proof);
      });
      proof.addEventListener('jee:evidence-change',()=>makeComplete(proof));
    }
    motion.addEventListener('change',event=>{
      if(event.matches)proofs.forEach(makeComplete);
    });
    addEventListener('beforeprint',()=>proofs.forEach(makeComplete));
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});
  else mount();
})();

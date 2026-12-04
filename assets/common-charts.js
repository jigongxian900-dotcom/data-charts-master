'use strict';
for(const chart of document.querySelectorAll('[data-form]')){
 const marks=Array.from(chart.querySelectorAll('.mark')),out=chart.querySelector('output');
 if(!marks.length) continue;
 for(const segment of chart.querySelectorAll('.mark line,.mark path')) segment.setAttribute('pathLength','1');
 function play(){
   chart.classList.remove('has-choice');
   for(const m of marks) m.classList.remove('run','chosen');
   if(out)out.textContent=out.dataset.initial;
   void chart.offsetWidth;
   marks.forEach((m,i)=>{m.style.setProperty('--delay',Math.min(i*120,1600)+'ms');m.classList.add('run')});
 }
 for(const m of marks.filter(m=>m.hasAttribute('tabindex'))){
   function pick(){for(const n of marks)n.classList.toggle('chosen',n===m);chart.classList.add('has-choice');if(out)out.textContent=m.dataset.read}
   m.addEventListener('click',pick);m.addEventListener('focus',pick);
   m.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick()}if(e.key==='Escape')play()});
 }
 chart.querySelector('.replay')?.addEventListener('click',play);
 new IntersectionObserver((entries,obs)=>{if(entries.some(e=>e.isIntersecting)){play();obs.disconnect()}},{threshold:.18}).observe(chart);
}

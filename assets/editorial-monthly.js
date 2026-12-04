(() => {
  'use strict';
  const data=JSON.parse(document.querySelector('#monthly-data').textContent);
  const marks=[...document.querySelectorAll('.month-mark')];
  const output=document.querySelector('#readout');
  const play=document.querySelector('#play');
  const tints=document.querySelectorAll('.focus-tint');
  const preference=matchMedia('(prefers-reduced-motion: reduce)');
  const clock=JeeEvidenceTimeline.create();
  const study=document.body.dataset.composition==='peak-study';
  const nf=new Intl.NumberFormat('zh-CN');
  const signed=v=>(v>0?'+':v<0?'−':'')+nf.format(Math.abs(v));
  const stages=[{month:data.peak,name:'level'},{month:data.gain,name:'delta'}];
  let active=null;
  let next=0;
  let pending=0;

  function label(){
    play.textContent=preference.matches?'看关键月份':clock.isRunning()?'停止':'▷ 播放';
  }

  function highlight(month,stage=''){
    if(active?.month===month&&active?.stage===stage)return;
    if(active)marks[active.month-1].classList.remove('is-active','watch-level');
    const mark=marks[month-1];
    mark.classList.add('is-active');
    mark.classList.toggle('watch-level',stage==='level');
    const x=mark.querySelector('.hit').getAttribute('x');
    for(const tint of tints)tint.setAttribute('x',x);
    active={month,stage};
  }

  function read(month){
    const row=data.pair[month-1];
    const delta=document.createElement('strong');
    delta.textContent=signed(row.delta);
    output.replaceChildren(month+' 月　'+nf.format(row.prior)+' → '+nf.format(row.current)+'，同比 ',delta,' '+data.unit);
    output.hidden=false;
  }

  function paint(stage,progress){
    const eased=1-(1-progress)**3;
    document.body.dataset.stage=stage.name;
    highlight(stage.month,stage.name);
    const mark=marks[stage.month-1];
    mark.style.setProperty('--draw',String(eased));
    mark.style.setProperty('--remaining',String(1-eased));
    mark.style.setProperty('--ring',String(0.15+0.7*Math.sin(Math.PI*eased)));
  }

  function paintStudy(index,progress){
    const eased=progress*progress*(3-2*progress);
    document.body.dataset.stage=['level','handoff','delta'][index];
    document.body.style.setProperty('--level-run',String(index===0?eased:1));
    document.body.style.setProperty('--level-focus',String(index===0?eased:index===1?1-eased:0));
    document.body.style.setProperty('--handoff',String(index===0?0:index===1?eased:1));
    document.body.style.setProperty('--delta-focus',String(index===2?eased:0));
  }

  function stop(){
    clearTimeout(pending);
    clock.stop();
    delete document.body.dataset.stage;
    for(const variable of ['--level-run','--level-focus','--handoff','--delta-focus']){
      document.body.style.removeProperty(variable);
    }
    for(const mark of marks){
      mark.style.removeProperty('--draw');
      mark.style.removeProperty('--remaining');
      mark.style.removeProperty('--ring');
    }
    if(active)highlight(active.month);
    label();
  }

  function choose(month){
    stop();
    document.body.dataset.visit='month';
    highlight(month);
    read(month);
  }

  function start(){
    clearTimeout(pending);
    delete document.body.dataset.visit;
    delete document.body.dataset.settled;
    output.hidden=true;
    if(study){
      highlight(data.gain);
      paintStudy(0,0);
      clock.start([{move:860,hold:760},{move:720,hold:0},{move:320,hold:1140}],
        ({index,progress})=>paintStudy(index,progress),()=>{
          document.body.dataset.settled='';
          stop();
        });
      label();
      return;
    }
    paint(stages[0],0);
    clock.start([{move:620,hold:810},{move:640,hold:1030}],({index,progress})=>{
      paint(stages[index],progress);
    },stop);
    label();
  }

  play.addEventListener('click',()=>{
    if(clock.isRunning()){stop();return;}
    if(preference.matches){
      if(study){
        choose(stages[next].month);
        next=1-next;
        return;
      }
      delete document.body.dataset.visit;
      paint(stages[next],1);
      read(stages[next].month);
      next=1-next;
      return;
    }
    start();
  });
  for(const mark of marks){
    const month=Number(mark.dataset.month);
    mark.addEventListener('click',()=>choose(month));
    mark.addEventListener('keydown',event=>{
      if(event.key==='Enter'||event.key===' '){event.preventDefault();choose(month);}
      if(event.key==='Escape')output.hidden=true;
    });
  }
  preference.addEventListener('change',()=>{stop();next=0;});
  highlight(data.gain);
  label();
  if(!play.hidden&&!preference.matches&&!document.body.hasAttribute('data-preview')){
    pending=setTimeout(()=>{if(!document.hidden)start();},720);
  }
})();

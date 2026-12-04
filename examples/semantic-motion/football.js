(()=>{
  'use strict';
  const $=(s)=>document.querySelector(s), all=(s)=>[...document.querySelectorAll(s)];
  const data=JSON.parse($('#source-data').textContent);
  const matches=data.matches.map(row=>Object.fromEntries(data.columns.map((c,i)=>[c,row[i]])));
  const teams=data.teams;
  const byId=Object.fromEntries(matches.map(m=>[m.id,m]));
  const rounds={16:'十六强',8:'八强',4:'半决赛',2:'决赛'};
  const status=$('#play-status'), select=$('#team-select'), button=$('#replay'), details=$('#route-details');
  const initialDetails=details.innerHTML;
  const edges=all('[data-edge]'), nodes=all('[data-match]'), markers=all('.team-row');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const clock=EvidenceTimeline.create();
  const finalists=['CHE','PSG'];
  const bracket=$('.bracket');
  const space='http://www.w3.org/2000/svg';
  const movingTip=new Map(edges.map(edge=>{
    const mark=document.createElementNS(space,'circle');
    const color=edge.classList.contains('route-che')?'che':edge.classList.contains('route-psg')?'psg':'other';
    mark.setAttribute('r','3.5');
    mark.setAttribute('class','route-tip '+color);
    mark.setAttribute('aria-hidden','true');
    mark.style.display='none';
    bracket.append(mark);
    return [edge,{mark,length:edge.getTotalLength()}];
  }));
  let userTouched=false, selectedMatch=63;
  let activeTeams=finalists;
  const day=(m)=>Number(m.date.slice(5,7))+' 月 '+Number(m.date.slice(8,10))+' 日';
  const containsTeam=(m,t)=>m.home===t||m.away===t;
  const score=(m)=>teams[m.home]+' '+m.homeGoals+'–'+m.awayGoals+' '+teams[m.away];
  function matchStatus(m){
    return day(m)+' · '+rounds[m.round]+' · '+score(m)+(m.extraTime?'（加时）':'');
  }
  function updateSelection(){
    for(const marker of markers) marker.classList.toggle('selected',activeTeams.includes(marker.dataset.team));
    for(const edge of edges) edge.classList.toggle('selected',activeTeams.includes(edge.dataset.winner));
  }
  function pick(id){
    selectedMatch=id;
    for(const node of nodes){
      const selected=+node.dataset.match===id;
      node.classList.toggle('picked',selected);
      node.setAttribute('aria-pressed',String(selected));
    }
    const match=byId[id];
    status.textContent=matchStatus(match);
  }
  function cleanup(){
    clock.stop();
    for(const edge of edges){
      edge.style.removeProperty('stroke-dasharray');
      edge.style.removeProperty('stroke-dashoffset');
      movingTip.get(edge).mark.style.display='none';
    }
    for(const node of nodes) node.classList.remove('reached');
    button.textContent='▶ 播放晋级';
    status.textContent=matchStatus(byId[selectedMatch]);
  }
  function routeDetails(){
    if(select.value==='BOTH'){
      $('#route-heading').textContent='两队的淘汰赛比分';
      details.innerHTML=initialDetails;
      return;
    }
    const t=activeTeams[0], games=matches.filter(m=>containsTeam(m,t));
    const [g,a]=games.reduce(([g,a],m)=>m.home===t?[g+m.homeGoals,a+m.awayGoals]:[g+m.awayGoals,a+m.homeGoals],[0,0]);
    $('#route-heading').textContent=teams[t]+'的淘汰赛';
    const sheet=document.createElement('article');
    sheet.className='route-sheet '+t.toLowerCase();
    const heading=document.createElement('h3');
    heading.textContent=games.length+' 场 · '+g+' 进球 / '+a+' 失球';
    sheet.append(heading);
    games.forEach(m=>{
      const home=m.home===t;
      const row=document.createElement('div');
      for(const [tag,text] of [['span',rounds[m.round]],['strong',home?m.homeGoals+'–'+m.awayGoals:m.awayGoals+'–'+m.homeGoals],['span',teams[home?m.away:m.home]+(m.extraTime?' · 加时':'')]]){
        const el=document.createElement(tag);
        el.textContent=text;
        row.append(el);
      }
      sheet.append(row);
    });
    details.replaceChildren(sheet);
  }
  function play(){
    cleanup();
    const stages=[16,8,4,2].map(round=>matches.filter(m=>m.round===round&&activeTeams.some(t=>containsTeam(m,t)))).filter(group=>group.length);
    if(motion.matches){
      pick(stages.at(-1)[0].id);
      return;
    }
    button.textContent='■ 停止播放';
    const chosen=edges.filter(e=>e.classList.contains('selected'));
    for(const edge of chosen) edge.style.strokeDasharray='1';
    const beats=stages.map((_,i)=>({move:i?530:130,hold:i===stages.length-1?1000:720}));
    let previous='';
    clock.start(beats,({index,progress,arrived})=>{
      const current=stages[index], round=current[0].round;
      for(const edge of chosen){
        const stageIndex=stages.findIndex(group=>group.some(m=>m.id===+edge.dataset.edge));
        const amount=stageIndex<index-1?1:stageIndex===index-1?progress:0;
        edge.style.strokeDashoffset=String(1-amount);
        const {mark,length}=movingTip.get(edge);
        const tracing=stageIndex===index-1&&progress>0&&progress<1;
        mark.style.display=tracing?'':'none';
        if(tracing){
          const point=edge.getPointAtLength(length*amount);
          mark.setAttribute('cx',point.x);
          mark.setAttribute('cy',point.y);
        }
      }
      const reached=arrived?current.map(m=>m.id):index>0?stages[index-1].map(m=>m.id):[];
      for(const node of nodes) node.classList.toggle('reached',reached.includes(+node.dataset.match));
      const next=arrived?rounds[round]+' · '+current.map(score).join(' / '):index===0?'定位十六强对阵':'沿晋级连线读向'+rounds[round];
      if(next!==previous){status.textContent=next;previous=next;}
    },()=>{cleanup();pick(stages.at(-1)[0].id);});
  }
  document.documentElement.classList.add('has-js');
  updateSelection();
  select.addEventListener('change',()=>{
    userTouched=true;cleanup();
    activeTeams=select.value==='BOTH'?finalists:[select.value];
    updateSelection();
    routeDetails();
    const last=matches.filter(m=>activeTeams.some(t=>containsTeam(m,t))).at(-1);
    pick(last.id);
  });
  for(const node of nodes){
    const activate=()=>{userTouched=true;cleanup();pick(+node.dataset.match);};
    node.addEventListener('click',activate);
    node.addEventListener('keydown',event=>{
      if(event.key==='Enter'||event.key===' '){event.preventDefault();activate();}
    });
  }
  button.addEventListener('click',()=>{userTouched=true;if(clock.isRunning())cleanup();else play();});
  motion.addEventListener('change',cleanup);
  addEventListener('beforeprint',cleanup);
  if('IntersectionObserver' in window&&!motion.matches){
    const observer=new IntersectionObserver(entries=>{
      if(!entries.some(e=>e.intersectionRatio>=.6))return;
      observer.disconnect();
      setTimeout(()=>{if(!userTouched&&!motion.matches)play();},220);
    },{threshold:.6});
    observer.observe($('.bracket-scroll'));
  }
})();

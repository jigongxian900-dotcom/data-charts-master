(() => {
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const formatter=new Intl.NumberFormat('zh-CN',{maximumFractionDigits:12});
  for(const root of document.querySelectorAll('.rank-timeline[data-rank-model]')){
    if(root.dataset.rankReady)continue;
    root.dataset.rankReady='true';
    const model=JSON.parse(root.dataset.rankModel);
    const select=root.querySelector('select'),summary=root.querySelector('output'),missing=root.querySelector('.rank-missing');
    const list=root.querySelector('.rank-rows');
    const rows=[...list.querySelectorAll('[data-rank-entity]')].sort((a,b)=>Number(a.dataset.rankEntity)-Number(b.dataset.rankEntity));
    let timer,current=model.firstComparison,version=0,manuallySelected=false;
    function show(index,motion=false){
      version++;
      const sequence=version,frame=model.frames[index];
      const previous=new Map();
      const moving=motion&&!reduced.matches;
      for(const row of rows){
        if(moving&&!row.hidden)previous.set(row, row.getBoundingClientRect().top);
        for(const animation of row.getAnimations())animation.cancel();
        row.hidden=true;
        row.removeAttribute('data-rank-focus');
      }
      const leader=model.candidates[index].leader;
      for(const [order,item] of frame.ordered.entries()){
        const row=rows[item.id];
        list.appendChild(row);
        row.hidden=false;
        row.style.order=order;
        row.setAttribute('aria-posinset',String(order+1));
        row.setAttribute('aria-setsize',String(frame.ordered.length));
        row.querySelector('.rank-index').textContent=item.rank;
        row.querySelector('.rank-tie').textContent=item.tied?' 并列':'';
        if(model.mode==='value')row.querySelector('.rank-reading').textContent=formatter.format(item.value);
        if(model.scale)row.querySelector('.rank-meter i').style.width=(item.value/model.scale*100)+'%';
        for(const dot of row.querySelectorAll('[data-rank-period]'))dot.toggleAttribute('data-current',Number(dot.dataset.rankPeriod)===index);
        if(leader?.id===item.id)row.setAttribute('data-rank-focus','');
      }
      select.value=String(index);
      current=index;
      const absent=model.names.filter((_,id)=>rows[id].hidden);
      missing.hidden=absent.length===0;
      missing.textContent=absent.length?'当期缺报：'+absent.join('、'):'';
      const caption=model.candidates[index].caption||'';
      summary.textContent=moving?'':caption;
      const motions=[];
      if(moving){
        for(const item of frame.ordered){
          const row=rows[item.id],start=previous.get(row);
          if(start===undefined)continue;
          const delta=start-row.getBoundingClientRect().top;
          if(Math.abs(delta)<1)continue;
          const animation=row.animate([
            {transform:'translateY('+delta+'px)'},
            {transform:'translate('+ (delta>0?'.58em':'-.28em') +','+(delta*.42)+'px)',offset:.5},
            {transform:'none'}
          ],{duration:660,easing:'cubic-bezier(.35,0,.16,1)'});
          motions.push(animation.finished.catch(()=>{}));
        }
      }
      Promise.all(motions).then(()=>{if(sequence===version)summary.textContent=caption});
    }
    function choose(index){
      manuallySelected=true;
      clearTimeout(timer);
      show(index,true);
    }
    select.addEventListener('change',()=>choose(Number(select.value)));
    select.addEventListener('keydown',event=>{
      if(event.altKey||event.ctrlKey||event.metaKey)return;
      const map={Home:0,End:model.frames.length-1,ArrowLeft:Math.max(0,current-1),ArrowRight:Math.min(model.frames.length-1,current+1),Escape:model.firstComparison};
      if(!Object.hasOwn(map,event.key))return;
      event.preventDefault();event.stopPropagation();choose(map[event.key]);
    });
    function finish(){
      clearTimeout(timer);
      if(!manuallySelected)show(model.firstComparison);
    }
    if(reduced.addEventListener)reduced.addEventListener('change',event=>{if(event.matches){
      if(manuallySelected)show(current);else finish();
    }});
    const key=model.firstComparison;
    if(!reduced.matches && model.candidates[key].inversions && 'IntersectionObserver' in window){
      show(key-1);
      const observer=new IntersectionObserver(entries=>{
        if(entries.some(entry=>entry.isIntersecting)){
          if(!manuallySelected&&!reduced.matches)timer=setTimeout(()=>show(key,true),500);
          observer.disconnect();
        }
      });
      observer.observe(root);
    }else show(key);
  }
})();

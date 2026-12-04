(() => {
  'use strict';
  const body = document.body;
  if(!CSS.supports('color','contrast-color(white)')){
    for(const band of document.querySelectorAll('.labelled-part-band')){
      const inks=new Map();
      for(const segment of band.querySelectorAll('rect[data-part]')){
        // Theme tokens are opaque sRGB colors, serialized by the browser as rgb().
        const channels=getComputedStyle(segment).fill.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);
        if(!channels)continue;
        const [r,g,b]=channels.slice(1).map(channel=>{
          const value=Number(channel)/255;
          return value<=.04045?value/12.92:((value+.055)/1.055)**2.4;
        });
        const luminance=.2126*r+.7152*g+.0722*b;
        const ink=(luminance+.05)/.05>=1.05/(luminance+.05)?'#000':'#fff';
        inks.set(segment.dataset.part,ink);
      }
      for(const label of band.querySelectorAll('.part-band-label.inside')){
        const ink=inks.get(label.dataset.part);
        if(!ink)continue;
        label.style.setProperty('--part-text',ink);
        label.style.setProperty('--part-text-paper','transparent');
      }
    }
  }
  const sheetWidths = {a4:794,portrait:1080,square:1080,landscape:1600};
  const width = sheetWidths[body.dataset.format];
  if (width) {
    const fit = () => body.style.setProperty('--fit', Math.min(1, document.documentElement.clientWidth / width));
    fit();
    addEventListener('resize', fit, {passive:true});
  }
  const selector = document.querySelector('[data-letter-control]');
  if (selector) {
    const saved = new URLSearchParams(location.search).get('text');
    if (['small','standard','large'].includes(saved)) selector.value = saved;
    body.dataset.letter = selector.value;
    selector.addEventListener('change', () => { body.dataset.letter = selector.value; });
  }

  for(const section of document.querySelectorAll('[data-linked-period]')){
    const records=JSON.parse(section.querySelector('[data-linked-readings]').textContent);
    const rows=section.querySelectorAll('tbody tr');
    const marks=section.querySelectorAll('[data-period-index], [data-period-guide]');
    const announcement=section.querySelector('[data-linked-announcement]');
    const controls=section.querySelectorAll('[data-linked-option],[data-linked-select]');
    const current=()=>section.querySelector('[data-linked-option]:checked,[data-linked-select]');
    const update=()=>{
      const control=current();
      const selected=records[Number(control.value)];
      if(!selected)return;
      rows.forEach((row,i)=>{
        const [date,value,ratio]=selected[i];
        row.querySelector('[data-linked-date]').textContent=date;
        row.querySelector('[data-linked-value]').textContent=value;
        row.querySelector('[data-linked-ratio]').textContent=ratio;
      });
      for(const mark of marks)mark.classList.toggle('period-selected',(mark.dataset.periodIndex??mark.dataset.periodGuide)===control.value);
      const period=control.selectedOptions?.[0].text||control.labels[0].textContent;
      announcement.textContent=period+'。'+
        Array.from(rows,row=>Array.from(row.cells,cell=>cell.textContent.trim()).join('，')).join('。');
    };
    for(const control of controls)control.addEventListener('change',update);
    update();
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const wideReport = matchMedia('(min-width: 860px)');
  const summaries = new WeakMap();
  const play = figure => {
    const summary = summaries.get(figure);
    if (summary) {
      summary.removeAttribute('data-await-figure');
      summaries.delete(figure);
    }
    figure.classList.remove('awaiting-entry');
    figure.classList.remove('playing');
    if (figure.hasAttribute('data-rate-sequence')) {
      figure.dataset.rateSequence = reduced.matches ? 'complete' : 'playing';
    }
    if (reduced.matches) return;
    void figure.offsetWidth;
    figure.classList.add('playing');
    if (summary && wideReport.matches) {
      const remaining = figure.getAnimations({subtree:true}).map(animation=>
        animation.effect?.getComputedTiming().endTime - (animation.currentTime ?? 0)).filter(Number.isFinite);
      const delay = Math.max(0,...remaining);
      if (delay > 0) {
        const reveal = summary.animate([{opacity:0},{opacity:1}],{delay,duration:180,fill:'backwards',easing:'ease-out'});
        const cancel = event => { if (event.matches) reveal.cancel(); };
        const finish = () => reduced.removeEventListener('change',cancel);
        reduced.addEventListener('change',cancel);
        reveal.finished.then(finish,finish);
      }
    }
  };
  const observer = 'IntersectionObserver' in window ? new IntersectionObserver((entries, view) => {
    const visible=entries.filter(entry=>entry.isIntersecting);
    const startsWithComposition=visible.some(entry=>entry.target.querySelector('.focused-composition'));
    for (const entry of visible) {
      if(startsWithComposition && !entry.target.querySelector('.focused-composition')){
        entry.target.style.setProperty('--after-composition','700ms');
      }
      play(entry.target);
      view.unobserve(entry.target);
    }
  }, {threshold: .28}) : null;
  for (const figure of document.querySelectorAll('[data-play-figure]')) {
    const stageOwnsMotion = Boolean(figure.closest('.stage .scene'));
    if (!stageOwnsMotion) {
      if (observer && !reduced.matches && wideReport.matches && figure.getAnimations) {
        const hero = figure.closest('[data-report-style="folio"] .hero > .lead-plate')?.parentElement;
        const summary = hero?.querySelector('.hero-copy > .summary');
        if (summary) {
          summaries.set(figure,summary);
          summary.setAttribute('data-await-figure','');
        }
      }
      const rateGap=figure.querySelector('.growth-compare > .rate-gap');
      if(rateGap){
        figure.dataset.rateSequence=observer && !reduced.matches ? 'pending' : 'complete';
        rateGap.addEventListener('animationend',event=>{
          if(event.target===rateGap && event.animationName==='rate-gap-arrival')figure.dataset.rateSequence='complete';
        });
        reduced.addEventListener('change',event=>{
          if(!event.matches)return;
          figure.dataset.rateSequence='complete';
          figure.classList.remove('awaiting-entry','playing');
          observer?.unobserve(figure);
        });
      }
      if(observer&&!reduced.matches&&figure.querySelector('.direct-bars,.facet-bar,.clock-record,.open-value,.trend-window,.thin-slice,.chronicle-path,.share-piece,.share-proof')){
        figure.classList.add('awaiting-entry');
      }
      observer?.observe(figure);
      figure.querySelector('[data-replay]')?.addEventListener('click', () => play(figure));
      figure.querySelector('svg.plate')?.addEventListener('click', event => {
        if(event.target.closest('[data-record],a')||figure.closest('[data-linked-period]'))return;
        observer?.unobserve(figure);
        play(figure);
      });
    }
    const selector = figure.querySelector('[data-view-control]');
    selector?.addEventListener('change', () => {
      const panels=Array.from(figure.querySelectorAll('[data-chart-view]'));
      for (const panel of panels) panel.hidden = panel.dataset.chartView !== selector.value;
      for(const proof of figure.querySelectorAll('[data-jee-proof]'))proof.dispatchEvent(new Event('jee:evidence-change'));
      if (!stageOwnsMotion && panels.every(panel=>panel.querySelector(':scope > .share-proof'))) {
        observer?.unobserve(figure);
        figure.classList.remove('awaiting-entry','playing');
      } else if (!stageOwnsMotion) play(figure);
    });
    for(const period of figure.querySelectorAll('[data-period-inspector]')){
      const inspector=period.closest('.period-inspector');
      const reading=inspector.querySelector('[data-period-reading]');
      const marks=inspector.parentElement.querySelectorAll('[data-period-index]');
      const selectPeriod=()=>{
        for(const mark of marks)mark.classList.toggle('period-selected',mark.dataset.periodIndex===period.value);
        reading.textContent=period.selectedOptions[0].dataset.reading;
      };
      period.addEventListener('change',selectPeriod);
      selectPeriod();
    }
    const read = figure.querySelector('[data-trace-read]');
    if (!read) continue;
    const net=figure.querySelector('svg[data-network]');
    if(net){ connectNetwork(figure,net,read); continue; }
    const marks = [...figure.querySelectorAll('[data-record]')];
    const swarm = figure.querySelector('[data-swarm-point]');
    function choose(record) {
      for (const mark of marks) {
        const selected=mark.dataset.record===record;
        mark.classList.toggle('picked',selected);
        if(swarm){
          mark.setAttribute('aria-pressed',String(selected));
          if(marks.length>40)mark.setAttribute('tabindex',selected?'0':'-1');
        }
      }
      figure.classList.toggle('has-record', Boolean(record));
      const mark = marks.find(mark => mark.dataset.record === record);
      read.textContent = mark?.dataset.tip || read.dataset.initial;
    }
    const control = figure.querySelector('[data-trace-select]');
    const trace=figure.querySelector('[data-record-trace]');
    if(trace&&typeof globalThis.createChartFocus==='function'){
      const focus=globalThis.createChartFocus(marks.map(mark=>mark.dataset.record));
      const sync=state=>{
        choose(state.active);
        control.value=state.pinned??'';
        for(const mark of marks)mark.setAttribute('aria-pressed',String(mark.dataset.record===state.pinned));
        if(state.pinned)read.textContent=read.textContent.replace(/[。.]$/u,'')+' · 已固定';
      };
      control.addEventListener('change',()=>{
        const id=control.value;
        focus.clear();
        sync(id?focus.toggle(id):focus.state());
      });
      for(const mark of marks){
        const id=mark.dataset.record;
        mark.addEventListener('pointerenter',event=>{
          if(event.pointerType!=='touch')sync(focus.preview(id,'pointer'));
        });
        mark.addEventListener('pointerleave',()=>sync(focus.preview(null,'pointer')));
        mark.addEventListener('focus',()=>sync(focus.preview(id,'keyboard')));
        mark.addEventListener('blur',()=>sync(focus.preview(null,'keyboard')));
        mark.addEventListener('click',()=>sync(focus.toggle(id)));
        mark.addEventListener('keydown',event=>{
          if(mark.localName==='g'&&['Enter',' '].includes(event.key)){
            event.preventDefault();
            sync(focus.toggle(id));
          }
        });
      }
      figure.addEventListener('keydown',event=>{
        if(event.key==='Escape'){
          event.preventDefault();
          control.focus({preventScroll:true});
          sync(focus.clear());
        }
      });
      continue;
    }
    control?.addEventListener('change', () => choose(control.value));
    for (const mark of marks) {
      const activate=()=>{
        choose(mark.dataset.record);
        if (control) control.value = mark.dataset.record;
      };
      mark.addEventListener('click',activate);
      if(swarm)mark.addEventListener('keydown',event=>{
        if(['Enter',' '].includes(event.key)){event.preventDefault();activate();}
        if(event.key==='Escape'){event.preventDefault();choose('');control.value='';control.focus();}
      });
    }
  }
  function connectNetwork(figure,svg,read){
    const nodes=[...svg.querySelectorAll('[data-node]')],edges=[...svg.querySelectorAll('[data-source]')];
    const records=new Map([...nodes,...edges].map(el=>[el.dataset.record,el]));
    const control=figure.querySelector('[data-trace-select]'),reset=figure.querySelector('[data-network-reset]');
    const origins=nodes.map(el=>[Number(el.dataset.x),Number(el.dataset.y)]);
    const points=origins.map(point=>point.slice());
    const ns='http://www.w3.org/2000/svg',focusLabel=document.createElementNS(ns,'g');
    const backdrop=document.createElementNS(ns,'rect'),caption=document.createElementNS(ns,'text');
    focusLabel.setAttribute('pointer-events','none');focusLabel.setAttribute('aria-hidden','true');
    focusLabel.setAttribute('data-network-focus','');focusLabel.setAttribute('visibility','hidden');
    backdrop.setAttribute('fill','var(--paper)');backdrop.setAttribute('rx','2');
    caption.setAttribute('class','map-label tick');focusLabel.append(backdrop,caption);svg.append(focusLabel);
    let focusId=null;
    function showLabel(id){
      focusId=id;
      focusLabel.setAttribute('visibility',id===null?'hidden':'visible');
      if(id===null)return;
      const [x,y]=points[id],bounds=svg.viewBox.baseVal;
      caption.textContent=nodes[id].dataset.label;
      const width=caption.getComputedTextLength(),radius=Number(nodes[id].querySelector('circle')?.getAttribute('r'))||5;
      const start=x+radius+7+width<bounds.width-4?x+radius+7:Math.max(4,x-radius-7-width);
      caption.setAttribute('x',start);caption.setAttribute('y',Math.max(16,Math.min(bounds.height-6,y+4)));
      const r=caption.getBBox();
      for(const [attr,v] of Object.entries({x:r.x-3,y:r.y-1,width:r.width+6,height:r.height+2}))backdrop.setAttribute(attr,v);
    }
    let moved=false,drag=null;
    const directed=svg.dataset.network==='directed';
    function choose(key){
      const selected=records.get(key),neighbors=new Set(),lines=[],groups=new Map();
      if(selected?.hasAttribute('data-node')){
        const id=selected.dataset.node;
        neighbors.add(id);
        for(const edge of edges){
          const {source,target}=edge.dataset;
          if(id!==source && id!==target)continue;
          lines.push(edge);
          const other=id===source?target:source;
          neighbors.add(other);
          const type=source===target?'自身关联':!directed?'相连':id===source?'下游':'上游';
          if(!groups.has(type))groups.set(type,new Set());
          groups.get(type).add(nodes[other].dataset.label);
        }
        read.textContent=selected.dataset.label+'　'+(['上游','下游','相连','自身关联'].filter(k=>groups.has(k)).map(k=>k+'：'+[...groups.get(k)].join('、')).join('。')||'无直接关联')+'。';
        if(nodes.length>24)selected.setAttribute('tabindex','0');
      }else if(selected){
        lines.push(selected);neighbors.add(selected.dataset.source);neighbors.add(selected.dataset.target);
        read.textContent=selected.dataset.tip;
      }else read.textContent=read.dataset.initial;
      for(const edge of edges)edge.classList.toggle('picked',lines.includes(edge));
      for(const n of nodes){
        n.classList.toggle('network-faded',Boolean(selected)&&!neighbors.has(n.dataset.node));
        const label=n.querySelector('text');
        if(label)label.setAttribute('visibility',selected?.hasAttribute('data-node')&&
          (selected===n||!neighbors.has(n.dataset.node))?'hidden':'visible');
        n.setAttribute('aria-pressed',String(n===selected));
        if(nodes.length>24 && n!==selected)n.setAttribute('tabindex','-1');
      }
      figure.classList.toggle('has-record',Boolean(selected));control.value=key;
      showLabel(selected?.hasAttribute('data-node')?selected.dataset.node:null);
      reset.hidden=!moved && !selected;
    }
    function place(id,x,y){
      const bounds=svg.viewBox.baseVal;
      const pos=[Math.max(15,Math.min(bounds.width-15,x)),Math.max(15,Math.min(bounds.height-15,y))];
      const [ox,oy]=origins[id];points[id]=pos;
      nodes[id].setAttribute('transform','translate('+(pos[0]-ox)+' '+(pos[1]-oy)+')');
      if(focusId===id)showLabel(id);
      for(const edge of edges){
        const {source,target}=edge.dataset;
        if(source!==id && target!==id)continue;
        const [ax,ay]=points[source],[bx,by]=points[target];
        const original=edge.querySelector('path');
        if(source===target||svg.dataset.networkLayout==='force'){
          original.setAttribute('d','M'+ax+' '+ay+(source===target?'c-24 -45 24 -45 0 0':'L'+bx+' '+by));
          continue;
        }
        // Keep the original shared control point while either end moves.
        const curve=original.dataset.curve??=original.getAttribute('d').split('Q')[1].split(' ').slice(0,2).join(' ');
        original.setAttribute('d','M'+ax+' '+ay+'Q'+curve+' '+bx+' '+by);
      }
      moved=true;reset.hidden=false;
    }
    function restore(){for(const n of nodes){const id=n.dataset.node;if(points[id][0]!==origins[id][0]||points[id][1]!==origins[id][1])place(id,...origins[id]);}moved=false;choose('');control.focus();}
    control.addEventListener('change',()=>choose(control.value));reset.addEventListener('click',restore);
    const coords=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    svg.addEventListener('pointerdown',e=>{
      const n=e.target.closest('[data-node]');if(!n||e.button!==0)return;
      const id=n.dataset.node,p=coords(e);
      drag={id,start:p,original:points[id].slice(),pointer:e.pointerId};
      n.setPointerCapture(e.pointerId);choose(n.dataset.record);
    });
    svg.addEventListener('pointermove',e=>{
      if(!drag||drag.pointer!==e.pointerId)return;
      const p=coords(e),dx=p.x-drag.start.x,dy=p.y-drag.start.y;
      if(Math.abs(dx)+Math.abs(dy)>1)place(drag.id,drag.original[0]+dx,drag.original[1]+dy);
    });
    for(const name of ['pointerup','pointercancel','lostpointercapture'])svg.addEventListener(name,()=>drag=null);
    svg.addEventListener('click',e=>{const el=e.target.closest('[data-record]');if(el)choose(el.dataset.record)});
    figure.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&!reset.hidden){e.preventDefault();e.stopPropagation();restore();return;}
      const el=e.target.closest('[data-node]');if(!el)return;
      const shifts={ArrowLeft:[-6,0],ArrowRight:[6,0],ArrowUp:[0,-6],ArrowDown:[0,6]};
      const delta=shifts[e.key];if(!delta&&![' ','Enter'].includes(e.key))return;
      e.preventDefault();e.stopPropagation();choose(el.dataset.record);
      if(delta){const id=el.dataset.node;place(id,points[id][0]+delta[0],points[id][1]+delta[1]);}
    });
    choose('');
  }
  if (!document.querySelector('.stage')) {
    window.addEventListener('keydown', event => {
      if (event.key.toLowerCase() !== 'r' || event.altKey || event.ctrlKey || event.metaKey ||
          event.target.closest('input,select,textarea,button,a,[contenteditable=true]')) return;
      const figures = Array.from(document.querySelectorAll('[data-play-figure]'))
        .map(figure => {
          const box = figure.getBoundingClientRect();
          const visible = Math.max(0,Math.min(innerHeight,box.bottom)-Math.max(0,box.top));
          return {figure,visible};
        }).filter(item=>item.visible>0).sort((a,b)=>b.visible-a.visible);
      if (figures.length) play(figures[0].figure);
    });
  }
})();

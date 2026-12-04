(() => {
  'use strict';
  const model = JSON.parse(document.getElementById('story-data').textContent);
  const {all,years,view,max,measures} = model;
  const chart = document.querySelector('.chart');
  const control = document.getElementById('year');
  const cursor = chart.querySelector('.cursor');
  const evidenceWindow = document.getElementById('evidence-window');
  const reveal = document.getElementById('reveal-edge');
  const reads = [...document.querySelectorAll('[data-value]')];
  const rows = [...document.querySelectorAll('.comparison-row')].map(row=>({
    ends:[...row.querySelectorAll('[data-row-value]')],
    dots:[...row.querySelectorAll('[data-comparison-dot]')],
    connector:row.querySelector('[data-connector]')
  }));
  const selectors = [...document.querySelectorAll('button[data-choose]')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const n = new Intl.NumberFormat('zh-CN',{maximumFractionDigits:2});
  const shown = value => value>0 && value<.005 ? '＜0.01' : n.format(value);
  const x = index => view.x0 + (view.x1-view.x0)*index/(years.length-1);
  const pct = value => shown(value)+'%';
  const id = name => document.getElementById(name);
  const pos = value => value/max*100+'%';
  let yearIndex = years.length-1;
  let placeIndex = model.initialIndex;
  let entrance = 0;
  let accents = [];
  const paths = [...chart.querySelectorAll('[data-path]')];
  const glow = [...chart.querySelectorAll('[data-glow]')];
  const dots = [...chart.querySelectorAll('[data-dot]')];
  const dotStems = [...chart.querySelectorAll('[data-dot-stem]')];
  const dotLabels = [...chart.querySelectorAll('[data-dot-label]')];
  const scaleLabels = [...chart.querySelectorAll('[data-ceiling-factor]')];
  const band = chart.querySelector('.difference');
  const sections = [...chart.querySelectorAll('[data-section]')];
  const viewport = ChartViewport.create({
    element:chart,
    threshold:.6,
    enter(reason,done){
      const width=view.x1-view.x0;
      if(sections.length){
        reveal.setAttribute('width',String(width));
        emphasizeSection(sections[0],140);
        emphasizeSection(sections[1],780);
        done();
        return;
      }
      let start;
      const show = time => {
        start ??=time;
        const amount=Math.min((time-start)/880,1);
        reveal.setAttribute('width',String(width*(1-((1-amount)**3))));
        if(amount<1) entrance=requestAnimationFrame(show);
        else {
          highlightPoint();
          done();
        }
      };
      entrance=requestAnimationFrame(show);
    },
    finish:rest
  });
  control.disabled=false;
  selectors.forEach(button=>{button.disabled=false;});
  if(reduce.matches) viewport.interrupt();
  function rest() {
    cancelAnimationFrame(entrance);
    reveal.setAttribute('width',String(view.x1-view.x0));
    accents.forEach(animation=>animation.cancel());
    accents=[];
  }
  function highlightPoint() {
    if(reduce.matches) return;
    accents.forEach(animation=>animation.cancel());
    if(sections.length&&sections[1].getAttribute('visibility')!=='hidden') {
      accents=[];
      emphasizeSection(sections[1],0);
      return;
    }
    accents=[...dotStems,...dotLabels].map(mark=>mark.animate(
      [{opacity:.45},{opacity:1}],
      {duration:520,easing:'ease-out'}
    ));
  }
  function emphasizeSection(section,delay) {
    if(section.getAttribute('visibility')==='hidden')return;
    const bracket=section.querySelector('path');
    const length=bracket.getTotalLength();
    accents.push(bracket.animate(
      [{strokeDasharray:length,strokeDashoffset:length},{strokeDasharray:length,strokeDashoffset:0}],
      {duration:480,delay,easing:'cubic-bezier(.2,.7,.2,1)',fill:'backwards'}
    ),section.querySelector('.gap-number').animate(
      [{opacity:.38},{opacity:1}],
      {duration:460,delay:delay+280,easing:'ease-out',fill:'backwards'}
    ));
  }
  function renderSections(place) {
    sections.forEach((section,i)=>{
      const year=i?yearIndex:0;
      const pointX=x(year);
      const [a,b]=place.points.map(line=>line[year][1]).sort((a,b)=>a-b);
      const center=(a+b)/2;
      const number=section.querySelector('.gap-number');
      const caption=section.querySelector('.gap-caption');
      const enoughSpace=b-a>=58&&(i||x(yearIndex)-view.x0>=108);
      section.setAttribute('visibility',enoughSpace?'visible':'hidden');
      section.querySelector('path').setAttribute('d','M'+(pointX+6)+' '+a+'h-6V'+b+'h6');
      number.setAttribute('x',pointX+17);
      number.setAttribute('y',center+2);
      caption.setAttribute('x',pointX+18);
      caption.setAttribute('y',center+21);
      number.textContent=shown(Math.abs(place.values[0][year]-place.values[1][year]));
    });
    if(sections.length)document.body.dataset.sectionsComplete=String(sections.every(section=>section.getAttribute('visibility')==='visible'));
  }
  function render() {
    const place = all[placeIndex];
    const date = years[yearIndex];
    const position = x(yearIndex);
    const baseIndex=model.crossed?Math.max(0,yearIndex-1):0;
    const difference=i=>Math.abs(place.values[0][i]-place.values[1][i]);
    id('date').value = date;
    id('place').value = place.name;
    id('compare-year').textContent = date + ' 年';
    id('base-year').textContent = years[baseIndex];
    id('base-spread').textContent = shown(difference(baseIndex));
    id('latest-year').textContent = date;
    id('spread').textContent = shown(difference(yearIndex));
    const signedGap=i=>place.values[0][i]-place.values[1][i];
    const changed=signedGap(baseIndex)*signedGap(yearIndex)<0;
    const shift=id('shift');
    shift.hidden=!changed;
    evidenceWindow.setAttribute('visibility',model.crossed&&changed?'visible':'hidden');
    if(changed) {
      const leader=i=>measures[signedGap(i)>0?0:1];
      shift.textContent='领先指标 '+leader(baseIndex)+' → '+leader(yearIndex);
      evidenceWindow.setAttribute('x',x(baseIndex));
      evidenceWindow.setAttribute('width',position-x(baseIndex));
    }
    id('chart-name').textContent = place.name + '，' + measures.join('与') + '走势';
    control.value = yearIndex;
    control.setAttribute('aria-valuetext', date+'年');
    cursor.setAttribute('transform','translate('+position+' 0)');
    scaleLabels.forEach(label=>{
      const factor=Number(label.dataset.ceilingFactor);
      label.textContent=pct(place.floor+(place.ceiling-place.floor)*factor);
    });
    band.setAttribute('d',place.band);
    renderSections(place);
    place.values.forEach((line,i)=>{
      const value = line[yearIndex];
      reads[i].textContent = pct(value);
      paths[i].setAttribute('d',place.curves[i]);
      glow[i].setAttribute('d',place.curves[i]);
      const pointY=place.points[i][yearIndex][1];
      const labelY=place.labels[yearIndex][i];
      dots[i].setAttribute('cx',position);
      dots[i].setAttribute('cy',pointY);
      dotStems[i].setAttribute('d','M'+position+' '+pointY+'L'+(position+14)+' '+labelY+'H'+(position+19));
      dotLabels[i].setAttribute('x',position+23);
      dotLabels[i].setAttribute('y',labelY+4);
      dotLabels[i].textContent=pct(value);
    });
    rows.forEach(({ends,dots,connector},i)=>{
      const [a,b] = all[i].values.map(values=>values[yearIndex]);
      [a,b].forEach((value,index)=>{
        ends[index].textContent = pct(value);
        dots[index].style.setProperty('--pos',pos(value));
      });
      connector.style.setProperty('--start',pos(Math.min(a,b)));
      connector.style.setProperty('--end',pos(Math.max(a,b)));
    });
    selectors.forEach(button => button.setAttribute('aria-pressed',String(Number(button.dataset.choose)===placeIndex)));
  }
  function pickYear(index) {
    if(index===yearIndex)return;
    viewport.interrupt();
    yearIndex=index;
    render();
    highlightPoint();
  }
  control.addEventListener('input',()=>pickYear(Number(control.value)));
  selectors.forEach(button=>button.addEventListener('click',()=>{
    const candidate=Number(button.dataset.choose);
    if(button.closest('.comparison-row')){
      const related=document.querySelector('.subjects [data-choose="'+candidate+'"]');
      related.focus({preventScroll:true});
      id('trend').scrollIntoView({block:'start',behavior:reduce.matches?'instant':'smooth'});
    }
    if(candidate===placeIndex)return;
    viewport.interrupt();
    placeIndex=candidate;
    render();
    highlightPoint();
  }));
  chart.addEventListener('click',event=>{
    const point=chart.createSVGPoint();
    point.x=event.clientX;
    point.y=event.clientY;
    const coords=point.matrixTransform(chart.getScreenCTM().inverse());
    const fraction=(coords.x-view.x0)/(view.x1-view.x0);
    if(fraction>=0&&fraction<=1) pickYear(Math.round(fraction*(years.length-1)));
  });
  addEventListener('beforeprint',()=>viewport.interrupt());
})();

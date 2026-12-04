(()=>{
  'use strict';
  const find=id=>document.getElementById(id);
  const data=JSON.parse(find('model').textContent);
  const {intervals,segment,stroke}=JeeComposedEvidence;
  const motion=JeeEvidenceTimeline.create();
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const number=new Intl.NumberFormat('zh-CN',{maximumFractionDigits:2});
  const pieces=[...document.querySelectorAll('[data-piece]')];
  const amounts=[...document.querySelectorAll('[data-amount]')];
  const groups=[...document.querySelectorAll('[data-group]')];
  const views=[...document.querySelectorAll('[data-view]')];
  const chart=document.querySelector('.composition-chart');
  const equalTotals=data.totals.every(total=>Math.abs(total-data.totals[0])<1e-8);
  let bend=1;
  let view='dial';
  let group=0;
  let values=data.categories.map(row=>row.values[0]);
  let bounds=intervals(values);
  const selected=()=>values.slice(0,data.focusCount).reduce((sum,value)=>sum+value,0);
  function svgNode(tag,attributes,content){
    const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [key,value] of Object.entries(attributes))node.setAttribute(key,value);
    if(content!==undefined)node.textContent=content;
    return node;
  }
  function stripReadings(){
    const groupName=find('strip-group');
    groupName.textContent=data.groups[group];
    const labels=bounds.flatMap(([start,end],index)=>{
      if((end-start)*744<46)return [];
      return svgNode('text',{x:58+744*(start+end)/2,y:205,'text-anchor':'middle',
        class:'strip-read'+(index>=4?' dark':'')},number.format(values[index]));
    });
    find('strip-readings').replaceChildren(...labels);
    if(!equalTotals)return;
    const other=data.groups.map((name,index)=>({name,index})).filter(row=>row.index!==group);
    const rows=other.map(({name,index},i)=>{
      const y=292+i*40;
      const marks=intervals(data.categories.map(row=>row.values[index])).map(([start,end],j)=>
        svgNode('rect',{x:58+744*start,y,width:744*(end-start),height:13,fill:getComputedStyle(pieces[j]).fill}));
      const title=svgNode('text',{x:58,y:y-6,class:'weak'},name);
      const row=svgNode('g',{'data-aligned-group':index});
      row.append(title,...marks);
      return row;
    });
    find('aligned-groups').replaceChildren(...rows);
  }
  function paint(curvature){
    bend=curvature;
    chart.dataset.bend=String(bend);
    for(const [i,[start,end]] of bounds.entries()){
      pieces[i].setAttribute('d',segment(start,end,bend,27));
    }
    find('focus-bracket').setAttribute('d',stroke(0,selected()/data.totals[group],bend,-39));
    find('dial-guides').style.opacity=String(Math.max(0,(bend-.84)/.16));
    find('strip-guides').style.opacity=String(Math.max(0,1-bend*9));
  }
  function changeGroup(index){
    group=index;
    values=data.categories.map(row=>row.values[group]);
    bounds=intervals(values);
    const total=number.format(data.totals[group]);
    groups.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===group)));
    amounts.forEach((element,i)=>{
      element.textContent=number.format(values[i]);
      pieces[i].querySelector('title').textContent=data.categories[i].name+' '+element.textContent+' '+data.unit;
    });
    find('focus-value').textContent=number.format(selected());
    find('dial-total').textContent=total;
    find('strip-total').textContent=total+' '+data.unit;
    find('composition-description').textContent=data.groups[group]+'的构成，单位'+data.unit;
    stripReadings();
    paint(bend);
  }
  function changeView(next){
    if(next===view)return;
    const previous=view;
    view=next;
    motion.stop();
    views.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.view===view)));
    const difference=view==='difference';
    for(const suffix of ['stage','reading']){
      find('difference-'+suffix).hidden=!difference;
      find('composition-'+suffix).hidden=difference;
    }
    if(difference)return;
    const target=view==='dial'?1:0;
    find('reading-hint').textContent=view==='strip'?
      (equalTotals?'主条和下方各组使用同一把尺。每段宽度表示用量。':'同样的分项顺序摊成一把尺。整条是当前组总量。'):
      data.clock?'一圈就是 24 小时。每段表示累计用时，按活动分类排。':'一圈是该组的整体，每段表示一个分项。';
    if(reduce.matches||previous==='difference'){paint(target);return;}
    const from=bend;
    motion.start([{move:1050,hold:0}],({progress})=>{
      const eased=progress*progress*(3-2*progress);
      paint(from+(target-from)*eased);
    },()=>paint(target));
  }
  groups.forEach((button,i)=>button.addEventListener('click',()=>changeGroup(i)));
  views.forEach(button=>button.addEventListener('click',()=>changeView(button.dataset.view)));
  function settle(){
    motion.stop();
    if(view!=='difference')paint(view==='dial'?1:0);
  }
  reduce.addEventListener('change',event=>{if(event.matches)settle();});
  addEventListener('beforeprint',settle);
  stripReadings();
  paint(1);
})();

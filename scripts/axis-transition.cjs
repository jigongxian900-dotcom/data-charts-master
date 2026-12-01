'use strict';
const assert = require('node:assert/strict');
const escape = value => String(value).replace(/[&<>"']/g,key=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[key]);
const fmt = value => new Intl.NumberFormat('zh-CN',{maximumFractionDigits:2}).format(value);
const views = ['双维位置','权重排名','权重构成'];

function axisTransition(f){
  const {dimensions,items}=f;
  assert.ok(Array.isArray(dimensions)&&dimensions.length===3&&dimensions.every(d=>typeof d.label==='string'&&d.label.trim()&&typeof d.unit==='string'),'Supply three named dimensions and units');
  assert.ok(Array.isArray(items)&&items.length>=2&&items.length<=20,'Supply 2–20 items for this labelled stage');
  const ids=new Set();
  for(const item of items){
    assert.ok(typeof item.id==='string' && item.id && !ids.has(item.id),'Supply a unique persistent item ID');
    ids.add(item.id);
    assert.ok(typeof item.label==='string'&&item.label.trim()&&Array.isArray(item.values)&&item.values.length===3&&item.values.every(Number.isFinite)&&item.values[2]>=0,'Supply a label, two observations and a nonnegative additive weight');
  }
  const selected=f.focus??items[0].id;
  assert.ok(ids.has(selected),'Focus must identify one supplied item');
  const total=items.reduce((sum,item)=>sum+item.values[2],0);
  assert.ok(Number.isFinite(total)&&total>0,'Shares need a finite positive total');
  const maxWeight=Math.max(...items.map(i=>i.values[2]));
  const height=Math.max(310,items.length*23+72), left=104,right=702,top=40,bottom=height-51;
  const xSpan=right-left;
  const limits=[0,1].map(i=>{
    const vals=items.map(item=>item.values[i]),lo=Math.min(...vals),hi=Math.max(...vals);
    if(lo===hi)return [lo-1,hi+1];
    const pad=(hi-lo)*.08;
    return [lo-pad,hi+pad];
  });
  const scale=(v,dim,a,b)=>a+(b-a)*(v-limits[dim][0])/(limits[dim][1]-limits[dim][0]);
  const sorted=[...items].sort((a,b)=>b.values[2]-a.values[2]);
  const positions=new Map();let cumulative=0;
  sorted.forEach((item,i)=>{
    const [x,y,w]=item.values;
    const span=w/total*xSpan;
    const rank=1+sorted.filter(other=>other.values[2]>w).length;
    const row=top+i*(bottom-top)/(items.length-1);
    positions.set(item.id,{...item,rank,share:w/total,
      pos:[[scale(x,0,left,right),scale(y,1,bottom,top)],[left+w/maxWeight*xSpan,row],[left+cumulative/total*xSpan+span/2,height/2]],
      width:[0,w/maxWeight*xSpan,span]});
    cumulative+=w;
  });
  const marks=items.map(item=>positions.get(item.id));
  const label=(x,y,v,anchor='start')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'">'+escape(v)+'</text>';
  const dimension=d=>d.label+(d.unit?'（'+d.unit+'）':'');
  const axis=(x1,y1,x2,y2)=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'"/>';
  const ticks=idx=>[0,.5,1].map(t=>fmt(limits[idx][0]+t*(limits[idx][1]-limits[idx][0])));
  const scat=axis(left,top,left,bottom)+axis(left,bottom,right,bottom)+ticks(0).map((v,i)=>label(left+xSpan*i/2,bottom+19,v,'middle')).join('')+
    ticks(1).map((v,i)=>label(left-9,bottom-(bottom-top)*i/2+4,v,'end')).join('')+
    label(left,19,dimension(dimensions[1]))+label(right,bottom+41,dimension(dimensions[0]),'end');
  const ranking=label(left,19,dimension(dimensions[2]))+axis(left,top-8,left,bottom+8)+
    sorted.map(item=>label(left-10,positions.get(item.id).pos[1][1]+4,item.label,'end')).join('');
  const whole=label(left,height/2+44,'0%')+label(right,height/2+44,'100%','end')+
    label(left,height/2-54,dimensions[2].label+'占比');
  const notes=marks.map(item=>{
    const [x,y,w]=item.values;
    return [
      dimension(dimensions[0])+' '+fmt(x)+'，'+dimension(dimensions[1])+' '+fmt(y)+'。点面积按'+dimensions[2].label+'缩放。',
      dimensions[2].label+' '+fmt(w)+dimensions[2].unit+'，列第'+item.rank+'位。',
      fmt(w)+' / '+fmt(total)+dimensions[2].unit+'，占'+fmt(item.share*100)+'%。'
    ];
  });
  const index=marks.findIndex(m=>m.id===selected);
  const data=JSON.stringify({marks:marks.map((m,i)=>({id:m.id,label:m.label,pos:m.pos,width:m.width,notes:notes[i]})),selected,auto:f.autoTransition!==false}).replace(/</g,'\\u003c');
  return '<section class="axis-transition" data-axis-transition data-axis-view="0"><div class="axis-tools"><div role="group" aria-label="观察方式">'+views.map((v,i)=>'<button type="button" data-axis-view-choice="'+i+'" aria-pressed="'+(i===0)+'">'+escape(v)+'</button>').join('')+'</div><label>跟踪 <select data-axis-selection>'+marks.map(m=>'<option value="'+escape(m.id)+'"'+(m.id===selected?' selected':'')+'>'+escape(m.label)+'</option>').join('')+'</select></label></div>'+
    '<svg viewBox="0 0 760 '+height+'" role="img" aria-label="'+escape(f.title||'同一组对象的三个视角')+'">'+[scat,ranking,whole].map((v,i)=>'<g class="axis-scales" data-axis-scale="'+i+'"'+(i?' style="display:none"':'')+'>'+v+'</g>').join('')+
    marks.map(m=>'<g class="axis-object" data-axis-item="'+escape(m.id)+'" data-band="'+(sorted.findIndex(item=>item.id===m.id)%2)+'" data-picked="'+(m.id===selected)+'" style="transform:translate('+m.pos[0][0]+'px,'+m.pos[0][1]+'px)"><title>'+escape(m.label)+'</title><line class="axis-measure" x1="0" x2="0"/><circle r="'+(Math.sqrt(m.values[2]/maxWeight)*10)+'"/><text x="0" y="-15" text-anchor="middle">'+escape(m.label)+'</text></g>').join('')+'</svg>'+
    '<p data-axis-reading aria-live="polite"><strong>'+escape(marks[index].label)+'</strong>　'+escape(notes[index][0])+'</p><script type="application/json" data-axis-model>'+data+'</script></section>';
}
module.exports={axisTransition};

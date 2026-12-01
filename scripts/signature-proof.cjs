'use strict';
const assert=require('node:assert/strict');
const {h,svg}=require('./editorial-charts.cjs');
const number=new Intl.NumberFormat('zh-CN',{maximumFractionDigits:3});
function signed(value) {
  return (value < 0 ? '−' : value > 0 ? '+' : '')+number.format(Math.abs(value));
}

module.exports=function signatureProof(spec, compact=false){
  const {labels,values,unit,totalLabel,total,startLabel,context}=spec||{};
  assert.ok(Array.isArray(values)&&values.length>=2&&values.length<=4&&values.every(Number.isFinite),
    'Opening contribution graphics need two to four comparable parts');
  assert.ok(Array.isArray(labels)&&labels.length===values.length&&labels.every(s=>typeof s==='string'&&s.trim())&&
    new Set(labels).size===labels.length&&typeof unit==='string'&&unit.trim()&&typeof totalLabel==='string'&&totalLabel.trim(),
    'Label each contribution, the whole, and the common unit');
  const sum=values.reduce((a,b)=>a+b,0);
  assert.ok(Number.isFinite(total)&&Math.abs(sum-total)<=Number.EPSILON*16*Math.max(1,...values.map(Math.abs),Math.abs(total)),
    'The contributions must add up to the cited net change');
  if(startLabel!==undefined)assert.ok(typeof startLabel==='string'&&startLabel.trim(),'Name the starting position');
  if(context!==undefined)assert.ok(context&&typeof context.label==='string'&&context.label.trim()&&
    typeof context.unit==='string'&&context.unit.trim()&&Number.isFinite(context.before)&&context.before>0&&
    Number.isFinite(context.after)&&context.after>=0&&
    (context.digits===undefined||(Number.isInteger(context.digits)&&context.digits>=0&&context.digits<=3)),
  'A comparison needs a metric, unit, and comparable numeric periods');
  const positions=[0];
  for(const value of values) positions.push(positions.at(-1)+value);
  const lo=Math.min(...positions),hi=Math.max(...positions);
  const x=v=>32+580*(hi===lo?.5:(v-lo)/(hi-lo));
  const axes=values.map((v,i)=>{
    const y=73+i*77;
    const start=x(positions[i]),end=x(positions[i+1]);
    const continuation=i+1<values.length?'<path class="signature-joint" style="--reveal:'+(650+i*270)+'ms" d="M'+end+' '+y+'V'+(y+25)+' M'+end+' '+(y+68)+'V'+(y+77)+'"/>':'';
    const tone=v<0?'loss':'gain', reveal=110+i*285;
    const mark=v===0?'<circle cx="'+start+'" cy="'+y+'" r="4" class="signature-zero-dot"/>':
      '<g class="signature-bar '+tone+'" data-value="'+v+'" style="--reveal:'+reveal+'ms"><rect x="'+Math.min(start,end)+
      '" y="'+(y-9)+'" width="'+Math.abs(end-start)+'" height="18"/></g>';
    return '<g class="signature-row">'+continuation+'<text y="'+(y-20)+'" x="32">'+h(labels[i])+'</text><text class="signature-amount '+tone+'" y="'+(y-20)+
      '" x="612" text-anchor="end" style="--reveal:'+(reveal+305)+'ms">'+h(signed(v))+'</text>'+mark+'</g>';
  }).join('');
  const spoken=labels.map((label,i)=>label+' '+signed(values[i])+' '+unit).join('，')+'，'+totalLabel+' '+signed(total)+' '+unit;
  const zero=x(0);
  const chart=compact?'':svg({title:spoken},644,values.length*77+24,
    '<path class="signature-zero" d="M'+zero+' 65V82"/>'+
    (startLabel?'<text class="signature-start" x="'+zero+'" y="101" text-anchor="'+(zero>322?'end':'start')+'">'+h(startLabel)+'</text>':'')+axes+
    '<circle class="signature-end" cx="'+x(total)+'" cy="'+(73+(values.length-1)*77)+'" r="5.4"/>');
  let comparison='';
  if(context&&!compact){
    const relative=Math.round((context.after/context.before-1)*1000)/10;
    const baseRead=context.digits===undefined?number:new Intl.NumberFormat('zh-CN',{
      minimumFractionDigits:context.digits,maximumFractionDigits:context.digits
    });
    comparison='<div class="signature-context"><b>'+h(signed(relative))+'%</b><div><span>'+h(context.label)+
      '同比</span><small>'+h(baseRead.format(context.before))+' → '+h(baseRead.format(context.after))+' '+h(context.unit)+'</small></div></div>';
  }
  const read=signed(total);
  return '<figure class="signature-proof'+(compact?' compact':comparison?' has-context':'')+'" data-net="'+total+'" style="--sum-delay:'+(720+(values.length-1)*270)+'ms;--result-chars:'+read.length+';--unit-chars:'+[...unit].length+'">'+
    '<div class="signature-result"><span>'+h(totalLabel)+'</span><strong>'+h(read)+'</strong><small>'+h(unit)+'</small>'+comparison+'</div>'+
    chart+'</figure>';
};

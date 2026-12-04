'use strict';

const assert = require('node:assert/strict');
const {h, line, polar, tx} = require('./editorial-charts.cjs');

function durationDial({cx, cy, radius}) {
  const ticks = Array.from({length:24}, (_, hour) => {
    const angle = hour * 15 - 90;
    const prominent = hour % 6 === 0;
    const start = polar(cx, cy, radius - (prominent ? 11 : 5), angle);
    const end = polar(cx, cy, radius, angle);
    return '<g data-duration-tick="'+hour+'">'+line(...start,...end,
      hour===12?'jee-comparison-reference':prominent?'jee-tick major':'jee-tick')+'</g>';
  }).join('');
  const numbers = [0,6,12,18].map(hour => {
    const [x,y] = polar(cx,cy,radius+20,hour*15-90);
    const label = hour===0?'0 / 24':String(hour);
    return tx(x,y+4,label,hour===12?'jee-dial-count half':'jee-dial-count','middle');
  }).join('');
  return '<g aria-hidden="true" class="jee-duration-dial">'+ticks+numbers+'</g>';
}

function radiusRoster(items, reference, selected) {
  assert.ok(Array.isArray(items)&&items.length>=2&&items.length<=10&&items.every(row=>
    typeof row.id==='string'&&row.id.trim()&&Number.isFinite(row.radius)&&row.radius>0)&&
    new Set(items.map(row=>row.id)).size===items.length,'Give named objects with positive radii');
  assert.ok(reference?.label&&Number.isFinite(reference.radius)&&reference.radius>0,'Give a comparison radius');
  const ordered = [...items.map(row=>({...row,isReference:false})), {...reference,isReference:true}]
    .sort((a,b)=>a.radius-b.radius);
  const width = 402;
  const groups = [
    ['小于'+reference.label,ordered.filter(item=>item.radius<reference.radius)],
    ['等于'+reference.label,ordered.filter(item=>item.radius===reference.radius&&!item.isReference)],
    ['大于'+reference.label,ordered.filter(item=>item.radius>reference.radius)]
  ].filter(([,rows])=>rows.length);
  const rowHeight=132, height=groups.length*rowHeight+12;
  const step=(width-116)/Math.max(...groups.map(([,rows])=>rows.length));
  const x=i=>109+step*(i+.5);
  const scale = Math.min(27,step*.4)/ordered.at(-1).radius;
  const positions=new Map();
  const markers = groups.map(([label,rows],row)=>{
    const y=61+row*rowHeight;
    rows.forEach((item,i)=>positions.set(item,[x(i),y]));
    return tx(115,y-39,label,'jee-roster-group')+
      line(115,y-32,width-10,y-32,'jee-roster-rule');
  }).join('');
  const spheres = ordered.map(item=>{
    const [position,y]=item.isReference?[51,height/2]:positions.get(item);
    const name=item.isReference?item.label:item.id;
    const ratio=(item.radius/reference.radius).toFixed(2);
    const active=!item.isReference&&item.id===selected;
    return '<g class="jee-roster-item'+(active?' current':'')+'"'+
      (item.isReference?' data-radius-reference':' data-radius-object="'+h(item.id)+'"')+'>'+
      '<title>'+h(name+' · '+ratio+' 倍'+reference.label+'半径')+'</title>'+
      '<circle cx="'+position+'" cy="'+y+'" r="'+(item.radius*scale)+'" class="'+
      (item.isReference?'jee-comparison-reference':'jee-roster-sphere')+'"/>'+
      tx(position,y+43,name,'jee-roster-name','middle')+
      tx(position,y+64,ratio,'jee-roster-number','middle')+'</g>';
  }).join('');
  return '<svg class="jee-radius-roster" viewBox="0 0 '+width+' '+height+'" role="img" aria-label="'+
    h('按真实半径与'+reference.label+'同尺比较')+'">'+markers+spheres+'</svg>';
}

module.exports = {durationDial,radiusRoster};

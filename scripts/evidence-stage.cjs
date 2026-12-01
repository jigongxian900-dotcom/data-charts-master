'use strict';

const assert = require('node:assert/strict');
const kinds = new Set(['leadTrace', 'offsetTrace']);

function stages({h, n, tx, line, dot, area}) {
  const label = (x,y,word,anchor='start') => tx(x,y,word,'es-label',anchor);
  const note = (x,y,word,anchor='start') => tx(x,y,word,'es-note',anchor);
  const path = (d,style,draw=false) => '<path d="'+d+'" class="'+style+'"'+(draw?' pathLength="1" data-jee-draw':'')+'/>';
  const group = (start,travel,marks) => '<g style="--jee-start:'+start+'ms;--jee-travel:'+travel+'ms">'+marks+'</g>';
  const canvas = (f,height,marks) => '<div class="evidence-stage" data-jee-proof><svg class="es-canvas" viewBox="0 0 960 '+height+
    '" role="img" aria-label="'+h(f.title)+'">'+marks+'</svg></div>';

  // The same open bracket links an exact plot location to its reading.
  function annotation(x,y,side,distance,value,caption) {
    const sign = side==='left'?-1:1, end = x+sign*distance;
    const anchor = side==='left'?'end':'start';
    return path('M'+x+' '+y+'v24h'+sign*distance,'es-connector')+
      tx(end+sign*8,y+26,value,'es-numeral',anchor)+note(end+sign*8,y+44,caption,anchor);
  }

  function leadTrace(f) {
    const {events,teams,end=120,breaks=[45,90,105]}=f;
    assert.ok(Array.isArray(teams)&&teams.length===2&&teams.every(Boolean),'Two team names are required');
    assert.ok(Array.isArray(events)&&events.length>=2&&events.every((e,i)=>Number.isFinite(e.minute)&&e.minute>0&&e.minute<=end&&
      (e.team===0||e.team===1)&&(!i||e.minute>events[i-1].minute)),'Supply individually timed scores in order');
    const score=[0,0];
    const records=events.map(e=>{score[e.team]++;return {...e,gap:score[0]-score[1],score:score.join('∶')};});
    const bounds=Math.max(2,...records.map(r=>Math.abs(r.gap)));
    const compact=f.compact===true;
    const x=v=>70+v/end*820, mid=compact?153:192, y=v=>mid-v/bounds*(compact?92:112);
    const awayLead=records.some(r=>r.gap<0);
    const times=compact?(awayLead?274:231):301;
    const data=[{minute:0,gap:0},...records,{minute:end,gap:records.at(-1).gap}];
    const beat=(index,marks)=>group(index*260,index?240:185,marks);
    const pairs=data.slice(0,-1).map((record,i)=>{
      const next=data[i+1];
      const edge=y(record.gap);
      return (record.gap?area(x(record.minute),Math.min(edge,mid),x(next.minute)-x(record.minute),
        Math.abs(edge-mid),record.gap>0?'es-wash':'es-wash-alt','data-jee-band'):'')+
        path('M'+x(record.minute)+' '+edge+'H'+x(next.minute)+'V'+y(next.gap),'es-trace',true);
    });
    const draw=pairs.map((shape,i)=>beat(i,shape)).join('');
    const tied=records.filter(r=>r.gap===0);
    const callouts=tied.map((r,i)=>beat(records.indexOf(r),
      '<g data-jee-read>'+dot(x(r.minute),mid,4,'es-node')+
      (i<2?annotation(x(r.minute),mid,'left',17,r.minute+'′',r.score+' 扳平'):
        note(x(r.minute),mid+20,r.minute+'′ · '+r.score,'end'))+'</g>')).join('');
    const tick=[...new Set([0,...breaks,end])].filter(t=>t>=0&&t<=end).map(t=>
      line(x(t),mid-4,x(t),mid+5,'es-axis')+note(x(t),times,t+'′','middle')).join('');
    const directions=[...new Set([1,bounds])];
    const levels=directions.concat(awayLead?directions.map(v=>-v):[]);
    const scoreScale=levels.map(level=>line(64,y(level),70,y(level),'es-axis')+
      note(56,y(level)+4,(level>0?'+':'−')+Math.abs(level),'end')).join('');
    const extra=Number.isFinite(f.extraTimeFrom)&&f.extraTimeFrom>0&&f.extraTimeFrom<end;
    const phase=extra?line(x(f.extraTimeFrom),times+10,x(end),times+10,'es-axis')+
      note((x(f.extraTimeFrom)+x(end))/2,times+26,'加时','middle'):'';
    const eventsText=records.filter(r=>r.gap!==0).map((r,i)=>{
      const offset=i%2?12:-10, cx=x(r.minute)+offset;
      return beat(records.indexOf(r),'<g data-jee-read>'+dot(x(r.minute),y(r.gap),3.5,'es-node')+
        label(cx,y(r.gap)-13,r.minute+'′','middle')+note(cx,y(r.gap)+19,r.score,'middle')+'</g>');
    }).join('');
    return canvas(f,times+(extra?36:25),label(70,compact?29:39,teams[0]+' 领先')+note(70,mid-20,'平局')+label(70,times-25,teams[1]+' 领先')+
      line(70,mid,890,mid,'es-axis')+draw+tick+scoreScale+eventsText+callouts+phase);
  }

  function offsetTrace(f) {
    const data=f.data;
    assert.ok(Array.isArray(data)&&data.length>=2&&data.length<=6&&data.every(([name,part,total])=>
      name&&Number.isFinite(part)&&part>=0&&Number.isFinite(total)),'Supply a non-negative component and a signed total');
    assert.ok(typeof f.component==='string'&&typeof f.unit==='string','Name the component and unit');
    const min=Math.min(0,...data.map(row=>row[2])), max=Math.max(1,...data.flatMap(([,part,total])=>[part,total]));
    const compact=f.compact===true;
    const x=v=>291+(v-min)/(max-min)*505, first=compact?95:105, gap=compact?54:72;
    const y=i=>first+i*gap, last=y(data.length-1), focus=data.some(row=>row[0]===f.focus)?f.focus:data.reduce((a,b)=>a[2]<b[2]?a:b)[0];
    const raw = v => n(Math.abs(v));
    const signed = v => (v<0?'−':v>0?'+':'')+raw(v);
    const rounds=data.map(([name,part,total],i)=>{
      const yy=y(i), partX=x(part), totalX=x(total), zero=x(0);
      const focal=name===focus;
      const mark=path('M'+zero+' '+(yy-6)+'H'+partX,'es-component')+
        path('M'+partX+' '+(yy-6)+'v13H'+totalX,'es-offset',true);
      const noteSide = totalX>650||compact&&total<0?'left':'right';
      const outcome=focal ? annotation(totalX,yy+7,noteSide,14,signed(total),'净变化 · '+f.unit) :
        Math.abs(totalX-zero)<9 ? label(totalX+12,yy+33,signed(total)) : label(923,yy+10,signed(total),'end');
      return label(25,yy+3,name)+note(partX,yy-17,signed(part),'middle')+
        group(120+100*i,420,mark+'<g data-jee-read>'+dot(totalX,yy+7,4,'es-node')+outcome+'</g>');
    }).join('');
    const order=Math.pow(10,Math.floor(Math.log10(max)));
    const step=max/order<2?order/2:order;
    const scale=Array.from({length:Math.min(4,Math.floor(max/step))},(_,i)=>(i+1)*step).map(value=>
      line(x(value),50,x(value),55,'es-axis')+note(x(value),68,n(value),'middle')).join('');
    return canvas(f,last+(compact?48:66),note(25,34,'按 '+f.component+' 排序')+
      note(x(0),34,'0 '+f.unit,'middle')+line(395,28,423,28,'es-component')+note(431,33,f.component)+
      line(587,28,615,28,'es-offset')+note(623,33,'其余因素合计')+note(923,34,f.totalLabel||'净变化','end')+
      line(x(0),48,x(0),last+14,'es-axis')+scale+rounds);
  }

  return {leadTrace,offsetTrace};
}

module.exports = {kinds,stages};

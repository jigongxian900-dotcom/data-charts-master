'use strict';
const assert=require('node:assert/strict');
const {geometry,number}=require('../assets/editorial-window.js');
const colors={ink:'var(--ink,#182c35)',muted:'var(--muted,#4b625f)',accent:'var(--accent,#126552)',line:'var(--neutral,#899697)'};
function timeWindow(f){
  const {h}=require('./editorial-charts.cjs');
  const {data,labels,unit}=f;
  assert.ok(Array.isArray(data)&&data.length>=2&&data.every(v=>v===null||Number.isFinite(v)),'Supply finite observations or null');
  assert.ok(Array.isArray(labels)&&labels.length===data.length&&new Set(labels).size===labels.length&&labels.every(s=>typeof s==='string'&&s.trim()),'Supply unique period names in order');
  assert.ok(typeof unit==='string'&&unit.trim(),'Supply the observation unit');
  const x=f.x??data.map((_,i)=>i);
  assert.ok(Array.isArray(x)&&x.length===data.length&&x.every((v,i)=>Number.isFinite(v)&&(!i||v>x[i-1])),'Time positions must increase');
  assert.ok(f.interval===undefined||Number.isFinite(f.interval)&&f.interval>0,'Interval must be positive');
  const valid=data.map((v,i)=>v===null?-1:i).filter(i=>i>=0);
  assert.ok(valid.length>=2,'Choose at least two nonmissing observations');
  const values=valid.map(i=>data[i]),min=Math.min(...values),max=Math.max(...values);
  const domain=f.domain??(min===max?[min-1,max+1]:[min,max]);
  assert.ok(Array.isArray(domain)&&domain.length===2&&domain.every(Number.isFinite)&&domain[0]<domain[1]&&domain[0]<=min&&domain[1]>=max,'The fixed scale must contain all data');
  assert.ok(f.appendMode===undefined || (f.appendMode==='follow-end' && Array.isArray(f.domain)),
    'Append mode needs follow-end and an explicit fixed value domain');
  const [start,end]=f.initialWindow??[valid[0],valid.at(-1)];
  assert.ok(valid.includes(start)&&valid.includes(end)&&start<end,'Choose two ordered, observed window endpoints');
  const digits=f.digits??2;
  assert.ok(Number.isInteger(digits)&&digits>=0&&digits<=12,'Choose decimal precision from 0 through 12');
  const deltaUnit=f.deltaUnit??(unit==='%'?'个百分点':unit);
  assert.ok(typeof deltaUnit==='string'&&deltaUnit.trim(),'Choose the difference unit');
  const spec={data,labels,unit,deltaUnit,x,domain,interval:f.interval,digits,...(f.appendMode?{appendMode:f.appendMode}:{})};
  const g=geometry(spec);
  const options=v=>valid.map(i=>'<option value="'+i+'"'+(i===v?' selected':'')+'>'+h(labels[i])+'</option>').join('');
  const dots=arr=>arr.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="2.8"/>').join('');
  const full=g.trace(0,data.length-1),selected=g.trace(start,end),[x1]=g.xy(start),[x2]=g.xy(end);
  const delta=data[end]-data[start],fmt=v=>number(v,digits);
  const stat=(label,v,u)=>'<div><dt style="font-size:.84em;color:'+colors.muted+'">'+label+'</dt><dd style="margin:0;font-variant-numeric:tabular-nums"><strong data-window-read style="font-size:1.45em">'+v+'</strong> '+h(u)+'</dd></div>';
  const summary=stat('起点',fmt(data[start]),unit)+stat('终点',fmt(data[end]),unit)+stat('两端相差',(delta>0?'+':'')+fmt(delta),deltaUnit);
  const select=(label,v)=>'<label style="display:inline-flex;align-items:baseline;gap:.5em;color:'+colors.muted+'">'+
    label+' <select style="border:0;border-bottom:1px solid currentColor;border-radius:0;padding:.12em .2em;background:transparent;color:'+colors.ink+';font:inherit">'+options(v)+'</select></label>';
  return '<section data-evidence-window><div data-window-controls style="display:flex;gap:1.5em;flex-wrap:wrap">'+select('从',start)+select('到',end)+'</div>'+
    '<dl style="display:flex;gap:clamp(1em,4vw,4em);flex-wrap:wrap;margin:.85em 0 .1em">'+summary+'</dl>'+
    '<svg viewBox="0 0 664 184" role="img" aria-label="'+h(f.title||'区间走势')+'" style="width:100%;display:block;touch-action:pan-y;cursor:crosshair;font:13px sans-serif">'+
    '<rect x="'+x1+'" y="25" width="'+(x2-x1)+'" height="136" fill="'+colors.accent+'" opacity=".055"/>'+
    '<g fill="'+colors.muted+'"><text x="'+(g.left-5)+'" y="32" text-anchor="end">'+fmt(domain[1])+'</text><text x="'+(g.left-5)+'" y="152" text-anchor="end">'+fmt(domain[0])+'</text>'+
    '<text x="'+g.left+'" y="180">'+h(labels[0])+'</text><text data-window-time-end x="640" y="180" text-anchor="end">'+h(labels.at(-1))+'</text></g>'+
    '<path data-window-full d="'+full.line+'" stroke="'+colors.line+'" fill="none" stroke-width="1.6"/><g data-window-full-dots fill="'+colors.line+'">'+dots(full.dots)+'</g>'+
    '<g data-selected fill="'+colors.accent+'"><path pathLength="1" d="'+selected.line+'" stroke="'+colors.accent+'" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="3"/><g data-dots>'+dots([...selected.dots,g.xy(start),g.xy(end)])+'</g></g></svg>'+
    '<span data-window-status aria-live="polite" style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)"></span>'+
    '<script type="application/json" data-window-spec>'+JSON.stringify(spec).replaceAll('<','\\u003c')+'</script></section>';
}
module.exports={timeWindow};

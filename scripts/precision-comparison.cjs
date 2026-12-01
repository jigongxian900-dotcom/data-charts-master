'use strict';

const assert = require('node:assert/strict');
const {h,svg,group} = require('./editorial-charts.cjs');

// Keep the published decimal places. Integer arithmetic also handles half-way rounding
// such as 1.005 and -1.005 without depending on binary floating point representation.
function integer(value, digits) {
  const parts=/^(-?)(\d+)(?:\.(\d+))?$/.exec(String(value));
  assert.ok(parts && (parts[3]||'').length<=digits, 'Published value exceeds the declared precision');
  return BigInt(parts[1]+parts[2]+(parts[3]||'').padEnd(digits,'0'));
}
function decimal(value, digits) {
  const magnitude=(value<0n?-value:value).toString().padStart(digits+1,'0');
  return (value<0n?'−':'')+(digits?magnitude.slice(0,-digits)+'.'+magnitude.slice(-digits):magnitude);
}
function model(f) {
  assert.ok(Array.isArray(f.data)&&f.data.length===2 && f.data.every(row=>Array.isArray(row)&&row.length===2&&typeof row[0]==='string'&&row[0].trim()) && f.data[0][0]!==f.data[1][0], 'Use two distinct comparable periods');
  const {sourceDigits,displayDigits,displayPower}=f;
  assert.ok([sourceDigits,displayDigits,displayPower].every(v=>Number.isInteger(v)&&v>=0&&v<=12), 'Declare decimal digits and a power-of-ten display conversion');
  assert.ok(f.sourceUnit?.trim()&&f.displayUnit?.trim()&&f.rounding==='halfAwayFromZero', 'Declare units and the nearest-rounding convention');
  const power=sourceDigits+displayPower-displayDigits;
  assert.ok(power>0,'Source precision must be finer than the display');
  const factor=10n**BigInt(power);
  const source=f.data.map(row=>row[1]==null?null:integer(row[1],sourceDigits));
  const display=source.map((v,i)=>{
    if(v===null){
      assert.ok(f.displayed?.[i]!=null,'Supply a published short value for a missing original');
      return integer(f.displayed[i],displayDigits);
    }
    const rounded=(v<0n?-1n:1n)*(((v<0n?-v:v)+factor/2n)/factor);
    if(f.displayed?.[i]!=null)assert.equal(rounded,integer(f.displayed[i],displayDigits),'Rounded source disagrees with the supplied display');
    return rounded;
  });
  assert.equal(display[0],display[1],'The two abbreviated values must coincide');
  const center=display[0]*factor;
  return {source,display:decimal(display[0],displayDigits),lo:center-factor/2n,hi:center+factor/2n,width:factor};
}
function precisionComparison(f) {
  const m=model(f), read=value=>decimal(value,f.sourceDigits);
  const missing=m.source.some(v=>v===null);
  const diff=missing?null:m.source[1]-m.source[0];
  const label=(x,y,value,size,anchor='start',color='var(--ink)',weight=450)=>
    '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" style="font-size:calc('+size+'px * var(--size,1));fill:'+color+';font-weight:'+weight+'">'+h(value)+'</text>';
  const stroke=(x1,y1,x2,y2,color,width=1,extra='')=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+color+'" stroke-width="'+width+'" '+extra+'/>';
  const muted='var(--muted)',ink='var(--ink)',accent='var(--accent)';
  const prefix=label(38,33,'两期摘要均为 '+m.display+' '+f.displayUnit,19,'start',ink,550);
  if(missing){
    const rows=m.source.map((v,i)=>label(38,101+i*54,f.data[i][0]+'　'+(v===null?'原表精度未提供':read(v)+' '+f.sourceUnit),21)).join('');
    return svg(f,700,225,prefix+rows+label(38,205,'现有精度无法判断两期差额。',18,'start',muted));
  }
  const x=v=>Math.round(72+Number(v-m.lo)/Number(m.width)*556);
  const a=x(m.source[0]),b=x(m.source[1]);
  const bounds=group(0,stroke(72,137,628,137,muted)+
    [72,628].map(pos=>stroke(pos,132,pos,142,muted)).join('')+
    label(72,163,read(m.lo),14,'start',muted)+label(628,163,read(m.hi),14,'end',muted)+
    label(350,231,'局部刻度 · '+f.sourceUnit,15,'middle',muted));
  function mark(px,i){
    const above=i===0, endpoint=above?100:174, edge=above?86:192;
    const anchor=px<160?'start':px>535?'end':'middle';
    const color=i===0?ink:accent;
    const dot='<circle cx="'+px+'" cy="137" r="5.8" fill="'+(i===0?'var(--paper)':color)+'" stroke="'+color+'" stroke-width="2"/>';
    return group(i?8:2,stroke(px,137,px,endpoint,color,1.25)+dot+
      label(px,edge,f.data[i][0]+'　'+read(m.source[i]),20,anchor,color,680));
  }
  const gap=diff===0n?'原表两期数值相同':(diff>0n?'增加 ':'减少 ')+read(diff<0n?-diff:diff)+' '+f.sourceUnit;
  const joint=group(13,stroke(a,137,b,137,accent,3)+label(662,34,gap,21,'end',accent,710));
  return svg(f,700,252,prefix+bounds+joint+mark(a,0)+mark(b,1));
}
module.exports={model,precisionComparison};

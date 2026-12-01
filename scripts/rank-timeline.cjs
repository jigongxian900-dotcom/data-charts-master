'use strict';

const assert = require('node:assert/strict');
const escape = value => String(value).replace(/[&<>"']/g, c => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[c]);

function prepareRankTimeline(f) {
  const periods = f.labels;
  assert.ok(Array.isArray(periods) && periods.length >= 2 &&
    periods.every(p => (typeof p === 'string' || Number.isFinite(p)) && String(p).trim()) &&
    new Set(periods.map(String)).size === periods.length, 'Supply distinct ordered reporting periods');
  assert.ok(Array.isArray(f.data) && f.data.length >= 2, 'Supply at least two ranked entities');
  const mode = f.valueMode ?? 'rank';
  assert.ok(mode === 'rank' || mode === 'value', 'Use rank or value mode');
  const rankUnit = mode === 'value' ? f.rankUnit : '';
  assert.ok(mode !== 'value' || (typeof rankUnit === 'string' && rankUnit.trim()), 'Value mode needs the unit of the ranking metric');
  assert.ok(f.ascending === undefined || (mode === 'value' && typeof f.ascending === 'boolean'), 'ascending applies only to measured values');
  const names = f.data.map(row => {
    assert.ok(Array.isArray(row) && row.length === periods.length+1 && typeof row[0] === 'string' && row[0].trim(), 'Each named entity needs one reading or null per period');
    assert.ok(row.slice(1).every(v => v === null || (Number.isFinite(v) && (mode === 'value' || (Number.isInteger(v) && v>0)))), 'Use positive ranks or finite readings; use null for missing data');
    return row[0];
  });
  assert.equal(new Set(names).size, names.length, 'Entity names must be unique');
  const frames = periods.map((period,i) => {
    const observed = f.data.map((row,id) => ({id, value:row[i+1]})).filter(d=>d.value!==null);
    observed.sort((a,b) => (mode==='rank'||f.ascending ? a.value-b.value : b.value-a.value) || a.id-b.id);
    let rank=0;
    const ordered = observed.map((d,j) => {
      if (j===0 || d.value!==observed[j-1].value) rank=j+1;
      const tied = (j>0 && d.value===observed[j-1].value) || (j+1<observed.length && d.value===observed[j+1].value);
      return {id:d.id, value:d.value, rank:mode==='rank'?d.value:rank, tied};
    });
    return {period:String(period), ordered};
  });
  const candidates=frames.map((frame,i)=>{
    if(!i)return {inversions:0,leader:null};
    const before=new Map(frames[i-1].ordered.map(item=>[item.id,item.rank]));
    const present=frame.ordered.filter(item=>before.has(item.id));
    const winners=new Map(),opponent=new Map();
    let inversions=0;
    for(let j=0;j<present.length;j++)for(let k=j+1;k<present.length;k++){
      const winner=present[j],other=present[k];
      if(winner.rank<other.rank && before.get(winner.id)>before.get(other.id)){
        inversions++;
        winners.set(winner.id,(winners.get(winner.id)||0)+1);
        if(!opponent.has(winner.id))opponent.set(winner.id,other.id);
      }
    }
    const leader=present.filter(item=>winners.has(item.id)).sort((a,b)=>winners.get(b.id)-winners.get(a.id)||a.rank-b.rank)[0];
    const caption=!leader?'':leader.rank<before.get(leader.id)
      ?names[leader.id]+'由第'+before.get(leader.id)+'升至第'+leader.rank
      :names[leader.id]+'超过'+names[opponent.get(leader.id)]+'，本期第'+leader.rank;
    return {inversions,leader:leader?{id:leader.id,before:before.get(leader.id),after:leader.rank}:null,caption};
  });
  const peak=candidates.reduce((best,candidate,i)=>candidate.inversions>candidates[best].inversions?i:best,0);
  const firstComparison=peak||frames.length-1;
  const values=frames.flatMap(frame=>frame.ordered.map(d=>d.value));
  const scale=mode==='value' && values.length && values.every(v=>v>=0)?values.reduce((a,b)=>Math.max(a,b),0):0;
  const coverageNote=mode==='value' && frames.some(frame=>frame.ordered.length<names.length) ? '按当期有读数的项目排名' : '';
  return {mode,rankUnit,names,frames,scale,firstComparison,candidates,coverageNote};
}

function drawRankTimeline(f){
  const model=prepareRankTimeline(f);
  const selected=model.firstComparison, frame=model.frames[selected];
  const formatter=new Intl.NumberFormat('zh-CN',{maximumFractionDigits:12});
  const lookup=new Map(frame.ordered.map((d,i)=>[d.id,{...d,order:i}]));
  const rankLimit=Math.max(2,...model.frames.map(fr=>fr.ordered.reduce((m,d)=>Math.max(m,d.rank),0)));
  const orderedIds=[...frame.ordered.map(d=>d.id), ...model.names.map((_,id)=>id).filter(id=>!lookup.has(id))];
  const rows=orderedIds.map(id=>{
    const name=model.names[id];
    const d=lookup.get(id);
    const value=d&&model.mode==='value'?formatter.format(d.value):'';
    let trace='';
    if(model.mode==='rank'){
      const marks=model.frames.map((fr,i)=>{
        const item=fr.ordered.find(row=>row.id===id);
        return item?[6+108*i/(model.frames.length-1),4+21*(item.rank-1)/(rankLimit-1)]:null;
      });
      const path=marks.map((pt,i)=>pt?(i&&marks[i-1]?'L':'M')+pt.join(' '):'').join('');
      trace='<svg aria-hidden="true" class="rank-trace" viewBox="0 0 120 30"><path d="'+path+'"/>'+
        marks.map((pt,i)=>pt?'<circle data-rank-period="'+i+'" cx="'+pt[0]+'" cy="'+pt[1]+'" r="2.1"'+(i===selected?' data-current=""':'')+'/>':'').join('')+'</svg>';
    }
    return '<li data-rank-entity="'+id+'" '+(d?'style="order:'+d.order+'"':'hidden')+(model.candidates[selected].leader?.id===id?' data-rank-focus':'')+'>'+
      '<span class="rank-index">'+(d?d.rank:'')+'</span><span class="rank-entity-name">'+escape(name)+'<small class="rank-tie">'+(d?.tied?' 并列':'')+'</small></span>'+
      (model.scale?'<span class="rank-meter" aria-hidden="true"><i style="width:'+((d?.value||0)/model.scale*100)+'%"></i></span>':trace)+
      '<strong class="rank-reading">'+escape(value)+'</strong></li>';
  }).join('');
  const missing=model.names.filter((_,id)=>!lookup.has(id));
  const caption=model.candidates[selected].caption||'';
  const valueDigits=model.mode==='value'?Math.max(1,...model.frames.map(fr=>fr.ordered.reduce((len,item)=>Math.max(len,formatter.format(item.value).length),1))):1;
  return '<section class="rank-timeline" data-rank-timeline data-rank-mode="'+model.mode+'" style="--rank-digits:'+valueDigits+'ch" aria-label="'+escape(f.title||'名次变化')+'" data-rank-model="'+escape(JSON.stringify(model))+'">'+
    '<div class="rank-period"><label>时期 <select>'+model.frames.map((fr,i)=>'<option value="'+i+'"'+(i===selected?' selected':'')+'>'+escape(fr.period)+'</option>').join('')+
    '</select></label><output aria-live="polite">'+escape(caption)+'</output>'+(model.mode==='value'?'<span class="rank-unit">'+escape(model.rankUnit)+'</span>':'')+'</div>'+
    (model.mode==='rank'?'<p class="rank-trace-key">'+escape(model.frames[0].period)+' – '+escape(model.frames.at(-1).period)+' 名次走势 · 实心点为所选时期</p>':'')+
    '<ol class="rank-rows" aria-label="当前名次">'+rows+'</ol><p class="rank-missing"'+(missing.length?'':' hidden')+'>'+escape(missing.length?'当期缺报：'+missing.join('、'):'')+'</p>'+
    (model.coverageNote?'<p class="rank-scope">'+model.coverageNote+'</p>':'')+'</section>';
}

module.exports={prepareRankTimeline,drawRankTimeline};

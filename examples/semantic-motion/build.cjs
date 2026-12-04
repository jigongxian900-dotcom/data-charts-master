'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const read=(f)=>fs.readFileSync(path.join(__dirname,f),'utf8');
const skill=path.resolve(__dirname,'../..');
const runtime=fs.readFileSync(path.join(skill,'assets/evidence-timeline.js'),'utf8').replaceAll('JeeEvidenceTimeline','EvidenceTimeline');
const motionRuntime=fs.readFileSync(path.join(skill,'assets/chart-motion.js'),'utf8');
const {h,tx,area,dot,line,seriesPath}=require(path.join(skill,'scripts/editorial-charts.cjs'));
const bp=(a,b)=>Math.round((a-b)*100);
const signed=(v)=>v>0?'+'+v:v<0?'−'+Math.abs(v):'0';
const pct=(v)=>v.toFixed(2)+'%';
const save=(id,data,slots)=>{
  const view=read(id+'.tpl').replace(/\{\{([A-Z_]+)\}\}/g,(_,k)=>String(slots[k]));
  const body='<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'
    +h(slots.TITLE)+'</title><style>'+read('common.css')+read(id+'.css')+'</style></head><body>'+view
    +'<script id="source-data" type="application/json">'+JSON.stringify(data).replaceAll('<','\\u003c')+'</script><script>'
    +runtime+'\n'+(id==='treasury'?motionRuntime+'\n':'')+read(id+'.js')+'</script></body></html>';
  fs.writeFileSync(path.join(__dirname,id+'.html'),body);
};

function football(data){
  const teams=data.teams;
  const matches=data.matches.map((row)=>Object.fromEntries(data.columns.map((c,i)=>[c,row[i]])));
  const byId=Object.fromEntries(matches.map(m=>[m.id,m]));
  const rounds={16:'十六强',8:'八强',4:'半决赛',2:'决赛'};
  const win=m=>m.homeGoals>m.awayGoals?m.home:m.away;
  const score=m=>m.homeGoals+'–'+m.awayGoals;
  const date=m=>m.date.slice(5).replace('-','/');
  const teamGames=t=>matches.filter(m=>[m.home,m.away].includes(t));
  const teamTotals=(t,games)=>games.reduce(([g,a],m)=>m.home===t?[g+m.homeGoals,a+m.awayGoals]:[g+m.awayGoals,a+m.homeGoals],[0,0]);
  const final=byId[63], finalists=[final.home,final.away];
  const coord={49:[6,31],50:[6,112],53:[6,212],54:[6,293],58:[151,71.5],57:[151,252.5],61:[296,162],63:[441,162],62:[586,162],59:[731,71.5],60:[731,252.5],51:[876,31],52:[876,112],55:[876,212],56:[876,293]};
  const w=132,height=61;
  assert.equal(matches.length,15);
  assert.equal(new Set(matches.map(m=>m.id)).size,15);
  const edges=matches.filter(m=>m.winnerNextMatch).map(m=>{
    const next=byId[m.winnerNextMatch];
    assert.equal(next.round,m.round/2);
    assert.ok([next.home,next.away].includes(win(m)));
    const [x,y]=coord[m.id], [u,v]=coord[next.id];
    const a=x+(x<u?w:0), b=u+(x<u?0:w), mid=(a+b)/2;
    const d=seriesPath([[a,y+height/2],[mid,y+height/2],[mid,v+height/2],[b,v+height/2]]);
    return `<path d="${d}" class="base-edge"/><path d="${d}" pathLength="1" class="route-edge ${finalists.includes(win(m))?'route-'+win(m).toLowerCase():''}" data-edge="${m.id}" data-winner="${win(m)}" data-round="${m.round}"/>`;
  }).join('');
  const nodes=matches.map(m=>{
    const [x,y]=coord[m.id];
    const label=rounds[m.round]+' · '+teams[m.home]+' '+score(m)+' '+teams[m.away]+(m.extraTime?' · 加时':'');
    const rows=[[m.home,m.homeGoals],[m.away,m.awayGoals]].map(([t,g],i)=>{
      const row=y+i*24;
      const cl=(t===win(m)?'winning':'losing')+(finalists.includes(t)?' team-'+t.toLowerCase():'');
      return `<g class="team-row ${cl}" data-team="${t}">${area(x+4,row+7,3,21,'team-marker','rx="1.5"')}${tx(x+12,row+23,teams[t],'team-name')}${tx(x+w-12,row+23,g,'goals','end')}</g>`;
    }).join('');
    return `<g class="match ${m.id===63?'final-match picked':''}" data-match="${m.id}" data-winner="${win(m)}" tabindex="0" role="button" aria-label="${h(label)}" aria-pressed="${m.id===63}"><title>${h(label)}</title>${area(x,y,w,height,'match-card','rx="5"')}${rows}${m.extraTime?tx(x+w-12,y+57,'加时','extra-time','end'):''}</g>`;
  }).join('');
  const labels=[16,8,4,2,4,8,16].map((r,i)=>tx(72+i*145,16,rounds[r],'round-label','middle')).join('');
  const graph='<svg viewBox="0 0 1014 365" class="bracket" aria-label="淘汰赛对阵图，从两侧沿晋级连线读至中央决赛">'+labels+edges+nodes+'</svg>';
  const totals=finalists.map(t=>{
    const [g,a]=teamTotals(t,teamGames(t));
    return `<div class="final-totals ${t.toLowerCase()}"><b>${h(teams[t])}</b><span>${g}<small> 进球</small><i>/</i>${a}<small> 失球</small></span></div>`;
  }).join('');
  const details=finalists.map(t=>{
    const games=teamGames(t), [g,a]=teamTotals(t,games.filter(m=>m.id!==final.id));
    const rows=games.map(m=>{
      const home=m.home===t;
      return `<div><span>${rounds[m.round]}</span><strong>${home?m.homeGoals:m.awayGoals}–${home?m.awayGoals:m.homeGoals}</strong><span>${h(teams[home?m.away:m.home])}${m.extraTime?' · 加时':''}</span></div>`;
    }).join('');
    return `<article class="route-sheet ${t.toLowerCase()}"><h3>${h(teams[t])}</h3><p>决赛前 · ${g} 进球 / ${a} 失球</p>${rows}</article>`;
  }).join('');
  const options='<option value="BOTH">两支决赛队</option>'+Object.entries(teams).map(([k,v])=>`<option value="${k}">${h(v)}</option>`).join('');
  const pips=(n)=>'<span class="goal-pips" aria-hidden="true">'+'<i></i>'.repeat(n)+'</span>';
  const logging=Object.entries(rounds).reverse().map(([round,label])=>{
    const group=matches.filter(m=>m.round===Number(round));
    const items=group.map(m=>{
      const team=(t,n)=>`<span class="score-side ${t===win(m)?'winner':''}"><span>${h(teams[t])}</span>${pips(n)}</span>`;
      return `<li class="ledger-match" data-ledger-match="${m.id}"><time datetime="${m.date}">${date(m)}${m.extraTime?' <small>加时</small>':''}</time>${team(m.home,m.homeGoals)}<strong class="ledger-score">${score(m)}</strong>${team(m.away,m.awayGoals)}</li>`;
    }).join('');
    return `<section class="ledger-round"><h3>${label}<small>${group.length} 场</small></h3><ol>${items}</ol></section>`;
  }).join('');
  save('football',data,{
    TITLE:'切尔西的夺冠之路', COMPETITION:h(data.competition), FINAL:score(final),
    TOTALS:totals, OPTIONS:options, GRAPH:graph, DETAILS:details, LOG:logging,
    SCOPE:h(data.scope), SOURCE:h(data.source),
  });
}

function treasury(data){
  const {snapshots,maturities}=data;
  assert.equal(snapshots.length,4);
  assert.equal(maturities.length,10);
  const last=snapshots.length-1, base=snapshots[0][1], end=snapshots[last][1];
  const i2=maturities.indexOf('2年'), i10=maturities.indexOf('10年');
  const spread=snapshots.map(([,v])=>bp(v[i10],v[i2]));
  const deltas=end.map((v,i)=>bp(v,base[i]));
  const x=i=>52+i*69, y=v=>278-(v-3.3)*105;
  const axes=[3.5,4,4.5,5,5.5].map(v=>line(44,y(v),49,y(v),'tick')+tx(37,y(v)+4,v.toFixed(1),'axis-label','end')).join('')
    +maturities.map((m,i)=>line(x(i),278,x(i),284,'tick')+tx(x(i),305,m,i===i2||i===i10?'axis-label key-tick':'axis-label','middle')).join('')
    +line(52,278,673,278,'tick')+tx(52,28,'收益率（%）','axis-title')+tx(673,327,'到期期限 · 节点等距','axis-title','end');
  const pathFor=(values)=>seriesPath(values.map((v,i)=>[x(i),y(v)]));
  const shapes=snapshots.map(([,values])=>Object.fromEntries(values.map((v,i)=>[maturities[i],[x(i),y(v)]])));
  const dashPatterns=['2 5','9 5','10 4 2 4','none'];
  const lines=snapshots.map(([date,values],i)=>`<path d="${pathFor(values)}" stroke-dasharray="${dashPatterns[i]}" data-curve="${i}" class="curve ${i===last?'is-active':i===0?'is-base':'is-context'}"><title>${date}</title></path>`).join('');
  const markers=snapshots.map(([,values],i)=>`<g data-marks="${i}" ${i===last?'':'hidden'}>${values.map((v,j)=>{
    const hot=j===i2||j===i10;
    return `<g class="yield-node" data-node="${j}"><title>${maturities[j]} ${pct(v)}</title>${dot(x(j),y(v),hot?5:3,hot?'curve-dot hot':'curve-dot')}${hot?tx(x(j),y(v)-13,pct(v),'direct-value','middle'):''}</g>`;
  }).join('')}</g>`).join('');
  const graph='<svg class="yield-chart" viewBox="0 0 708 334" role="img" aria-label="四个观察日十个到期期限的收益率，期限节点等距">'
    +axes+lines+`<path id="active-trace" d="${pathFor(end)}" class="active-trace"/>`+markers+'</svg>'
    +'<script type="application/json" id="shape-data">'+JSON.stringify(shapes)+'</script>';
  const buttons=snapshots.map(([date],i)=>`<button type="button" data-period="${i}" aria-pressed="${i===last}"><time datetime="${date}">${date}</time><span class="period-value ${spread[i]<0?'negative':''}">${signed(spread[i])}<small> bp</small></span><svg class="period-key" viewBox="0 0 31 10" aria-hidden="true"><line x1="1" y1="5" x2="30" y2="5" stroke-dasharray="${dashPatterns[i]}"/></svg></button>`).join('');
  const columns=snapshots.map(([date],i)=>`<th scope="col" data-snapshot="${i}" ${i===last?'class="current"':''}><time datetime="${date}">${date.replaceAll('-','/')}</time></th>`).join('');
  const rates=snapshots.flatMap(([,values])=>values);
  const lo=Math.floor(Math.min(...rates)*2)/2;
  const hi=Math.ceil(Math.max(...rates)*2)/2;
  const sy=v=>31-(v-lo)*26/(hi-lo || 1);
  const sx=i=>7+i*30;
  const rows=maturities.map((m,j)=>{
    const points=snapshots.map(([,values],i)=>[sx(i),sy(values[j])]);
    const marker=points.map(([a,b],i)=>`<circle cx="${a}" cy="${b}" r="2.5" data-snapshot="${i}" ${i===last?'class="current"':''}/>`).join('');
    const spark=`<svg class="rate-spark" viewBox="0 0 103 36" aria-hidden="true"><path d="${seriesPath(points)}"/>${marker}</svg>`;
    const values=snapshots.map(([,vals],i)=>`<td data-snapshot="${i}" ${i===last?'class="current"':''}>${pct(vals[j])}</td>`).join('');
    return `<tr data-rate-tenor="${j}" class="${j===i2||j===i10?'key-rate':''}"><th scope="row">${h(m)}</th>${values}<td>${spark}</td></tr>`;
  }).join('');
  const spreadRow=`<tr class="spread-row"><th scope="row">10 年 − 2 年</th>${spread.map((v,i)=>`<td data-snapshot="${i}" ${i===last?'class="current"':''}>${signed(v)} bp</td>`).join('')}<td></td></tr>`;
  const scale=d=>588+d*2.37;
  const hot=new Set([0,3,7,9]);
  const diff='<svg viewBox="0 0 835 330" class="delta-chart" role="img" aria-label="2025 年末减 2024 年中，十个期限收益率变动基点">'
    +line(scale(0),24,scale(0),294,'zero-line')
    +[-200,-150,-100,-50,0,50].map(v=>line(scale(v),298,scale(v),303,'tick')+tx(scale(v),317,signed(v),'axis-label','middle')).join('')
    +maturities.map((m,i)=>{
      const d=deltas[i], y=39+i*26;
      return `<g class="${hot.has(i)?'delta-focus':'delta-context'} ${d>0?'positive':'negative'}">${tx(12,y+4,m,'delta-name')}${line(scale(0),y,scale(d),y,'delta-span')}${dot(scale(d),y,4.2,'delta-tip')}${tx(scale(d)+(d>0?11:-11),y+4,signed(d),'delta-number',d>0?'start':'end')}</g>`;
    }).join('')+tx(821,317,'bp','axis-title','end')+'</svg>';
  save('treasury',data,{
    TITLE:'美债走出倒挂', START_GAP:Math.abs(spread[0]), END_GAP:Math.abs(spread[last]), END_BP:signed(spread[last]),
    DATE:snapshots[last][0], Y_TWO:pct(end[i2]), Y_TEN:pct(end[i10]),
    MONTH_CHANGE:Math.abs(deltas[0]), TEN_CHANGE:Math.abs(deltas[i10]), THIRTY_CHANGE:deltas.at(-1),
    BUTTONS:buttons, GRAPH:graph, DIFF:diff, ROWS:rows+spreadRow, COLUMNS:columns, SPARK_RANGE:`${lo.toFixed(1)}%–${hi.toFixed(1)}%`,
    TENOR_OPTIONS:maturities.map((m,i)=>`<option value="${i}">${h(m)}</option>`).join(''),
    SOURCE_A:h(data.sources[0]), SOURCE_B:h(data.sources[1])
  });
}

football(JSON.parse(read('football.json')));
treasury(JSON.parse(read('treasury.json')));

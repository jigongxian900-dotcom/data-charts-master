'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {h,tx,area,line,dot}=require(path.resolve(__dirname,'../../scripts/editorial-charts.cjs'));
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const save=(name,html)=>fs.writeFileSync(path.join(__dirname,name+'.html'),html);
const values=name=>JSON.parse(read('input/'+name+'.json'));
const n=new Intl.NumberFormat('zh-CN').format;
const signed=v=>(v<0?'−':v>0?'+':'')+n(Math.abs(v));
const pct=v=>v.toFixed(1)+'%';
const button=(key,label,summary)=>`<button type="button" data-focus="${key}" data-summary="${h(summary)}" aria-pressed="${key==='all'}">${h(label)}</button>`;
const group=(key,markup)=>`<g data-marker="${key}">${markup}</g>`;
const svg=(label,body,height=236)=>`<svg viewBox="0 0 1032 ${height}" role="img" aria-label="${h(label)}">${body}</svg>`;
const table=(headers,rows)=>`<div class="table-scroll"><table><thead><tr>${headers.map(([label,num])=>`<th scope="col" class="${num?'val':''}">${h(label)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
function plate(title,unit,drawing,items){
  return `<figure class="plate" id="chart"><figcaption><strong>${h(title)}</strong><span>${h(unit)}</span></figcaption><div class="draw" tabindex="0" aria-label="图表区域">${drawing}</div><div class="readbar"><div class="choices" aria-label="定位图中数据">${items.map(fields=>button(...fields)).join('')}</div><p class="selection" aria-live="polite">${h(items[0][2])}</p></div></figure>`;
}
function page(type,topic,data,content,notes){
  const links=data.sources.map(([label,url])=>`<a href="${h(url)}">${h(label)}</a>`).join('');
  const payload=JSON.stringify(data).replace(/</g,'\\u003c');
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${h(topic)}</title><style>${read('edition.css')}</style></head><body class="${type}"><main>
  <header class="mast"><span>${h(topic)}</span><a href="#detail">查明细 ↓</a></header>
  ${content}<footer>${notes}<p>${links}</p></footer></main><script id="source-data" type="application/json">${payload}</script><script>${read('edition.js')}</script></body></html>`;
}
function lexus(){
  const data=values('lexus');
  const [before,after]=data.world;
  const regions=data.regions;
  const north=regions.find(row=>row[0]==='北美');
  const europe=regions.find(row=>row[0]==='欧洲');
  const diff=([,a,b])=>b-a;
  const net=after-before;
  const northDelta=diff(north);
  const loss=-diff(europe);
  const gross=net+loss;
  const others=gross-northDelta;
  assert.ok(northDelta>0&&loss>0&&others>0);
  for(let i=0;i<2;i++)assert.equal(regions.reduce((v,row)=>v+row[i+1],0),data.world[i]);
  const share=pct(100*northDelta/net);
  const axisStart=177, axisSpan=786, max=Math.ceil(gross/5000)*5000;
  const x=value=>axisStart+axisSpan*value/max;
  const northEnd=x(northDelta), netEnd=x(net), grossEnd=x(gross);
  const drawing=svg('雷克萨斯 2025 年销量净增。两条从零开始的横带并排比较正增量与扣除欧洲下降后的全球净增。',`
    <defs><pattern id="deduct" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 1h6" stroke="var(--focus)" stroke-width="1.7" opacity=".75"/></pattern></defs>
    ${tx(1,83,'正增长合计','core-label')}${tx(1,102,signed(gross)+' 辆','small-value')}
    ${tx(1,160,'全球销量净增','core-label')}${tx(1,182,signed(net)+' 辆','mark-value')}
    ${line(axisStart,59,axisStart,192,'guide')}
    ${line(netEnd,109,netEnd,143,'leader')}
    ${group('north',tx(axisStart,60,'北美 '+signed(northDelta),'core-label')+area(axisStart,69,northEnd-axisStart,40,'primary-mark','data-reveal data-amount="'+northDelta+'"'))}
    ${group('others',tx(grossEnd,60,'其余六地 '+signed(others),'core-label','end')+area(northEnd,69,grossEnd-northEnd,40,'secondary-mark','data-reveal data-amount="'+others+'"'))}
    ${area(axisStart,143,netEnd-axisStart,38,'tint','data-amount="'+net+'"')}
    ${line(axisStart,181,netEnd,181,'leader')}
    ${group('europe',area(netEnd,143,grossEnd-netEnd,38,'','fill="url(#deduct)" data-amount="'+loss+'"')+line(grossEnd,160,1008,160,'leader')+tx(1016,154,'欧洲','quiet','end')+tx(1020,188,'−'+n(loss),'small-value','end'))}
    ${[0,10000,20000,30000].map(v=>line(x(v),194,x(v),200,'leader')+tx(x(v),218,v===0?'0':v/10000+' 万','quiet','middle')).join('')}
  `);
  const summary=[
    ['all','增量对账',`北美多卖 ${n(northDelta)} 辆，另外六地多卖 ${n(others)} 辆，欧洲少卖 ${n(loss)} 辆。`],
    ['north','北美',`北美卖了 ${n(north[2])} 辆，比上一年多卖 ${n(northDelta)} 辆，占全球净增的 ${share}。`],
    ['others','其余六地',`其余六个地区共多卖 ${n(others)} 辆。日本和大洋洲分别多卖 ${n(diff(regions.find(row=>row[0]==='日本')))} 辆、${n(diff(regions.find(row=>row[0]==='大洋洲')))} 辆。`],
    ['europe','欧洲',`欧洲从 ${n(europe[1])} 辆降到 ${n(europe[2])} 辆，比上一年少卖 ${n(loss)} 辆。`]
  ];
  const headers=[['地区'],['2024 年 · 辆',true],['2025 年 · 辆',true],['增减 · 辆',true],['同比',true]];
  const row=r=>`<tr class="${r===north?'focus':''}"><th scope="row">${h(r[0])}</th><td class="val">${n(r[1])}</td><td class="val">${n(r[2])}</td><td class="val">${signed(diff(r))}</td><td class="val">${pct(100*diff(r)/r[1])}</td></tr>`;
  const content=`<section class="intro"><div><p class="kicker">2025 年销量</p><h1>雷克萨斯多卖的车，<br>九成来自北美</h1><p class="lead">北美卖出 ${n(north[2])} 辆，比上年多卖 ${n(northDelta)} 辆。欧洲少卖 ${n(loss)} 辆，是公告所列八个地区中唯一销量下降的地区。</p></div>
  <div class="hero-stat"><b>${share}</b><p>北美占全球销量净增的比例</p><p><strong>${n(northDelta)} 辆</strong> ÷ <strong>${n(net)} 辆</strong></p></div></section>
  ${plate('欧洲的下降抵消了部分增长','2025 年比 2024 年 · 辆',drawing,summary)}
  <section class="section"><h2>北美占当年销量近一半</h2><div class="brief-compare"><article><b>${n(after)}</b><p>全球销量（辆）。2024 年为 ${n(before)} 辆，同比增长 ${pct(100*net/before)}。</p></article><article><b>${pct(100*north[2]/after)}</b><p>北美占 2025 年全球销量的比例，按当年销售台数计算。</p></article></div></section>
  <section class="section" id="detail"><h2>各地区销量</h2>${table(headers,[...regions].sort((a,b)=>diff(b)-diff(a)).concat([['全球',before,after]]).map(row).join(''))}<details><summary>查看亚洲分项</summary>${table(headers,data.asiaDetails.map(row).join(''))}</details></section>`;
  return page('lexus','雷克萨斯全球销量',data,content,'<p>中国和东亚已计入亚洲，日本与大洋洲单列。同比按各地区 2024 年销量计算。</p>');
}
const min=time=>Number(time.slice(0,2))*60+Number(time.slice(3));
function rail(){
  const data=values('rail');
  const records=data.services.map(([operator,route,station,time,load],i)=>({operator,route,station,time,load,rank:i+1}));
  const [first,second]=records;
  const morning=records.filter(r=>min(r.time)<600).sort((a,b)=>min(a.time)-min(b.time));
  const evening=records.filter(r=>min(r.time)>=960).sort((a,b)=>min(a.time)-min(b.time));
  assert.equal(morning.length+evening.length,records.length);
  const earlyStart=morning[0].time,earlyEnd=morning.at(-1).time,gap=min(earlyEnd)-min(earlyStart);
  const peakGap=first.load-second.load;
  function panel(rows,kind,label,left,from,highlight){
    const x=time=>left+42+(min(time)-min(from))/180*433;
    const y=load=>212-(load-140)*3.6;
    const lo=x(highlight[0].time), hi=x(highlight.at(-1).time);
    const ticks=Array.from({length:4},(_,i)=>String(Number(from.slice(0,2))+i).padStart(2,'0')+':00');
    return group(kind,`
      ${tx(left+42,33,label+' · '+rows.length+' 班','core-label')}
      ${area(lo,52,hi-lo,160,'tint','data-band="'+kind+'"')}
      ${[140,160,180].map(load=>line(left+36,y(load),left+42,y(load),'leader')+tx(left+31,y(load)+4,load+'%','quiet','end')).join('')}
      ${line(x(from),212,x(ticks.at(-1)),212,'guide')}
      ${ticks.map(time=>line(x(time),212,x(time),218,'leader')+tx(x(time),236,time,'quiet axis-time','middle')).join('')}
      ${rows.map(r=>{
        const peak=r.rank<=2;
        return `<g data-rank="${r.rank}"><title>${h(r.time+' · '+r.station+' · '+r.load+'%')}</title>${dot(x(r.time),y(r.load),peak?5:2.45,'rail-point '+(peak?'primary-mark peak':'paper-mark'))}${peak?tx(x(r.time)+13,y(r.load)-7,r.load+'%','mark-value'):''}</g>`;
      }).join('')}
    `);
  }
  const lateCluster=evening.slice(1);
  const drawing=svg('每个点为一班车。两个高峰面板共用分钟和负载率的比例。',panel(morning,'am','早高峰',0,'07:00',morning)+panel(evening,'pm','晚高峰',540,'16:00',lateCluster),249);
  const lead=`${first.time} 到圣潘克拉斯国际站的列车负载率为 ${first.load}%，比 ${second.time} 到尤斯顿站的 ${second.load}% 高 ${peakGap} 个百分点。`;
  const summary=[
    ['all','早晚一起看',`早高峰六班集中在 ${earlyStart}–${earlyEnd}。晚高峰有一班在 ${evening[0].time}，另外三班集中在 ${lateCluster[0].time}–${lateCluster.at(-1).time}。`],
    ['am','看早高峰',`榜首 ${first.time} 到圣潘克拉斯国际站，负载率 ${first.load}%。其余五班在 ${morning[1].time}–${earlyEnd} 到达各自最挤的站点。`],
    ['pm','看晚高峰',`一班在 ${evening[0].time} 到达最挤站点。其余三班在 ${lateCluster[0].time}–${lateCluster.at(-1).time}，其中 ${second.time} 到尤斯顿站的一班为 ${second.load}%。`]
  ];
  const headers=[['排名'],['车次及运营商'],['负载最高的站点'],['时刻',true],['负载率',true]];
  const rows=records.map(r=>`<tr class="${r.rank===1?'focus':''}"><th scope="row">${r.rank}</th><td>${h(r.route)}<small>${h(r.operator)}</small></td><td>${h(r.station)}</td><td class="val">${r.time}</td><td class="val">${r.load}%</td></tr>`).join('');
  const content=`<section class="intro"><div><p class="kicker">英格兰和威尔士 · 2025 年秋季典型工作日</p><h1>最挤的十班列车<br>有六班集中在早上</h1><p class="lead">${lead}</p></div>
  <div class="hero-stat"><b>${gap}<small>分钟</small></b><p>${earlyStart}–${earlyEnd}，六班车先后到达各自最挤的站点。</p></div></section>
  ${plate('两段高峰的十班列车','横向是到达最挤站点的时刻，纵向是负载率',drawing,summary)}
  <section class="section"><h2>榜首负载率是高峰平均的三倍多</h2><div class="brief-compare"><article><b>${first.load}%</b><p>榜首车次，第二名为 ${second.load}%。</p></article><article><b>${data.overallPeakLoad}%</b><p>报告覆盖的主要城市，高峰列车的平均负载率。100% 指总运力，适用时计入站位。</p></article></div></section>
  <section class="section" id="detail"><h2>十班列车明细</h2><p class="note">按负载率排序。时刻是到达负载率最高站点的时间。</p>${table(headers,rows)}</section>`;
  return page('rail','高峰列车负载率',data,content,'<p>按标准车厢乘客数除以总运力。榜单只有十班，单班估计的样本量也较小。</p>');
}
save('lexus',lexus());
save('rail',rail());

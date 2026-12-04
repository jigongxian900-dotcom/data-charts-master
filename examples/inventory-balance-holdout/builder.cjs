const fs=require('fs'),path=require('path'),crypto=require('crypto');
const input=path.resolve(process.argv[2]||path.join(__dirname,'source.json')),out=path.resolve(process.argv[3]||path.join(__dirname,'output'));
if(['reviewed.html','static.html','derived.json'].some(f=>path.join(out,f).toLowerCase()===input.toLowerCase()))throw Error('Input and output paths must differ');fs.mkdirSync(out,{recursive:true});
const raw=fs.readFileSync(input,'utf8').replace(/^\uFEFF/,''),data=JSON.parse(raw);
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n=x=>x===null?'未知':Number.isInteger(x)?String(x):String(+x.toFixed(3));
if(JSON.stringify(data.days)!=='[1,2,3,4,5,6,7]'||!data.skus.length||typeof data.unit!=='string'||typeof data.synthetic!=='boolean')throw Error('需7日同字段数据');
const ids=new Set();
for(const s of data.skus){
 if(typeof s.id!=='string'||!s.id||ids.has(s.id)||typeof s.name!=='string')throw Error('SKU不合法');ids.add(s.id);
 if(!Number.isFinite(s.initial)||s.initial<0)throw Error('初始库存须非负');
 for(const key of ['demand','arrivals'])if(s[key].length!==7||s[key].some(v=>v!==null&&(!Number.isFinite(v)||v<0)))throw Error('需求/到货须7个非负数或null');
}
const model=data.skus.map(s=>{
 let a=0,k=0,md=[],ma=[];
 const rows=data.days.map((day,i)=>{
 if(s.arrivals[i]===null)ma.push(day);else a+=s.arrivals[i];
 if(s.demand[i]===null)md.push(day);else k+=s.demand[i];
 return {day,arrival:s.arrivals[i],demand:s.demand[i],cumArrival:ma.length?null:a,knownDemand:k,missingD:[...md],missingA:[...ma],balance:ma.length||md.length?null:s.initial+a-k,upper:md.length&&!ma.length?s.initial+a-k:null};
 });
 const negative=rows.filter(r=>r.balance!==null&&r.balance<0),known=rows.filter(r=>r.balance!==null);
 return {...s,rows,first:negative[0]?.day??null,min:known.length?Math.min(...known.map(r=>r.balance)):null,end:rows[6].balance,unknown:rows.some(r=>r.balance===null)};
});
const ordered=[...model].sort((a,b)=>(a.first??99)-(b.first??99)||Number(b.unknown)-Number(a.unknown)||a.id.localeCompare(b.id));
const gaps=ordered.filter(s=>s.first!==null),uncertain=ordered.filter(s=>s.unknown),hidden=gaps.filter(s=>s.end!==null&&s.end>=0);
const earliest=gaps.length?Math.min(...gaps.map(s=>s.first)):null;
const headline=gaps.length?`第${earliest}日首次出现已知缺口：${gaps.filter(s=>s.first===earliest).map(s=>s.id).join('、')}`:'已知累计余额中未发现缺口';
const sub=(hidden.length?hidden.map(s=>`${s.id}期末${n(s.end)}${data.unit}，但中途最低${n(s.min)}${data.unit}`).join('；')+'。':'没有已知“期末非负却中途缺口”的SKU。')+(uncertain.length?' '+uncertain.map(s=>s.id).join('、')+'存在缺失，不能判断全期是否无缺口。':'');
const known=model.flatMap(s=>s.rows.map(r=>r.balance)).filter(v=>v!==null);
let low=Math.min(0,...known),high=Math.max(0,...known);if(high===low)high=1;
const pad=(high-low)*.16;low-=pad;high+=pad;
const y=v=>112-(v-low)/(high-low)*88,x=i=>55+i*105;
const val=r=>r.balance===null?(r.upper===null?'未知':`未知 ≤${n(r.upper)}`):n(r.balance);
const status=s=>s.first!==null?`第${s.first}日缺口`:s.unknown?'全期待判断':'全期无缺口';
const formula=(s,r)=>`${n(s.initial)} + (${s.arrivals.slice(0,r.day).map(n).join(' + ')}) − (${s.demand.slice(0,r.day).map(n).join(' + ')}) = ${val(r)} ${data.unit}`;
function ledger(s){return `<table><caption>${esc(s.id+' · '+s.name)}：全量原值与累计复核（${esc(data.unit)}）</caption><thead><tr><th>日序</th><th>当日到货</th><th>当日需求</th><th>累计到货</th><th>已知需求小计</th><th>累计余额 / 边界</th></tr></thead><tbody>${s.rows.map(r=>`<tr><th>第${r.day}日</th><td>${n(r.arrival)}</td><td>${n(r.demand)}</td><td>${n(r.cumArrival)}</td><td>${n(r.knownDemand)}${r.missingD.length?'（不完整）':''}</td><td>${val(r)}</td></tr>`).join('')}</tbody></table><p class="formula">${s.rows.map(r=>`<span>第${r.day}日：${esc(formula(s,r))}</span>`).join('')}</p>`}
function plot(s){
 const seg=[];let active=[];
 for(let i=0;i<7;i++){const r=s.rows[i];if(r.balance===null){if(active.length)seg.push(active);active=[];}else active.push([x(i),y(r.balance)]);}
 if(active.length)seg.push(active);
 return `<svg viewBox="0 0 740 148" role="group" aria-label="${esc(s.id)}累计供需余额，共享纵轴"><line x1="40" x2="705" y1="${y(0)}" y2="${y(0)}" stroke="#8d999a" stroke-dasharray="3 3"/><text x="4" y="${y(0)+4}" class="zero">0</text>
 ${seg.map(ps=>`<polyline points="${ps.map(p=>p.join(',')).join(' ')}" fill="none" stroke="#286c70" stroke-width="2.5"/>`).join('')}
 ${s.rows.map((r,i)=>`<g tabindex="0" role="button" data-sku="${esc(s.id)}" data-day="${r.day}" aria-label="${esc(s.id+' 第'+r.day+'日 '+val(r)+data.unit)}"><rect x="${x(i)-45}" y="12" width="90" height="110" fill="${r.balance===null?'#f0efe9':'transparent'}" stroke="${r.balance===null?'#aaa18e':'none'}" stroke-dasharray="4 3"/>${r.balance===null?`<text x="${x(i)}" y="60" text-anchor="middle">未知</text><text x="${x(i)}" y="84" text-anchor="middle" class="bound">${r.upper!==null?'≤'+n(r.upper):'无单侧界'}</text>`:`<circle cx="${x(i)}" cy="${y(r.balance)}" r="5" fill="${r.balance<0?'#ae392f':'#286c70'}"/><text x="${x(i)}" y="${y(r.balance)-12}" text-anchor="middle" class="${r.balance<0?'negative':'value'}">${n(r.balance)}</text>`}<text x="${x(i)}" y="138" text-anchor="middle" class="day">第${r.day}日</text></g>`).join('')}</svg>`;
}
const css=`
:root{color-scheme:light;--ink:#183235;--muted:#526366}
*{box-sizing:border-box}body{margin:0;background:#f6f7f4;color:var(--ink);font:16px/1.55 "Segoe UI","Microsoft YaHei",sans-serif}main{max-width:1240px;margin:auto;padding:42px 38px}header{border-top:5px solid #286c70;padding-top:20px}.eyebrow{font-size:13px;letter-spacing:2px;color:var(--muted)}h1{font-size:34px;line-height:1.25;margin:12px 0}h2{font-size:21px}p{margin:10px 0}.lead{font-size:19px}.definition{color:var(--muted);font-size:14px;border-left:3px solid #acb8b4;padding-left:14px}.toolbar{display:flex;flex-wrap:wrap;gap:10px;margin:24px 0}button,a.action,select{font:inherit;border:1px solid #829795;background:white;color:var(--ink);padding:8px 13px;border-radius:4px;cursor:pointer}a.action{text-decoration:none}button:hover,a.action:hover{background:#e1ece8}:focus-visible{outline:3px solid #c17812;outline-offset:3px}.charthead{display:grid;grid-template-columns:210px 1fr 140px;font-size:13px;color:var(--muted);border-bottom:1px solid #a4b3af;padding-bottom:10px}.chartrow{display:grid;grid-template-columns:210px minmax(600px,1fr) 140px;align-items:center;border-bottom:1px solid #d1d9d4;background:#fff;padding:8px 0}.chartrow.selected{outline:2px solid #286c70;outline-offset:-2px}.identity{padding:12px 16px}.sku{font-size:24px;font-weight:700;display:inline-block;margin-right:9px}.name{display:block;font-size:15px}.small{font-size:13px;color:var(--muted)}.badge{font-size:13px;display:block;margin-top:8px;color:var(--muted)}.end{padding:0 14px}.end strong{font-size:23px;display:block}.end small{display:block}.chart-scroll{overflow:auto}svg{width:100%;display:block;font-family:inherit}svg text{font-size:15px;fill:var(--ink)}svg .day,svg .zero{font-size:12px;fill:#596866}svg .negative{fill:#ae392f;font-weight:700}svg .bound{font-size:13px}svg g[role=button]{cursor:pointer}svg g:focus{outline:none}svg g:focus rect{stroke:#b46a00;stroke-width:3}.note{font-size:14px;color:var(--muted)}.evidence{background:#e7efeb;padding:22px;margin-top:28px}.controls{display:flex;gap:14px;align-items:center;flex-wrap:wrap}.formula{font-family:Consolas,"Microsoft YaHei",monospace;font-size:13px;overflow-wrap:anywhere}.formula span{display:block;margin:4px 0}.table-scroll{overflow:auto}table{width:100%;border-collapse:collapse;font-size:14px;margin:20px 0}caption{text-align:left;font-weight:700;margin:8px 0}th,td{padding:9px;border-bottom:1px solid #cbd6d0;text-align:right}th:first-child,td:first-child{text-align:left}thead{background:#e7ede8}details{margin:20px 0}summary{cursor:pointer;font-weight:700}footer{margin-top:30px;border-top:1px solid #b8c4bf;padding-top:14px;font-size:13px;color:var(--muted);overflow-wrap:anywhere}.print-ledgers{display:none}
@media screen and (max-width:1100px){main{padding:24px 18px}.chart-scroll{overflow:visible}.charthead{display:block}.charthead>span:not(:nth-child(2)){display:none}.chartrow{width:100%;grid-template-columns:minmax(0,1fr) 180px}.chartrow .identity{grid-column:1;grid-row:1}.chartrow svg{grid-column:1/-1;grid-row:2;min-width:0}.chartrow .end{grid-column:2;grid-row:1;text-align:right}h1{font-size:28px}}
.badge.risk{color:#ae392f}.badge.unknown{color:#85631d}.badge.ok{color:#286c70}@page{size:A4 landscape;margin:12mm}
@media print{body{background:white;font-size:11px}main{max-width:none;padding:0}h1{font-size:24px}.lead{font-size:14px}.toolbar,.evidence,details{display:none!important}.charthead,.chartrow{width:100%;grid-template-columns:180px minmax(480px,1fr) 110px}.chartrow{break-inside:avoid;padding:0}.chart-scroll{overflow:visible}.name{font-size:11px}.identity{padding:4px 6px}.sku{font-size:18px}.end strong{font-size:18px}.print-ledgers{display:block}.print-ledgers section{break-before:page}.print-ledgers table{font-size:12px}.print-ledgers .formula{font-size:12px}.chartrow.selected{outline:none}*{print-color-adjust:exact}}
`;
const ledgerAll=model.map(s=>`<section>${ledger(s)}</section>`).join('');
const rows=ordered.map(s=>`<article class="chartrow" id="row-${esc(s.id)}"><div class="identity"><span class="sku">${esc(s.id)}</span><span class="small">初始 ${n(s.initial)} ${esc(data.unit)}</span><span class="name">${esc(s.name)}</span><span class="badge ${s.first!==null?'risk':s.unknown?'unknown':'ok'}">${esc(status(s))}</span></div>${plot(s)}<div class="end"><span class="small">第7日余额</span><strong>${n(s.end)}</strong><small>${s.unknown?'完整期最低值未知':`全期最低 ${n(s.min)}`}</small></div></article>`).join('');
const embedded=JSON.stringify({data,model}).replace(/</g,'\\u003c');
const script=`
const {data,model}=JSON.parse(document.getElementById('payload').textContent);
const sku=document.getElementById('sku'),day=document.getElementById('day'),panel=document.getElementById('detail');
const fmt=v=>v===null?'未知':String(v);let sourceEl=null;
function show(id,d,origin){
 sku.value=id;day.value=String(d);sourceEl=origin||sourceEl;
 document.querySelectorAll('.chartrow').forEach(e=>e.classList.toggle('selected',e.id==='row-'+id));
 const s=model.find(s=>s.id===id),r=s.rows[d-1];panel.replaceChildren();
 function p(t,tag='p'){const el=document.createElement(tag);el.textContent=t;panel.append(el);}
 p(id+' · '+s.name+' / 第'+d+'日','h3');
 p('当日到货 '+fmt(r.arrival)+' '+data.unit+'；当日计划需求 '+fmt(r.demand)+' '+data.unit+'。到货先于需求计入。');
 p('累计供需余额 = '+fmt(s.initial)+' + ('+s.arrivals.slice(0,d).map(fmt).join(' + ')+') − ('+s.demand.slice(0,d).map(fmt).join(' + ')+') = '+fmt(r.balance)+' '+data.unit);
 if(r.balance!==null)p(r.balance<0?'此时存在 '+fmt(-r.balance)+' '+data.unit+' 未覆盖缺口/积欠，不是实际负库存。':'此日累计余额非负；不代表全期没有缺口。');
 else p('依赖未知项：'+(r.missingD.length?'第'+r.missingD.join('、')+'日需求':'')+(r.missingA.length?'；第'+r.missingA.join('、')+'日到货':'')+'。'+(r.upper!==null?'未知需求为非负量，余额 ≤ '+fmt(r.upper)+' '+data.unit+'；没有有限下界，不能用此上界断言充足。':'不输出精确累计值或单侧边界。'));
}
document.querySelectorAll('svg g[role=button]').forEach(el=>{
 el.addEventListener('click',()=>{show(el.dataset.sku,+el.dataset.day,el);document.getElementById('detail').scrollIntoView({block:'nearest'});});
 el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show(el.dataset.sku,+el.dataset.day,el);document.getElementById('detail').scrollIntoView({block:'nearest'});}if(e.key==='Escape')clear();});
});
sku.onchange=day.onchange=()=>show(sku.value,+day.value);
function clear(){document.querySelectorAll('.chartrow').forEach(e=>e.classList.remove('selected'));panel.textContent='已返回全景。选择SKU与日序，或点选图上标记核对。';if(sourceEl){sourceEl.focus();sourceEl=null;}}
document.getElementById('clear').onclick=clear;
document.getElementById('print').onclick=()=>window.print();
document.getElementById('download').onclick=()=>{const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='source.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
const initialTarget=[...model].sort((a,b)=>(a.first??99)-(b.first??99)||Number(b.unknown)-Number(a.unknown))[0];show(initialTarget.id,initialTarget.first??initialTarget.rows.find(r=>r.balance===null)?.day??1);
`;
const sha=crypto.createHash('sha256').update(raw).digest('hex');
function html(staticMode=false){const displayRows=staticMode?rows.replaceAll(' tabindex="0" role="button"',''):rows;return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>7日累计供需余额核查</title><style>${css}${staticMode?'.print-ledgers{display:block}.evidence,details,.toolbar{display:none}':''}</style><main><header><div class="eyebrow">${data.synthetic?'合成数据 · 非真实业务预测':'输入数据 · 来源需核实'} / 日序 1–7 / 单位：${esc(data.unit)}</div><h1>${esc(headline)}</h1><p class="lead">${esc(sub)}</p><p class="definition">累计供需余额 = 初始库存 + 截至当日到货 − 累计计划需求。每日到货先于当日需求计入。负值是未覆盖缺口/积欠，不是实际负库存；按计划发生，不推断概率、成本或最优采购。</p></header>
<nav class="toolbar" aria-label="导出"><button id="download">下载全量源数据 JSON</button><button id="print">打印 / 另存 PDF（全量）</button><a class="action" href="static.html">打开静态全量版</a></nav>
<h2>看整段路径，而不只看期末</h2><p class="note">已知缺口按首次日序优先，其次待判断对象。共享纵轴，虚线为零；所有日终读数直接标注。未知区留空且不连线，上界不是估计值。</p>
<div class="chart-scroll" role="region" aria-label="SKU七日累计余额图，可横向滚动" tabindex="0"><div class="charthead"><span>SKU / 初始库存</span><span>累计供需余额（${esc(data.unit)}） · 共享范围 ${n(low)} 至 ${n(high)}</span><span>期末与最低</span></div>${displayRows}</div>
<p class="note">浅灰框 = 累计值未知。只有非负需求未知时，标注余额上界（≤），无有限下界；后续需求即使已知，也不能恢复精确累计值。全期无缺口仅指给定计划每日可算且余额均非负。</p>
<section class="evidence"><h2>定位一天，核对来路</h2><p class="small">点选日点，或用 Tab / Enter 操作；也可选择SKU与日序。返回不会筛掉其他SKU。</p><div class="controls"><label>SKU <select id="sku">${model.map(s=>`<option value="${esc(s.id)}">${esc(s.id+' '+s.name)}</option>`).join('')}</select></label><label>日序 <select id="day">${data.days.map(d=>`<option value="${d}">第${d}日</option>`).join('')}</select></label><button id="clear">返回全景 / 清除定位</button></div><div id="detail" aria-live="polite"></div></section>
<details><summary>展开全部源值与逐日累计公式</summary><div class="table-scroll">${ledgerAll}</div></details><div class="print-ledgers">${ledgerAll}</div><footer>源输入 SHA-256：${sha}<br>全量导出与静态版同源。null 保留为未知，不补零；不自动作采购决定。日序不是实际日期。</footer></main>${staticMode?'':`<script id="payload" type="application/json">${embedded}</script><script>${script}</script>`}</html>`}
fs.writeFileSync(path.join(out,'reviewed.html'),html());
fs.writeFileSync(path.join(out,'static.html'),html(true));
fs.writeFileSync(path.join(out,'derived.json'),JSON.stringify({sourceSha256:sha,domain:[low,high],model},null,2));
console.log(JSON.stringify({headline,sub,balances:model.map(s=>({id:s.id,balance:s.rows.map(r=>r.balance),upper:s.rows.map(r=>r.upper)}))},null,2));

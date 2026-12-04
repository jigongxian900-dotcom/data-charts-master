'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {draw,select,names,fmt,esc}=require('./common-charts.cjs');
const shapes=require('./build_evidence_shapes.cjs');
const dir=path.join(__dirname,'../examples/common-charts');
const asset=name=>fs.readFileSync(path.join(__dirname,'../assets',name),'utf8');
const pct=(n,d)=>100*n/d;
function plot(d){
 const id=select(d), own=['funnel','ring'].includes(id);
 const interactive=['trace','fan','clock','paired','stack','tree','boxplot','candles','stream','scatter'].includes(id);
 const labels=d.labels?.join(' / '), caption=[labels,d.unit].filter(Boolean).join(' · ');
 const legend=['paired','stack','stream'].includes(id)?'<div class="series-key">'+(d.labels||['甲','乙']).map((l,i)=>'<span style="--swatch:'+ (id==='stream'?['#aa412c','#526e91','#b1945d','#537668','#83697d','#959aa3'][i%6]:['#526e91','#aa412c'][i])+'">'+esc(l)+'</span>').join('')+esc(d.unit||'')+'</div>':'';
 return `<div class="plot form-${id}" data-form="${id}">${legend||'<div class="unit">'+esc(caption)+'</div>'}${draw(d)}${own?'':`<div class="controls"><output aria-live="polite" data-initial="${interactive?'点选图中记录查看读数':''}">${interactive?'点选图中记录查看读数':''}</output><button type="button" class="replay">重看 ↻</button></div>`}</div>`;
}
function page(title,scope,body,data){
 const encoded=JSON.stringify(data).replace(/</g,'\\u003c');
 return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} · 见数</title><style>${shapes.style}\n${asset('common-charts.css')}</style></head><body><main><header class="mast"><span>见数 / Jee Charts</span><small>${esc(scope)}</small></header>${body}</main><script type="application/json" id="source">${encoded}</script><script>${asset('evidence-timeline.js')}\n${shapes.motion}\n${asset('common-charts.js')}</script></body></html>`;
}
function report(d){
 const {counts,labels,metric,object,measure,unit}=d;
 assert.ok(counts.length && labels.length===2 && new Set(counts.map(r=>r[0])).size===counts.length);
 for(const row of counts) assert.ok(row.length===5&&row.slice(1).every(v=>Number.isSafeInteger(v)&&v>=0),'每格填写成功数和其余数；缺报不可填零');
 const rows=counts.map(([name,a,x,b,y])=>({name,a,b,n:a+x,m:b+y}));
 const total=k=>rows.reduce((s,r)=>s+r[k],0);
 const n=total('n'),m=total('m'),a=total('a'),b=total('b');
 assert.ok(n>0&&m>0,'总体比较需要两个正分母');
 const ra=pct(a,n),rb=pct(b,m),gap=ra-rb,leader=gap>=0?0:1,other=1-leader;
 const complete=rows.filter(r=>r.n&&r.m),flip=complete.filter(r=>(r.a/r.n-r.b/r.m)*gap<0).length;
 const threshold=(a+b)/(n+m),low=rows.filter(r=>r.n+r.m && (r.a+r.b)/(r.n+r.m)<threshold);
 const mix=[pct(low.reduce((s,r)=>s+r.n,0),n),pct(low.reduce((s,r)=>s+r.m,0),m)];
 const main={question:'两组总体'+metric,unit:'%',categories:[[labels[0],ra],[labels[1],rb]],seriesOrder:true};
 const pairs={question:'同一'+object+'内的'+metric,labels,unit:'%',pairs:complete.map(r=>[r.name,pct(r.a,r.n),pct(r.b,r.m)])};
 const volume={question:'各'+object+'收到多少'+measure,labels,unit,partsOfWhole:true,pairs:rows.map(r=>[r.name,r.n,r.m])};
 const within=gap===0?'两组总体持平':flip+' 个'+object+'的'+labels[other]+metric+'更高';
 const clarify='在两组都有'+measure+'记录的 '+complete.length+' 个'+object+'中比较。';
 const chapter=(title,copy,view)=>`<section class="chapter"><div><h2>${esc(title)}</h2><p>${esc(copy)}</p></div>${plot(view)}</section>`;
 const body=`<h1>${esc(d.title)}</h1><p class="lead">${esc('共 '+fmt(n+m)+' '+unit+'。'+labels[0]+fmt(n)+unit+d.measure+'，'+fmt(a)+unit+d.success+'。'+labels[1]+fmt(m)+unit+d.measure+'，'+fmt(b)+unit+d.success+'。')}</p>
 <section class="spread"><div><div class="number">${fmt(Math.abs(gap))}<small>个百分点</small></div><p class="summary">${esc(gap===0?'两组总体'+metric+'持平':labels[leader]+'总体'+metric+'高于'+labels[other])}</p></div>${plot(main)}</section>
 ${complete.length?chapter(within,clarify,pairs):''}
 ${chapter(measure+'流向了哪些'+object+'？','总体'+metric+'为 '+fmt(threshold*100)+'%。'+labels[0]+measure+'中，'+fmt(mix[0])+'% 投向低于这个水平的'+object+'。'+labels[1]+'的这一比例为 '+fmt(mix[1])+'%。',volume)}
 <footer class="foot">${esc(d.method)} <a href="${esc(/^https?:\/\//.test(d.url)?d.url:'#')}">${esc(d.source)}</a></footer>`;
 return page(d.title,d.scope,body,d);
}
if(require.main===module){
 const [input,out]=process.argv.slice(2);
 assert.ok(input&&out,'node scripts/build_common_report.cjs input.json output.html');
 const data=JSON.parse(fs.readFileSync(input,'utf8'));
 let result;
 if(Array.isArray(data)){
   assert.equal(path.resolve(out),path.join(dir,'index.html'),'常用图请从 catalog.html 进入。');
   require('./build_catalog_supplements.cjs');
   return;
 }
 else if(data.counts) result=report(data);
 else {
   const views=data.observations||[data];
   const title=data.title||data.question||'数据简报';
   const parts=views.map(d=>'<section class="chapter"><h2>'+esc(d.question||names[select(d)])+'</h2>'+plot(d)+'</section>').join('');
   result=page(title,data.scope||'', '<h1>'+esc(title)+'</h1>'+parts+'<footer class="foot">'+esc(data.source||'')+'</footer>',data);
 }
 fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,result);
}
module.exports={report,plot};

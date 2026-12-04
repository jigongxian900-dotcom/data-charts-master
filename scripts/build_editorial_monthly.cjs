'use strict';

const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

const assets=path.join(__dirname,'../assets');
const styleBook=require('../assets/brief-styles.json');
const barShapes=new Set(Object.values(styleBook.styles).map(style=>style.barShape));
const nf=new Intl.NumberFormat('zh-CN');
const n=value=>nf.format(value);
const signed=value=>(value>0?'+':value<0?'−':'')+n(Math.abs(value));
const pct=value=>value.toFixed(1)+'%';
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mon=value=>value+' 月';
const text=(x,y,content,cls,anchor='start')=>'<text x="'+x+'" y="'+y+'" class="'+cls+'" text-anchor="'+anchor+'">'+esc(content)+'</text>';

function verify(input){
  for(const name of ['subject','metric','measure','unit'])assert.ok(typeof input[name]==='string'&&input[name].trim(),name);
  assert.ok(Number.isInteger(input.priorYear)&&input.priorYear>=1900&&input.currentYear===input.priorYear+1,'Consecutive calendar years are required');
  assert.ok(Array.isArray(input.months)&&input.months.length>=2&&input.months.length<=12,'Supply 2–12 matched months');
  const pair=input.months.map(([month,prior,current],i)=>{
    assert.ok(month===i+1&&[prior,current].every(v=>Number.isSafeInteger(v)&&v>=0),'Align months from January with complete nonnegative integer observations');
    return {month,prior,current,delta:current-prior};
  });
  assert.ok(input.source&&typeof input.source.label==='string'&&input.source.label.trim()&&/^https:\/\//.test(input.source.url),'Source label and HTTPS address required');
  const date=input.source.date;
  assert.ok(typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date,'Supply the actual release date');
  const sum=key=>pair.reduce((total,row)=>total+row[key],0);
  const actual=[sum('prior'),sum('current')];
  const total=input.reportedYtd===undefined?actual:[input.reportedYtd[input.priorYear],input.reportedYtd[input.currentYear]];
  assert.ok([...actual,...total].every(v=>Number.isSafeInteger(v)&&v>=0),'Invalid or missing matching-window total');
  return {pair,total,actual};
}

function compare(input){
  const {pair,total,actual}=verify(input);
  const high=Math.max(...pair.map(row=>row.current));
  const highRows=pair.filter(row=>row.current===high);
  const deltaValues=pair.map(row=>row.delta);
  const mostPositive=Math.max(...deltaValues);
  const largest=mostPositive>0?mostPositive:Math.min(...deltaValues);
  const gainRows=pair.filter(row=>row.delta===largest);
  const [peak,gain]=[highRows[0],gainRows[0]];
  const net=total[1]-total[0];
  const share=largest>0&&net>=largest&&pair.every(row=>row.delta>=0)?100*largest/net:null;
  const rate=total[0]>0?100*net/total[0]:null;
  const end=pair.at(-1).month;
  const labels=rows=>rows.length===pair.length?'各月':rows.length>3?mon(rows[0].month)+'等 '+rows.length+' 个月':rows.map(row=>mon(row.month)).join('、');
  const uniquePeaks=largest!==0&&highRows.length===1&&gainRows.length===1;
  const both=uniquePeaks&&peak.month===gain.month;
  const layout=uniquePeaks?(both?'one-month':'two-months'):'overview';
  const volume=highRows.length===pair.length?'各月'+input.metric+'相同':labels(highRows)+input.metric+(highRows.length>1?'并列最高':'最高');
  const change=largest===0?'各月同比持平':gainRows.length===pair.length?(largest>0?'各月增量相同':'各月降幅相同'):
    labels(gainRows)+(largest>0?'同比增量最大':'同比降幅最大');
  const title=both?[volume,largest>0?'同比增量也最大':'同比降幅也最大']:[volume,change];
  const amount=labels(highRows)+input.metric+'达 '+n(high)+' '+input.unit+'。';
  const reference=largest>0?'比上年同月多 '+n(largest):'比上年同月少 '+n(Math.abs(largest));
  const difference=largest===0?'各月与上年同月持平。':labels(gainRows)+reference+' '+input.unit+
    (share===null?'。':'，'+(gainRows.length>1?'每月':'')+'约占 1–'+end+' 月净增量的 '+pct(share)+'。');
  const rounded=(actual[1]-actual[0])!==net;
  const levels=pair.flatMap(row=>[row.prior,row.current]);
  const low=Math.min(...levels),highValue=Math.max(...levels);
  const mode=low<highValue&&highValue-low<=highValue*.2?'lines':'columns';
  return {pair,total,net,rate,share,peak,gain,title,amount,difference,end,rounded,actual,mode,layout,low,highValue,
    levelUnique:highRows.length===1,changeUnique:largest!==0&&gainRows.length===1};
}

function column(shape,left,tip,width,zero,role){
  if(tip===zero)return '';
  const center=left+width/2;
  const right=left+width;
  const height=Math.abs(tip-zero);
  const sign=Math.sign(zero-tip);
  const radius=Math.min(width/2,height,8);
  let glyph;
  if(shape==='rounded'){
    const shoulder=tip+radius*sign;
    glyph='<path class="bar-face" d="M '+left+' '+zero+' V '+shoulder+' Q '+left+' '+tip+' '+(left+radius)+' '+tip+
      ' H '+(right-radius)+' Q '+right+' '+tip+' '+right+' '+shoulder+' V '+zero+' Z"/>';
  }else if(shape==='rail'){
    glyph='<path class="bar-rail" d="M '+(left+5)+' '+zero+' V '+tip+' M '+(right-5)+' '+zero+' V '+tip+'"/>';
  }else if(shape==='stem'){
    glyph='<path class="bar-rail" d="M '+center+' '+zero+' V '+tip+'"/><circle class="bar-tip" cx="'+center+'" cy="'+tip+'" r="'+Math.min(4.3,width/3,height/2)+'"/>';
  }else{
    const inset=shape==='wide'?-width*.13:0;
    glyph='<rect class="'+(shape==='outline'?'bar-outline':'bar-face')+'" x="'+(left+inset)+'" y="'+Math.min(tip,zero)+'" width="'+(width-2*inset)+'" height="'+height+'"/>';
  }
  return '<g class="bar '+role+'" data-value-y="'+tip+'" data-zero-y="'+zero+'">'+glyph+'</g>';
}

function plot(input,model,shape){
  const {pair,peak,gain,mode,low,highValue,layout,levelUnique,changeUnique}=model;
  const isLine=mode==='lines';
  const upperExtra=layout==='one-month'?110:0;
  const lowerExtra=layout==='one-month'?31:0;
  const xStart=98,xEnd=1138,base=229+upperExtra,top=42,plotEnd=391+upperExtra+lowerExtra;
  const anchor=isLine?(highValue-low)/2:highValue;
  const step=anchor>0?10**Math.floor(Math.log10(anchor)):1;
  const floor=isLine?Math.max(0,Math.floor(low/step)*step-step):0;
  const cap=Math.max(1,Math.ceil(highValue/step)*step+(isLine?step:0));
  const y=value=>base-(base-top)*(value-floor)/(cap-floor);
  const unitWidth=(xEnd-xStart)/pair.length;
  const w=Math.min(28,unitWidth*.24);
  const maxSpan=Math.max(1,...pair.map(row=>Math.abs(row.delta)));
  const mixed=pair.some(row=>row.delta<0);
  const zero=(mixed?334:366)+upperExtra+lowerExtra;
  const dScale=((mixed?25:57)+lowerExtra)/maxSpan;
  const tickTarget=maxSpan*.54;
  const tickStep=10**Math.floor(Math.log10(tickTarget));
  const deltaTick=Math.max(1,Math.round(tickTarget/tickStep)*tickStep);
  const deltaScale=(deltaTick>=maxSpan?[0]:mixed?[-deltaTick,0,deltaTick]:[0,deltaTick]).map(value=>{
    const py=zero-value*dScale;
    return '<path class="tick" d="M 86 '+py+' h 8"/>'+text(79,py+4,signed(value),'axis-type','end');
  }).join('');
  const separator='<path class="partition" d="M 0 '+(283+upperExtra)+' H '+xEnd+'"/>';
  const scale=[floor,(cap+floor)/2,cap].map(value=>{
    const py=y(value);
    return '<path class="tick" d="M 86 '+py+' h 8"/>'+text(79,py+4,n(value),'axis-type','end');
  }).join('');
  const xAt=month=>xStart+(month-.5)*unitWidth;
  const lines=isLine?['prior','current'].map(key=>'<path class="series '+key+'-line" d="'+pair.map((row,i)=>
    (i?' L ':'M ')+xAt(row.month)+' '+y(row[key])).join('')+'"/>').join(''):'';
  const shapes=pair.map(row=>{
    const x=xAt(row.month);
    const isPeak=levelUnique&&row.month===peak.month;
    const isGain=changeUnique&&row.month===gain.month;
    const lp=x-6-w,rp=x+6;
    const y1=y(row.prior),y2=y(row.current);
    const deltaTip=zero-row.delta*dScale;
    const hDelta=Math.abs(row.delta)*dScale;
    const rect=(x1,y1,width,height,cls)=>'<rect x="'+x1+'" y="'+y1+'" width="'+width+'" height="'+height+'" class="'+cls+'"/>';
    const capLine=(x1,y1,width)=>'<path class="cap" d="M '+x1+' '+y1+' h '+width+'"/>';
    const dot=(yy,cls)=>'<circle class="'+cls+'" cx="'+x+'" cy="'+yy+'" r="3.5"/>';
    let marks=isLine?dot(y1,'prior-dot')+dot(y2,isPeak?'current-dot level-peak':'current-dot')+capLine(x-7,y2,14):
      column(shape,lp,y1,w,base,'prior')+column(shape,rp,y2,w,base,'current');
    marks+=text(x,255+upperExtra,mon(row.month),'month-type','middle');
    marks+=column(shape,x-w*.58,deltaTip,w*1.16,zero,isGain?'emphasis-delta':'delta');
    if((isPeak||isGain)&&!isLine){
      const labelY=Math.max(22,Math.min(y1,y2)-14-(isGain&&!isPeak&&Math.abs(peak.month-gain.month)===1?21:0));
      marks+='<text x="'+x+'" y="'+labelY+'" text-anchor="middle" class="compare-number'+(isPeak?' pair-peak':'')+'">'+
        '<tspan class="comparison-prior">'+n(row.prior)+'</tspan> → <tspan class="comparison-current">'+n(row.current)+'</tspan></text>';
    }
    if(isLine&&(isPeak||isGain)){
      marks+=text(x-5,Math.max(20,y2-12),n(row.current),isPeak?'peak-number':'compare-number','middle');
      marks+=text(x-5,Math.min(base-5,y1+23),n(row.prior),'baseline-number','middle');
    }
    if(isGain||(isPeak&&layout==='two-months')){
      const labelY=row.delta<0?Math.min(plotEnd-3,zero+hDelta+15):deltaTip-7;
      marks+=text(x,labelY,signed(row.delta),isGain?'delta-number':'secondary-delta-number','middle');
    }
    const bracketX=isLine?x+13:rp+w+8;
    const min=Math.min(y1,y2),max=Math.max(y1,y2);
    const bracket='<path class="focus-bracket" vector-effect="non-scaling-stroke" pathLength="1" d="M '+(bracketX-4)+' '+max+' H '+bracketX+' V '+min+' h -4"/>';
    const active=row.month===gain.month?' is-active':'';
    const cue='<circle class="level-cue" cx="'+(isLine?x:rp+w/2)+'" cy="'+y2+'" r="13"/>';
    const deltaReveal=column(shape,x-w*.58,deltaTip,w*1.16,zero,'delta-cue'+(row.delta<0?' negative':''));
    const readout=mon(row.month)+'，'+input.priorYear+' 年 '+n(row.prior)+'，'+input.currentYear+' 年 '+n(row.current)+'，同比 '+signed(row.delta)+' '+input.unit;
    return '<g class="month-mark'+active+'" data-month="'+row.month+'" role="button" tabindex="0" aria-label="'+esc(readout)+'">'+marks+bracket+cue+deltaReveal+rect(x-unitWidth/2+1,18,unitWidth-2,plotEnd-18,'hit')+'</g>';
  }).join('');
  const activeX=xAt(gain.month)-unitWidth/2+1;
  const splitAt=283+upperExtra;
  const tint='<rect class="focus-tint focus-level" x="'+activeX+'" y="18" width="'+(unitWidth-2)+'" height="'+(splitAt-18)+'"/>'+
    '<rect class="focus-tint focus-delta" x="'+activeX+'" y="'+splitAt+'" width="'+(unitWidth-2)+'" height="'+(plotEnd-splitAt)+'"/>';
  return '<svg viewBox="0 0 1166 '+plotEnd+'" role="group" aria-label="'+esc(
    input.priorYear+' 与 '+input.currentYear+' 年各月'+input.measure+'。'+model.amount+model.difference
  )+'" data-x-start="'+xStart+'" data-month-width="'+unitWidth+'">'+tint+separator+scale+deltaScale+text(5,(mixed?295:302)+upperExtra,'同比差额 · '+input.unit,'track-title')+
    '<path class="baseline" d="M '+xStart+' '+base+' H '+xEnd+' M '+xStart+' '+zero+' H '+xEnd+'"/>'+lines+shapes+'</svg>';
}

function peakStudy(input,{pair,peak,gain,highValue,low,mode,amount,difference}){
  const x0=76,x1=844,top=53,base=225,lowerTop=300,lowerEnd=380;
  const step=(x1-x0)/(pair.length-1);
  const x=month=>x0+(month-1)*step;
  const tick=10**Math.floor(Math.log10(Math.max(1,mode==='lines'?(highValue-low)/2:highValue)));
  const min=mode==='lines'?Math.max(0,Math.floor(low/tick)*tick-tick):0;
  const max=Math.max(1,Math.ceil(highValue/tick)*tick+(mode==='lines'?tick:0));
  const y=value=>base-(base-top)*(value-min)/(max-min);
  const deltaMin=Math.min(0,...pair.map(row=>row.delta));
  const deltaMax=Math.max(0,...pair.map(row=>row.delta));
  const dy=value=>lowerEnd-(lowerEnd-lowerTop)*(value-deltaMin)/(deltaMax-deltaMin);
  const zero=dy(0);
  const points=(key,rows)=>rows.map((row,i)=>(i?' L ':'M ')+x(row.month)+' '+y(row[key])).join('');
  const series=['prior','current'].map(key=>'<path class="study-line '+key+'-line" d="'+points(key,pair)+'"/>').join('');
  const run='<path class="study-trace" pathLength="1" d="'+points('current',pair.slice(0,peak.month))+'"/>';
  const axes='<path class="study-axis" d="M '+x0+' '+base+' H '+x1+' M '+x0+' '+zero+' H '+x1+'"/>'+
    [min,(min+max)/2,max].map(value=>text(x0-15,y(value)+5,n(value),'axis-type','end')).join('')+
    text(x0-15,zero+5,'0','axis-type','end');
  const marks=pair.map(row=>{
    const at=x(row.month),previous=y(row.prior),current=y(row.current),end=dy(row.delta);
    const main=row.month===peak.month,change=row.month===gain.month;
    const tip=(yy,cls,r=4)=>'<circle class="'+cls+'" cx="'+at+'" cy="'+yy+'" r="'+r+'"/>';
    const label=mon(row.month)+'，'+input.priorYear+' 年 '+n(row.prior)+'，'+input.currentYear+' 年 '+n(row.current)+'，同比 '+signed(row.delta)+' '+input.unit;
    const startX=row.month===1?at-26:at-step/2;
    const stopX=row.month===pair.length?at+26:at+step/2;
    const stem='<path class="study-delta" d="M '+at+' '+zero+' V '+end+'"/>';
    const cue='<path class="study-gap" pathLength="1" d="M '+(at-6)+' '+previous+' h 12 M '+at+' '+previous+' V '+current+' M '+(at-6)+' '+current+' h 12"/>';
    const guide='<path class="study-guide" pathLength="1" d="M '+at+' '+Math.max(previous,current)+' V '+end+'"/>';
    const amountLabel=main?text(at,current-17,n(row.current),'study-peak-label','middle'):'';
    const deltaLabel=change?text(at,end+(row.delta<0?24:-13),signed(row.delta),'study-gain-label','middle'):'';
    return '<g class="month-mark'+(main?' study-peak':'')+(change?' study-gain':'')+'" data-month="'+row.month+
      '" role="button" tabindex="0" aria-label="'+esc(label)+'">'+stem+tip(end,'study-delta-tip',3.5)+
      tip(previous,'study-prior')+tip(current,'study-current',main?6:4)+cue+guide+
      tip(current,'study-level-cue',11)+tip(end,'study-delta-cue',10)+
      amountLabel+deltaLabel+text(at,264,mon(row.month),'study-month','middle')+
      '<rect class="hit" x="'+startX+'" y="29" width="'+(stopX-startX)+'" height="385"/></g>';
  }).join('');
  return '<svg viewBox="0 0 883 422" role="group" aria-label="'+esc(amount+difference)+'">'+
    text(x0,16,input.unit,'axis-type')+text(x0,297,'同比差额','study-subtitle','end')+axes+series+run+marks+'</svg>';
}

function build(input){
  const model=compare(input);
  const {pair,total,net,rate,share,peak,gain,title,amount,difference,end,rounded,layout}=model;
  const styleId=input.style??styleBook.defaults[layout];
  assert.ok(typeof styleId==='string'&&Object.hasOwn(styleBook.styles,styleId),'Unknown brief style '+styleId);
  const style=styleBook.styles[styleId];
  const shape=input.barShape??style.barShape;
  assert.ok(barShapes.has(shape),'Unknown bar shape '+shape);
  const study=layout==='two-months'&&input.style===undefined&&input.barShape===undefined;
  const colors=study?styleBook.peakStudy:style.colors;
  const tokens=Object.entries(colors).map(([name,color])=>'--'+name+':'+color).join(';');
  const period='1–'+end+' 月';
  const headline=title.map(part=>'<span>'+esc(part)+'</span>').join(' ');
  const headlineNumber=rate===null?signed(net):(rate>0?'+':rate<0?'−':'')+pct(Math.abs(rate));
  const note=input.source.displayNote??(rounded?'累计采用发布值，月值独立取整。':input.source.note||'');
  const units=esc(input.unit);
  const change=net===0?'与上年同期持平':(net<0?'比上年同期少 ':'比上年同期多 ')+n(Math.abs(net))+' '+input.unit;
  const windowChange=change+(rate===null||net===0?'':'（'+headlineNumber+'）');
  const state=JSON.stringify({pair,peak:peak.month,gain:gain.month,unit:input.unit}).replaceAll('<','\\u003c');
  const chart='<figure data-mode="'+(study?'lines':model.mode)+'"><figcaption><div class="chart-key">'+(study?'':'<span>'+units+'</span>')+'<span><i class="key previous"></i>'+input.priorYear+' 年</span><span><i class="key present"></i>'+input.currentYear+' 年</span></div>'+
    '<button type="button" id="play"'+(layout==='overview'?' hidden':'')+'><span aria-hidden="true">▷</span> 播放</button></figcaption><div class="plot-scroller">'+(study?peakStudy(input,model):plot(input,model,shape))+'</div><output id="readout" aria-live="polite" hidden></output></figure>';
  const cumulative='<p class="window-total"><span>'+period+'累计</span><span>'+input.priorYear+' 年 <b>'+n(total[0])+'</b> → '+input.currentYear+' 年 <b>'+n(total[1])+'</b> '+units+'</span><span class="window-change">'+esc(windowChange)+'</span></p>';
  const contribution=share===null?'':pct(share);
  const gainRate=gain.prior>0?(gain.delta>0?'+':'−')+pct(Math.abs(100*gain.delta/gain.prior)):'';
  const focus=layout==='one-month'?'<section class="focus-layout"><div class="focus-lead"><h1>'+headline+'</h1><p class="focus-value" data-proof="level"><strong>'+n(peak.current)+'</strong> <span>'+units+'</span></p>'+
    '<p class="focus-explanation">同比'+(gain.delta>0?'多 ':'少 ')+'<strong data-proof="delta">'+n(Math.abs(gain.delta))+' '+units+'</strong>'+
    (gainRate?' <span class="number-group">（'+gainRate+'）</span>':'')+(contribution?'。<span class="share-line">占'+period+'净增量的 <strong data-proof="share">'+contribution+'</strong>。</span>':'。')+'</p></div><div class="focus-chart">'+chart+'</div></section>'+cumulative:'';
  const split=layout==='two-months'?'<section class="split-intro"><h1>'+headline+'</h1><p class="split-explanation"><strong data-proof="level">'+mon(peak.month)+' '+n(peak.current)+' '+units+'</strong><span data-proof="delta">'+mon(gain.month)+(gain.delta>0?'比上年多 ':'比上年少 ')+n(Math.abs(gain.delta))+' '+units+(contribution?'，占同期净增量的 <strong data-proof="share">'+contribution+'</strong>':'')+'</span></p></section>'+chart+cumulative:'';
  const overview=layout==='overview'?'<section class="overview-intro"><h1>'+headline+'</h1><p class="summary">'+esc(amount+difference)+'</p></section>'+chart+cumulative:'';
  const studyPage=study?'<h1 class="study-title">'+headline+'</h1><section class="study-layout"><aside class="study-notes" aria-label="关键读数">'+
    '<section><h2>'+mon(peak.month)+'<span>'+esc(input.metric)+'最高</span></h2><p><b>'+n(peak.current)+'</b> '+units+'</p>'+
    '<p>'+input.priorYear+' 年同月 '+n(peak.prior)+'，同比 '+signed(peak.delta)+'</p></section>'+
    '<section><h2>'+mon(gain.month)+'<span>同比'+(gain.delta>0?'增量':'降幅')+'最大</span></h2><p><b>'+signed(gain.delta)+'</b> '+units+'</p>'+
    '<p>'+n(gain.prior)+' → '+n(gain.current)+(contribution?'，占同期净增量 '+contribution:'')+'</p></section></aside>'+
    chart+'</section>'+cumulative:'';
  return '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(input.subject+'｜'+title.join('，'))+
    '</title><style>'+fs.readFileSync(path.join(assets,'editorial-monthly.css'),'utf8')+'</style><body data-layout="'+layout+'" data-style="'+(study?'peak-study':styleId)+'" data-bar-shape="'+(study?'none':shape)+'" data-composition="'+(study?'peak-study':style.layout)+'" style="'+tokens+'"><main>'+
    '<header class="top"><strong>'+esc(input.subject)+'</strong><span>'+input.currentYear+' 年 '+period+' · '+esc(input.measure)+'</span></header>'+
    (studyPage||focus||split||overview)+
    '<footer><a href="'+esc(input.source.url)+'">'+esc(input.source.label)+'</a> <span>· '+esc(input.source.date)+'</span>'+(note?' <span>· '+esc(note)+'</span>':'')+'</footer>'+
    '</main><script type="application/json" id="monthly-data">'+state+'</script><script>'+
    fs.readFileSync(path.join(assets,'evidence-timeline.js'),'utf8')+'\n'+fs.readFileSync(path.join(assets,'editorial-monthly.js'),'utf8')+'</script></body></html>\n';
}

if(require.main===module){
  const [input,output]=process.argv.slice(2);
  assert.ok(input&&output,'node build_editorial_monthly.cjs data.json brief.html');
  fs.writeFileSync(output,build(JSON.parse(fs.readFileSync(input,'utf8').replace(/^\uFEFF/,''))));
}
module.exports={build,compare};

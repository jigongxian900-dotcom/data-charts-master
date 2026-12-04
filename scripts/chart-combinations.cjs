'use strict';

const assert = require('node:assert/strict');
const {n} = require('./editorial-charts.cjs');
const sum = values => values.reduce((total,value)=>total+value,0);
const named = value => typeof value==='string'&&value.trim().length>0;
const distinct = values => values.every(named)&&new Set(values).size===values.length;
const amount = value => typeof value==='number'&&Number.isFinite(value)&&value>=0;
const signed = value => (value>0?'+':value<0?'−':'')+n(Math.abs(value));
const headings={trend:'总量与走势',scale:'规模与排序',mix:'构成与集中',change:'变化与贡献',spread:'分布与相对走势'};
const contexts={
  trend:['scale','mix','change','spread'],
  scale:['mix','change','spread'],
  mix:['change','spread'],
  change:['spread'],
  spread:[]
};
const contextTasks={
  trend:{scale:'查看对象规模',mix:'查看份额由谁占据',change:'定位变化来自哪里',spread:'核对各对象是否同向'},
  scale:{mix:'查看对象在总体中的位置',change:'找出规模发生变化的对象',spread:'判断排名是否有阶段性'},
  mix:{change:'核对结构背后的原量增减',spread:'看分项在各期是稳定还是波动'},
  change:{spread:'判断两期变化在整段期间的位置'}
};

function validate(input){
  assert.ok(named(input?.title)&&named(input?.unit),'Name the subject and physical unit');
  assert.ok(input.measure===undefined||named(input.measure),'Use a short name for the additive measure');
  const {periods,groups,rows}=input;
  assert.ok(Array.isArray(periods)&&periods.length>=4&&periods.length<=16&&distinct(periods),'Provide 4–16 distinct, chronologically ordered equal-period labels');
  assert.ok(Array.isArray(groups)&&groups.length>=2&&groups.length<=6&&distinct(groups),'Provide 2–6 named mutually exclusive groups');
  assert.ok(Array.isArray(rows)&&rows.length===periods.length&&rows.every(row=>
    Array.isArray(row)&&row.length===groups.length&&row.every(v=>v===null||amount(v))),
    'Supply one finite nonnegative value or null per group and period');
  assert.ok(rows.flat().some(v=>v>0),'Supply at least one positive observation');
  assert.ok(Number.isFinite(sum(rows.flat())),'The additive total must be finite');
}

function readings(input) {
  validate(input);
  const {periods,groups,rows,unit}=input;
  const measure=input.measure||'合计';
  const complete=rows.every(row=>row.every(amount));
  const byPeriod=rows.map(row=>row.every(amount)?sum(row):null);
  const start=rows[0], end=rows.at(-1), before=byPeriod[0], after=byPeriod.at(-1);
  const lastLabel=periods.at(-1), firstLabel=periods[0];
  const toGroups=values=>groups.map((name,i)=>[name,values[i]]);
  const series=groups.map((name,i)=>[name,rows.map(row=>row[i])]);
  const byGroup=series.map(([,values])=>sum(values));
  const all=byPeriod.map((value,i)=>[periods[i],value]);
  const latest=toGroups(end);
  const views=[];
  function add(id,family,fact,title,claim,spec,priority=2) {
    views.push({id,family,fact,title,claim,priority,spec:{id,unit,title,...spec}});
  }
  if(byPeriod.filter(amount).length>=2){
    const use=all.filter(([,v])=>amount(v));
    const peak=use.reduce((a,b)=>a[1]>=b[1]?a:b);
    const claim=peak[0]+'的'+measure+(complete?'达到期内峰值 ':'为已齐报各期最高，达 ')+n(peak[1])+' '+unit+'。';
    const focus=periods.indexOf(peak[0]);
    const stops=[0,Math.floor(periods.length/4),Math.floor(periods.length/2),Math.floor(periods.length*.75),periods.length-1];
    const dateTicks=[...new Set([...stops.filter(i=>Math.abs(i-focus)>1||i===0||i===periods.length-1),focus])]
      .sort((a,b)=>a-b).map(i=>[i,periods[i]]);
    const timeline={data:all,labels:periods,dateTicks,focus:peak[0]};
    add('total-line','trend','period-total','各期合计走势',claim,{...timeline,kind:'line',endLabels:true},0);
    add('total-area','trend','period-total','各期合计面积',claim,{...timeline,kind:'area'},2);
    if(complete) add('total-columns','trend','period-total','各期合计逐期柱形',claim,{kind:'years',data:all,focus:peak[0]},1);
    const recent=all.slice(-8);
    if(recent.every(([,v])=>amount(v))) add('change-in-time','trend','time-change','总量与逐期增减',
      '末期较前一期 '+signed(recent.at(-1)[1]-recent.at(-2)[1])+' '+unit+'。',
      {kind:'trendDelta',data:recent},1);
  }
  if(after!==null){
    const top=latest.reduce((a,b)=>a[1]>=b[1]?a:b);
    const claim=lastLabel+'，'+top[0]+'为 '+n(top[1])+' '+unit+'，在分组中居首。';
    add('last-bars','scale','last-amount','末期各组规模',claim,{kind:'bar',data:latest,treatment:'direct'},0);
    add('last-lollipop','scale','last-amount','末期落点比较',claim,{kind:'lollipopRows',data:latest},1);
  }
  if(complete){
    const total=toGroups(byGroup), best=total.reduce((a,b)=>a[1]>=b[1]?a:b);
    const claim='全期内，'+best[0]+'合计 '+n(best[1])+' '+unit+'，在分组中居首。';
    add('period-ranking','scale','window-amount','全期各组排名',claim,{kind:'rankedColumns',data:total},0);
    add('period-register','scale','window-amount','全期各组精确读数',claim,{kind:'rankedTable',data:total},2);
  }
  if(after>0){
    const positive=latest.filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]);
    const focus=positive[0];
    const message=lastLabel+'，'+focus[0]+'占各组合计的 '+n(100*focus[1]/after)+'%。';
    if(positive.length>=2){
      add('latest-ring','mix','last-amount','末期构成环',message,{kind:'donut',data:positive},1);
      add('latest-strip','mix','last-amount','末期比例带',message,{kind:'shareStrip',data:positive},0);
    }
    if(positive.length>=3){
      const topTwo=positive.slice(0,2);
      add('latest-concentration','mix','last-amount','末期头部占比',
        '前两组合计占 '+n(100*sum(topTwo.map(([,v])=>v))/after)+'%。',
        {kind:'rankConcentration',data:topTwo,total:after,form:'cumulative-edge'},1);
    }
  }
  if(before>0&&after>0){
    const focus=latest.reduce((a,b)=>a[1]>=b[1]?a:b)[0], key=groups.indexOf(focus);
    const message=focus+'的份额从 '+n(100*start[key]/before)+'% 变为 '+n(100*end[key]/after)+'%。';
    add('share-movement','mix','share-endpoints','首末两期份额变化',message,
      {kind:'periodShares',labels:[firstLabel,lastLabel],totals:[before,after],unit:'%',data:groups.map((name,i)=>[name,start[i],end[i]])},0);
  }
  if(complete&&sum(byGroup)>0){
    const step=Math.ceil(periods.length/3);
    const windows=Array.from({length:Math.ceil(periods.length/step)},(_,i)=>[i*step,Math.min((i+1)*step,periods.length)]);
    const byAxis=groups.flatMap((label,i)=>windows.map(([from,to])=>
      [label,periods[from]+' 至 '+periods[to-1],sum(rows.slice(from,to).map(row=>row[i]))]))
      .filter(([, ,value])=>value>0);
    add('market-period-tree','mix','window-parts','分组与各期的嵌套构成',
      '块的面积对应分组及各期金额。全期合计 '+n(sum(byGroup))+' '+unit+'。',
      {kind:'tree',data:byAxis,compactLegend:true},2);
    add('area-by-market','mix','period-parts','各组随总量变化的绝对构成',
      '堆叠上沿为各组合计，末期合计 '+n(after)+' '+unit+'。',
      {kind:'stackArea',series,labels:periods,compactLegend:true},1);
  }
  if(before!==null&&after!==null){
    const changeRows=groups.map((name,i)=>[name,end[i]-start[i]]);
    const leader=changeRows.reduce((a,b)=>Math.abs(a[1])>=Math.abs(b[1])?a:b);
    const difference=after-before;
    const comparison=lastLabel+'较'+firstLabel+'，'+measure;
    const result=difference===0?comparison+'持平':comparison+(difference>0?'增加 ':'减少 ')+n(Math.abs(difference))+' '+unit;
    const claim=result+'。'+leader[0]+'变动幅度最大，为 '+signed(leader[1])+' '+unit+'。';
    const endpoints=groups.map((name,i)=>[name,start[i],end[i]]);
    add('paired-endpoints','change','raw-endpoints','首末原值同尺对照',claim,
      {kind:'paired',data:endpoints,labels:[firstLabel,lastLabel],delta:false},1);
    add('absolute-change','change','amount-delta','各组增加与减少',claim,
      {kind:'bar',signed:true,data:changeRows,context:firstLabel+'—'+lastLabel+' · '+unit,
        netChange:groups.includes('合计变化')?undefined:{label:'合计变化',before,after}},0);
    let mark=before;
    const bridge=changeRows.map(([label,delta])=>{
      const from=mark;mark+=delta;return [label,from,mark];
    });
    if(bridge.every(([,from,to])=>from>=0&&to>=0)) add('reconcile-waterfall','change','amount-delta','首末两期变化瀑布',claim,
      {kind:'waterfall',data:[[firstLabel,0,before],...bridge,[lastLabel,0,after]],wideWaterfall:true,sequence:true},1);
    if(start.every(v=>v>0)){
      const rates=groups.map((name,i)=>[name,100*(end[i]-start[i])/start[i]]);
      const leaderRate=rates.reduce((a,b)=>Math.abs(a[1])>=Math.abs(b[1])?a:b);
      add('relative-change','change','rate-delta','各组首末变幅',
        leaderRate[0]+'的相对变动幅度最大，为 '+signed(leaderRate[1])+'%。以各自首期作基准。',
        {kind:'growthCompare',measure:'relative',periods:[firstLabel,lastLabel],data:groups.map((name,i)=>[name,unit,start[i],end[i]])},1);
    }
  }
  const cells=groups.flatMap((label,i)=>periods.flatMap((period,j)=>rows[j][i]===null?[]:[[label,period,rows[j][i]]]));
  const topCell=cells.reduce((a,b)=>a[2]>=b[2]?a:b);
  add('period-matrix','spread','period-parts','各组各期的规模矩阵',
    topCell[0]+'在 '+topCell[1]+' 记录 '+n(topCell[2])+' '+unit+'，是矩阵最大值。',{kind:'heat',columns:periods,rows:groups,data:cells,treatment:'compact'},1);
  const percentile=(sorted,p)=>{
    const at=(sorted.length-1)*p, low=Math.floor(at);
    return sorted[low]+(sorted[Math.ceil(at)]-sorted[low])*(at-low);
  };
  if(complete){
    const distribution=series.map(([label,values])=>{
      const sorted=[...values].sort((a,b)=>a-b);
      return [label,[sorted[0],percentile(sorted,.25),percentile(sorted,.5),percentile(sorted,.75),sorted.at(-1)],[]];
    });
    const topMiddle=distribution.reduce((a,b)=>a[1][2]>=b[1][2]?a:b);
    add('market-spread','spread','within-group-spread','各组的同期分布',
      topMiddle[0]+'中位数最高，为 '+n(topMiddle[1][2])+' '+unit+'。方框为四分位区间，横须为实际最小与最大值。',
      {kind:'boxplot',data:distribution},0);
    if(groups.length<=4) add('period-facets','spread','recent-range','近期分组小多图',
      '各组最后四期共用同一条数量尺度。',{kind:'facetColumns',periods:periods.slice(-4),
        data:series.map(([name,values])=>[name,values.slice(-4)]),scale:'shared'},1);
    const largest=[...series].sort((a,b)=>sum(b[1])-sum(a[1])).slice(0,2);
    if(largest.every(([,values])=>values[0]>0)){
      add('baseline-index','spread','relative-path','前两组的同基期走势',
        '全期规模前两组各自以首期为 100。可切回原量。',
        {kind:'indexedTrend',context:'基期指数与原量',series:largest,labels:periods},0);
      add('market-scatter','spread','co-movement','前两组的同期对应',
        '每一个点是一期。同一期的两个组各在一个轴上。',
        {kind:'scatter',labels:largest.map(([name])=>name+' · '+unit),
          data:periods.map((p,i)=>[p,largest[0][1][i],largest[1][1][i]])},2);
    }
    const lo=Math.min(...byPeriod), hi=Math.max(...byPeriod);
    if(hi>lo){
      const exponent=Math.floor(Math.log10((hi-lo)/6));
      const w=Math.ceil((hi-lo)/6/10**exponent)*10**exponent, origin=Math.floor(lo/w)*w;
      const bands=Array.from({length:Math.ceil((hi-origin)/w)},(_,i)=>[origin+w*i,origin+w*(i+1),0]);
      byPeriod.forEach(value=>bands[Math.min(bands.length-1,Math.floor((value-origin)/w))][2]++);
      const bins=bands.map(([a,b,c])=>[Number(a.toPrecision(13)),Number(b.toPrecision(13)),c]);
      if(bins.every(([a,b])=>b>a)) add('total-histogram','spread','overall-spread','各期总量的分布',
        '每一期归入一个区间。柱面积对应区间内的期数。',{kind:'histogram',data:bins},2);
    }
  }
  return views;
}

function compile(input){
  const views=readings(input), recipes=[];
  for(const main of views) for(const side of views){
    if(main.fact===side.fact||!contexts[main.family].includes(side.family))continue;
    recipes.push({id:main.id+'--'+side.id,main:main.id,side:side.id,intent:main.family,
      label:main.title+'／'+side.title,context:contextTasks[main.family][side.family]});
  }
  const trace=new Map(views.map(view=>[view.id,view]));
  function shortlist(intent){
    const forward=recipes.filter(recipe=>recipe.intent===intent);
    const comparable=forward.length?forward:recipes.filter(recipe=>trace.get(recipe.side).family===intent).map(recipe=>({
      id:recipe.side+'--'+recipe.main,main:recipe.side,side:recipe.main,intent,context:'把分布放回同期背景'
    }));
    const options=comparable.sort((a,b)=>
      trace.get(a.main).priority-trace.get(b.main).priority||trace.get(a.side).priority-trace.get(b.side).priority);
    // Render alternatives that tell the same fact first.
    const first=options[0];
    if(!first)return [];
    const anchor=trace.get(first.main);
    const alternate=options.find(item=>item.side===first.side&&item.main!==first.main&&trace.get(item.main).fact===anchor.fact)
      ||options.find(item=>item.main===first.main&&item.side!==first.side);
    return alternate?[first,alternate]:[first];
  }
  return {views,recipes,shortlist,trace};
}

module.exports = {compile,headings};

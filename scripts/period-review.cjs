'use strict';

const assert = require('node:assert/strict');
const { draw, h, svg, tx, dot, line, title, group } = require('./editorial-charts.cjs');
const { display, percent, difference, rateOf, pairText, matrixEmphasis, matrixMax } = require('../assets/period-review.js');

const monthList = Array.from({length:12},(_,i)=>i+1);
const json = value => JSON.stringify(value).replaceAll('<','\\u003c');
const monthLabel = i => i+'月';
const rowLabels = monthList.map(monthLabel);
const periodGroup = f => h(f.periodGroup||'monthly-review');

function compareReading(change,digits) {
  const delta = display(change?.delta,digits,true);
  const rate = percent(change?.rate);
  const tone=change?.delta<0?' comparison-loss':'';
  return '<span class="comparison-delta'+tone+'">'+h(delta)+'</span><small>'+h(rate)+'</small>';
}

function metricSelect(metrics) {
  return '<label>指标 <select data-comparison-metric aria-label="对比指标">'+metrics.map((m,i)=>
    '<option value="'+i+'">'+h(m.label)+'</option>').join('')+'</select></label>';
}

function monthSelect(month) {
  return '<label data-comparison-month-label>月份 <select data-comparison-month aria-label="对比月份">'+monthList.map(i=>
    '<option value="'+i+'"'+(i===month?' selected':'')+'>'+monthLabel(i)+'</option>').join('')+'</select></label>';
}

function validateMetrics(metrics) {
  assert.ok(Array.isArray(metrics)&&metrics.length>0&&metrics.every(m=>
    typeof m.label==='string'&&m.label.trim()&&typeof m.unit==='string'&&m.unit.trim()&&
    (m.digits===undefined||Number.isInteger(m.digits)&&m.digits>=0&&m.digits<=6)),
    'Give each comparison metric a label, unit and display precision');
}

function chartScale(values) {
  const sample = values.filter(Number.isFinite);
  if(!sample.length)return null;
  const min=Math.min(...sample),max=Math.max(...sample);
  const spread=max-min||Math.max(Math.abs(max)*.12,1e-6);
  const target=spread/3;
  const order=10**Math.floor(Math.log10(target));
  const step=[1,2,2.5,5,10].find(n=>n*order>=target)*order;
  const lower=Math.floor((min-spread*.06)/step),upper=Math.ceil((max+spread*.06)/step);
  const ticks=Array.from({length:upper-lower+1},(_,i)=>(lower+i)*step);
  return {domain:[ticks[0],ticks.at(-1)],axisTicks:ticks};
}

function extremes(rows,metric) {
  const ink = (row,label,value,signed)=>'<button type="button" class="review-extreme" data-month-pick="'+row.month+
    '"><span>'+h(label)+' · '+monthLabel(row.month)+'</span><strong>'+h(display(value,metric.digits,signed))+'</strong></button>';
  const values = rows.filter(row=>Number.isFinite(row.current));
  const differences = rows.filter(row=>Number.isFinite(row.year?.delta));
  const largest = values.reduce((best,row)=>!best||row.current>best.current?row:best,null);
  const change = differences.reduce((best,row)=>!best||Math.abs(row.year.delta)>Math.abs(best.year.delta)?row:best,null);
  if(!change||!largest)return '';
  const levelTies=values.filter(row=>row.current===largest.current).length;
  const deltaTies=differences.filter(row=>row.year.delta===change.year.delta).length;
  const levelLabel=levelTies>1?'并列最高':'本期最高';
  const deltaLabel=change.year.delta<0?'最大减量':'最大增量';
  const deltaSummary=change.year.delta===0?'<span class="review-flat">已比月份持平</span>':
    ink(change,(deltaTies>1?'并列':'')+deltaLabel,change.year.delta,true);
  return '<div class="review-extremes">'+ink(largest,levelLabel,largest.current,false)+deltaSummary+'</div>';
}

function selectedReading(parts,index) {
  return '<p data-month-reading="'+index+'" class="review-reading" aria-live="polite">'+
    parts.map((part,i)=>i===0?'<strong>'+h(part)+'</strong>':'<span'+(part?'':' hidden')+'>'+h(part)+'</span>').join('')+'</p>';
}

function yearOverview(audit, metric, heading) {
  const current = audit.current.totals[metric.key];
  const base = audit.base?.totals[metric.key];
  if (!Number.isFinite(current) || (audit.base && !Number.isFinite(base))) return '';
  const reading = (year, value, secondary = false) => '<div' + (secondary ? ' class="review-year-base"' : '') +
    '><dt>' + h(year) + ' 年合计</dt><dd>' + h(display(value, metric.digits)) + '</dd></div>';
  const change = audit.change?.[metric.key];
  const comparison = change ? '<div><dt>' + h(heading) + '</dt><dd>' +
    h(display(change.delta, metric.digits, true)) + (Number.isFinite(change.rate) ? '<span>' +
    h(percent(change.rate)) + '</span>' : '') + '</dd></div>' : '';
  return '<dl class="review-year-overview" data-period-overview>' +
    reading(audit.current.year, current) +
    (audit.base ? reading(audit.base.year, base, true) : '') + comparison + '</dl>';
}

function periodReview(f) {
  const { metrics, audit, initialMonth=12 } = f;
  validateMetrics(metrics);
  assert.ok(monthList.includes(initialMonth)&&audit?.current?.monthly?.length===12&&audit.monthlyMomentum?.length===12,
    'Use twelve audited months and an available month position');
  const sameYear = audit.comparison==='yoy';
  const yearHeading = audit.base?(sameYear?'同比':'较基期'):'';
  const currentYear=audit.current.year,baseYear=audit.base?.year;
  const data = metrics.map(metric=>audit.current.monthly.map(({month,values},i)=>{
    const current=values[metric.key],base=audit.base?.monthly[i].values[metric.key]??null;
    const previous=audit.monthlyMomentum[i].previous;
    const year=audit.monthlyChange?.[i].change[metric.key]??null;
    const mom=audit.monthlyMomentum[i].change?.[metric.key]??null;
    const baseMom=audit.baseMonthlyMomentum?.[i].change?.[metric.key]??null;
    const changeText = change=>display(change?.delta,metric.digits,true)+' '+metric.unit+
      (Number.isFinite(change?.rate)?'（'+percent(change.rate)+'）':'');
    const monthLevel = (year,value) => year+'年 '+monthLabel(month)+' '+display(value,metric.digits)+' '+metric.unit;
    const reading = [
      monthLevel(currentYear,current)+(baseYear?' · '+monthLevel(baseYear,base):''),
      baseYear?yearHeading+' '+changeText(year):'',
      previous?'环比 '+changeText(mom)+' · '+previous.year+'年'+monthLabel(previous.month)+' '+display(previous.values[metric.key],metric.digits):'',
    ];
    return {month,current,base,year,mom,baseMom,reading};
  }));
  if(f.sharedScale)assert.ok(metrics.every(metric=>metric.unit===metrics[0].unit),'Co-scale for the same unit');
  const levelScale=f.sharedScale?chartScale(data.flatMap(rows=>rows.flatMap(({current,base})=>[current,base]))):null;
  const allChanges=f.sharedScale?data.flatMap(rows=>rows.map(row=>row.year?.delta)).filter(Number.isFinite):[];
  const sharedDelta=f.sharedScale?[Math.min(0,...allChanges),Math.max(0,...allChanges)]:undefined;
  const trends = metrics.map((metric,i)=>{
    const one = data[i];
    const series = [[currentYear+'年',one.map(row=>row.current)]];
    if(baseYear)series.push([baseYear+'年',one.map(row=>row.base)]);
    const values=series.flatMap(([,levels])=>levels);
    const scale=levelScale||chartScale(values);
    if(!scale)return '';
    return '<div class="review-trend"><h3>'+h(metric.label)+' <span>'+h(metric.unit)+'</span></h3>'+
      yearOverview(audit,metric,yearHeading)+extremes(one,metric)+
      draw({id:f.id+'-track-'+i,kind:'line',title:metric.label+'逐月走势',labels:rowLabels,series,
        unit:metric.unit,linkedPeriods:true,spanHeight:155,...scale,
        periodDeltaLabel:baseYear?yearHeading+'净变化':'',periodDeltaDomain:sharedDelta,
        dateTicks:[0,2,4,6,8,11].map(j=>[j,rowLabels[j]]),linkedDigits:metric.digits??2})+
      selectedReading(one[initialMonth-1].reading,i)+'</div>';
  }).join('');
  const tables = metrics.map((metric,i)=>{
    const withBase=Boolean(baseYear);
    return '<div class="table-scroll" data-month-table="'+i+'"'+(i>0?' hidden':'')+'><table class="ed-table review-month-table">'+
      '<thead><tr><th scope="col">月份</th>'+(withBase?'<th scope="col">'+baseYear+' 年</th>':'')+
      '<th scope="col">'+currentYear+' 年</th>'+(withBase?'<th scope="col">'+h(yearHeading)+'</th>':'')+
      (withBase?'<th scope="col">'+baseYear+' 年环比</th>':'')+
      '<th scope="col">'+currentYear+' 年环比</th></tr></thead><tbody>'+data[i].map(row=>'<tr data-month-row="'+row.month+'">'+
        '<th scope="row"><button type="button" data-month-pick="'+row.month+'" aria-pressed="'+(row.month===initialMonth)+'">'+monthLabel(row.month)+'</button></th>'+
        (withBase?'<td>'+display(row.base,metric.digits)+'</td>':'')+'<td>'+display(row.current,metric.digits)+'</td>'+
        (withBase?'<td>'+compareReading(row.year,metric.digits)+'</td><td>'+compareReading(row.baseMom,metric.digits)+'</td>':'')+
        '<td>'+compareReading(row.mom,metric.digits)+'</td></tr>').join('')+
      '</tbody></table></div>';
  }).join('');
  return '<div data-period-review data-period-group="'+periodGroup(f)+'"><div class="comparison-controls">'+monthSelect(initialMonth)+
    '<div class="review-key"><span>'+currentYear+' 年</span>'+(baseYear?'<span>'+baseYear+' 年</span>':'')+'</div></div>'+
    '<div class="linked-figures review-trends" data-play-figure>'+trends+'</div>'+
    '<details class="review-driver-details"><summary>查看逐月对比矩阵</summary><div class="review-matrix-heading">'+
    metricSelect(metrics)+'<span data-month-matrix-unit>'+h(metrics[0].unit)+'</span></div>'+tables+'</details>'+
    '<script type="application/json" data-period-review-data>'+json({readings:data.map(rows=>rows.map(row=>row.reading)),units:metrics.map(m=>m.unit)})+
    '</script></div>';
}

function frameTitle(frame, metric) {
  return frame.baseLabel+' → '+frame.currentLabel+' · '+metric.unit;
}

function comparisonMatrix(f) {
  const { rows, columns, metrics, views, initialMonth=12, drill=false, rowMonths, primaryReading='levels' } = f;
  const readings = [['levels','两期原值'],['delta','净变化'],['rate','变动率']];
  validateMetrics(metrics);
  assert.ok(readings.some(([key])=>key===primaryReading),'Choose a valid primary matrix reading');
  assert.ok(rows?.length&&columns?.length&&views?.length&&monthList.includes(initialMonth),
    'Name matrix axes and comparable views');
  assert.ok(!rowMonths||rowMonths.length===rows.length&&new Set(rowMonths).size===rowMonths.length&&
    rowMonths.every(month=>monthList.includes(month)),'Align each matrix row to a distinct month');
  const first=views[0],frame=first.monthly?first.monthly[initialMonth-1]:first.frame;
  for(const view of views) {
    const frames=view.monthly||[view.frame];
    assert.ok(!view.monthly||view.monthly.length===12,'Use twelve month slots in a period view');
    assert.ok(frames.every(frame=>frame&&frame.cells?.length===rows.length*columns.length&&
      frame.cells.every(cell=>Array.isArray(cell.values)&&cell.values.length===metrics.length)),
      'Each matrix frame must match the declared axes and metrics');
  }
  const viewName = views.length>1?'<label>对比 <select data-comparison-view aria-label="对比范围">'+views.map((v,i)=>
    '<option value="'+i+'">'+h(v.label)+'</option>').join('')+'</select></label>':'';
  const maximum = matrixMax(first.monthly||[frame],0,primaryReading);
  const cells = rows.map((name,i)=>'<tr'+(rowMonths?' data-comparison-row-month="'+rowMonths[i]+'"':'')+'><th scope="row">'+
    (rowMonths?'<button type="button" data-month-pick="'+rowMonths[i]+'">'+h(name)+'</button>':h(name))+'</th>'+columns.map((column,j)=>{
    const index=i*columns.length+j;
    const pair=frame.cells[index].values[0],digits=metrics[0].digits;
    const delta=difference(pair),rate=rateOf(pair,delta);
    const emphasis=matrixEmphasis(pair,primaryReading);
    const body='<span data-cell-pair>'+h(pairText(pair,digits))+'</span>'+
      '<span class="review-cell-values"><strong data-cell-delta>'+h(display(delta,digits,true))+'</strong>'+
      '<span data-cell-rate>'+h(percent(rate))+'</span></span>';
    const ink=emphasis?4+19*Math.abs(emphasis)/maximum:0;
    const attrs=' class="review-cell" data-matrix-cell="'+index+'" data-negative="'+(emphasis<0)+'" style="--cell-ink:'+ink+'%"';
    return drill?'<td><button type="button"'+attrs+' aria-pressed="false">'+body+'</button></td>':'<td'+attrs+'>'+body+'</td>';
  }).join('')+'</tr>').join('');
  return '<div data-comparison-matrix data-period-group="'+periodGroup(f)+'" data-primary-reading="'+primaryReading+'"><div class="comparison-controls">'+viewName+
    (views.some(view=>view.monthly)?monthSelect(initialMonth):'')+metricSelect(metrics)+
    '<label>重点 <select data-matrix-reading aria-label="矩阵主读数">'+readings.map(([key,name])=>
      '<option value="'+key+'"'+(key===primaryReading?' selected':'')+'>'+name+'</option>').join('')+'</select></label>'+
    '<span data-matrix-context>'+h(frameTitle(frame,metrics[0]))+'</span></div>'+
    '<div class="table-scroll"><table class="ed-table review-cross-table"><thead><tr><th scope="col">'+h(f.rowTitle||'对象')+'</th>'+
    columns.map(label=>'<th scope="col">'+h(label)+'</th>').join('')+'</tr></thead><tbody>'+cells+'</tbody></table></div>'+
    (drill?'<section class="review-drill"><h3 data-compare-drill-title></h3><p data-compare-drill-summary aria-live="polite"></p>'+
    '<div class="table-scroll"><table class="ed-table review-drill-table"><thead><tr><th scope="col">'+h(f.drillTitle||'明细')+'</th>'+
    '<th scope="col" data-drill-base></th><th scope="col" data-drill-current></th><th scope="col">净变化</th><th scope="col">变动率</th>'+
    '</tr></thead><tbody data-compare-drill-rows></tbody></table></div>'+
    '<button type="button" data-show-comparison-all aria-expanded="false">查看全部</button></section>':'')+
    (views.some(view=>view.analysis?.some(Boolean))?'<p class="figure-analysis" data-comparison-analysis'+
      (first.analysis?.[0]?'':' hidden')+'>'+h(first.analysis?.[0]||'')+'</p>':'')+
    '<script type="application/json" data-comparison-data>'+json({rows,columns,metrics,views,initialMonth,initialCell:f.initialCell??0})+
    '</script></div>';
}

function driverContrast(f) {
  const { dimensions, rows, unit='%', digits=2 }=f;
  assert.ok(dimensions?.length>=2&&dimensions.length<=3&&rows?.length&&
    rows.every(row=>row.length===dimensions.length+1&&row.slice(1).every(value=>value===null||Number.isFinite(value))),
    'A driver comparison needs shared units and two or three named dimensions');
  const observed=rows.flatMap(row=>row.slice(1)).filter(Number.isFinite);
  assert.ok(observed.length,'Supply at least one observed driver');
  const min=Math.min(0,...observed),max=Math.max(0,...observed);
  const pad=Math.max((max-min)*.13,.05);
  const lower=min<0?min-pad:0,upper=max+pad;
  const nameWidth=name=>Array.from(name).reduce((width,char)=>width+(/[\x00-\x7F]/.test(char)?9:19),0);
  const width=840,left=Math.min(285,Math.max(125,...rows.map(([name])=>nameWidth(name)+22)));
  const column=(width-left-15)/dimensions.length,first=57,step=44;
  const height=first+step*(rows.length-1)+44;
  const x=(i,value)=>left+i*column+15+(value-lower)/(upper-lower)*(column-104);
  const label=value=>display(value,digits,true)+(value===null?'':unit);
  const columns=dimensions.map((dimension,j)=>{
    const zero=x(j,0),ink=j?' contrast-alt':'';
    return tx(left+j*column+15,24,dimension,'driver-dimension')+
      line(zero,38,zero,height-27,'driver-zero')+
      line(x(j,lower),height-21,x(j,upper),height-21,'driver-axis')+tx(zero,height-5,'0'+unit,'tick','middle')+
      rows.map((row,i)=>{
        const value=row[j+1],yy=first+i*step;
        const mark=Number.isFinite(value)?line(zero,yy,x(j,value),yy,'driver-stem'+ink)+
          dot(x(j,value),yy,4.9,'driver-dot'+ink):'';
        return group(i,mark+tx(left+(j+1)*column-13,yy+5,label(value),'driver-number','end'),
          row[0]+'，'+dimension+' '+label(value));
      }).join('');
  }).join('');
  const names=rows.map(([name],i)=>tx(left-10,first+i*step+5,name,'driver-name','end')).join('');
  return svg(f,width,height,names+columns);
}

module.exports={periodReview,comparisonMatrix,driverContrast};

'use strict';

const assert = require('node:assert/strict');
const {draw,h} = require('./editorial-charts.cjs');

function linkedPeriod(spec) {
  const {labels, series, dates, unit, absoluteTitle, relativeTitle, baselineIndex=0, initialIndex=baselineIndex, digits=1} = spec;
  assert.ok(Array.isArray(labels) && labels.length>=2 && labels.length<=95 &&
    labels.every(label=>typeof label==='string'&&label.trim()) && new Set(labels).size===labels.length,
  'Supply unique period labels in reading order');
  assert.ok(Number.isInteger(baselineIndex)&&baselineIndex>=0&&baselineIndex<labels.length,
  'Choose the first comparable period');
  assert.ok(Number.isInteger(initialIndex)&&initialIndex>=0&&initialIndex<labels.length,
  'Choose an existing initial period');
  assert.ok(Array.isArray(series)&&series.length===2&&new Set(series.map(([name])=>name)).size===2&&
    series.every(([name,values])=>typeof name==='string'&&name.trim()&&Array.isArray(values)&&values.length===labels.length&&
      values.every(value=>value===null||Number.isFinite(value)&&value>=0)&&values[baselineIndex]>0),
  'Use two named series on the same periods with a positive comparable baseline');
  assert.ok(dates===undefined||Array.isArray(dates)&&dates.length===series.length&&
    dates.every(row=>Array.isArray(row)&&row.length===labels.length&&row.every(date=>typeof date==='string')),
  'Supply one observation date per period and series');
  assert.ok(typeof unit==='string'&&unit.trim()&&absoluteTitle&&relativeTitle&&Number.isInteger(digits)&&digits>=0&&digits<=6,
  'Supply chart titles, a unit and a useful display precision');

  const indexed = series.map(([name,values])=>[name,values.map((value,index)=>
    index<baselineIndex||value===null?null:100*value/values[baselineIndex])]);
  const checkDomain=(datasets,domain)=>{
    const values=datasets.flatMap(([,row])=>row.filter(value=>value!==null));
    assert.ok(values.every(Number.isFinite),'Every plotted value must be finite');
    if(domain!==undefined)assert.ok(Array.isArray(domain)&&domain.length===2&&domain.every(Number.isFinite)&&
      domain[1]>domain[0]&&values.every(value=>value>=domain[0]&&value<=domain[1]),
    'The two axes must each cover their own observations');
  };
  checkDomain(series,spec.absoluteDomain);
  checkDomain(indexed,spec.relativeDomain);
  const formatter = new Intl.NumberFormat('zh-CN',{minimumFractionDigits:digits,maximumFractionDigits:digits});
  const readings = labels.map((_,i)=>series.map(([,values],j)=>[
    dates?.[j][i]||'',
    values[i]===null?'无观测':formatter.format(values[i]),
    i<baselineIndex?'—':indexed[j][1][i]===null?'无观测':indexed[j][1][i].toFixed(1)+'%',
  ]));
  const selected = readings[initialIndex];
  const controlLabel=h(spec.controlLabel||'查看期间');
  const labelsHtml = labels.length<=10&&spec.control!=='select'?
    '<fieldset class="linked-options"><legend>'+controlLabel+'</legend>'+labels.map((label,i)=>
      '<label><input type="radio" name="linked-period" data-linked-option value="'+i+'"'+(i===initialIndex?' checked':'')+
      '><span>'+h(label)+'</span></label>').join('')+'</fieldset>':
    '<label>'+controlLabel+' <select data-linked-select>'+
    labels.map((label,i)=>'<option value="'+i+'"'+(i===initialIndex?' selected':'')+'>'+h(label)+'</option>').join('')+
    '</select></label>';
  const table = '<table class="linked-readings"><thead><tr><th scope="col">'+h(spec.seriesLabel||'系列')+'</th>'+
    '<th scope="col">'+h(unit)+'</th><th scope="col">'+h(labels[baselineIndex])+' = 100%</th></tr></thead><tbody>'+
    series.map(([name],i)=>'<tr><th scope="row"><i class="linked-key"></i>'+h(name)+' <span data-linked-date>'+h(selected[i][0])+
    '</span></th><td data-linked-value>'+h(selected[i][1])+'</td><td data-linked-ratio>'+h(selected[i][2])+'</td></tr>').join('')+
    '</tbody></table>';
  const figure = (id,title,series,extra)=>'<figure class="ed-figure" data-play-figure><figcaption><h2>'+h(title)+'</h2></figcaption>'+
    draw({id,kind:'line',title,labels,series,linkedPeriods:true,peaks:[],spanHeight:314,...extra})+'</figure>';
  const before = baselineIndex>0?'<p class="figure-note">'+h(spec.beforeNote||labels[baselineIndex]+'开始计算相对比例。')+'</p>':'';
  return '<section class="linked-period" data-linked-period><div class="linked-toolbar">'+labelsHtml+table+
    '<span class="linked-announcement" data-linked-announcement aria-live="polite"></span></div><div class="linked-figures">'+
    figure('period-absolute',absoluteTitle,series,{unit,domain:spec.absoluteDomain,linkedDigits:digits})+
    figure('period-relative',relativeTitle,indexed,{unit:'%',reference:100,domain:spec.relativeDomain,
      threshold:spec.relativeThreshold,baselineStems:spec.relativeForm==='stems',linkedDigits:1})+
    '</div>'+before+'<script type="application/json" data-linked-readings>'+
    JSON.stringify(readings).replaceAll('<','\\u003c')+'</script></section>';
}

module.exports={linkedPeriod};

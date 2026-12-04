'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {h, seriesPath} = require('./editorial-charts.cjs');

const root = path.join(__dirname, '..');
const assets = file => fs.readFileSync(path.join(root, 'assets', file), 'utf8');
const number = new Intl.NumberFormat('zh-CN', {maximumFractionDigits: 2});
const shown = value => value>0 && value<.005 ? '＜0.01' : number.format(value);
const pct = value => shown(value) + '%';
const themes = new Set(['ink','oxide']);

function validate(data) {
  for (const key of ['title','topic','intro','comparisonTitle','scope']) assert.ok(typeof data[key] === 'string' && data[key].trim(),key);
  if (data.titleLines) assert.ok(Array.isArray(data.titleLines) && data.titleLines.length===2 &&
    data.titleLines.every(line=>typeof line==='string' && line.trim()) && data.titleLines.join('')===data.title);
  assert.ok(themes.has(data.theme), 'Use ink or oxide');
  assert.ok(data.composition===undefined || data.composition==='gap', 'Use gap composition for a sustained gap');
  assert.ok(data.years.length >= 3 && data.years.length <= 16 && data.years.every((y,i)=>Number.isInteger(y) && (!i || y === data.years[i-1]+1)), 'Use consecutive full years');
  assert.ok(data.measures.length === 2 && new Set(data.measures).size === 2 && data.measures.every(item=>typeof item === 'string' && item.trim()), 'Name both percentage measures');
  assert.ok(Number.isFinite(data.max) && data.max > 0 && data.max <= 100, 'Set a fixed percentage scale');
  assert.ok(data.ticks.length >= 2 && data.ticks[0] === 0 && data.ticks.at(-1) === data.max &&
    data.ticks.every((value,index)=>Number.isFinite(value) && (!index || value > data.ticks[index-1])), 'Ticks must cover the fixed scale');
  assert.ok(data.places.length >= 2 && data.places.length <= 7 &&
    new Set(data.places.map(item=>item.name)).size === data.places.length &&
    data.places.some(item=>item.name===data.initial), 'Select one initial place');
  for(const place of data.places) {
    assert.ok(typeof place.name === 'string' && place.name.trim());
    assert.ok(Array.isArray(place.values) && place.values.length === 2);
    for(const values of place.values) assert.ok(values.length === data.years.length &&
      values.every(value=>Number.isFinite(value) && value >= 0 && value <= data.max), 'Each value must be a reported proportion, within the scale');
  }
  assert.ok(data.sources.length && data.sources.every(source=>typeof source.label==='string' && source.label.trim() && new URL(source.url).protocol==='https:'));
}

function render(data) {
  validate(data);
  const gapMode = data.composition === 'gap';
  const view = gapMode ? {x0:66,x1:776,y0:309,y1:22} : {x0:66,x1:824,y0:239,y1:24};
  const x = index => view.x0+(view.x1-view.x0)*index/(data.years.length-1);
  const initialIndex = data.places.findIndex(place=>place.name===data.initial);
  const initialValues = data.places[initialIndex].values;
  const index = data.years.length-1;
  const signedGap = (values,i) => values[0][i]-values[1][i];
  const crossed = !gapMode && signedGap(initialValues,index)*signedGap(initialValues,index-1)<0;
  const all = data.places.map(place=>{
    const values = place.values.flat();
    const peak = Math.max(...values);
    const low = Math.min(...values);
    const guide = [5,10,15,20,25,30,40,50,60,75,100];
    const ceiling = guide.find(limit=>limit>=peak*1.1&&limit<=data.max) ?? data.max;
    const floor = crossed&&peak-low<24 ? Math.max(0,Math.floor((low-2)/5)*5) : 0;
    const y = value => view.y0+(view.y1-view.y0)*(value-floor)/(ceiling-floor);
    const points = place.values.map(values=>values.map((value,index)=>[x(index),y(value)]));
    const band = seriesPath([...points[0],...points[1].slice().reverse()])+'Z';
    const labels = data.years.map((_,i)=>{
      const ends=points.map(curve=>curve[i][1]);
      if(Math.abs(ends[0]-ends[1])>=24)return ends;
      const top=Math.max(view.y1,Math.min(view.y0-24,(ends[0]+ends[1])/2-12));
      return ends[0]<=ends[1]?[top,top+24]:[top+24,top];
    });
    return {...place,ceiling,floor,band,points,labels,curves:points.map(seriesPath)};
  });
  const place = all[initialIndex];
  const date = data.years[index];
  const point = place.values.map(values=>values[index]);
  const gap = shown(Math.abs(signedGap(place.values,index)));
  const baseIndex = crossed?index-1:0;
  const baseGap = shown(Math.abs(signedGap(place.values,baseIndex)));
  const leader = i => data.measures[signedGap(place.values,i)>0?0:1];
  const switchLabel = crossed?leader(baseIndex)+' → '+leader(index):'';
  const flatDate = i => number.format(data.years[i]).replace(',', '');
  const labelTicks = [1,.5,0].map(factor=>{
    const mark=view.y1+(view.y0-view.y1)*(1-factor);
    return '<path class="tick" d="M60 '+mark+'H66"/><text class="axis-label" data-ceiling-factor="'+factor+'" x="53" y="'+(mark+4)+'" text-anchor="end">'+pct(place.floor+(place.ceiling-place.floor)*factor)+'</text>';
  }).join('');
  const dateTicks = data.years.map((date,i)=>i%2===0||i===index?'<path class="tick" d="M'+x(i)+' '+view.y0+'v6"/><text class="chart-year" x="'+x(i)+'" y="'+(view.y0+29)+'" text-anchor="middle">'+flatDate(i)+'</text>':'').join('');
  const curves = place.curves.map((d,i)=>'<path class="curve '+(i?'secondary':'primary')+'" data-path="'+i+'" d="'+d+'"/>').join('');
  const dots = point.map((value,i)=>{
    const [pointX,pointY]=place.points[i][index];
    const labelY=place.labels[index][i];
    return '<g class="'+(i?'secondary':'primary')+'"><path class="point-stem" data-dot-stem="'+i+'" d="M'+pointX+' '+pointY+'L'+(pointX+14)+' '+labelY+'H'+(pointX+19)+'"/>'+
      '<circle class="dot '+(i?'secondary':'primary')+'" data-dot="'+i+'" r="'+(i?5:4)+'" cx="'+pointX+'" cy="'+pointY+'"/>'+
      '<text class="point-value" data-dot-label="'+i+'" x="'+(pointX+23)+'" y="'+(labelY+4)+'">'+pct(value)+'</text></g>';
  }).join('');
  const read = point.map((value,i)=>'<div class="read '+(i?'secondary':'primary')+'"><span>'+h(data.measures[i])+'</span><strong data-value="'+i+'">'+pct(value)+'</strong></div>').join('');
  const ruler = data.ticks.map(value=>'<span style="--pos:'+value/data.max*100+'%">'+value+'%</span>').join('');
  const rows = all.map((row,i)=>{
    const [a,b] = row.values.map(list=>list[index]);
    return '<div class="comparison-row"><button type="button" disabled data-choose="'+i+'" aria-pressed="'+(i===initialIndex)+'">'+h(row.name)+'</button><span class="row-count primary" data-row-value="0">'+pct(a)+'</span><div class="comparison-track" aria-hidden="true"><i data-connector style="--start:'+Math.min(a,b)/data.max*100+'%;--end:'+Math.max(a,b)/data.max*100+'%"></i><b class="primary" data-comparison-dot="0" style="--pos:'+a/data.max*100+'%"></b><b class="secondary" data-comparison-dot="1" style="--pos:'+b/data.max*100+'%"></b></div><span class="row-count secondary" data-row-value="1">'+pct(b)+'</span></div>';
  }).join('');
  const subjects = all.map((item,i)=>'<button type="button" disabled data-choose="'+i+'" aria-pressed="'+(i===initialIndex)+'">'+h(item.name)+'</button>').join('');
  const sourceList = data.sources.map(item=>'<a href="'+h(item.url)+'">'+h(item.label)+'</a>').join('');
  const encoded = JSON.stringify({all,years:data.years,view,max:data.max,measures:data.measures,initialIndex,crossed}).replace(/</g,'\\u003c');
  const sections = gapMode?[0,index].map((yearIndex,i)=>{
    const pointX=x(yearIndex);
    const ends=place.points.map(line=>line[yearIndex][1]).sort((a,b)=>a-b);
    const center=(ends[0]+ends[1])/2;
    const distance=shown(Math.abs(signedGap(place.values,yearIndex)));
    return `<g class="gap-section" data-section="${i}" aria-hidden="true"${ends[1]-ends[0]<58?' visibility="hidden"':''}>
      <path d="M${pointX+6} ${ends[0]}h-6V${ends[1]}h6"/>
      <text class="gap-number" x="${pointX+17}" y="${center+2}">${distance}</text>
      <text class="gap-caption" x="${pointX+18}" y="${center+21}">个百分点</text>
    </g>`;
  }).join(''):'';
  const sectionsComplete=gapMode&&!sections.includes('visibility="hidden"');
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${h(data.title)}</title><style>${assets('two-measure-story.css')}</style></head>
<body class="${data.theme}${crossed?' crossover':''}${gapMode?' gap-composition':''}"${sectionsComplete?' data-sections-complete="true"':''}>
<a class="skip" href="#story">跳到正文</a>
<header class="mast shell"><span class="wordmark">见数</span><span>${h(data.topic)} <i></i> ${data.years[0]}—${date}</span><a href="#source">数据来源</a></header>
<main class="shell" id="story">
<section class="intro" aria-labelledby="headline"><h1 id="headline">${data.titleLines?data.titleLines.map(h).join('<br>'):h(data.title)}</h1><p>${h(data.intro)}</p></section>
<section id="trend" class="hero" aria-label="变化走势">
<div class="chart-head">
<div class="context"><output id="place">${h(place.name)}</output><output id="date" for="year">${date}</output></div>
<div class="readouts" aria-live="polite" aria-atomic="true">${read}</div>
<div class="gap"><p class="gap-periods"><span class="gap-unit">相差（百分点）</span><span class="gap-reading"><strong id="base-year">${data.years[baseIndex]}</strong> <b id="base-spread">${baseGap}</b></span><i aria-hidden="true">→</i><span class="gap-reading"><strong id="latest-year">${date}</strong> <b id="spread">${gap}</b></span></p><p id="shift" ${crossed?'':'hidden'}>${crossed?'领先指标 '+h(switchLabel):''}</p></div>
</div>
<nav class="subjects" aria-label="切换地区">${subjects}</nav>
<div class="chart-window">
<svg class="chart" viewBox="0 0 934 ${view.y0+43}" role="img" aria-labelledby="chart-name"><title id="chart-name">${h(place.name)}，${h(data.measures.join('与'))}走势</title>
${labelTicks}${dateTicks}<path class="base" d="M${view.x0} ${view.y0}H${view.x1}"/>
<rect id="evidence-window" x="${x(index-1)}" y="${view.y1}" width="${x(index)-x(index-1)}" height="${view.y0-view.y1}" ${crossed?'':'visibility="hidden"'} aria-hidden="true"/>
<path class="cursor" d="M0 22V${view.y0}" transform="translate(${x(index)} 0)"/>
<path class="difference" d="${place.band}" aria-hidden="true"/>
${curves}
<defs><clipPath id="reveal"><rect id="reveal-edge" x="66" y="0" width="0" height="${view.y0+14}"/></clipPath></defs>
<g class="reveal" clip-path="url(#reveal)" aria-hidden="true">${place.curves.map((d,i)=>'<path class="curve '+(i?'secondary':'primary')+'" data-glow="'+i+'" d="'+d+'"/>').join('')}</g>
${sections}${dots}</svg></div>
<div class="chart-foot"><div class="range"><label for="year">查看年份</label><input id="year" type="range" disabled min="0" max="${index}" value="${index}" aria-valuetext="${date}年"><span>${data.years[0]}—${date}</span></div><p>走势按地区调整刻度。下方各地同尺，从 0% 起读。</p></div>
</section>
<section class="comparison" aria-labelledby="compare"><div class="section-title"><h2 id="compare">${h(data.comparisonTitle)}</h2><b id="compare-year">${date} 年</b></div>
<div class="compare-head"><span>地区</span><span class="primary">${h(data.measures[0])}</span><div class="comparison-scale">${ruler}</div><span class="secondary">${h(data.measures[1])}</span></div>${rows}
</section>
<footer id="source"><h2>数据来源</h2><p>${h(data.scope)}</p><div>${sourceList}</div></footer>
</main>
<script type="application/json" id="story-data">${encoded}</script><script>${assets('chart-viewport-motion.js')}\n${assets('two-measure-story.js')}</script></body></html>`;
}

if(require.main===module){
  const [input,output] = process.argv.slice(2);
  assert.ok(input && output, 'node scripts/build_two_measure_story.cjs input.json report.html');
  fs.writeFileSync(output, render(JSON.parse(fs.readFileSync(input,'utf8'))));
}

module.exports = {render};


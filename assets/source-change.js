(() => {
  'use strict';

  const one = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const data = JSON.parse(one('#story-data').textContent);
  const { rows, series, unit, valueLabel, deltaLabel } = data;
  const byId = Object.fromEntries(series.map(item => [item.id,item]));
  const first = rows[0];
  const last = rows.at(-1);
  const precision = data.precision ?? 1;
  const decimal = new Intl.NumberFormat('zh-CN', {
    minimumFractionDigits: precision, maximumFractionDigits: precision
  });
  const bound = new Intl.NumberFormat('zh-CN',{maximumFractionDigits:precision+1}).format(10 ** -precision);
  const number = raw => {
    const magnitude = Math.abs(raw / data.divisor);
    return magnitude > 0 && magnitude < (10 ** -precision) / 2
      ? (raw < 0 ? '−' : '') + '<' + bound
      : decimal.format(raw / data.divisor);
  };
  const signed = raw => (raw > 0 ? '+' : raw < 0 ? '−' : '') + number(Math.abs(raw));
  const percent = ratio => new Intl.NumberFormat('zh-CN', {
    style:'percent', minimumFractionDigits:1, maximumFractionDigits:1
  }).format(ratio);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const svg = (parent, tag, attrs = {}, content) => {
    const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key,val] of Object.entries(attrs)) element.setAttribute(key,val);
    if (content !== undefined) element.textContent = content;
    parent.append(element);
    return element;
  };
  const slot = item => 'slot-' + item.slot;
  const focusListeners = [];
  function selectFocus(id) {
    all('[data-focus]').forEach(button => button.setAttribute('aria-pressed', button.dataset.focus === id));
    focusListeners.forEach(listener => listener(id));
  }
  function focusButton(item) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.focus = item.id;
    button.className = slot(item);
    button.textContent = item.label;
    button.addEventListener('click',() => selectFocus(item.id));
    return button;
  }
  const set = (element, attrs) => {
    for (const [key,val] of Object.entries(attrs)) element.setAttribute(key,val);
  };
  const paintThemes = button => {
    document.documentElement.dataset.theme = button.dataset.palette;
    all('[data-palette]').forEach(item => item.setAttribute('aria-pressed', item === button));
  };
  all('[data-palette]').forEach(button => button.addEventListener('click', () => paintThemes(button)));

  function drawRibbons(chart, x, y) {
    const band = (level, indexes) => indexes.slice(1).map((i,k) => {
      const previous = indexes[k];
      const mid = (x(previous)+x(i))/2;
      return ' C' + mid+' '+y(level[previous])+' '+mid+' '+y(level[i])+' '+x(i)+' '+y(level[i]);
    }).join('');
    const base = rows.map(() => 0);
    const forward = rows.map((_,i) => i);
    const reverse = [...forward].reverse();
    const left = x(0), right = x(rows.length-1);
    series.forEach(item => {
      const top = base.map((value,i) => value + rows[i].values[item.id]);
      svg(chart,'path',{
        d:'M'+left+' '+y(top[0])+band(top,forward)+' L'+right+' '+y(base.at(-1))+band(base,reverse)+' Z',
        class:'ribbon '+slot(item)
      });
      base.splice(0,base.length,...top);
    });
  }

  function drawColumns(chart, x, y, updateAnnotation) {
    const width = 95;
    const shareX = 72, shareW = 464, shareH = 34;
    const shareY = i => 59 + i * (214/(rows.length-1));
    const columns = rows.map((row,i) => {
      let offset = 0;
      const blocks = series.map(item => {
        const height = row.values[item.id];
        const block = svg(chart,'rect',{x:x(i)-width/2,width,class:'overview-column '+slot(item),'data-segment':item.id});
        svg(block,'title',{},row.year+' · '+item.label+' '+number(height)+' '+unit);
        const segment = {id:item.id, block, bottom:offset, top:offset+height};
        offset += height;
        return segment;
      });
      return {row,blocks,
        year:svg(chart,'text',{'text-anchor':'middle',class:'svg-date'},row.year),
        total:svg(chart,'text',{'text-anchor':'middle',class:'svg-focus-value','data-overview-reading':''})};
    });
    const floor = svg(chart,'line',{x1:x(0)-width/2-5,x2:x(rows.length-1)+width/2+5,y1:y(0),y2:y(0),class:'zero'});
    const links = rows.slice(1).map(()=>svg(chart,'path',{class:'focus-thread'}));
    let active = data.focus;
    let share = false;
    let blend = 0;
    let request;
    const mix = (start,end) => start + (end-start)*blend;

    function paint(final) {
      const centers = columns.map(({row,blocks,total,year},i) => {
        let selected;
        for (const {id,block,top,bottom} of blocks) {
          const box = {x:mix(x(i)-width/2,shareX+shareW*bottom/row.total),
            y:mix(y(top),shareY(i)),width:mix(width,shareW*(top-bottom)/row.total),
            height:mix(y(bottom)-y(top),shareH)};
          set(block,{...box,'data-lens':id === active});
          if (id === active) selected = box;
        }
        set(year,{x:mix(x(i),27),y:mix(345,shareY(i)+22),opacity:final ? 1 : .3});
        set(total,{x:mix(x(i),shareX+shareW+35),y:mix(y(row.total)-13,shareY(i)+23),opacity:final ? 1 : 0});
        total.textContent = share ? percent(row.values[active]/row.total) : number(row.total);
        return selected;
      });
      floor.setAttribute('opacity',1-blend);
      links.forEach((thread,i) => {
        const from = centers[i], to = centers[i+1];
        const x1=mix(from.x+from.width,from.x+from.width/2);
        const x2=mix(to.x,to.x+to.width/2);
        const y1=mix(from.y+from.height/2,from.y+from.height);
        const y2=mix(to.y+to.height/2,to.y);
        set(thread,{d:'M'+x1+' '+y1+' L'+x2+' '+y2,class:'focus-thread '+slot(byId[active])});
      });
      const chosen=centers.at(-1);
      updateAnnotation(active,mix(chosen.x+chosen.width,chosen.x+chosen.width/2),
        mix(chosen.y+chosen.height/2,chosen.y+chosen.height),share,final);
    }

    all('[data-overview-mode]').forEach(button => button.addEventListener('click',() => {
      if (share === (button.dataset.overviewMode === 'share')) return;
      share = !share;
      if (request !== undefined) cancelAnimationFrame(request);
      all('[data-overview-mode]').forEach(item=>item.setAttribute('aria-pressed',item === button));
      one('#overview-heading').textContent = share ? '各年分项占比 · %' : '年度'+valueLabel+' · '+unit;
      one('#overview-caption').textContent = share ? '每行以当年总量为 100%。虚线连接同一分项。' :
        '各年共用零起点。柱体各段高度对应分项原值。';
      if (reduced.matches) {
        blend = share ? 1 : 0;
        paint(true);
        return;
      }
      const from = blend, to = share ? 1 : 0;
      const start = performance.now();
      const step = now => {
        const progress = Math.min(1,Math.max(0,(now-start)/690));
        blend = from+(to-from)*(1-Math.pow(1-progress,3));
        paint(progress === 1);
        request = progress < 1 ? requestAnimationFrame(step) : undefined;
      };
      request = requestAnimationFrame(step);
    }));
    reduced.addEventListener('change',() => {
      if (request === undefined || !reduced.matches) return;
      cancelAnimationFrame(request);
      request = undefined;
      blend = share ? 1 : 0;
      paint(true);
    });
    return id => {
      active = id;
      paint(request === undefined);
    };
  }

  function drawOverview() {
    const chart = one('#overview');
    const shortSeries = rows.length <= 3;
    const minX = shortSeries ? 85 : 8;
    const maxX = shortSeries ? 510 : 573;
    const x = i => minX + i * (maxX-minX) / (rows.length-1);
    const bottom = 316;
    const max = Math.max(...rows.map(row => row.total));
    const y = raw => bottom - (raw/max)*(shortSeries ? 241 : 283);
    chart.setAttribute('viewBox','0 0 700 350');
    const right = shortSeries ? maxX+47.5 : maxX;
    let selectColumnFocus;
    if (shortSeries) {
      selectColumnFocus = drawColumns(chart,x,y,updateAnnotation);
    } else {
      drawRibbons(chart,x,y);
      svg(chart,'line',{x1:right,y1:y(last.total),x2:right,y2:bottom,class:'end-stem'});
    }
    const marks = shortSeries ? [] : [0, Math.floor((rows.length-1)/2), rows.length-1];
    marks.forEach(i => {
      const anchor = shortSeries ? 'middle' : i === 0 ? 'start' : i === rows.length-1 ? 'end' : 'middle';
      svg(chart,'text',{x:x(i),y:345,'text-anchor':anchor,class:'svg-date'},rows[i].year);
    });
    const annotation = svg(chart,'g');
    const link = svg(annotation,'path',{class:'leader'});
    const dot = svg(annotation,'circle',{r:4.5,class:'mark'});
    const name = svg(annotation,'text',{x:605,class:'svg-focus'});
    const value = svg(annotation,'text',{x:605,class:'svg-focus-value'});
    function updateAnnotation(id, existingX, existingY, share = false, final = true) {
      const featured = byId[id];
      const focusStart = series.slice(0,series.indexOf(featured)).reduce((sum,item) => sum+last.values[item.id],0);
      const anchor = existingY ?? y(focusStart + last.values[id]/2);
      const anchorX = existingX ?? right;
      const textY = share ? 319 : Math.max(24,Math.min(299,anchor-2));
      set(annotation,{class:slot(featured)});
      set(link,{d:share ? 'M'+anchorX+' '+anchor+' V313 H598' : 'M'+anchorX+' '+anchor+' H584 L598 '+(textY-6)});
      set(dot,{cx:anchorX,cy:anchor});
      set(name,{y:textY});
      set(value,{y:textY+22});
      annotation.setAttribute('opacity',final ? 1 : 0);
      name.textContent = featured.label;
      const reading = share ? percent(last.values[id]/last.total) : number(last.values[id]);
      value.textContent = share ? '' : reading;
      one('#overview-desc').textContent = one('#overview-caption').textContent+' '+last.year+data.yearSuffix+featured.label+
        ' '+reading+(share ? '' : ' '+unit)+'。';
    }
    focusListeners.push(selectColumnFocus || updateAnnotation);
    series.forEach(item => one('#hero-legend').append(focusButton(item)));
    const previous = rows.at(-2);
    const delta = last.total - previous.total;
    one('#hero-number').textContent = signed(delta);
    one('#hero-context').textContent = last.year + data.yearSuffix + (data.totalScope || '净变化') + ' · 同比 ' +
      (delta > 0 ? '+' : '') + percent(delta / previous.total);
    one('#hero-pair').textContent = previous.year+data.yearSuffix+' '+number(previous.total)+
      ' → '+last.year+data.yearSuffix+' '+number(last.total)+' '+unit;
  }

  function drawOpeningEvidence() {
    const previous = rows.at(-2);
    const change = id => last.values[id]-previous.values[id];
    const sorted = data.compareOrder.slice().sort((a,b)=>Math.abs(change(b))-Math.abs(change(a)));
    const selection = new Set([data.focus,sorted[0]]);
    const counter = sorted.find(id=>Math.sign(change(id)) === -Math.sign(change(sorted[0])) && change(id) !== 0);
    if (counter) selection.add(counter);
    for (const id of sorted) {
      if (selection.size >= 3) break;
      selection.add(id);
    }
    const max = Math.max(1,...sorted.map(id=>Math.abs(change(id))));
    sorted.filter(id=>selection.has(id)).forEach(id => {
      const item = byId[id];
      const value = change(id);
      const button = focusButton(item);
      button.classList.add('hero-evidence-item');
      const label = document.createElement('span');
      label.textContent = item.label;
      const amount = document.createElement('strong');
      amount.textContent = signed(value);
      const miniature = svg(button,'svg',{viewBox:'0 0 84 16','aria-hidden':'true',class:'evidence-scale'});
      const bar = (Math.abs(value)/max)*36;
      svg(miniature,'line',{x1:42,x2:42,y1:2,y2:14,class:'zero'});
      svg(miniature,'rect',{x:value < 0 ? 42-bar : 42,y:5,width:bar,height:6,class:'current'});
      button.replaceChildren(label,amount,miniature);
      one('#hero-evidence-items').append(button);
    });
  }

  function initComparison() {
    const root = one('#comparison');
    const chart = { xMin:178, xMax:916, yFirst:35, row:50 };
    const height = chart.yFirst + series.length*chart.row;
    set(root,{ viewBox:'0 0 1140 '+height });
    const comparisons = rows.map((after,i) => [after,i]).filter(([after]) => data.compareYears.includes(after.year));
    const allDeltas = comparisons.flatMap(([after,index]) =>
      series.map(item => after.values[item.id]-rows[index-1].values[item.id]));
    const deltaLimit = Math.max(1, ...allDeltas.map(Math.abs));
    const amountLimit = Math.max(1, ...rows.flatMap(row => Object.values(row.values)));
    const hasLoss = allDeltas.some(value => value < 0);
    const hasGain = allDeltas.some(value => value > 0);
    const bothSides = hasLoss && hasGain;
    const deltaOrigin = bothSides ? (chart.xMin + chart.xMax) / 2 : hasLoss ? chart.xMax : chart.xMin;
    const deltaWidth = (chart.xMax-chart.xMin)/(bothSides ? 2 : 1)-(hasLoss && !hasGain ? 103 : 22);
    const zero = svg(root,'line',{y1:14,y2:height-21,class:'zero'});
    const marker = svg(root,'text',{y:13,class:'svg-date','text-anchor':'middle'},'0');
    const glyphs = data.compareOrder.map((id,i) => {
      const y = chart.yFirst+i*chart.row;
      const group = svg(root,'g',{'data-series':id,class:slot(byId[id])});
      const previous = svg(group,'rect',{y:y+6,height:20,rx:2,class:'previous'});
      const current = svg(group,'rect',{y:y-8,height:20,rx:2,class:'current'});
      svg(group,'text',{x:1,y:y+7,class:'svg-row'},byId[id].label);
      const label = svg(group,'text',{y:y+7,class:'svg-reading'});
      svg(group,'title');
      return {group,previous,current,label,id,y};
    });
    focusListeners.push(id => glyphs.forEach(({id: key,group}) => group.classList.toggle('focused-row',key === id)));
    const picker = one('#period');
    [...comparisons].reverse().forEach(([row,i]) => {
      const option = document.createElement('option');
      option.value = i;
      option.textContent = (row.year-1)+' → '+row.year;
      picker.append(option);
    });
    let mode = 'delta';
    let frame;
    let displayed;
    let reveal;
    let introAnimations = [];

    function stopReveal() {
      reveal?.disconnect();
      introAnimations.forEach(animation => animation.cancel());
      introAnimations = [];
    }

    function revealEvidence() {
      if (reduced.matches || !window.IntersectionObserver || !root.animate) return;
      reveal = new IntersectionObserver(entries => {
        if (!entries.some(entry => entry.intersectionRatio >= .52)) return;
        reveal.disconnect();
        glyphs.slice(0,3).forEach(({current,label}, i) => {
          const growsLeft = displayed[i].direction === 'end';
          const covered = growsLeft ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)';
          if (displayed[i].w <= 0) return;
          introAnimations.push(current.animate([{clipPath:covered},{clipPath:'inset(0)'}],
            {duration:425,delay:i*135,fill:'backwards',easing:'cubic-bezier(.18,.69,.25,1)'}));
          introAnimations.push(label.animate([{opacity:0},{opacity:1}],
            {duration:155,delay:245+i*135,fill:'backwards',easing:'ease-out'}));
        });
      },{threshold:.52});
      reveal.observe(root);
    }

    function render() {
      const afterIndex = Number(picker.value);
      const after = rows[afterIndex], before = rows[afterIndex-1];
      const total = after.total-before.total;
      const pair = before.year+' → '+after.year+data.yearSuffix;
      const delta = mode === 'delta';
      const origin = delta ? deltaOrigin : chart.xMin;
      one('#compare-number').textContent = signed(total);
      one('#compare-period').textContent = pair+'总量变化';
      one('#compare-note').textContent = data.notes?.[after.year] || '';
      one('#compare-key').textContent = (delta ? '左侧减少，右侧增加' : before.year+' 空心 · '+after.year+' 实心') + '  /  ' + unit;
      one('#comparison-desc').textContent = pair+'，'+(delta ? deltaLabel : valueLabel)+'，单位 '+unit+'。'+glyphs.map(({id}) =>
        byId[id].label+' '+(delta ? signed(after.values[id]-before.values[id]) : number(before.values[id])+' 到 '+number(after.values[id]))).join('；');
      all('[data-mode]').forEach(button => button.setAttribute('aria-pressed',button.dataset.mode === mode));
      const target = glyphs.map(({id,y}) => {
        const value = after.values[id]-before.values[id];
        const dx = value / deltaLimit * deltaWidth;
        const bx = before.values[id] / amountLimit * (chart.xMax-chart.xMin);
        const ax = after.values[id] / amountLimit * (chart.xMax-chart.xMin);
        return {
          ox:origin, px:origin, pw:delta ? 0 : bx, po:delta ? 0 : 1,
          x:delta ? origin+Math.min(0,dx) : origin, w:delta ? Math.abs(dx) : ax,
          lx:delta ? origin+dx+(value<0 ? -11 : 11) : origin+Math.max(ax,bx)+13,
          ly:y+7,label:delta ? signed(value) : number(before.values[id])+' → '+number(after.values[id]),
          direction:value < 0 && delta ? 'end' : 'start',
          accessible:byId[id].label+'：'+before.year+' '+number(before.values[id])+'，'+after.year+' '+number(after.values[id])+'，变化 '+signed(value)+' '+unit
        };
      });
      if (frame !== undefined) cancelAnimationFrame(frame);
      const start = displayed;
      const t0 = performance.now();
      const duration = reduced.matches || !start ? 0 : 660;
      const interpolate = (index,key,end,p) => start ? start[index][key]+(end-start[index][key])*p : end;
      const animate = now => {
        const progress = duration ? Math.min(1,Math.max(0,(now-t0)/duration)) : 1;
        const movement = 1-Math.pow(1-progress,3);
        const labelOpacity = duration ? Math.max(0,(progress-.24)/.76) : 1;
        displayed = target.map((entry,i) => {
          const state = {...entry};
          for (const key of ['ox','px','pw','po','x','w','lx']) state[key] = interpolate(i,key,entry[key],movement);
          const glyph = glyphs[i];
          set(glyph.previous,{x:state.px,width:state.pw,opacity:state.po});
          set(glyph.current,{x:state.x,width:state.w});
          set(glyph.label,{x:state.lx,y:state.ly,'text-anchor':state.direction,opacity:labelOpacity});
          glyph.label.textContent = entry.label;
          glyph.group.querySelector('title').textContent = entry.accessible;
          return state;
        });
        set(zero,{x1:displayed[0].ox,x2:displayed[0].ox});
        set(marker,{x:displayed[0].ox});
        frame = progress < 1 ? requestAnimationFrame(animate) : undefined;
      };
      animate(t0);
    }
    all('[data-mode]').forEach(button => button.addEventListener('click',() => {
      if (mode !== button.dataset.mode) {
        mode = button.dataset.mode;
        stopReveal();
        render();
      }
    }));
    picker.addEventListener('change',() => { stopReveal(); render(); });
    reduced.addEventListener('change',() => { stopReveal(); render(); });
    render();
    revealEvidence();
  }

  function initTrend() {
    const chart = one('#trend-chart');
    const left = 12, right = 666, top = 14, bottom = 289;
    const max = Math.max(...rows.flatMap(row => Object.values(row.values)));
    const x = i => left+i*(right-left)/(rows.length-1);
    const y = value => bottom-(value/max)*(bottom-top);
    const group = svg(chart,'g');
    const axis = svg(chart,'g');
    [0,Math.floor((rows.length-1)/2),rows.length-1].filter((i,k,a) => a.indexOf(i) === k).forEach(i =>
      svg(axis,'text',{x:x(i),y:315,class:'svg-date','text-anchor':i ? 'end' : 'start'},rows[i].year));
    const plots = Object.fromEntries(series.map(item => {
      const points = rows.map((row,i) => [x(i),y(row.values[item.id])]);
      const trace = svg(group,'polyline',{points:points.map(point=>point.join(',')).join(' '),class:'trace '+slot(item)});
      return [item.id,trace];
    }));
    const annotation = svg(chart,'g');
    const dot = svg(annotation,'circle',{r:5.5});
    const end = svg(annotation,'text',{x:right+13,class:'svg-focus-value'});
    const reader = one('#trend-data');
    ['trend-name','trend-number','trend-context','trend-values'].forEach((name,i) => {
      const element = document.createElement(i === 1 ? 'strong' : 'div');
      element.id = name;
      reader.append(element);
    });
    let active;
    let highlight;

    function select(id) {
      if (active === id) return;
      if (highlight) highlight.cancel();
      active = id;
      const item = byId[id];
      for (const [key,plot] of Object.entries(plots)) plot.classList.toggle('active-trace',id === key);
      group.append(plots[id]);
      set(dot,{class:'mark '+slot(item),cx:right,cy:y(last.values[id])});
      set(end,{y:Math.max(19,y(last.values[id])-10)});
      end.textContent = number(last.values[id]);
      one('#trend-name').textContent = item.label;
      one('#trend-number').textContent = signed(last.values[id]-first.values[id]);
      one('#trend-context').textContent = first.year+' → '+last.year+data.yearSuffix+'累计净变化 · '+unit;
      one('#trend-values').textContent = number(first.values[id])+' → '+number(last.values[id])+' '+unit;
      one('#trend-chart-desc').textContent = item.label+'，'+rows.map(row => row.year+data.yearSuffix+' '+number(row.values[id])).join('；')+' '+unit;
      if (!reduced.matches && plots[id].animate) {
        highlight = plots[id].animate([{opacity:.3},{opacity:1}],{duration:370,easing:'ease-out'});
      }
    }
    series.forEach(item => {
      one('#series-picker').append(focusButton(item));
    });
    focusListeners.push(select);
  }

  drawOverview();
  drawOpeningEvidence();
  initComparison();
  initTrend();
  selectFocus(data.focus);
})();

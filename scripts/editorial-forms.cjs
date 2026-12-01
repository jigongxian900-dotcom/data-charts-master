'use strict';

const assert = require('node:assert/strict');
const {nestedLevels}=require('./evidence-relationships.cjs');

module.exports = ({h,n,svg,group,tx,dot,line,area,fill,polar}) => {
  const add = values => values.reduce((a,b)=>a+b,0);
  const positive = value => Number.isFinite(value)&&value>0;
  const nonnegative = value => Number.isFinite(value)&&value>=0;
  const text = value => typeof value==='string' && value.trim();
  const unique = values => values.every(text)&&new Set(values).size===values.length;
  const pct = value => new Intl.NumberFormat('zh-CN',{maximumFractionDigits:1}).format(value)+'%';
  const arc = (cx,cy,r,from,to) => {
    const end=polar(cx,cy,r,to);
    return 'M'+polar(cx,cy,r,from).join(' ')+'A'+r+' '+r+' 0 '+(to-from>180?1:0)+' 1 '+end.join(' ');
  };
  function sector(cx,cy,inner,outer,from,to){
    const edge=arc(cx,cy,outer,from,to);
    if (!inner) return edge+'L'+cx+' '+cy+'Z';
    return edge+'L'+polar(cx,cy,inner,to).join(' ')+'A'+inner+' '+inner+' 0 '+(to-from>180?1:0)+' 0 '+
      polar(cx,cy,inner,from).join(' ')+'Z';
  }
  const seriesRows = (data,min,max) => {
    assert.ok(Array.isArray(data)&&data.length>=min&&data.length<=max&&
      data.every(row=>Array.isArray(row)&&row.length===2&&nonnegative(row[1]))&&unique(data.map(([name])=>name)),
    'Supply distinct labels and finite nonnegative values');
    return data;
  };

  function facetColumns(f) {
    const {periods,data}=f;
    assert.ok(Array.isArray(periods)&&periods.length>=2&&periods.length<=4&&unique(periods), 'Use shared ordered periods');
    assert.ok(Array.isArray(data)&&data.length>=2&&data.length<=4&&unique(data.map(([label])=>label))&&
      data.every(([,row])=>Array.isArray(row)&&row.length===periods.length&&row.every(nonnegative)),
    'Supply a complete series for each panel');
    assert.ok(['shared','independent'].includes(f.scale), 'Choose whether panels share a scale');
    const shared=Math.max(1,...data.flatMap(([,row])=>row));
    if (f.units) assert.ok(Array.isArray(f.units)&&f.units.length===data.length&&f.units.every(positive),
      'Supply one positive mark unit for each facet');
    return '<div class="figure-facets" style="--facets:'+data.length+'">'+data.map(([label,row],panel)=>{
      const high=f.scale==='shared'?shared:Math.max(1,...row),bottom=185;
      const slot=220/row.length, between=i=>20+(i+.5)*slot;
      const marks=row.map((value,i)=>{
        const x=between(i), w=Math.min(41,slot*.63),height=value/high*138;
        const kind=i===row.length-1?'core':'facet-previous';
        const step=f.units?.[panel];
        const segmented=step&&row.every(v=>Number.isInteger(v/step)&&v/step<=60);
        const mark=segmented
          ? '<g class="facet-bar '+kind+'">'+Array.from({length:value/step},(_,j)=>{
            const band=step/high*138;
            return area(x-w/2,bottom-band*(j+1),w,band,'facet-unit');
          }).join('')+'</g>'
          : area(x-w/2,bottom-height,w,height,'facet-bar '+kind,'rx="2"');
        return tx(x,bottom+22,periods[i],'facet-period','middle')+
          group(i,mark+tx(x,bottom-height-9,n(value),'facet-read facet-badge','middle'),label+' '+periods[i]+' '+n(value));
      }).join('');
      const growth=row.at(-2)>0?(row.at(-1)/row.at(-2)-1)*100:null;
      return '<section><header><h3>'+h(label)+'</h3>'+(growth===null?'':
        '<b>'+h((growth>0?'+':'')+pct(growth))+' <span>较 '+h(periods.at(-2))+'</span></b>')+'</header>'+
        svg({...f,title:label},260,215,line(20,bottom,240,bottom)+marks)+'</section>';
    }).join('')+'</div>';
  }

  function metricBand(f) {
    assert.ok(Array.isArray(f.data)&&f.data.length>=2&&f.data.length<=6&&f.data.every(item=>
      Array.isArray(item)&&item.length===4&&item.every(text))&&unique(f.data.map(([period])=>period)),
    'Supply 2–6 named moments with a label, value and note');
    return '<div class="metric-band" style="--slots:'+f.data.length+'">'+f.data.map(([period,label,value,context],i)=>
      '<section class="'+(i===f.data.length-1?'metric-lead':i===0?'metric-start':'metric-peer')+
      '" data-beat="'+i+'" style="--delay:'+i*.13+'s"><span class="metric-time">'+h(period)+
      '</span><h3>'+h(label)+'</h3><b>'+h(value)+'</b><p>'+h(context)+'</p></section>').join('')+'</div>';
  }

  function milestoneRail(f) {
    const rows=f.data;
    assert.ok(Array.isArray(rows)&&rows.length>=2&&rows.every((row,i)=>Array.isArray(row)&&row.length===4&&
      Number.isInteger(row[0])&&row[0]>=1000&&row[0]<=9999&&(!i||row[0]>rows[i-1][0])&&row.slice(1).every(text)),
      'Supply named events in ascending calendar years');
    const first=rows[0][0], last=rows.at(-1)[0], span=last-first+1;
    assert.ok(span<=8,'For more than eight years, use a continuous timeline');
    const years=new Map(rows.map(([year,...entry])=>[year,entry]));
    return '<ol class="milestone-rail" style="--years:'+span+'">'+Array.from({length:span},(_,i)=>{
      const year=first+i, entry=years.get(year);
      return '<li class="'+(year===last?'latest':'')+'" style="--arrival:'+Math.min(i*.11,.62)+'s">'+
        '<div class="milestone-year'+(entry?' is-event':'')+'">'+year+'</div>'+
        (entry?'<div class="milestone-reading" data-milestone-reading><h3>'+h(entry[0])+'</h3><strong>'+
          h(entry[1])+'</strong><p>'+h(entry[2])+'</p></div>':'')+'</li>';
    }).join('')+'</ol>';
  }

  function clockRecords(records) {
    assert.ok(Array.isArray(records)&&records.length>0&&records.every(([hour,minute,marked])=>
      Number.isInteger(hour)&&hour>=0&&hour<24&&Number.isInteger(minute)&&minute>=0&&minute<60&&typeof marked==='boolean'),
    'Supply actual hours, minutes and an event flag');
    return records;
  }

  function eventClock(f) {
    const records=clockRecords(f.data);
    assert.ok(records.length<=96,'Use binned time for more than 96 events');
    const bins=Array(8).fill(0);
    const lanes=[];
    const ordered=records.map(([hr,min,key])=>[hr*60+min,key]).sort((a,b)=>a[0]-b[0]);
    const marks=ordered.map(([mid,key])=>{
      bins[Math.floor(mid/180)]++;
      let lane=lanes.findIndex(times=>times.every(t=>Math.min(Math.abs(mid-t),1440-Math.abs(mid-t))>=8));
      if(lane===-1){lane=lanes.length;lanes.push([])}
      lanes[lane].push(mid);
      return [mid,key,lane];
    });
    const r0=73, cx=160, cy=117, step=Math.min(13,34/lanes.length);
    const pad=value=>String(value).padStart(2,'0');
    const clock=Array.from({length:24},(_,i)=>{
      const degree=i*15-90, at=polar(cx,cy,98,degree), to=polar(cx,cy,i%6?102:106,degree);
      const label=polar(cx,cy,113,degree);
      return line(...at,...to,'event-tick')+(i%6?'':tx(label[0],label[1]+4,pad(i),'event-hour','middle'));
    }).join('');
    const events=marks.map(([minute,key,lane],i)=>{
      const angle=minute/4-90;
      const x=polar(cx,cy,r0-lane*step,angle), end=polar(cx,cy,r0-lane*step+step*.8,angle);
      const label=pad(Math.floor(minute/60))+':'+pad(minute%60)+(key?' · '+(f.special||'关键事件'):'');
      return '<g class="clock-record'+(key?' clock-highlight':'')+'" style="--arrival:'+
        (Math.floor(i/Math.max(1,records.length-1)*15)*.045)+'s"><title>'+h(label)+'</title>'+
        line(...x,...end,'event-mark')+(key?dot(...end,3,'event-point'):'')+'</g>';
    }).join('');
    const total=tx(cx,cy+7,n(records.length),'event-total','middle')+tx(cx,cy+25,f.unit||'条记录','event-hour','middle');
    return svg(f,320,238,clock+events+total)+'<ol class="clock-bins">'+bins.map((count,i)=>
      '<li'+(count===Math.max(...bins)?' class="clock-peak"':'')+'><span>'+pad(i*3)+'–'+pad((i+1)*3)+
      '</span><b>'+n(count)+'</b></li>').join('')+'</ol>';
  }

  function clockRose(f) {
    const records=clockRecords(f.data);
    const bins=Array.from({length:8},(_,i)=>records.filter(([hour])=>Math.floor(hour/3)===i));
    const max=Math.max(...bins.map(bin=>bin.length));
    const cx=218,cy=178,r0=46,radiusCount=count=>Math.sqrt(r0*r0+(133*133-r0*r0)*count/max);
    const hour=v=>String(v).padStart(2,'0');
    return svg(f,436,350,bins.map((bin,i)=>{
      const start=-88+i*45,end=start+41,mid=start+20.5;
      const hits=bin.filter(([, ,hit])=>hit).length;
      const [x,y]=polar(cx,cy,152,mid);
      const ring=bin.length?'<path class="'+(bin.length===max?'core':'rose-light')+
        '" d="'+sector(cx,cy,r0,radiusCount(bin.length),start,end)+'"/>':'';
      const evidence=hits?'<path class="rose-feature" d="'+arc(cx,cy,radiusCount(bin.length)+5,start,end)+'"/>':'';
      return tx(x,y,hour(i*3)+'–'+hour((i+1)*3),'rose-axis','middle')+
        group(i,ring+evidence+(bin.length?tx(x,y+17,n(bin.length),'rose-count','middle'):''),
          hour(i*3)+':00–'+hour((i+1)*3)+':00'+ ' · '+n(bin.length)+' 次，'+n(hits)+' 次登上 HN 首页');
    }).join('')+tx(cx,cy+5,n(records.length),'rose-total','middle')+tx(cx,cy+25,'次发布','rose-axis','middle'));
  }

  function windRose(f) {
    const {bins,data}=f;
    assert.ok(Array.isArray(bins)&&bins.length>=2&&bins.length<=7&&unique(bins), 'Supply wind speed bands');
    const names=['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
    const order=data.length===8?names.filter((_,i)=>i%2===0):names;
    assert.ok(data.length===order.length&&data.every((row,i)=>Array.isArray(row)&&row[0]===order[i]&&
      row.length===bins.length+1&&row.slice(1).every(nonnegative)), 'Use complete compass order with known counts');
    const total=Math.max(...data.map(row=>add(row.slice(1))));
    assert.ok(positive(total),'The wind observation set is empty');
    const cx=228,cy=176, step=360/data.length, radial=v=>128*Math.sqrt(v/total);
    const notes=data.map(([dir,...counts],i)=>{
      let start=0;
      const mid=-90+step*i, [x,y]=polar(cx,cy,151,mid);
      return tx(x,y+4,dir,'rose-axis','middle')+group(i,counts.map((value,j)=>{
        const inner=radial(start);
        start+=value;
        if (!value)return '';
        return '<path fill="'+fill(j)+'" d="'+sector(cx,cy,inner,radial(start),mid-step*.42,mid+step*.42)+'">'+
          '<title>'+h(dir+' · '+bins[j]+' · '+n(value)+(f.unit||''))+'</title></path>';
      }).join(''),dir+' · '+n(start)+(f.unit||''));
    }).join('');
    return svg(f,456,352,notes)+
      '<ul class="legend-list wind-key">'+bins.map((label,i)=>'<li><i style="--c:'+fill(i)+'"></i>'+h(label)+'</li>').join('')+'</ul>';
  }

  function arcMeter(f) {
    assert.ok(Array.isArray(f.data)&&f.data.length===2&&nonnegative(f.data[0])&&positive(f.data[1])&&
      ['share','progress'].includes(f.mode),'Supply numerator, denominator and rate meaning');
    const [value,whole]=f.data;
    assert.ok(f.mode==='progress'||value<=whole,'Share cannot exceed the whole');
    const ratio=value/whole, base=arc(191,154,108,-194,14);
    const graphic=svg(f,382,208,'<path d="'+base+'" class="open-track"/>'+
      (value?'<path d="'+base+'" class="open-value" pathLength="1" style="--portion:'+Math.min(1,ratio)+
        '" stroke-dasharray="'+Math.min(1,ratio)+' 1"/>':'')+
      tx(191,147,pct(ratio*100),'open-reading','middle')+
      tx(191,174,f.showGap?'达成率':n(value)+' / '+n(whole)+(f.unit?' '+f.unit:''),'open-caption','middle')+
      (ratio>1&&!f.showGap?tx(191,196,'超目标 '+n(value-whole)+(f.unit?' '+f.unit:''),'open-caption','middle'):''));
    if(!f.showGap) return graphic;
    assert.equal(f.mode,'progress','A gap readout requires a target');
    const gap=whole-value;
    return '<div class="meter-pair">'+graphic+'<dl>'+[
      ['实绩',value],['目标',whole],[gap<0?'超目标':'距目标',Math.abs(gap)],
    ].map(([label,num],index)=>'<div'+(index===2?' class="meter-gap"':'')+'><dt>'+label+
      '</dt><dd>'+n(num)+' <span>'+h(f.unit||'')+'</span></dd></div>').join('')+'</dl></div>';
  }

  function sliceRing(f) {
    const data=seriesRows(f.data,2,6);
    const sum=add(data.map(([,value])=>value));
    assert.ok(sum>0,'Supply a positive whole');
    let angle=-90;
    const focusIndex=f.focus===undefined?0:data.findIndex(([label])=>label===f.focus);
    assert.ok(focusIndex>=0,'Name a slice present in the composition');
    assert.ok(f.focusInk===undefined||['accent','neutral'].includes(f.focusInk),'Choose accent or neutral ring ink');
    assert.ok(f.labelPart===undefined||data.some(([label,value])=>label===f.labelPart&&value>0),
      'A ring callout needs a named, positive slice');
    const nested=f.includedPart;
    if(nested!==undefined){
      const parent=data.find(([label])=>label===nested?.parent);
      assert.ok(parent&&text(nested.label)&&Number.isFinite(nested.value)&&nested.value>=0&&nested.value<=parent[1],
        'An included part needs a parent slice, a label, and a value within its parent');
    }
    const focusGroup=f.focusGroup;
    let groupRead='',groupCaption='',groupMark='';
    if(focusGroup!==undefined){
      assert.ok(f.focus===undefined&&nested===undefined&&text(focusGroup?.label)&&Array.isArray(focusGroup?.parts)&&
        focusGroup.parts.length>=2&&focusGroup.parts.length<data.length,'Name a group of slices within the whole');
      const start=data.findIndex(([label])=>label===focusGroup.parts[0]);
      assert.ok(start>=0&&focusGroup.parts.every((label,i)=>data[start+i]?.[0]===label&&data[start+i][1]>0),
        'Group adjacent positive slices in display order');
      const before=add(data.slice(0,start).map(([,value])=>value));
      const value=add(data.slice(start,start+focusGroup.parts.length).map(([,value])=>value));
      const first=-90+360*before/sum, last=first+360*value/sum;
      const unit=f.unit?' '+f.unit:'';
      groupRead=n(value);
      groupCaption=focusGroup.label+(f.unit?' · '+f.unit:'');
      const tick=angle=>line(...polar(150,126,69,angle),...polar(150,126,79,angle),'group-ring-tick');
      groupMark=group(data.length,'<path class="group-ring-arc" pathLength="1" d="'+arc(150,126,71,first,Math.min(last,first+359.999))+
        '"/>'+tick(first)+tick(last),focusGroup.label+' '+groupRead+unit+'，占'+pct(value/sum*100));
      const benchmark=focusGroup.benchmark;
      if(benchmark!==undefined){
        assert.ok(text(benchmark?.label)&&Number.isFinite(benchmark.value)&&benchmark.value>0&&benchmark.value<sum,
          'Set a named comparison within the whole');
        const mark=-90+360*benchmark.value/sum;
        const [x,y]=polar(150,126,106,mark);
        groupMark+=line(...polar(150,126,82,mark),x,y,'group-ring-reference')+
          tx(x+(x>215?-5:5),y+4,benchmark.label,'group-ring-reference-label',x>215?'end':'start');
      }
    }
    const ink=f.focusInk==='neutral'?'var(--ink)':'var(--accent)';
    const colors=data.map(([label],i)=>{
      const inGroup=focusGroup?.parts.indexOf(label);
      if(focusGroup){
        const tone=inGroup>=0?Math.max(46,100-26*inGroup):Math.max(13,28-i*3);
        return 'color-mix(in srgb,'+ink+' '+tone+'%,var(--paper))';
      }
      return i===focusIndex?ink:'color-mix(in srgb,'+ink+' '+Math.max(15,58-i*12)+'%,var(--paper))';
    });
    let callout='',calloutAbove=false;
    const marks=data.map(([label,value],i)=>{
      const start=angle, sweep=360*value/sum;
      angle+=sweep;
      if (!value) return '';
      let leader='';
      if(label===f.labelPart){
        const middle=start+sweep/2;
        const [x,y]=polar(150,126,94,middle), [outerX,outerY]=polar(150,126,109,middle);
        calloutAbove=y<126;
        const gutter=calloutAbove?8:245, edge=calloutAbove?0:253;
        leader='<path class="ring-callout-line" d="M'+x+' '+y+'L'+outerX+' '+outerY+'V'+gutter+'H150V'+edge+'"/>';
        callout='<span class="ring-callout-label">'+h(label)+' <b>'+h(n(value)+(f.unit?' '+f.unit:''))+'</b></span>';
      }
      let child='';
      if(nested?.parent===label&&nested.value>0){
        const end=start+360*nested.value/sum;
        const boundary=deg=>{
          const [x1,y1]=polar(150,126,77,deg),[x2,y2]=polar(150,126,87,deg);
          return line(x1,y1,x2,y2,'nested-ring-boundary');
        };
        child='<g class="ring-child" style="color:'+colors[i]+'"><title>'+
          h(label+' · 其中 '+n(nested.value)+(f.unit?' '+f.unit:'')+nested.label)+'</title>'+
          '<path class="thin-slice nested-ring-arc" pathLength="1" d="'+arc(150,126,77,start,Math.min(end,start+359.999))+'"/>'+
          boundary(start)+boundary(end)+'</g>';
      }
      return group(i,'<path class="thin-slice" pathLength="1" d="'+arc(150,126,91,start,Math.min(angle,start+359.999))+'" stroke="'+colors[i]+'"/>'+child+leader,
        label+' '+pct(value/sum*100));
    }).join('');
    const diagram=svg(f,300,253,marks+groupMark+
      tx(150,125,groupRead||(f.focus===undefined?n(sum):pct(data[focusIndex][1]/sum*100)),'open-reading','middle')+
      tx(150,150,groupCaption||(f.focus===undefined?(f.unit||'合计'):f.focus),'open-caption','middle'));
    const graphic=callout?'<div class="ring-callout-diagram">'+(calloutAbove?callout:'')+diagram+(calloutAbove?'':callout)+'</div>':diagram;
    return '<div class="slice-ring'+(f.focus===undefined&&!focusGroup?'':' focused-composition')+(focusGroup?' grouped-composition':'')+
      (f.focusInk==='neutral'?' neutral-ring':'')+'">'+graphic+
      '<ol>'+data.map(([label,value],i)=>'<li data-beat="'+i+'" style="--delay:'+i*.12+'s"><i style="--swatch:'+
        colors[i]+'"></i><span>'+h(label)+(nested?.parent===label?
          '<small class="included">其中 '+h(n(nested.value)+(f.unit?' '+f.unit:'')+nested.label)+'</small>':'')+
        '</span><b>'+h(f.unit==='%'?n(value)+'%':n(value))+'</b></li>').join('')+
      (f.focus===undefined&&!focusGroup?'':'<li class="composition-total"><span>合计</span><b>'+h(n(sum)+(focusGroup&&f.unit?' '+f.unit:f.unit||''))+'</b></li>')+'</ol></div>';
  }

  function dropRails(f) {
    const rows=seriesRows(f.data,2,9);
    const levels=nestedLevels(rows.map(([,value])=>value));
    assert.ok(text(f.cohort),'Name the common cohort');
    const maxLoss=Math.max(...levels.slice(0,-1).map(level=>level.exclusive));
    const digits=f.digits??1;
    assert.ok(Number.isInteger(digits)&&digits>=0&&digits<=3,'Stage rates support zero to three fractional digits');
    const rate=value=>value.toLocaleString('zh-CN',{maximumFractionDigits:digits})+'%';
    const base=44,z=rows.length*55+46;
    const rails=rows.map(([name,value],i)=>{
      const y=base+i*55, width=334*value/rows[0][1];
      const leftOf=w=>115+(f.shape==='centered'?(334-w)/2:0);
      const left=leftOf(width), previous=i?334*rows[i-1][1]/rows[0][1]:0;
      const lost=i?levels[i-1].exclusive:0;
      const loss=i?(levels[i].fromParent!==null?rate(levels[i].fromParent)+' '+(f.stepRateLabel||'保留')+
        (f.showDifference===false?'':' · 少 '+n(lost)):'上一步为 0'):'';
      const delay=i*260+(i>0?180:0);
      const join=i?'<path class="rail-join" d="M'+leftOf(previous)+' '+(y-53)+'H'+
        (leftOf(previous)+previous)+'L'+(left+width)+' '+(y-17)+'H'+left+'Z"/>':'';
      return '<g class="ordered-proof" style="--arrival:'+delay+'ms"><title>'+h(name+' '+n(value))+'</title>'+
        join+tx(100,y,name,'rail-label','end')+
        area(left,y-17,width,19,i===0||i===rows.length-1?'rail-main ribbon-reveal':'rail-sub ribbon-reveal')+
        tx(left+width+11,y,n(value),'rail-read')+
        (loss?tx(506,y,loss,lost&&lost===maxLoss?'rail-loss rail-label':'rail-label'):'')+'</g>';
    }).join('');
    return svg(f,720,z,rails)+ '<p class="figure-note">'+h(f.cohort)+
      (rows.length===2?'':' · 入口到终点 '+h(rate(levels.at(-1).fromWhole)))+'</p>';
  }

  function laneFlow(f) {
    const {left,right,data}=f;
    assert.ok(Array.isArray(left)&&Array.isArray(right)&&left.length>0&&right.length>0&&left.length<=5&&right.length<=5&&
      unique(left)&&unique(right)&&Array.isArray(data)&&data.length>0&&data.every(([a,b,v])=>
        left.includes(a)&&right.includes(b)&&positive(v)), 'Supply known positive edges and labels for both sides');
    assert.equal(new Set(data.map(([a,b])=>JSON.stringify([a,b]))).size,data.length,'Combine duplicate edges before drawing');
    const sum=add(data.map(([, ,v])=>v)), gap=22, width=750, height=295;
    const magnitude=(223-gap*(Math.max(left.length,right.length)-1))/sum;
    function side(names,idx){
      const total=names.map(name=>add(data.filter(r=>r[idx]===name).map(([, ,value])=>value)));
      let y=30+(Math.max(left.length,right.length)-names.length)*gap/2;
      return new Map(names.map((name,i)=>{
        assert.ok(total[i]>0,'A flow group must have a known edge');
        const amount=total[i]*magnitude, entry={total:total[i],y,amount,at:y,index:i};
        y+=amount+gap;
        return [name,entry];
      }));
    }
    const a=side(left,0),b=side(right,1);
    const ordered=[...data].sort((p,q)=>left.indexOf(p[0])-left.indexOf(q[0]) || right.indexOf(p[1])-right.indexOf(q[1]));
    const ribbons=ordered.map(([from,to,value],i)=>{
      const s=a.get(from), t=b.get(to), thickness=value*magnitude,p=s.at,q=t.at;
      s.at+=thickness;t.at+=thickness;
      const d='M168 '+p+'C338 '+p+' 414 '+q+' 582 '+q+'V'+(q+thickness)+'C414 '+(q+thickness)+' 338 '+(p+thickness)+
        ' 168 '+(p+thickness)+'Z';
      return group(i,'<path class="flow-band ribbon-reveal" fill="'+fill(s.index)+'" d="'+d+'"/>',
        from+' → '+to+' · '+n(value)+(f.unit?' '+f.unit:''));
    }).join('');
    function labels(map,x,side){
      return [...map].map(([name,g])=>area(x,g.y,5,g.amount,side?'flow-node':'',side?'':'fill="'+fill(g.index)+'"')+
        tx(x+(side?13:-8),g.y+g.amount/2-3,name,'flow-name',side?'start':'end')+
        tx(x+(side?13:-8),g.y+g.amount/2+15,n(g.total),'flow-total',side?'start':'end')).join('');
    }
    return svg(f,width,height,ribbons+labels(a,163,false)+labels(b,582,true))+
      '<ul class="legend-list edge-labels">'+ordered.map(([from,to,val])=>
        '<li><i style="--c:'+fill(a.get(from).index)+'"></i>'+h(from+' → '+to)+' <b>'+h(n(val))+'</b></li>').join('')+'</ul>';
  }

  function paperDots(f) {
    const rows=seriesRows(f.data,2,6);
    const total=add(rows.map(([,amount])=>amount));
    assert.ok(total>0&&total<=150&&rows.every(([,amount])=>Number.isInteger(amount)), 'Supply whole record counts up to 150');
    return '<div class="paper-dot-groups" style="--groups:'+rows.length+'">'+rows.map(([name,value],i)=>
      '<section data-beat="'+i+'" style="--delay:'+i*.14+'s;--dot-color:'+fill(i)+'"><h3>'+h(name)+'</h3><b>'+n(value)+'</b>'+
      '<div class="paper-dots" role="img" aria-label="'+h(name+' · '+n(value))+'">'+
      '<i></i>'.repeat(value)+'</div></section>').join('')+'</div>';
  }

  function countedShare(f) {
    const {part,total}=f;
    assert.ok(Number.isSafeInteger(total)&&total>0&&total<=1200&&Number.isSafeInteger(part)&&part>=0&&part<=total,
      'Unit counts require a known whole of at most 1,200 and a nested part');
    assert.ok(text(f.partLabel)&&text(f.wholeLabel)&&text(f.unit),'Label the counted group, whole and unit');
    const blocks=Math.ceil(total/100), columns=Math.min(blocks,6);
    const width=columns*114, height=Math.ceil(blocks/columns)*112;
    let marks='';
    for(let i=0;i<total;i++){
      const block=Math.floor(i/100),cell=i%100;
      const x=6+114*(block%columns)+9*(cell%10), y=9+112*Math.floor(block/columns)+9*Math.floor(cell/10);
      marks+=area(x,y,6.4,6.4,i<part?'count-chosen':'count-other');
    }
    return '<div class="counted-share">'+svg(f,width,height,marks)+'<p><strong>'+n(part)+' / '+n(total)+'</strong> '+
      h(f.wholeLabel)+'中'+h(f.partLabel)+'的占比为 '+n(100*part/total)+'%。每格 1 '+h(f.unit)+'。</p></div>';
  }

  function tileCounts(f) {
    const rows=seriesRows(f.data,4,8);
    assert.ok(rows.every(([,value])=>value>0),'A tile must have positive area');
    const total=add(rows.map(([,v])=>v));
    const cut=Math.ceil(rows.length/2),batches=[rows.slice(0,cut),rows.slice(cut)];
    return '<div class="count-tiles" style="grid-template-rows:'+batches.map(row=>add(row.map(([,v])=>v))+'fr').join(' ')+
      '" aria-label="'+h(f.title)+'">'+batches.map((row,j)=>'<div style="grid-template-columns:'+
        row.map(([,v])=>'minmax(0,'+v+'fr)').join(' ')+'">'+row.map(([label,value],i)=>
        '<section class="tile-volume '+(!i&&!j?'tile-focus':'')+'" data-beat="'+(i+4*j)+'" data-count="'+value+
        '" style="--delay:'+((i+4*j)*.09)+'s;--tile-tone:'+Math.round(10+value/total*130)+'%"><b>'+
        n(value)+'</b><span>'+h(label)+'</span></section>').join('')+'</div>').join('')+'</div>';
  }
  function lollipopRows(f){
    const rows=[...seriesRows(f.data,2,16)];
    if(f.size!==undefined){
      const {values,reference}=f.size||{};
      assert.ok(text(reference?.label)&&positive(reference.value)&&values&&
        Object.keys(values).length===rows.length&&rows.every(([label])=>Object.hasOwn(values,label)&&positive(values[label])),
        'Match one physical radius to each object and give a named radius reference');
      if(!f.ordered)rows.sort((a,b)=>b[1]-a[1]);
      const high=Math.max(1,...rows.map(([,value])=>value));
      const largest=Math.max(reference.value,...Object.values(values));
      const radius=value=>18*value/largest;
      const left=128,right=547,width=760,step=44;
      const bottom=67+step*rows.length;
      const referenceX=681;
      const guide=dot(referenceX-78,25,radius(reference.value),'symbol-reference')+
        tx(referenceX-54,30,reference.label+' '+n(reference.value),'lollipop-label');
      return svg(f,width,bottom+32,guide+
        line(left,bottom,right,bottom)+tx(left,bottom+19,'0','lollipop-label','middle')+
        tx(right,bottom+19,n(high)+(f.unit?' '+f.unit:''),'lollipop-label','end')+
        rows.map(([label,value],i)=>{
          const y=64+i*step,x=left+(right-left)*value/high,r=radius(values[label]);
          return tx(left-12,y+4,label,'lollipop-label','end')+group(i,
            line(left,y,x,y,'lollipop-stem')+dot(x,y,r,'symbol-circle')+
            tx(x+r+8,y+4,n(value),'lollipop-read')+
            tx(referenceX,y+4,n(values[label]),'lollipop-read','middle'),
            label+' '+n(value)+'，半径 '+n(values[label]));
        }).join(''));
    }
    rows.sort((a,b)=>b[1]-a[1]);
    const compact=f.treatment==='editorial',width=compact?420:640;
    const labelWidth=label=>Array.from(label,ch=>ch.charCodeAt(0)>127?17:10).reduce((a,b)=>a+b,0);
    const high=Math.max(1,rows[0][1]);
    const left=compact?Math.min(200,Math.max(108,...rows.map(([label])=>12+labelWidth(label)))):161;
    const right=width-(compact?63:75);
    return svg(f,width,rows.length*30+21,rows.map(([label,value],i)=>{
      const y=18+i*30,x=left+(right-left)*value/high;
      return tx(left-12,y+4,label,'lollipop-label','end')+group(i,
        line(left,y,x,y,'lollipop-stem')+dot(x,y,i===0?7:4.8,i===0?'core':'lollipop-point')+
        tx(x+14,y+4,n(value),'lollipop-read'),label+' '+n(value));
    }).join(''));
  }

  function rankedTable(f) {
    const rows=[...seriesRows(f.data,2,16)].sort((a,b)=>b[1]-a[1]);
    return '<table class="ranked-table" aria-label="'+h(f.title)+'"><thead><tr><th scope="col">'+
      h(f.categoryLabel||'项目')+'</th><th scope="col">'+h(f.unit||'数量')+'</th></tr></thead><tbody>'+
      rows.map(([name,value])=>'<tr'+(value===rows[0][1]?' class="rank-lead"':'')+
        '><th scope="row">'+h(name)+'</th><td>'+n(value)+'</td></tr>').join('')+'</tbody></table>';
  }

  function trendDelta(f) {
    const rows=f.data;
    assert.ok(Array.isArray(rows)&&rows.length>=4&&rows.length<=10&&
      rows.every(row=>Array.isArray(row)&&row.length===2&&Number.isFinite(row[1]))&&
      unique(rows.map(([date])=>date)),'Supply 4–10 comparable observations with distinct dates');
    const values=rows.map(([,v])=>v);
    const min=Math.min(...values),max=Math.max(...values);
    const padding=min===max?Math.max(1,Math.abs(min)*.025):0;
    const [lo,hi]=f.domain||[min-padding,max+padding];
    assert.ok(Number.isFinite(hi-lo)&&hi>lo&&values.every(v=>v>=lo&&v<=hi),
      'The concentration and delta panels need a valid level scale');
    const changes=values.slice(1).map((v,i)=>v-values[i]);
    const maxChange=Math.max(...changes.map(Math.abs))||1;
    const x=i=>100+i*845/(rows.length-1);
    const y=v=>208-(v-lo)/(hi-lo)*150;
    const low=changes.some(v=>v<0)?348:366;
    const height=changes.some(v=>v<0)?40:61;
    const numeral=v=>n(v)+(f.unit?' '+f.unit:'');
    const route=values.map((v,i)=>(i?'L':'M')+x(i)+' '+y(v)).join('');
    const track='<path class="chronicle-path" pathLength="1" d="'+route+'"/>';
    const detail=rows.map(([label,value],i)=>{
      const pos=x(i),top=y(value),delta=changes[i-1];
      const bar=i?height*Math.abs(delta)/maxChange:0;
      const anchor=i===0?'start':i===rows.length-1?'end':'middle';
      const offset=i===0?5:i===rows.length-1?-5:0;
      const point='<g class="chronicle-point" style="--arrival:'+(.15+.83*i/(rows.length-1))+
        's"><title>'+h(label+' · '+numeral(value))+'</title>'+
        dot(pos,top,i===rows.length-1?5:3,i===rows.length-1?'secondary':'core')+
        tx(pos+offset,top-13,n(value),i===rows.length-1?'chronicle-terminal':'chronicle-number',anchor)+'</g>';
      const change=i?'<g class="chronicle-change" style="--arrival:'+(.93+i*.075)+'s"><title>'+
        h(label+' · 较上期 '+numeral(delta))+'</title>'+
        area(pos-16,delta<0?low:low-bar,32,bar,'chronicle-bar '+(delta<0?'chronicle-negative ':'')+
          (Math.abs(delta)===maxChange?'core':'facet-previous'))+
        tx(pos,delta<0?low+bar+16:low-bar-8,(delta>0?'+':'')+n(delta),'chronicle-number','middle')+'</g>':'';
      return point+change+tx(pos,420,label,'chronicle-year','middle');
    }).join('');
    return svg(f,1045,438,tx(100,21,'年均值 · '+(f.unit||''),'chronicle-key')+
      tx(81,y(hi)+4,n(hi),'chronicle-key','end')+tx(81,low-0,'0','chronicle-key','end')+
      tx(81,y(lo)+4,n(lo),'chronicle-key','end')+
      line(100,y(lo),945,y(lo))+tx(100,266,'较上期变化 · '+(f.unit||''),'chronicle-key')+
      line(100,low,945,low)+track+detail);
  }

  function shareStrip(f) {
    const rows=seriesRows(f.data,2,6);
    assert.ok(rows.every(([,value])=>positive(value)),'The share strip needs positive, additive parts');
    const whole=add(rows.map(([,value])=>value));
    assert.ok(positive(whole),'Supply a finite total');
    const fractions=rows.map(([,value])=>value/whole);
    const top=Math.max(...fractions);
    assert.ok(f.focus===undefined||rows.some(([label])=>label===f.focus),'Choose a displayed group for focus');
    const focus=f.highlight??(f.focus===undefined?undefined:[f.focus]);
    assert.ok(focus===undefined||(Array.isArray(focus)&&focus.length&&unique(focus)&&
      focus.every(name=>rows.some(([label])=>label===name))),'Highlight displayed, distinct parts');
    const selected=i=>focus===undefined?fractions[i]===top:focus.includes(rows[i][0]);
    const sizing=fractions.map(fraction=>'minmax(0,'+fraction+'fr)').join(' ');
    const shade=i=>selected(i)?100:Math.max(20,65-i*13);
    const aligned=fractions.every(p=>p>=.14);
    const proof=f.evidenceSpread?' data-jee-proof':'';
    const mark=f.evidenceSpread?' data-jee-band':'';
    const read=f.evidenceSpread?' data-jee-read':'';
    return '<div class="share-strip'+(aligned?' share-aligned':'')+'"'+proof+' style="--shares:'+sizing+';--parts:'+rows.length+'">'+
      '<div class="share-track" aria-hidden="true"'+mark+'>'+rows.map(([,v],i)=>
        '<i class="share-piece" style="--weight:'+shade(i)+'%;--delay:'+i*.10+'s"></i>').join('')+'</div>'+
      '<dl'+read+'>'+rows.map(([label,value],i)=>'<div'+(selected(i)?' class="share-strong"':'')+'>'+
        '<dt><i aria-hidden="true" style="--weight:'+shade(i)+'%"></i>'+h(label)+'</dt><dd><b>'+
        pct(100*fractions[i])+'</b><span>'+n(value)+(f.unit?' '+h(f.unit):'')+'</span></dd></div>').join('')+
      '</dl></div>';
  }
  function weightedSector(f){
    const rows=f.data;
    assert.ok(Array.isArray(rows)&&rows.length>=2&&rows.length<=8&&
      rows.every(row=>Array.isArray(row)&&row.length===3&&positive(row[1])&&nonnegative(row[2]))&&
      unique(rows.map(row=>row[0])),'Use two to eight disjoint categories, positive weights and nonnegative intensities');
    assert.ok(text(f.weightUnit)&&text(f.intensityUnit)&&text(f.weightLabel)&&text(f.intensityLabel),'Name both measures and their units');
    const total=add(rows.map(row=>row[1]));
    if(f.weightUnit==='%')assert.ok(Math.abs(total-100)<1e-6,'Shares must cover the full denominator');
    const maximum=Math.max(...rows.map(row=>row[2]));
    const areas=rows.map(row=>row[1]*row[2]);
    const highest=Math.max(...areas);
    const legend=[],marks=[];
    let degrees=-90;
    for(const [i,[label,weight,intensity]] of rows.entries()){
      const end=degrees+360*weight/total;
      const outer=Math.sqrt(38**2+(116**2-38**2)*(maximum?intensity/maximum:0));
      const tip=label+' · '+f.weightLabel+' '+n(weight)+f.weightUnit+' · '+f.intensityLabel+' '+n(intensity)+f.intensityUnit;
      const attrs=' data-record="'+h(label)+'" data-tip="'+h(tip)+'"';
      const x=polar(150,134,127,(degrees+end)/2);
      const divider='<path d="'+arc(150,134,38,degrees,end)+'" fill="none" stroke="var(--muted)"/>';
      const wedge=intensity?'<path d="'+sector(150,134,38,outer,degrees,end)+'" class="weighted-wedge" style="--tone:'+ (areas[i]===highest?85:34)+'%"/>':'';
      marks.push('<g'+attrs+'>'+group(i,divider+wedge,tip)+'</g>');
      // A very small sector carries its label in the adjacent reading table.
      if(end-degrees>=15)marks.push(tx(x[0],x[1]+3,String(i+1),'tick','middle'));
      legend.push('<tr'+attrs+'><th scope="row">'+(i+1)+'　'+h(label)+'</th><td>'+n(weight)+h(f.weightUnit)+'</td><td>'+n(intensity)+h(f.intensityUnit)+'</td></tr>');
      degrees=end;
    }
    return '<div class="weighted-sector">'+svg(f,300,268,marks.join(''))+
      '<div><table class="ed-table"><thead><tr><th>类别</th><th>'+h(f.weightLabel)+'</th><th>'+h(f.intensityLabel)+'</th></tr></thead><tbody>'+
      legend.join('')+'</tbody></table><label class="edition-mode">查看类别 <select data-trace-select><option value="">全部</option>'+
      rows.map(row=>'<option value="'+h(row[0])+'">'+h(row[0])+'</option>').join('')+'</select></label>'+
      '<output data-trace-read data-initial="" aria-live="polite"></output></div></div>';
  }
  return {weightedSector,facetColumns,metricBand,milestoneRail,eventClock,clockRose,windRose,arcMeter,sliceRing,dropRails,laneFlow,paperDots,countedShare,tileCounts,lollipopRows,rankedTable,trendDelta,shareStrip};
};

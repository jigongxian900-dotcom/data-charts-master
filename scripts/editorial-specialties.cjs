
'use strict';

const assert = require('node:assert/strict');

module.exports = function specialties(C) {
  const {h,n,svg,group,tx,dot,line,area,title,key,fill,polar,seriesPath,max} = C;
  const path = (d,attrs) => '<path d="'+d+'" '+attrs+'/>';
  const getRange = values => [Math.min(...values),Math.max(...values)];
  const scale = (domain,a,b) => v=>a+(v-domain[0])*(b-a)/(domain[1]-domain[0]||1);
  const linearPath = (coords,cls) => path(seriesPath(coords),'class="'+cls+'" pathLength="1"');
  const color = i => 'style="fill:'+fill(i)+'"';
  function histogram(f){
    const rows=f.data, w=700,base=241, range=[rows[0][0],rows.at(-1)[1]], x=scale(range,35,665);
    const densities=rows.map(([a,b,v])=>v/(b-a)), hi=max(densities);
    return svg(f,w,280,line(35,base,665,base)+rows.map(([a,b,v],i)=>{
      const X=x(a),W=x(b)-X, height=densities[i]/hi*190;
      return group(i,area(X+.6,base-height,W-1.2,height,(densities[i]===hi?'core':'muted')+' rise')+
        (rows.length<17?tx(X+W/2,base-height-9,n(v),'small','middle'):'')+
        (rows.length<17||!(i%4)?tx(X,base+17,a,'tick','middle'):''),a+'–'+b+' · '+n(v));
    }).join('')+tx(665,base+17,range[1],'tick','middle'));
  }
  function boxplot(f){
    const rows=f.data,w=730,z=51+rows.length*45;
    const ext=getRange(rows.flatMap(([,v,out])=>[...v,...out]));
    const x=scale([Math.min(0,ext[0]),ext[1]],143,620);
    const ticks=Array.from({length:6},(_,i)=>i*ext[1]/5);
    return svg(f,w,z,rows.map(([name,[lo,q1,mid,q3,hi],out],i)=>{
      const y=25+45*i;
      const color='color-mix(in srgb,var(--accent) '+(25+Math.round(59*mid/ext[1]))+'%,var(--paper))';
      return group(i,tx(116,y+5,name,'','end')+line(x(lo),y,x(hi),y)+line(x(lo),y-6,x(lo),y+6)+line(x(hi),y-6,x(hi),y+6)+
        area(x(q1),y-11,x(q3)-x(q1),22,'','rx="2" fill="'+color+'"')+line(x(mid),y-11,x(mid),y+11,'keyline')+
        out.map(v=>dot(x(v),y,4,'hollow')).join('')+tx(720,y+5,n(mid),'read','end'),
      name+' · '+[lo,q1,mid,q3,hi].join(' / ')+(out.length?' · 离群 '+out.join('、'):''));
    }).join('')+line(x(0),z-25,x(ext[1]),z-25)+ticks.map(v=>line(x(v),z-24,x(v),z-20)+tx(x(v),z-6,n(v),'tick','middle')).join('')+tx(718,z-6,'中位数','tick','end'));
  }
  function ohlc(f){
    const rows=f.data,w=765,z=277,base=247;
    const range=getRange(rows.flatMap(r=>r.slice(1))),y=scale(range,223,25),step=670/rows.length;
    const ticks=Array.from({length:5},(_,i)=>range[0]+i*(range[1]-range[0])/4);
    const extremes=[rows.findIndex(r=>r[2]===range[1]),rows.findIndex(r=>r[3]===range[0])];
    return svg(f,w,z,line(55,25,55,base)+line(55,base,725,base)+ticks.map(v=>line(50,y(v),55,y(v))+tx(43,y(v)+4,n(v),'tick','end')).join('')+
      rows.map(([label,o,hi,lo,c],i)=>{
        const x=55+(i+.5)*step, top=y(Math.max(o,c)), chunk=Math.min(step*.58,30);
        return group(i,line(x,y(lo),x,y(hi),c>=o?'keyline':'baseline')+
          area(x-chunk/2,top,chunk,Math.max(1,Math.abs(y(o)-y(c))),(c>=o?'outline-candle':'secondary')+' rise')+
          (i===extremes[0]?tx(x,y(hi)-9,'最高 '+n(hi),'small map-label','middle'):i===extremes[1]?tx(x,y(lo)+15,'最低 '+n(lo),'small map-label','middle'):'')+
          (i%Math.ceil(rows.length/8)===0||i===rows.length-1?tx(x,base+20,label,'tick','middle'):''),
          label+' · 开 '+n(o)+' 高 '+n(hi)+' 低 '+n(lo)+' 收 '+n(c));
      }).join(''))+key([['空心收涨','',0],['实心收跌','',1]]);
  }
  function stackArea(f){
    const all=f.series, periods=all[0][1].length;
    const hi=max(all[0][1].map((_,i)=>all.reduce((s,r)=>s+r[1][i],0)));
    const x=i=>44+i*585/(periods-1),y=scale([0,hi],205,23);
    const base=Array(periods).fill(0);
    const names=[];
    const marks=all.map(([label,values],j)=>{
      const top=values.map((v,i)=>base[i]+v);
      names.push([label,values.at(-1),y((top.at(-1)+base.at(-1))/2)]);
      const coords=top.map((v,i)=>[x(i),y(v)]).concat(base.map((v,i)=>[x(i),y(v)]).reverse());
      const go=group(j,path(seriesPath(coords)+'Z','fill="'+fill(j)+'" fill-opacity=".87" stroke="var(--paper)" stroke-width="1"'),
        label+' · 末期 '+n(values.at(-1)));
      base.splice(0,periods,...top);return go;
    }).join('');
    const latest=base.at(-1);
    return svg(f,765,248,line(44,205,629,205)+marks+tx(629,y(latest)-9,n(latest),'read','end')+
      (f.compactLegend?'':names.map(([label,v,yy])=>tx(640,yy+4,label+' '+n(v),'small')).join(''))+
      tx(44,230,f.labels?.[0]||'第 1 期','tick')+tx(629,230,f.labels?.at(-1)||'第 '+periods+' 期','tick','end'))+
      (f.compactLegend?key(names.map(([label,v],i)=>[label,n(v)+(f.unit?' '+f.unit:''),i])):'');
  }
  function pairedTimeline(f){
    const series=f.series, periods=series[0][1].length,w=760,z=262, x=i=>56+655*i/(periods-1);
    const maximum=series.map(r=>max(r[1])), caps=[108,229],mins=[23,143];
    return svg(f,w,z,series.map(([label,vs],s)=>{
      const base=caps[s],y=scale([0,maximum[s]],base,mins[s]);
      const solid=vs.map((v,i)=>[x(i),y(v)]);
      const ticks=[0,maximum[s]/2,maximum[s]];
      return tx(56,mins[s]-8,label,'tick')+line(56,base,711,base)+line(56,mins[s],56,base)+
        ticks.map(v=>line(51,y(v),56,y(v))+tx(45,y(v)+4,n(v),'small','end')).join('')+
        (s===0?vs.map((v,i)=>group(i,area(x(i)-5,y(v),10,base-y(v),v===maximum[s]?'core rise':'muted rise'),'第 '+(i+1)+' 日 · '+n(v))).join(''):
          path(seriesPath(solid)+'L711 '+base+'L56 '+base+'Z','fill="var(--wash)"')+
          linearPath(solid,'series-line tracked')+tx(713,solid.at(-1)[1]-8,n(vs.at(-1)),'read','end'));
    }).join('')+tx(56,251,'第 1 日','tick')+tx(x(Math.floor(periods/2)),251,'第 '+(Math.floor(periods/2)+1)+' 日','tick','middle')+
      tx(712,251,'第 '+periods+' 日','tick','end'));
  }
  function volumeShare(f) {
    const {data, totalLabel, partLabel, unit} = f;
    assert.ok([totalLabel,partLabel,unit].every(value=>typeof value==='string'&&value.trim()),
      'Label the total, subset and unit');
    assert.ok(Array.isArray(data)&&data.length>=2&&data.length<=15&&data.every(row=>
      Array.isArray(row)&&row.length===3&&typeof row[0]==='string'&&row[0].trim()&&
      row.slice(1).every(value=>value===null||Number.isFinite(value)&&value>=0)&&
      (row[1]===null||row[2]===null||row[2]<=row[1])), 'Use 2–15 periods with a nonnegative subset within each total');
    assert.equal(new Set(data.map(([label])=>label)).size,data.length,'Period labels must be unique');
    const record=data.map(([label,total,part])=>({label,total,part,ratio:total>0&&part!==null?part/total:null}));
    const maximum=Math.max(0,...record.map(({total})=>total??0))||1;
    const w=920, z=311, first=92, step=752/record.length, base=135, ratioBase=273;
    const x=i=>first+(i+.5)*step;
    const yTotal=scale([0,maximum],base,34), yRatio=scale([0,1],ratioBase,180);
    const number=value=>value===null?'缺报':n(value)+' '+unit;
    const selected=record.length-1;
    const percent=new Intl.NumberFormat('zh-CN',{style:'percent',maximumFractionDigits:1});
    const ratio=value=>value===null?'无可比占比':percent.format(value);
    const reading=({label,total,part,ratio:share})=>label+' · '+totalLabel+' '+number(total)+' · '+partLabel+' '+number(part)+' · '+ratio(share);
    const guides=record.map((_,i)=>area(x(i)-step*.42,25,step*.84,ratioBase-25,
      'volume-focus'+(i===selected?' period-selected':''),'data-period-index="'+i+'"')).join('');
    const bars=record.map(({label,total},i)=>{
      const width=Math.min(47,step*.53);
      const mark=total===null?tx(x(i),base-8,'—','volume-label','middle'):
        total===0?dot(x(i),base,3.4,'volume-column'):
        area(x(i)-width/2,yTotal(total),width,base-yTotal(total),'volume-column volume-grow');
      const read=(i===selected||total===maximum)&&total!==null?
        '<g data-jee-read>'+tx(x(i),yTotal(total)-9,n(total),'volume-label','middle')+'</g>':'';
      return '<g data-period-index="'+i+'" class="'+(i===selected?'period-selected':'')+'">'+
        group(Math.min(i,4),mark+read,label+' · '+number(total))+'</g>';
    }).join('');
    let coords=[], paths=[];
    const flush=()=>{
      if(coords.length>1) paths.push(path(seriesPath(coords),'class="volume-ratio" pathLength="1" data-jee-draw'));
      coords=[];
    };
    record.forEach(({ratio:share},i)=>{
      if(share===null)flush();
      else coords.push([x(i),yRatio(share)]);
    });
    flush();
    const dots=record.map(({label,ratio:share},i)=>'<g data-jee-read data-period-index="'+i+'"'+
      (i===selected?' class="period-selected"':'')+'>'+
      (share===null?tx(x(i),ratioBase-6,'—','volume-label','middle'):
        dot(x(i),yRatio(share),4.4,'volume-ratio-point')+
        (i===selected?tx(x(i),yRatio(share)-12,ratio(share),'volume-label','middle'):''))+
      title(label+' · '+ratio(share))+'</g>').join('');
    const end=first+step*record.length;
    const axis=tx(first,20,totalLabel+' · '+unit,'volume-label')+
      line(first,base,end,base)+tx(first-10,base+5,'0','volume-label','end')+
      tx(first-10,yTotal(maximum)+5,n(maximum),'volume-label','end')+
      tx(first,166,partLabel+'占比','volume-label')+
      line(first,yRatio(.5),end,yRatio(.5),'volume-reference')+tx(first-10,yRatio(.5)+5,'50%','volume-label','end')+
      line(first,ratioBase,end,ratioBase)+tx(first-10,ratioBase+5,'0%','volume-label','end')+
      tx(first-10,yRatio(1)+5,'100%','volume-label','end')+
      record.map(({label},i)=>record.length<=9||i===selected||i%2===0?
        tx(x(i),300,label,'volume-label','middle'):'').join('');
    const menu=record.map((item,i)=>'<option value="'+i+'" data-reading="'+h(reading(item))+'"'+
      (i===selected?' selected':'')+'>'+h(item.label)+'</option>').join('');
    return '<div class="volume-share" data-volume-share data-jee-proof style="--jee-start:810ms;--jee-travel:520ms">'+
      svg(f,w,z,guides+axis+'<g style="--jee-start:0ms;--jee-travel:710ms">'+bars+'</g>'+
        '<g>'+paths.join('')+dots+'</g>')+
      '<div class="period-inspector"><label>查看期间 <select data-period-inspector>'+menu+
      '</select></label><output data-period-reading aria-live="polite">'+h(reading(record[selected]))+'</output></div></div>';
  }
  function tree(f){
    const rows=f.data, groups=[...new Set(rows.map(r=>r[0]))], w=780,z=290, total=rows.reduce((s,r)=>s+r[2],0);
    const readings=[];
    let left=10;
    const parts=groups.map((label,i)=>{
      const selected=rows.filter(r=>r[0]===label),subtotal=selected.reduce((s,r)=>s+r[2],0),width=subtotal/total*760;
      let top=48;
      const marks=[...selected].sort((a,b)=>b[2]-a[2]).map(([name,sub,v],j)=>{
        const high=v/subtotal*212;
        const rect=group(j,area(left,top,width,high,'tile-stamp',color(i))+
          (high>=18&&width>=74?tx(left+9,top+Math.min(23,high*.72),sub+' · '+n(v),'label-on-fill'):''),
          name+' · '+sub+' '+n(v));
        top+=high;return rect;
      }).join('');
      const share=n(subtotal/total*100)+'%';
      if(f.compactLegend) readings.push([label,share,i]);
      const whole=(f.compactLegend?'':tx(left+4,31,label.replace(/ · .*/,'')+' · '+share,'tick'))+marks;
      left+=width;return whole;
    }).join('');
    return svg(f,w,z,parts+tx(10,282,'合计 '+n(total)+(f.unit?' '+f.unit:''),'tick'))+
      (f.compactLegend?key(readings):'');
  }
  function density(f) {
    const series=f.series, w=760,z=60+series.length*53;
    const hi=max(series.flatMap(r=>r[1].map(p=>p[0]))), peak=max(series.flatMap(r=>r[1].map(p=>p[1]))), x=scale([0,hi],136,719);
    const ticks=f.ticks||Array.from({length:5},(_,i)=>Math.round(hi*i/4));
    return svg(f,w,z,series.map(([label,items,stat],i)=>{
      const base=61+i*53, pts=items.map(([v,d])=>[x(v),base-d/peak*40]);
      const d=seriesPath(pts);
      const peakPoint=f.centerLabels?items.reduce((best,item)=>Math.abs(item[0]-stat)<Math.abs(best[0]-stat)?item:best,items[0]):
        items.reduce((best,item)=>item[1]>best[1]?item:best,items[0]);
      const shape=d+'L'+pts.at(-1)[0]+' '+base+'L'+pts[0][0]+' '+base+'Z';
      const taste=f.centerLabels?pts.filter((_,j)=>j%2===0).map(([xx,yy])=>line(xx,base,xx,yy,'density-atom')).join(''):'';
      return group(i,tx(122,base-8,label,'tick','end')+line(136,base,719,base)+
        path(shape,'fill="var(--wash)"')+taste+path(d,'class="series-line tracked" pathLength="1"')+
        (f.peakLabels?dot(x(peakPoint[0]),base-peakPoint[1]/peak*40,3.2)+
          tx(x(peakPoint[0])+7,base-peakPoint[1]/peak*40-3,n(f.centerLabels?stat:peakPoint[0])+' h','small map-label'):''));
    }).join('')+ticks.filter(t=>t<=hi).map(t=>line(x(t),z-26,x(t),z-21)+tx(x(t),z-7,n(t),'tick','middle')).join(''));
  }
  function scatterCloud(f){
    const series=f.series,w=745,z=57+series.length*65,maxX=max(series.flatMap(r=>r[1]));
    const x=scale([0,maxX],139,705);
    return svg(f,w,z,series.map(([name,vs],i)=>{
      const y=39+i*65;
      const median=[...vs].sort((a,b)=>a-b)[Math.floor(vs.length/2)];
      return group(i,tx(125,y+4,name,'tick','end')+line(139,y+20,705,y+20)+
        vs.map((v,j)=>'<g>'+title(name+' · '+n(v))+dot(x(v),y+(j%9-4)*3.4,2.7,'muted')+'</g>').join('')+
        line(x(median),y-17,x(median),y+21,'keyline')+tx(x(median)+6,y-18,n(median),'small'));
    }).join('')+tx(139,z-6,'0','tick')+tx(705,z-6,n(maxX),'tick','end'));
  }
  function parallel(f) {
    const rows=f.data, labels=f.labels,w=750,z=305;
    const ranges=labels.map((_,i)=>f.domain||getRange(rows.map(r=>r[i+1])));
    const x=i=>70+600*i/(labels.length-1), y=(v,i)=>scale(ranges[i],252,51)(v);
    const rails=labels.map((label,i)=>line(x(i),50,x(i),254)+tx(x(i),27,label,'tick','middle')+
      tx(x(i),44,n(ranges[i][1]),'small','middle')+tx(x(i),276,n(ranges[i][0]),'small','middle')).join('');
    return svg(f,w,z,rails+rows.map(([label,...vs],i)=>{
      const coords=vs.map((v,j)=>[x(j),y(v,j)]);
      const d=seriesPath(coords),id='p'+i, tip=label+' · '+vs.map((v,j)=>labels[j]+' '+n(v)).join(' · ');
      return '<g class="route" '+(f.focus?(label===f.focus?'data-focus ':'data-secondary '):'')+'data-record="'+id+'" data-tip="'+h(tip)+'">'+title(tip)+
        path(d,'pathLength="1" style="stroke:'+(f.focus?(label===f.focus?'var(--accent)':'var(--neutral)'):fill(i))+'" class="series-line tracked"')+
        (label===f.focus?tx(coords.at(-1)[0]+11,coords.at(-1)[1]+3,label,'small map-label'):'')+'</g>';
    }).join(''))+key(f.focus?[[f.focus,'',0]]:rows.map(([label],i)=>[label,'',i]))+lookup(rows.map(([label],i)=>['p'+i,label]),rows.length+' 个对象');
  }
  function adoption(f) {
    const [labels,cols]=[0,1].map(i=>[...new Set(f.data.map(row=>row[i]))]);
    const w=735,z=61+labels.length*33,x=i=>142+i*556/cols.length,y=i=>40+i*33;
    const cell=556/cols.length-5;
    const marks=f.data.map(([label,ver,v],i)=>{
      const px=x(cols.indexOf(ver)),py=y(labels.indexOf(label));
      const color='color-mix(in srgb,var(--accent) '+Math.min(100,v+4)+'%,var(--paper))';
      return group(Math.floor(i/cols.length),area(px,py,cell,28,'','rx="2" fill="'+color+'"')+
        tx(px+cell/2,py+19,n(v)+'%',(v>=63?'label-on-fill ':'')+'read','middle'),label+' '+ver+' · '+n(v)+'%');
    }).join('');
    return svg(f,w,z,cols.map((label,i)=>tx(x(i)+cell/2,24,label,'tick','middle')).join('')+
      labels.map((label,i)=>tx(125,y(i)+18,label,'tick','end')).join('')+marks);
  }
  function spectrum(f) {
    const w=825,z=59+f.labels.length*57, x=v=>175+481*v/100, base=45;
    const items=f.labels.map((label,i)=>{
      const yy=base+i*57;
      const [left,right]=label.split(' / ');
      return tx(160,yy+4,left,'tick','end')+tx(677,yy+4,right,'tick')+
        line(175,yy,656,yy)+line(x(50),yy-7,x(50),yy+7)+
        f.data.map(([brand,...vs],j)=>{
          const v=vs[i],point=x(v);
          return group(i+j,'<circle cx="'+point+'" cy="'+(yy+(j?j-2:0)*7)+'" r="'+(j?4:7)+'" '+color(j)+'/>'+
            (!j?tx(point,yy-11,n(v),'read','middle'):''),brand+' · '+label+' · '+n(v));
        }).join('');
    }).join('');
    return svg(f,w,z,items+tx(175,z-9,'0','small','middle')+tx(x(50),z-9,'50','small','middle')+
      tx(656,z-9,'100','small','middle'))+key(f.data.map(([label],i)=>[label,'',i]));
  }
  function lookup(rows,initial,label='查看对象') {
    return '<div class="ed-routes"><label>'+h(label)+' <select data-trace-select><option value="">全部</option>'+
      rows.map(([key,v])=>'<option value="'+key+'">'+h(v)+'</option>').join('')+
      '</select></label><output class="ed-status" aria-live="polite" data-trace-read data-initial="'+h(initial)+'">'+h(initial)+'</output></div>';
  }
  function beeswarm(f) {
    const rows=f.data;
    const text=value=>typeof value==='string'&&Boolean(value.trim());
    assert.ok(Array.isArray(rows)&&rows.length&&rows.every(row=>Array.isArray(row)&&row.length===4&&
      row.slice(0,3).every(text)&&Number.isFinite(row[3]))&&new Set(rows.map(row=>row[1])).size===rows.length,
      'Bee swarm needs [group, record id, label, finite value] and unique record ids');
    assert.ok(text(f.unit),'Name the common measurement unit');
    const digits=f.digits;
    assert.ok(digits===undefined||(Number.isInteger(digits)&&digits>=0&&digits<=8),'Use zero to eight decimals for bee swarm labels');
    const read=new Intl.NumberFormat('zh-CN',digits===undefined?{maximumSignificantDigits:15}:
      {minimumFractionDigits:digits,maximumFractionDigits:digits}).format;
    const w=780,z=440,left=75,right=758,base=382,top=34;
    const extent=getRange(rows.map(row=>row[3]));
    const spread=extent[1]-extent[0];
    const pad=spread?spread*.05:Math.max(1,Math.abs(extent[0])*.05);
    const domain=f.domain??[extent[0]-pad,extent[1]+pad];
    assert.ok(Array.isArray(domain)&&domain.length===2&&domain.every(Number.isFinite)&&domain[0]<domain[1]&&
      domain[0]<=extent[0]&&domain[1]>=extent[1],'The bee swarm domain must contain every observation');
    const y=scale(domain,base,top);
    const ticks=f.valueTicks??[domain[0],(domain[0]+domain[1])/2,domain[1]];
    assert.ok(Array.isArray(ticks)&&ticks.every((value,i)=>Number.isFinite(value)&&value>=domain[0]&&value<=domain[1]&&
      (!i||value>ticks[i-1])),'Use ordered bee swarm tick values inside the measurement domain');
    const groups=new Map();
    rows.forEach((row,index)=>{
      const [label,id,,value]=row;
      if(!groups.has(label))groups.set(label,[]);
      groups.get(label).push({id,index,y:y(value)});
    });
    const step=(right-left)/groups.size;
    const parts=[...groups].map(([label,items])=>[label,items.sort((a,b)=>a.y-b.y||(a.id<b.id?-1:1))]);
    const pack=(items,radius)=>{
      const gap=radius*2+1.3,limit=step/2-radius-4;
      const placed=[];
      for(const item of items){
        const nearby=[];
        for(let i=placed.length-1;i>=0&&item.y-placed[i].y<gap;i--)nearby.push(placed[i]);
        const candidates=[0];
        for(const point of nearby){
          const distance=Math.sqrt(Math.max(0,gap**2-(item.y-point.y)**2));
          candidates.push(point.offset-distance,point.offset+distance);
        }
        candidates.sort((a,b)=>Math.abs(a)-Math.abs(b)||a-b);
        const offset=candidates.find(x=>Math.abs(x)<=limit&&nearby.every(point=>
          (x-point.offset)**2+(item.y-point.y)**2>=gap**2-1e-5));
        if(offset===undefined)return null;
        placed.push({...item,offset});
      }
      return placed;
    };
    let radius,layout;
    for(const size of [5.8,5.1,4.4,3.8,3.2,2.8]){
      const attempt=parts.map(([,items])=>pack(items,size));
      if(attempt.every(Boolean)){radius=size;layout=attempt;break;}
    }
    assert.ok(layout,'Bee swarm cannot separate the observations in this frame; use facets or a distribution summary');
    const axis=line(left,top,left,base)+line(left,base,right,base)+ticks.map(value=>
      line(left-4,y(value),left,y(value))+tx(left-9,y(value)+4,read(value),'tick','end')).join('');
    const descriptions=rows.map(([label,,name,value])=>name+' · '+label+' · '+read(value)+' '+f.unit);
    const marks=parts.map(([label,items],i)=>{
      const x=left+step*(i+.5);
      const middle=(items.length-1)/2;
      const median=f.showMedian?(rows[items[Math.floor(middle)].index][3]+rows[items[Math.ceil(middle)].index][3])/2:null;
      const summary=(median===null?'':'中位数 '+read(median)+' · ')+items.length+' 条';
      return group(i,layout[i].map(({id,index,y,offset})=>
        '<g data-swarm-point data-record="p'+index+'" data-observation-id="'+h(id)+'" data-value="'+rows[index][3]+
        '" data-tip="'+h(descriptions[index])+'" role="button" aria-label="'+h(descriptions[index])+'" tabindex="'+
        (rows.length<=40?'0':'-1')+'">'+title(descriptions[index])+dot(x+offset,y,radius,label===f.focus?'core':'swarm-point')+'</g>').join(''))+
        tx(x,base+21,label,'read','middle')+tx(x,base+41,summary,'tick swarm-summary','middle');
    }).join('');
    return svg(f,w,z,axis+marks).replace('role="img"','role="group"')+
      lookup(descriptions.map((description,i)=>['p'+i,description]),rows.length+' 条观测 · '+parts.length+' 组','查看记录');
  }
  function network(f) {
    const {nodes,edges}=f,w=760,z=427,cx=375,cy=211;
    const directed=f.directed===true, joiner=directed?' → ':' — ';
    const force=f.networkLayout==='force';
    if(f.networkLayout!==undefined&&!['force','ring'].includes(f.networkLayout))throw new RangeError('Choose force or ring for the network layout');
    assert.ok(Array.isArray(nodes)&&nodes.length&&nodes.every(node=>Array.isArray(node)&&typeof node[0]==='string'&&
      node[0].trim()&&Number.isFinite(node[1])&&node[1]>=0)&&new Set(nodes.map(node=>node[0])).size===nodes.length,
      'Network nodes need unique labels and nonnegative weights');
    const weight=max(nodes.map(r=>r[1]));
    const showNodeWeight=Boolean(f.nodeUnit)||nodes.some(([,value])=>value!==nodes[0][1]);
    const radii=nodes.map(([,val])=>2+Math.sqrt(val/weight)*(nodes.length<17?13:5));
    const lookupTable=new Map(nodes.map(([label],i)=>[label,i]));
    assert.ok(Array.isArray(edges)&&edges.every(edge=>Array.isArray(edge)&&lookupTable.has(edge[0])&&
      lookupTable.has(edge[1])&&(edge[2]==null||Number.isFinite(edge[2]))),'Every network edge must link two known nodes');
    const pairs=edges.map(([a,b])=>[lookupTable.get(a),lookupTable.get(b)]);
    const degree=nodes.map(()=>0);
    for(const [a,b] of pairs){degree[a]++;if(a!==b)degree[b]++;}
    const {forcePositions,placeNetworkLabels}=require('./editorial-force.cjs');
    const xy=force?forcePositions(radii,pairs,w,z):
      nodes.map((node,i)=>polar(cx,cy,nodes.length>100?(i%3)*36+102:155,i*360/nodes.length-90));
    const arrowId='network-arrow-'+Buffer.from(String(f.id||f.title)).toString('hex');
    const arrows=directed?'<defs>'+radii.map((radius,i)=>'<marker id="'+arrowId+'-'+i+
      '" markerWidth="10" markerHeight="10" refX="'+(radius+11)+'" refY="5" orient="auto" markerUnits="userSpaceOnUse" overflow="visible">'+
      '<path d="M1 1L10 5L1 9Z" fill="var(--accent)"/></marker>').join('')+'</defs>':'';
    const links=edges.map(([a,b,v],i)=>{
      const src=lookupTable.get(a),dst=lookupTable.get(b);
      const [x,y]=xy[src],[u,v2]=xy[dst];
      const description=a+joiner+b+(v==null?'':' · '+n(v)+(f.edgeUnit?' '+f.edgeUnit:''));
      return '<g class="route" data-source="'+src+'" data-target="'+dst+'" data-record="e'+i+'" data-tip="'+h(description)+'">'+title(description)+
        path('M'+x+' '+y+(src===dst?'c-24 -45 24 -45 0 0':force?'L'+u+' '+v2:'Q'+cx+' '+cy+' '+u+' '+v2),
          'stroke="var(--accent)" stroke-width="'+(nodes.length>30?.62:1.75)+'" fill="none"'+
          (directed?' marker-end="url(#'+arrowId+'-'+dst+')"':' class="tracked" pathLength="1"'))+'</g>';
    }).join('');
    const priority=nodes.map((_,i)=>i).sort((a,b)=>degree[b]-degree[a]).slice(0,nodes.length>30?7:nodes.length);
    const leaders=new Set(priority);
    const placed=force||nodes.length>30?placeNetworkLabels(nodes,xy,radii,priority,w,z):null;
    const dots=nodes.map(([label,val],i)=>{
      const [x,y]=xy[i],radius=radii[i],labelPosition=placed?.get(i);
      const caption=placed?(labelPosition?tx(labelPosition.x,labelPosition.y,label,'map-label tick',labelPosition.anchor):''):
        (leaders.has(i)?tx(x+(x>cx?12:-12),y+(y>cy?15:-11),label,'map-label tick',x>cx?'start':'end'):'');
      return '<g class="network-node" data-record="n'+i+'" data-node="'+i+'" data-label="'+h(label)+'" data-x="'+x+'" data-y="'+y+'" aria-label="'+h(label)+'" role="button" tabindex="'+(nodes.length<=24?'0':'-1')+'">'+group(i%13,dot(x,y,radius,i%4?'ink':'core')+
        caption,label+(showNodeWeight?' · '+n(val)+(f.nodeUnit?' '+f.nodeUnit:''):''))+'</g>';
    }).join('');
    return svg(f,w,z,arrows+links+dots).replace('role="img"','role="group" '+(force?'data-network-layout="force" ':'')+'data-network="'+(directed?'directed':'undirected')+'"')+
      lookup([...nodes.map(([label],i)=>['n'+i,'节点 · '+label]),...edges.map(([a,b],i)=>['e'+i,a+joiner+b])],nodes.length+' 节点 · '+edges.length+' 条连接','查看关联')+
      '<button type="button" data-network-reset hidden>恢复全图</button>';
  }
  function unitNetwork(f) {
    const w=760,z=340,rows=f.data;
    const hex=[...Array(15)].flatMap((_,y)=>Array.from({length:18},(_,x)=>{
      const a=(x-8.5)*9+y%2*4.5,b=(y-7)*8;
      return [a,b,Math.hypot(a,b)];
    })).sort((a,b)=>a[2]-b[2]);
    const cx=350,cy=171;
    const xy=rows.map((_,i)=>i===0?[cx,cy]:[cx+275*Math.cos((i-1)*2*Math.PI/(rows.length-1)-.85),cy+112*Math.sin((i-1)*2*Math.PI/(rows.length-1)-.85)]);
    const cords=xy.slice(1).map(([x,y],i)=>group(i+4,
      path('M'+cx+' '+cy+'Q'+((cx+x)/2+30)+' '+((cy+y)/2+17)+' '+x+' '+y,
        'fill="none" stroke="var(--muted)" stroke-width="1.1" stroke-dasharray="3 4"'))).join('');
    const bodies=rows.map(([label,count],i)=>{
      const [x,y]=xy[i];
      const positions=(i?hex:hex.filter(([, ,d])=>d>=34)).slice(0,count);
      if(positions.length!==count)throw new RangeError('Unit plot exceeds its marks capacity');
      const distance=positions.at(-1)?.[2]||0;
      const read=i?label+' '+n(count):label;
      const spokes=positions.map(([a,b])=>{
        const start=i?0:33/Math.hypot(a,b);
        return line(x+a*start,y+b*start,x+a,y+b,'cluster-ray');
      }).join('');
      return group(i,spokes+positions.map(([a,b])=>dot(x+a,y+b,2.55,i===0?'core':'ink')).join('')+
        (i?'':tx(x,y+10,n(count),'cluster-focus','middle'))+
        tx(x,y+distance+17,read,'read map-label','middle'),label+' · '+n(count));
    }).join('');
    return svg(f,w,z,cords+bodies);
  }
  function routes(f) {
    const rows=f.data, levels=Array.from({length:rows[0].length-1},(_,i)=>[...new Set(rows.map(r=>r[i]))]);
    const w=870,z=Math.max(285,Math.max(...levels.map(r=>r.length))*16+86);
    const count=rows.reduce((sum,row)=>sum+row.at(-1),0);
    const xs=levels.map((_,i)=>147+i*565/(levels.length-1)), gap=16;
    const bw=Math.min(...levels.map(items=>(z-48-gap*(items.length-1))/Math.max(1,count)));
    const nodes=levels.map((items,column)=>{
      let y=(z-count*bw-gap*(items.length-1))/2;
      return new Map(items.map(label=>{
        const value=rows.reduce((s,row)=>s+(row[column]===label?row.at(-1):0),0);
        const node={y,value,inlet:y,outlet:y};
        y+=gap+value*bw;
        return [label,node];
      }));
    });
    const bridge=(x0,y0,x1,y1,depth)=>{
      const mid=(x0+x1)/2;
      return 'M'+x0+' '+y0+'C'+mid+' '+y0+' '+mid+' '+y1+' '+x1+' '+y1+
        'V'+(y1+depth)+'C'+mid+' '+(y1+depth)+' '+mid+' '+(y0+depth)+' '+x0+' '+(y0+depth)+'Z';
    };
    const paths=rows.map((r,i)=>{
      const labels=r.slice(0,-1),v=r.at(-1), id='p'+i;
      const depth=v*bw, tip=labels.join(' → ')+' · '+n(v)+(f.unit?' '+f.unit:'');
      const ribbon=labels.slice(1).map((next,j)=>{
        const source=nodes[j].get(labels[j]), target=nodes[j+1].get(next);
        const d=bridge(xs[j]+4,source.outlet,xs[j+1]-4,target.inlet,depth);
        source.outlet+=depth;
        target.inlet+=depth;
        return path(d,'class="flow-band" fill="currentColor"');
      }).join('');
      return '<g class="route ribbon-reveal" data-record="'+id+'" data-tip="'+h(tip)+'" style="--delay:'+Math.min(i,12)*.064+
        's;color:'+fill(levels[0].indexOf(labels[0]))+'">'+title(tip)+ribbon+'</g>';
    }).join('');
    const names=nodes.map((column,i)=>[...column].map(([label,node])=>{
      const x=xs[i],height=node.value*bw,yy=node.y+height/2,left=i===0;
      return area(x-4,node.y,8,height,'ink')+
        tx(x+(left?-11:11),yy+4,label+(levels.length===2?' '+n(node.value):''),'small map-label',left?'end':'start');
    }).join('')).join('');
    const headings=(f.labels||[]).map((label,i)=>tx(xs[i],15,label,'tick','middle')).join('');
    return svg(f,w,z,paths+names+headings)+lookup(rows.map((r,i)=>['p'+i,r.slice(0,-1).join(' → ')]),rows.length+' 条有观测的路径 · '+n(count)+(f.unit?' '+f.unit:''),'选择路径');
  }
  function branches(f) {
    const root=f.tree,w=755,z=330;
    const columns=[[],[],[],[],[],[]];
    const edges=[];
    function traverse(node,i,parent){
      const ino={...node,index:columns[i].length,depth:i};
      columns[i].push(ino);
      if(parent)edges.push([parent,ino]);
      for(const child of node.children||[])traverse(child,i+1,ino);
    }
    traverse(root,0,null);
    const levels=columns.filter(r=>r.length),x=item=>33+item.depth*565/(levels.length-1||1),y=item=>19+(item.index+.5)*288/columns[item.depth].length;
    return svg(f,w,z,edges.map(([a,b],i)=>group(i%14,path('M'+(x(a)+4)+' '+y(a)+'C'+(x(a)+100)+' '+y(a)+' '+(x(b)-100)+' '+y(b)+' '+x(b)+' '+y(b),'class="keyline tracked" pathLength="1"'))).join('')+
      levels.flatMap(c=>c.map(item=>dot(x(item),y(item),item.depth===0?6:3.5)+
        tx(x(item)+8,y(item)+(item.depth===levels.length-1?4:-9),item.name,item.depth===0?'read map-label':'tick map-label'))).join(''));
  }
  function map(f){
    const valuesByName=new Map(f.data);
    const high=max(f.data.map(row=>row[1])),ceiling=Math.ceil(high/10)*10;
    const breaks=Array.from({length:5},(_,i)=>Math.round(ceiling/5*(i+1)));
    const color=i=>'color-mix(in srgb,var(--accent) '+(18+i*19)+'%,var(--paper))';
    const blank=h(f.id)+'-unreported';
    const hatch=f.hatch?'url(#'+blank+')':'var(--grid)';
    const leaders=new Set([...f.data].sort((a,b)=>b[1]-a[1]).slice(0,4).map(([name])=>name));
    const annotations=[];
    const out=f.regions.map(({name,d,cx,cy},i)=>{
      const v=valuesByName.get(name);
      const active=v!=null, level=breaks.findIndex(b=>v<=b);
      const short=f.codes?.[name]||'';
      const offset=f.labelOffsets?.[name];
      const [dx,dy]=offset||[0,0];
      const caption=active&&leaders.has(name)?(offset?line(cx,cy,cx+dx,cy+dy-4,'baseline'):'')+
        tx(cx+dx,cy+dy,(short?short+' ':'')+n(v),'read map-label','middle'):'';
      if(f.labelOffsets&&caption)annotations.push(caption);
      return group(i%14,path(d,'fill="'+(active?color(level):hatch)+'" stroke="var(--paper)" stroke-width=".63"')+
        (f.labelOffsets?'':caption),name+(active?' · '+n(v):' · 未列值'));
    }).join('');
    const legend=breaks.map((end,i)=>{
      const x=30+i*112;
      return area(x,401,23,9,'','fill="'+color(i)+'"')+tx(x+31,410,(i?(breaks[i-1]+1)+'–':'≤')+end,'small');
    }).join('')+area(606,401,23,9,'','fill="'+hatch+'"')+tx(637,410,'未列值','small');
    const pattern=f.hatch?'<defs><pattern id="'+blank+'" width="5" height="5" patternUnits="userSpaceOnUse">'+
      '<path d="M0 5L5 0" stroke="var(--muted)" opacity=".38" stroke-width=".65"/></pattern></defs>':'';
    return svg(f,760,429,pattern+out+annotations.join('')+legend);
  }
  function calendars(f){
    const cols=f.columns||[...new Set(f.data.map(r=>r[0]))],days=f.rows||[...new Set(f.data.map(r=>r[1]))],w=790,z=268;
    const size=690/cols.length,sp=Math.min(40,185/days.length),top=max(f.data.map(r=>r[2])),hi=f.scaleMax||top;
    return svg(f,w,z,days.map((label,i)=>tx(79,47+(i+.5)*sp,label,'small','end')).join('')+
      cols.map((label,i)=>{
        const text=f.calendarYear?(i%4===0?'第 '+(i+1)+' 周':''):label;
        return i%Math.ceil(cols.length/11)===0||f.calendarYear?tx(88+(i+.5)*size,34,text,'small','middle'):'';
      }).join('')+
      f.data.map(([x,y,v],i)=>{
        const px=88+cols.indexOf(x)*size, py=43+days.indexOf(y)*sp;
        const mark=f.dots?dot(px+size/2,py+sp/2,Math.sqrt(v/hi)*Math.min(13,sp*.44,size*.44),v===hi?'secondary':'core'):
          area(px,py,size-2,sp-2,'','fill="color-mix(in srgb,var(--accent) '+(v===0?5:18+v/hi*82)+'%,var(--paper))"');
        return group(Math.floor(i/18)%15,mark,x+' · '+y+' · '+n(v));
      }).join('')+tx(778,257,'最高 '+n(top)+(f.unit||''),'tick','end'));
  }
  function rank(f){
    const rows=f.data,w=745,z=251, length=rows[0].length-1;
    const x=i=>130+i*510/(length-1),hi=max(rows.flatMap(r=>r.slice(1))),y=scale([1,hi],43,215);
    const ranks=Array.from({length:hi},(_,i)=>line(117,y(i+1),123,y(i+1))+tx(107,y(i+1)+4,i+1,'tick','end')).join('');
    return svg(f,w,z,line(123,43,123,215)+tx(107,26,'名次','tick','end')+ranks+rows.map(([label,...values],i)=>{
      const points=values.map((v,j)=>[x(j),y(v)]);
      const d=path(seriesPath(points),'style="stroke:'+fill(i)+'" class="series-line tracked" pathLength="1"');
      return group(i,d+points.map(([a,b],j)=>'<circle cx="'+a+'" cy="'+b+'" r="3.7" '+color(i)+'/>'+ (j===length-1?tx(a+10,b+5,label,'tick'):'')).join(''),
        label+' · '+values.join(' → '));
    }).join('')+Array.from({length},(_,i)=>tx(x(i),240,f.labels?.[i]||'第 '+(i+1)+' 期','tick','middle')).join(''));
  }
  return {histogram,boxplot,ohlc,stackArea,pairedTimeline,volumeShare,tree,density,scatterCloud,adoption,parallel,spectrum,beeswarm,network,unitNetwork,routes,branches,map,calendars,rank};
};

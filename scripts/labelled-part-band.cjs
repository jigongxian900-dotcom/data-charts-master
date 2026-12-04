'use strict';
const {closedComposition}=require('./evidence-relationships.cjs');
const raw=new Intl.NumberFormat('zh-CN',{maximumSignificantDigits:15});
const pct=new Intl.NumberFormat('zh-CN',{maximumFractionDigits:1});
const textWidth=(value,size)=>Array.from(value).reduce((n,ch)=>n+(ch.codePointAt(0)>255?1.05:.71)*size,0);
function partStyle(index,center){
  const slot=index%8;
  const fallback=slot<6?'var(--accent)':'var(--cat-'+(slot-6)+',var(--accent))';
  const arrivalMs=Math.round(120+650*center/100);
  return '--part-color:var(--cat-'+slot+','+fallback+');--part-arrival:'+arrivalMs+'ms';
}
// The lower bound of each container range is the tightest placement in that range.
const sizes=[['stage',1200,20,28,102],['wide',900,20,28,102],['medium',480,15,22,86],['compact',280,13,17,72]];

module.exports=function labelledPartBand(f,escape){
  closedComposition(f.data.map(row=>row[1]),f.whole);
  let cumulative=0;
  const pieces=f.data.map(([label,value])=>{
    const share=value/f.whole*100,start=cumulative/f.whole*100;
    cumulative+=value;
    const percent=share>0&&share<.05?'<0.1%':share<100&&share>=99.95?'>99.9%':pct.format(share)+'%';
    return {label,value,share,start,center:start+share/2,
      percent,amount:raw.format(value)+' '+f.unit};
  });
  const rects=pieces.map((p,i)=>{
    const position='x="'+p.start+'" y="0" width="'+p.share+'" height="1"';
    const title=escape(p.label+' · '+p.percent+' · '+p.amount);
    return '<rect data-part="'+escape(p.label)+'" '+position+' style="'+partStyle(i,p.center)+'"><title>'+
      title+'</title></rect>';
  }).join('');
  const heights=[],groups=[];
  for(const [key,width,small,large,bandHeight] of sizes){
    const above=[],below=[];
    const labels=[],leaders=[];
    let previousOutside;
    for(const [i,p] of pieces.entries()){
      const natural=Math.ceil(1.13*Math.max(textWidth(p.label,small),textWidth(p.percent,large),textWidth(p.amount,small))+12);
      const labelWidth=Math.min(natural,width-4),inside=p.share*width/100>=natural+10;
      const center=Math.min(width-labelWidth/2,Math.max(labelWidth/2,p.center*width/100));
      const x=inside?p.center:center/width*100;
      const lines=Math.ceil((natural-12)/(width-16));
      if(!inside){
        const crowded=previousOutside&&(x-previousOutside.x)*width/100<(labelWidth+previousOutside.labelWidth)/2+9;
        const upper=Boolean(crowded&&!previousOutside.upper);
        const rows=upper?above:below;
        let row=rows.at(-1);
        if(!row||row.used+9+labelWidth>width){
          row={used:0,height:0,labels:[]};
          rows.push(row);
        }
        row.used+=(row.labels.length?9:0)+labelWidth;
        row.height=Math.max(row.height,Math.ceil((large+small*(lines+1))*1.32+10));
        const record={p,i,x,labelWidth,inside,row,upper};
        previousOutside=record;
        labels.push(record);
        row.labels.push(record);
        continue;
      }
      labels.push({p,i,x,labelWidth,inside,top:8});
    }
    const bandTop=above.reduce((total,row)=>total+row.height,0)+(above.length?8:0);
    let upperY=0,lowerY=bandTop+bandHeight+(below.length?15:0);
    for(const row of [...above,...below]){
      if(above.includes(row)){row.top=upperY;upperY+=row.height;}
      else {row.top=lowerY;lowerY+=row.height;}
      let left=0;
      for(const r of row.labels){
        r.left=Math.max(left,r.x*width/100-r.labelWidth/2);
        left=r.left+r.labelWidth+9;
      }
      let right=width;
      for(const r of [...row.labels].reverse()){
        r.left=Math.min(r.left,right-r.labelWidth);
        r.x=(r.left+r.labelWidth/2)*100/width;right=r.left-9;
      }
    }
    const text=labels.map(({p,i,x,labelWidth,inside,row,top,upper})=>{
      const y=inside?bandTop+top:row.top;
      if(!inside){
        const startY=upper?bandTop:bandTop+bandHeight,endY=upper?y+row.height-9:y;
        leaders.push('<line x1="'+p.center+'%" x2="'+x+'%" y1="'+startY+'" y2="'+endY+'" />');
      }
      const style='left:'+x+'%;top:'+y+'px;width:'+labelWidth+'px;'+partStyle(i,p.center);
      return '<div class="part-band-label '+(inside?'inside':'outside')+'" data-part="'+escape(p.label)+'" style="'+style+'">'+
        '<span>'+escape(p.label)+'</span><strong>'+escape(p.percent)+'</strong><small>'+escape(p.amount)+'</small></div>';
    }).join('');
    heights.push('--'+key+'-height:'+lowerY+'px','--'+key+'-top:'+bandTop+'px');
    groups.push('<div class="part-band-layout '+key+'"><svg class="part-band-leaders" aria-hidden="true">'+leaders.join('')+'</svg>'+text+'</div>');
  }
  return '<div class="labelled-part-band"><div class="part-band-body" style="'+heights.join(';')+'">'+
    '<svg class="part-band-segments" preserveAspectRatio="none" viewBox="0 0 100 1" role="img" aria-label="'+
    escape(f.title+' · '+f.wholeLabel+' '+raw.format(f.whole)+' '+f.unit)+'">'+rects+'</svg>'+groups.join('')+'</div></div>';
};

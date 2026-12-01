'use strict';
// Deterministic spring embedding. Coordinates are computed once, before exporting the HTML.
function forcePositions(radii,links,width,height){
  const count=radii.length;
  if(!count)return [];
  const cx=width/2,cy=height/2;
  const ideal=Math.sqrt((width-96)*(height-60)/count)*.60;
  const pos=radii.map((_,i)=>{
    const angle=(i+1)*Math.PI*(3-Math.sqrt(5)),r=Math.sqrt((i+.5)/count);
    return [cx+Math.cos(angle)*r*width*.39,cy+Math.sin(angle)*r*height*.39];
  });
  const clip=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
  const inset=(i,axis)=>radii[i]+(axis?14:34);
  for(let step=0;step<180;step++){
    const delta=pos.map(([x,y])=>[(cx-x)*.08,(cy-y)*.12]);
    for(let i=0;i<count;i++)for(let j=i+1;j<count;j++){
      const dx=pos[i][0]-pos[j][0],dy=pos[i][1]-pos[j][1];
      const distance=Math.max(0.01,Math.hypot(dx,dy));
      const force=ideal*ideal/(distance*distance);
      delta[i][0]+=dx*force;delta[i][1]+=dy*force;
      delta[j][0]-=dx*force;delta[j][1]-=dy*force;
    }
    for(const [i,j] of links){
      const dx=pos[i][0]-pos[j][0],dy=pos[i][1]-pos[j][1],force=Math.hypot(dx,dy)/ideal;
      delta[i][0]-=dx*force;delta[i][1]-=dy*force;
      delta[j][0]+=dx*force;delta[j][1]+=dy*force;
    }
    const temperature=10*(1-step/180)**1.6+.04;
    for(let i=0;i<count;i++){
      const [dx,dy]=delta[i],scale=Math.min(1,temperature/Math.max(.001,Math.hypot(dx,dy)));
      pos[i][0]+=dx*scale;
      pos[i][1]+=dy*scale;
    }
  }
  // Fit after the simulation so the bounding box cannot pull peripheral nodes into straight rows.
  const xs=pos.map(p=>p[0]),ys=pos.map(p=>p[1]);
  const xmin=Math.min(...xs),xmax=Math.max(...xs),ymin=Math.min(...ys),ymax=Math.max(...ys);
  const sx=(width-112)/Math.max(1,xmax-xmin),sy=(height-60)/Math.max(1,ymax-ymin);
  for(const p of pos){
    p[0]=cx+(p[0]-(xmin+xmax)/2)*Math.min(sx,sy*1.45);
    p[1]=cy+(p[1]-(ymin+ymax)/2)*Math.min(sy,sx*1.45);
  }
  // Keep actual circle boundaries apart after fitting the viewBox.
  for(let sweep=0;sweep<45;sweep++){
    let maxOverlap=0;
    for(let i=0;i<count;i++)for(let j=i+1;j<count;j++){
      let dx=pos[i][0]-pos[j][0],dy=pos[i][1]-pos[j][1];
      let distance=Math.hypot(dx,dy);
      if(!distance){dx=(i+j)%2?1:-1;dy=.37;distance=Math.hypot(dx,dy);}
      const overlap=radii[i]+radii[j]+3-distance;
      if(overlap<=0)continue;
      maxOverlap=Math.max(maxOverlap,overlap);
      const push=overlap/(2*distance);
      for(const [a,d,limit] of [[0,dx,width],[1,dy,height]]){
        pos[i][a]=clip(pos[i][a]+d*push,inset(i,a),limit-inset(i,a));
        pos[j][a]=clip(pos[j][a]-d*push,inset(j,a),limit-inset(j,a));
      }
    }
    if(maxOverlap<.05)break;
  }
  return pos.map(point=>point.map(v=>+v.toFixed(3)));
}

function placeNetworkLabels(nodes,pos,radii,priority,width,height){
  const result=new Map(),boxes=[];
  const intersects=(a,b)=>a.x<b.right+2&&a.right>b.x-2&&a.y<b.bottom+2&&a.bottom>b.y-2;
  const circles=pos.map(([x,y],i)=>({x:x-radii[i],y:y-radii[i],right:x+radii[i],bottom:y+radii[i]}));
  for(const i of priority){
    const [cx,cy]=pos[i],r=radii[i]+5,label=nodes[i][0];
    const labelWidth=[...label].reduce((length,ch)=>length+(/[^\x00-\x7f]/.test(ch)?16:9),0);
    const placements=[[cx+r,cy+5,'start'],[cx-r,cy+5,'end'],[cx,cy-r-1,'middle'],[cx,cy+r+14,'middle'],
      [cx+r*.7,cy-r*.7,'start'],[cx-r*.7,cy-r*.7,'end'],[cx+r*.7,cy+r*.7+13,'start'],[cx-r*.7,cy+r*.7+13,'end']];
    for(const [x,y,anchor] of placements){
      const left=x-(anchor==='end'?labelWidth:anchor==='middle'?labelWidth/2:0);
      const box={x:left,y:y-15,right:left+labelWidth,bottom:y+4};
      if(box.x<2||box.y<1||box.right>width-2||box.bottom>height-1||
        boxes.some(existing=>intersects(existing,box))||circles.some((circle,j)=>j!==i&&intersects(circle,box)))continue;
      boxes.push(box);result.set(i,{x,y,anchor});break;
    }
  }
  return result;
}
module.exports={forcePositions,placeNetworkLabels};

(function(root){
  'use strict';
  const tau=2*Math.PI;
  const n=value=>Number(value.toFixed(4));

  function intervals(values){
    const total=values.reduce((sum,value)=>sum+value,0);
    let boundary=0;
    return values.map(value=>{
      const start=boundary/total;
      boundary+=value;
      return [start,boundary/total];
    });
  }

  // Bend a single centerline of constant length. Each segment occupies
  // the same fraction of that line in every intermediate frame.
  function rail(bend,{cx=430,cy=199,length=744}={}){
    const turning=tau*bend;
    if(turning<.0006){
      return {radius:Infinity,point:(u,offset=0)=>[cx+(u-.5)*length,cy-offset]};
    }
    const radius=length/turning;
    const rotation=Math.PI*bend**5;
    const shift=radius*(1-Math.cos(turning/2))/2;
    const cos=Math.cos(rotation), sin=Math.sin(rotation);
    const point=(u,offset=0)=>{
      const angle=turning*(u-.5);
      const x=(radius+offset)*Math.sin(angle);
      const y=radius-(radius+offset)*Math.cos(angle)-shift;
      return [cx+x*cos-y*sin,cy+x*sin+y*cos];
    };
    return {radius,point};
  }

  function segment(start,end,bend,halfDepth){
    if(start===end)return '';
    const curve=rail(bend);
    const pos=(fraction,offset)=>curve.point(fraction,offset).map(n).join(' ');
    const large=(end-start)*bend>.5?1:0;
    const edge=(offset,fraction,sweep)=>Number.isFinite(curve.radius)?
      'A'+n(curve.radius+offset)+' '+n(curve.radius+offset)+' 0 '+large+' '+sweep+' '+pos(fraction,offset):
      'L'+pos(fraction,offset);
    if(bend===1&&end-start>=.9999999){
      const mid=(start+end)/2;
      const shell='M'+pos(start,halfDepth)+edge(halfDepth,mid,1)+edge(halfDepth,end,1)+'Z';
      const hole='M'+pos(end,-halfDepth)+edge(-halfDepth,mid,0)+edge(-halfDepth,start,0)+'Z';
      return shell+hole;
    }
    return 'M'+pos(start,halfDepth)+edge(halfDepth,end,1)+'L'+pos(end,-halfDepth)+edge(-halfDepth,start,0)+'Z';
  }

  function stroke(start,end,bend,offset){
    if(start===end)return '';
    if(bend===1&&end-start>=.9999999){
      const mid=(start+end)/2;
      return stroke(start,mid,bend,offset)+stroke(mid,end,bend,offset);
    }
    const curve=rail(bend);
    const from=curve.point(start,offset).map(n).join(' ');
    const to=curve.point(end,offset).map(n).join(' ');
    const corner=Number.isFinite(curve.radius)?'A'+n(curve.radius+offset)+' '+n(curve.radius+offset)+' 0 '+
      ((end-start)*bend>.5?1:0)+' 1 ':'L';
    return 'M'+from+corner+to;
  }

  const api={intervals,rail,segment,stroke};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.JeeComposedEvidence=api;
})(globalThis);

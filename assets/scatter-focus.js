(function(root) {
  'use strict';
  // Compare physical screen distances so a scaled or letterboxed SVG has the same hit radius.
  function nearestObserved(points, pointer, matrix, radius=14) {
    if(!matrix||!Number.isFinite(radius)||radius<=0)return null;
    const {a,b,c,d,e,f}=matrix;
    let closest=null;
    let limit=radius*radius;
    for(const point of points) {
      const dx=a*point.x+c*point.y+e-pointer.x;
      const dy=b*point.x+d*point.y+f-pointer.y;
      const distance=dx*dx+dy*dy;
      if(distance<limit) {
        closest=point;
        limit=distance;
      }
    }
    return closest;
  }
  if(typeof module==='object'&&module.exports)module.exports={nearestObserved};
  else root.JeeScatterFocus={nearestObserved};
})(globalThis);

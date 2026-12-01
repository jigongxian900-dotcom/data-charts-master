/* Original optional numeric comparison; does not infer business performance. */
(function(root){'use strict';
function comparePeriods(previous,current){
 for(const value of [previous,current])if(value!==null&&(typeof value!=='number'||!Number.isFinite(value)))throw new TypeError('Use finite numbers or explicit null; missing is not zero');
 const missing=previous===null||current===null;
 if(missing)return Object.freeze({previous,current,delta:null,relativeChange:null,rateStatus:'missing',direction:'unknown'});
 const delta=current-previous;
 if(!Number.isFinite(delta))throw new RangeError('Absolute change exceeds finite numeric range');
 const relativeChange=previous>0?delta/previous:null;
 if(relativeChange!==null&&!Number.isFinite(relativeChange))throw new RangeError('Relative change exceeds finite numeric range');
 return Object.freeze({previous,current,delta:delta===0?0:delta,relativeChange,rateStatus:previous===0?'zero-baseline':previous<0?'negative-baseline':'defined',direction:delta>0?'up':delta<0?'down':'flat'});
}
root.comparePeriods=comparePeriods;if(typeof module!=='undefined'&&module.exports)module.exports={comparePeriods};
})(typeof globalThis!=='undefined'?globalThis:this);

/* Original, optional equal-day window check. Does not establish business comparability. */
(function(root){'use strict';
function checkEqualDayWindows(current,reference){
 const errors=[];
 function read(w,name){
  if(!w||typeof w!=='object'||Array.isArray(w)){errors.push({code:'invalid_window',window:name});return null}
  function date(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;const t=Date.parse(s+'T00:00:00Z');return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===s?t:null}
  const start=date(w.start),end=date(w.end);
  if(start===null||end===null||start>end){errors.push({code:'invalid_window',window:name});return null}
  return (end-start)/86400000+1;
 }
 const currentDays=read(current,'current'),referenceDays=read(reference,'reference');
 if(currentDays!==null&&referenceDays!==null&&currentDays!==referenceDays)errors.push({code:'unequal_days',currentDays,referenceDays});
 return {ok:errors.length===0,currentDays,referenceDays,errors};
}
root.checkEqualDayWindows=checkEqualDayWindows;if(typeof module!=='undefined'&&module.exports)module.exports={checkEqualDayWindows};
})(typeof globalThis!=='undefined'?globalThis:this);

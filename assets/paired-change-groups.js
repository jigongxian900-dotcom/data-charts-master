/* Original optional grouping primitive; no third-party source copied. */
(function(root){'use strict';
function groupPairedChanges(rows,options){
 if(!Array.isArray(rows)||Array.from(rows).some(r=>!r||typeof r!=='object'))throw new TypeError('Dense array of rows required');
 const {first,second,priority=[]}=options||{};
 for(const m of [first,second])if(!m||typeof m.value!=='function'||typeof m.label!=='string'||!m.label.trim())throw new TypeError('Two labelled metric accessors required');
 const directions=['down','flat','up'],keyOf=(a,b)=>a+'|'+b,keys=directions.flatMap(a=>directions.map(b=>keyOf(a,b)));
 if(!Array.isArray(priority)||Array.from(priority).some(k=>!keys.includes(k))||new Set(priority).size!==priority.length)throw new TypeError('Priority must be distinct direction keys');
 const direction=v=>{if(typeof v!=='number'||!Number.isFinite(v))throw new TypeError('Finite numeric changes required; unknown is not zero');return v<0?'down':v>0?'up':'flat';};
 const labels={down:'下降',flat:'不变',up:'上升'};
 function phrase(metric,d){const verb=metric.verbs?.[d]??labels[d];if(typeof verb!=='string'||!verb.length)throw new TypeError('Direction verb required');return metric.label+verb;}
 const groups=new Map();rows.forEach(row=>{const a=direction(first.value(row)),b=direction(second.value(row)),key=keyOf(a,b);if(!groups.has(key))groups.set(key,{key,directions:[a,b],label:phrase(first,a)+' · '+phrase(second,b),rows:[]});groups.get(key).rows.push(row);});
 const order=[...priority,...keys.filter(k=>!priority.includes(k))];return order.filter(k=>groups.has(k)).map(k=>groups.get(k));
}
root.groupPairedChanges=groupPairedChanges;if(typeof module!=='undefined'&&module.exports)module.exports={groupPairedChanges};
})(typeof globalThis!=='undefined'?globalThis:this);

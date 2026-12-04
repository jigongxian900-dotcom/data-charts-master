'use strict';
const assert=require('node:assert/strict');
const {appendPoint,geometry}=require('../assets/editorial-window.js');
const {timeWindow}=require('./editorial-window.cjs');
const base={kind:'timeWindow',title:'队列',unit:'单',appendMode:'follow-end',interval:1,
  domain:[0,30],labels:['一','二','三'],x:[1,2,3],data:[0,3,2]};
assert.throws(()=>timeWindow({...base,domain:undefined}),/explicit/);
assert.throws(()=>appendPoint({...base,appendMode:undefined},{x:4,label:'四',value:0}),/Enable/);
const model=structuredClone(base);
const add=(x,label,value)=>appendPoint(model,{x,label,value});
assert.equal(add(4,'四',null),true);
assert.equal(add(4,'四',null),false);
for(const point of [[4,'四',9],[2,'旧',9],[5,'四',8],[5,'越界',31],[5,'下界',-1],[5,'无穷',Infinity]]){
  const before=JSON.stringify(model);assert.throws(()=>add(...point));assert.equal(JSON.stringify(model),before);
}
assert.equal(add(5,'五',0),true);
let chart=geometry(model).trace(0,4);
assert.equal(chart.dots.length,1);
assert.equal(add(7,'七',5),true);
chart=geometry(model).trace(0,5);
assert.equal(chart.dots.length,2);
assert.deepEqual(model.domain,[0,30]);
console.log('Append contract, idempotency, validation before mutation, explicit null, omitted periods and fixed scale passed.');

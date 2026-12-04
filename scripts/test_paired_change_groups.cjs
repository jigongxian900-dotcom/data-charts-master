'use strict';
const assert=require('node:assert/strict');
const {groupPairedChanges:g}=require('../assets/paired-change-groups.js');
const opts={first:{label:'甲',value:r=>r.a},second:{label:'乙',value:r=>r.b}};
const results=[];function test(name,fn){try{fn();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:e.message})}}
test('all nine directions exact partition',()=>{const rows=[-1,0,1].flatMap(a=>[-1,0,1].map(b=>({a,b})));const got=g(rows,opts);assert.equal(got.length,9);assert.equal(new Set(got.map(x=>x.key)).size,9);assert.deepEqual(got.flatMap(x=>x.rows),rows);});
test('reversal exchanges down and up',()=>{const rows=[{a:-2,b:3},{a:4,b:-5},{a:0,b:2}];const before=g(rows,opts).map(x=>x.key);const after=g(rows.map(r=>({a:-r.a,b:-r.b})),opts).map(x=>x.key);const reverse=k=>k.split('|').map(v=>({up:'down',down:'up',flat:'flat'})[v]).join('|');assert.deepEqual(after.sort(),before.map(reverse).sort())});
test('all zero and negative zero',()=>{const rows=[{a:0,b:-0},{a:0,b:0}];const x=g(rows,opts);assert.equal(x.length,1);assert.equal(x[0].key,'flat|flat');assert.equal(x[0].label,'甲不变 · 乙不变')});
test('empty returns no groups',()=>assert.deepEqual(g([],opts),[]));
test('null missing nan infinity string rejected',()=>{for(const bad of [null,undefined,NaN,Infinity,-Infinity,'0',true])assert.throws(()=>g([{a:bad,b:1}],opts));});
test('sparse rows rejected',()=>assert.throws(()=>g(Array(1),opts)));
test('sparse priority rejected',()=>assert.throws(()=>g([{a:0,b:0}],{...opts,priority:Array(1)})));
test('stable members and explicit priority',()=>{const rows=[{id:'a',a:1,b:1},{id:'b',a:-1,b:1},{id:'c',a:1,b:1},{id:'d',a:0,b:0}];const x=g(rows,{...opts,priority:['up|up','down|up']});assert.deepEqual(x.map(s=>s.key),['up|up','down|up','flat|flat']);assert.deepEqual(x[0].rows.map(r=>r.id),['a','c']);});
test('invalid priority and duplicate rejected',()=>{for(const priority of [['bad'],['up|up','up|up'],null])assert.throws(()=>g([],{...opts,priority}));});
test('source unchanged and row identity retained',()=>{const rows=Object.freeze([Object.freeze({a:1,b:2}),Object.freeze({a:-1,b:0})]);const before=JSON.stringify(rows);const out=g(rows,opts);assert.equal(JSON.stringify(rows),before);assert.ok(out.flatMap(x=>x.rows).every(r=>rows.includes(r)));out[0].rows.pop();assert.equal(rows.length,2)});
test('business revenue profit accessors',()=>{const rows=[{id:'east',sales0:100,sales1:120,profit0:20,profit1:18},{id:'west',sales0:200,sales1:180,profit0:40,profit1:36}];const out=g(rows,{first:{label:'营业额',value:r=>r.sales1-r.sales0},second:{label:'利润',value:r=>r.profit1-r.profit0},priority:['up|down']});assert.deepEqual(out.map(x=>x.key),['up|down','down|down']);assert.equal(out[0].label,'营业额上升 · 利润下降');});
test('custom verbs preserve semantic choice',()=>{assert.equal(g([{a:-1,b:1}],{first:{...opts.first,label:'中位数',verbs:{down:'缩短'}},second:{...opts.second,label:'P90'}})[0].label,'中位数缩短 · P90上升')});
test('tiny positive not silently rounded to zero',()=>assert.equal(g([{a:Number.MIN_VALUE,b:0}],opts)[0].key,'up|flat'));
test('invalid metric descriptors rejected',()=>{for(const first of [null,{}, {label:' ',value:r=>1},{label:'甲',value:1}])assert.throws(()=>g([],{...opts,first}));});
test('late invalid value cannot mutate source',()=>{const rows=[{a:1,b:2},{a:3,b:null}],before=JSON.stringify(rows);assert.throws(()=>g(rows,opts));assert.equal(JSON.stringify(rows),before)});
const report={scope:'Independent Node contract audit only; not visual acceptance',passed:results.filter(x=>x.pass).length,total:results.length,results};require('fs').writeFileSync(__dirname+'/independent-contract-results.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));if(report.passed!==report.total)process.exitCode=1;


'use strict';
const assert=require('node:assert/strict');
const {createChartFocus}=require('../assets/chart-focus-state.js');
const results=[];
function test(name,fn){try{fn();results.push({name,pass:true});}catch(e){results.push({name,pass:false,error:e.message});}}
function mark(keys){const classes=new Set();return {keys,classes,classList:{toggle(k,on){if(on)classes.add(k);else classes.delete(k);}}};}
const keys=e=>e.keys;
test('preview pin precedence and unpin restore',()=>{const c=createChartFocus(['A','B']);c.preview('A');assert.equal(c.state().active,'A');c.toggle('B');c.preview('A');assert.equal(c.state().active,'B');c.toggle('B');assert.equal(c.state().active,'A');});
test('preview exit preserves pin',()=>{const c=createChartFocus(['A','B']);c.toggle('B');c.preview('A');c.preview(null);assert.equal(c.state().active,'B');});
test('clear resets both and all marks',()=>{const c=createChartFocus(['A','B']);const ms=[mark(['A']),mark(['B'])];c.preview('A');c.toggle('B');c.apply(ms,keys);c.clear();c.apply(ms,keys);assert.deepEqual(c.state(),{preview:null,pinned:null,active:null});assert(ms.every(m=>!m.classes.has('dim')));});
test('stable IDs survive reorder',()=>{const c=createChartFocus(['A','B']);c.toggle('B');c.reconcile(['B','A']);assert.equal(c.state().active,'B');});
test('removed pin exposes remaining preview',()=>{const c=createChartFocus(['A','B']);c.toggle('B');c.preview('A');c.reconcile(['A']);assert.deepEqual(c.state(),{preview:'A',pinned:null,active:'A'});});
test('all IDs removed clears selection',()=>{const c=createChartFocus(['A']);c.preview('A');c.toggle('A');c.reconcile([]);assert.equal(c.state().active,null);});
test('nodes edges and multi-view labels share identity',()=>{const c=createChartFocus(['A','B','C']);const ms=[mark(['A']),mark(['B']),mark(['A','B']),mark(['B','A']),mark(['B','C']),mark(['A']),mark(['B'])];c.toggle('A');c.apply(ms,keys);assert.deepEqual(ms.map(m=>m.classes.has('dim')),[false,true,false,false,true,false,true]);});
test('getIds failure before any mutation',()=>{const c=createChartFocus(['A','B']);const a=mark(['B']),b=mark(['X']);c.toggle('A');assert.throws(()=>c.apply([a,b],keys));assert.equal(a.classes.size,0);});
test('malformed element before any mutation',()=>{const c=createChartFocus(['A','B']);const a=mark(['B']);c.toggle('A');assert.throws(()=>c.apply([a,{keys:['B']}],keys));assert.equal(a.classes.size,0);});
test('bad preview/toggle do not mutate state',()=>{const c=createChartFocus(['A']);c.toggle('A');const old=c.state();assert.throws(()=>c.preview('X'));assert.throws(()=>c.toggle(null));assert.deepEqual(c.state(),old);});
test('bad reconcile atomic',()=>{const c=createChartFocus(['A']);c.toggle('A');assert.throws(()=>c.reconcile(['B','B']));assert.equal(c.state().active,'A');c.preview('A');});
test('constructor basic invalid IDs',()=>{for(const input of [null,{},[''],['A','A'],[null],[undefined],[1]])assert.throws(()=>createChartFocus(input));});
test('snapshots are immutable detached',()=>{const c=createChartFocus(['A']);const old=c.state();assert.throws(()=>{old.active='A'});c.preview('A');assert.equal(old.active,null);});
test('sparse source ID array rejected',()=>{assert.throws(()=>createChartFocus(Array(1)));});
test('sparse mark ID array rejected atomically',()=>{const c=createChartFocus(['A','B']);c.toggle('A');const a=mark(['B']);assert.throws(()=>c.apply([a,mark(Array(1))],keys));assert.equal(a.classes.size,0);});
console.log(JSON.stringify({scope:'Independent deterministic Node contract audit; not browser visual or overall skill evaluation',passed:results.filter(x=>x.pass).length,total:results.length,results},null,2));if(results.some(x=>!x.pass))process.exitCode=1;


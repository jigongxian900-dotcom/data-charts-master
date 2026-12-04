'use strict';

const assert=require('node:assert/strict');
const noaa=require('../examples/dense-trend/noaa.json');
const {sample,validate,geometry,build}=require('./build_dense_trend.cjs');

const monotone=[10,11,100,-20,12,11,10].map((value,i)=>[i,value]);
assert.deepEqual(sample(monotone,0,6,1,1,[]),[[0,2,3,6]],'The first, last, peak and trough survive one dense bucket');
assert.deepEqual(sample([[1,0],[2,null],[3,5],[6,2]],0,3,1,1,[]),[[0],[2],[3]],
  'True zero remains and both explicit and implicit gaps stop lines');
assert.deepEqual(sample([[1,0],[2,4],[3,5]],0,2,1,1,[2]),[[0],[1,2]],'A source boundary splits the path');
const values=validate(noaa);
assert.equal(values.rows.filter(([,v])=>v!==null).length,1871);
const full=geometry(values,0,values.rows.length-1,132);
assert.ok(full.points<1871 && full.points>100);
assert.ok(full.shaded.length===1 && full.shaded[0].width>0);
assert.match(build(noaa),/\+13\.09/);
assert.throws(()=>validate({...noaa,rows:[['2024-01-01',1],['2024-01-01',2]]}),/unique/);
assert.throws(()=>validate({...noaa,rows:[['2024-02-30',1],['2024-03-01',2]]}),/Invalid date/);
console.log('Dense trend preserves extremes, exact dates, missing observations and known scope breaks.');

'use strict';

const assert=require('node:assert/strict');

function closedComposition(parts,whole){
  assert.ok(Number.isFinite(whole)&&whole>0,'A composition requires a positive whole');
  assert.ok(Array.isArray(parts)&&parts.length>=2&&parts.every(value=>Number.isFinite(value)&&value>=0&&value<=whole),
    'Composition needs finite, nonnegative parts within the whole');
  const sum=parts.reduce((total,value)=>total+value,0);
  assert.ok(Math.abs(sum-whole)<=whole*1e-9,'Each period must sum to its own whole');
  return parts.map(value=>100*value/whole);
}

function nestedLevels(levels){
  assert.ok(Array.isArray(levels)&&levels.length>=2&&levels[0]>0&&levels.every((value,i)=>
    Number.isFinite(value)&&value>=0&&(!i||value<=levels[i-1])),
    'Use the same cohort with a non-increasing count in later stages');
  return levels.map((count,i)=>{
    const parent=i?levels[i-1]:levels[0];
    return {
      count,
      exclusive: count-(levels[i+1]??0),
      parent,
      fromParent: parent>0?100*count/parent:null,
      fromWhole: 100*count/levels[0]
    };
  });
}

module.exports={closedComposition,nestedLevels};

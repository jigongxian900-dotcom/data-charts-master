'use strict';
const assert = require('node:assert/strict');

const profiles = Object.freeze({
  modernist: Object.freeze({visualStyle:'operating',face:'mixed',palette:'harbor-finance',motion:'resolve'}),
  exhibition: Object.freeze({visualStyle:'editorial',face:'serif',palette:'copper-retail',motion:'carry'}),
  technical: Object.freeze({visualStyle:'technical',face:'mixed',palette:'midnight-cyan',motion:'inspect'})
});
const motions = Object.freeze({
  resolve: Object.freeze({flight:570,hold:.1,easing:'cubic-bezier(.2,.72,.24,1)'}),
  carry: Object.freeze({flight:930,hold:.16,easing:'cubic-bezier(.32,.05,.18,1)'}),
  inspect: Object.freeze({flight:0,hold:0,easing:'linear'})
});
const taskProfile = Object.freeze({decide:'modernist',explain:'exhibition',diagnose:'technical'});

function pick(spec) {
  if (spec.readingTask!==undefined)
    assert.ok(Object.hasOwn(taskProfile,spec.readingTask),'Unknown readingTask. Use decide, explain, or diagnose');
  const choice = spec.styleProfile ?? (spec.readingTask===undefined ? undefined : 'auto');
  if(choice===undefined && spec.motionProfile===undefined)return null;
  assert.ok(choice===undefined || choice==='auto' || Object.hasOwn(profiles,choice),'Unknown styleProfile');
  const hasSharedFigure=spec.slides?.some(page=>page.figures?.some(figure=>figure.reuse!==undefined));
  const automatic=taskProfile[spec.readingTask] || (spec.topic==='research'?'technical':
    spec.signature?'modernist':hasSharedFigure || spec.topic==='product'?'exhibition':'modernist');
  const id = choice==='auto' ? automatic : choice;
  const selected = profiles[id];
  assert.ok(spec.motionProfile===undefined || Object.hasOwn(motions,spec.motionProfile),'Unknown motionProfile');
  const motionId=spec.motionProfile || selected?.motion;
  return {id, ...selected, motionId, timing:motions[motionId]};
}
module.exports={pick,profiles,motions};

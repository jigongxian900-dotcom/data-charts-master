'use strict';

const assert = require('node:assert/strict');
const {themes} = require('../assets/color-system.json');
const {contrast,resolvePalette} = require('./chart-palette.cjs');
const {themeVars,build:report} = require('./build_editorial_report.cjs');
const {build:deck} = require('./build_editorial_deck.cjs');
const source = require('../examples/question-figure/two-readings.json');

for (const base of themes) {
  assert.equal(resolvePalette(base.id,themes),base);
  assert.ok(!themeVars(base.id).includes('--brand-'));
  for (const accent of ['#FFFD73','#101820','#AAF','#873548']) {
    const actual = resolvePalette({base:base.id,accent},themes);
    for (const role of ['ink','muted','accent','accent2']) {
      for (const background of [actual.paper, actual.surface]) {
        assert.ok(contrast(actual[role],background) >= 4.5, base.id+' '+role+' '+background);
      }
    }
  }
}
const standard = resolvePalette({accent:'#813947',accent2:'#355864'},themes);
assert.equal(standard.accent,'#813947');
assert.equal(standard.accent2,'#355864');
const light = resolvePalette({accent:'#FFF'},themes);
assert.equal(light.accentBrand,'#FFFFFF');
assert.notEqual(light.accent,light.accentBrand);
assert.equal(resolvePalette({base:'nocturne',accent:'#FFF'},themes).accent,'#FFFFFF');
for (const bad of [{base:'missing',accent:'#fff'},{accent:'url(about:blank)'},{accent:'#ffff'},{base:'graphite'},{accent:'#fff',ink:'red'}]) {
  assert.throws(()=>resolvePalette(bad,themes));
}
for (const [build,setting] of [[report,{format:'a4'}],[report,{format:'report'}],[deck,{delivery:'briefing'}]]) {
  const html=build({...source,...setting,designSystem:'comparison-edition',palette:{base:'graphite',accent:'#FFF'}});
  assert.ok(html.includes('--brand-accent:#FFFFFF'));
  assert.ok(html.includes('--accent:'+light.accent+';'));
  const embedded=JSON.parse(html.match(/id="source-data">([^<]*)<\/script>/)[1]);
  assert.deepEqual(embedded.comparisonTables,source.comparisonTables);
}
console.log('22 original palettes preserved; 88 brand/base combinations checked for text contrast on two surfaces. Source figures preserved in three HTML formats.');

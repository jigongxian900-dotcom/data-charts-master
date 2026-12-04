'use strict';

const fs = require('node:fs');
const path = require('node:path');
const caseFile = require('../examples/question-figure/two-readings.json');
const {resolveQuestionFigure} = require('./question-figure.cjs');
const {encodeFigure} = require('./briefing-encodings.cjs');
const {build} = require('./build_editorial_report.cjs');

const tables = caseFile.comparisonTables;
const base = resolveQuestionFigure({
  kind:'fromQuestion',table:'categorySales',intent:'movement',id:'revenue',
  title:'食品杂货两期都最高'
},tables);
const sketches = [
  ['食品杂货两期都最高','paired-bars'],
  ['食品杂货向右移动最多','connected-pair'],
  ['食品杂货净增 117.93 亿','delta-bars']
].map(([title,rule],i)=>({...encodeFigure(base,rule),id:'revenue-'+i,title}));
const plan = {
  format:'report',palette:'burgundy',reportStyle:'chronicle',evidenceSpread:true,
  chapter:'沃尔玛美国 · 2024–2025 财年', title:'同一份销售，三种读法',
  lead:'看两期卖了多少、各类别往哪动，以及谁贡献最多。三张图都来自同一张商品销售表。',
  heroChart:sketches[0].id,figures:sketches,
  provenance:caseFile.source.label,source:caseFile.source.url
};
fs.writeFileSync(path.join(__dirname,'../examples/question-figure/paired-readings.html'),build(plan),'utf8');

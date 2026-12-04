'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { build } = require('../../scripts/build_editorial_report.cjs');
const { build:buildDeck } = require('../../scripts/build_editorial_deck.cjs');
const raw = require('../report-formats/nyct-2025.json');
const toThousands = value => Math.round(value*1000);
const fares = raw.monthly.fares;
const [planned,actual,delta] = fares.total.map(toThousands);
const contributions = fares.items.map((row,i)=>[raw.groups[i],toThousands(row[2])]);
const format = value => new Intl.NumberFormat('zh-CN').format(value);
const mainData = {
  delta:{id:'delta',title:'公交贡献了 76% 的净缺口',kind:'bar',data:contributions,signed:true,ordered:true,unit:'千美元'},
  trend:{id:'trend',title:'所列月份中，十月票款最高',kind:'line',unit:'百万美元',
    data:Array.from({length:10},(_,i)=>raw.observations.find(row=>row.month===i+1)?.fares??null),
    dateTicks:[[0,'1 月'],[2,'3 月'],[4,'5 月'],[6,'7 月'],[9,'10 月']],
    note:'空位表示本页未纳入该月报告。'},
  pair:{id:'pair',title:'当月实际与 7 月年中预测',kind:'paired',data:fares.items.map((row,i)=>[raw.groups[i],...row.slice(0,2).map(toThousands)]),
    unit:'千美元', delta:true, labels:['预测','实际']},
};
const shared = {
  title:'十月票款缺口，主要在公交',
  lead:'票款为 '+format(actual)+' 千美元，低于年中预测 '+format(planned)+' 千美元。',
  chapter:'纽约公共交通 · 2025 年 10 月',
  scope:'NYCT 票款收入',
  provenance:'纽约大都会运输署 · NYCT 2025 年 10 月报告',
  source:raw.source,
  format:'report',
  closing:'公交实际票款比预测少 6,868 千美元，占当月票款净缺口的 76%。',
  figures:Object.values(mainData),
};
const choices=[
  {direction:'print-red',heroChart:'delta',order:[['pair','span-6'],['trend','span-6 offset']]},
  {direction:'midnight-cyan',heroChart:'trend',order:[['delta','span-7 feature'],['pair','span-5 offset']]},
  {direction:'shop-blue',heroChart:'pair',order:[['delta','span-5'],['trend','span-7 feature']]},
];
const dest=path.resolve(process.argv[2]||__dirname);
fs.mkdirSync(dest,{recursive:true});
for(const choice of choices)fs.writeFileSync(path.join(dest,choice.direction+'.html'),build({...shared,...choice}),'utf8');

const kpiSet = [
  ['全网票款差额',fares.total],
  ...fares.items.map((row,i)=>[raw.groups[i],row]),
].map(([label,values])=>{
  const [prior,current,gap]=values.map(toThousands);
  return { label,value:gap,unit:'千美元',comparison:'实际较 7 月预测',
    proof:{kind:'paired',prior,current,relativeToPrior:true,scale:[delta,5],
      priorLabel:'预测',currentLabel:'实际',unit:'千美元'} };
});
const deck = {
  title:shared.title, direction:'shop-blue', topic:'finance', delivery:'briefing', provenance:shared.provenance, source:raw.source,
  slides:[
    {title:'十月票款差了多少？',layout:'cover',eyebrow:'纽约公共交通 · 2025 年 10 月',
      lead:shared.lead,heroNumber:{label:'全网票款收入缺口',value:Math.abs(delta),unit:'千美元'}},
    {title:'公交占当月票款净缺口的 76%',layout:'overview',kpis:kpiSet,
      kpiGroups:[{label:'经营结果',size:1},{label:'三类服务的净差额',size:3}]},
    {title:'差额主要集中在公交',layout:'feature',figures:[mainData.delta]},
  ],
};
fs.writeFileSync(path.join(dest,'kpi-deck.html'),buildDeck(deck),'utf8');

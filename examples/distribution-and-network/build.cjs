'use strict';

const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {build:report}=require('../../scripts/build_editorial_report.cjs');
const {build:deck}=require('../../scripts/build_editorial_deck.cjs');

const source='https://allisonhorst.github.io/palmerpenguins/';
const species={Adelie:'阿德利企鹅',Chinstrap:'帽带企鹅',Gentoo:'巴布亚企鹅'};
const ids=Object.keys(species);
const rows=fs.readFileSync(path.join(__dirname,'../chart-shapes/penguins.csv'),'utf8').trim().split(/\r?\n/).slice(1)
  .map((row,index)=>{
    const [name,island,,,length]=row.split(',');
    return {name,island,length:Number(length),id:String(index+1)};
  });
const measured=rows.filter(row=>Number.isFinite(row.length));
const stats=Object.fromEntries(ids.map(name=>{
  const lengths=measured.filter(row=>row.name===name).map(row=>row.length).sort((a,b)=>a-b);
  const mid=(lengths.length-1)/2;
  return [name,{min:lengths[0],max:lengths.at(-1),median:(lengths[Math.floor(mid)]+lengths[Math.ceil(mid)])/2}];
}));
const islands=[...new Set(rows.map(row=>row.island))];
const edges=islands.flatMap(island=>ids.flatMap(name=>{
  const observed=rows.filter(row=>row.island===island&&row.name===name).length;
  return observed?[[island,species[name],observed]]:[];
}));
assert.equal(edges.reduce((sum,edge)=>sum+edge[2],0),rows.length);
assert.equal(measured.length,342);
const swarm={id:'flipper-length',kind:'beeswarm',title:'三种企鹅的鳍长分布',unit:'毫米',domain:[165,240],valueTicks:[170,190,210,230],showMedian:true,
  focus:species.Gentoo,data:ids.flatMap(name=>measured.filter(row=>row.name===name)
    .map(row=>[species[name],row.id,row.island+' 样本 '+row.id,row.length])),
  note:`每点是一次观测。${rows.length-measured.length} 条记录缺鳍长，保留在采样统计中。`};
const network={id:'sampling-links',kind:'network',title:'哪座岛记录了哪种企鹅',networkLayout:'force',
  nodes:[...islands,...Object.values(species)].map(name=>[name,1]),edges,edgeUnit:'条采样记录',
  note:'相连表示样本中有该岛与物种的组合。选中关系可查记录数。'};
const provenance='Palmer Penguins · 南极三岛，2007–2009 年采样';
const headline='巴布亚企鹅的鳍长中位数最高';
const comparison=`巴布亚企鹅的鳍长中位数为 ${stats.Gentoo.median} 毫米，比阿德利企鹅长 ${stats.Gentoo.median-stats.Adelie.median} 毫米。`;
const placement='巴布亚企鹅记录均来自 Biscoe；该岛也采到了阿德利企鹅。比较岛屿时应同时核对物种构成。';
const save=(name,content)=>fs.writeFileSync(path.join(__dirname,name),content);

save('swarm.html',report({format:'report',layout:'story',reportStyle:'chronicle',palette:'tidal',evidenceSpread:true,
  chapter:'南极企鹅 · 鳍长与采样',scope:'2007–2009 年',title:headline,lead:comparison,heroChart:swarm.id,
  figures:[swarm,network],order:[['@','三种企鹅采自同一批岛吗？',placement],[network.id,'feature']],
  provenance,source}));

save('slides.html',deck({title:'企鹅鳍长与采样',series:'Palmer Penguins',topic:'research',palette:'tidal',visualIdentity:'jee',provenance,source,
  slides:[{layout:'cover',title:'企鹅的鳍有多长？',lead:'比较三种企鹅在南极三座岛上的采样。',
    heroNumber:{value:measured.length,unit:'条有效测量',label:'2007–2009 年 · Palmer Penguins'}},
    {layout:'feature',title:headline,lead:comparison,figures:[swarm]},
    {layout:'feature',title:'比较岛屿时，先看采到了哪些企鹅',lead:placement,figures:[network]}]}));

const routes={id:'dispatch-network',kind:'network',title:'门店工单经过哪些服务',networkLayout:'force',directed:true,
  nodes:['门店入口','工单中心','区域派单','维修台','复核台','消息通知'].map(name=>[name,1]),edges:[
    ['门店入口','工单中心'],['工单中心','区域派单'],['区域派单','维修台'],['维修台','复核台'],
    ['复核台','消息通知'],['工单中心','消息通知'],['复核台','工单中心']],
  note:'箭头由发出方指向接收方。选择节点可看直接上游、下游。'};
save('dependencies.html',report({format:'report',single:true,reportStyle:'chronicle',palette:'harbor-finance',evidenceSpread:true,
  chapter:'运维流程',scope:'示例架构',title:'工单中心连向哪里？',
  lead:'门店入口把报修交给工单中心。复核也会回到中心，区域派单和消息通知从这里分出。',
  heroChart:routes.id,figures:[routes],provenance:'流程示例 · 人工构造，边表示系统转发关系'}));

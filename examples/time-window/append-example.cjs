// Run this file to rebuild the offline data-feed example next to its source.
const fs=require('node:fs'),path=require('node:path');
const {build}=require('../../scripts/build_editorial_report.cjs');
const figure={id:'queue',kind:'timeWindow',title:'各分钟待处理订单',unit:'单',
  labels:['10:00','10:01','10:02','10:03'],x:[0,1,2,3],data:[18,20,19,23],
  domain:[0,40],initialWindow:[1,3],interval:1,appendMode:'follow-end'};
const plan={format:'report',layout:'story',title:'午间订单的等待量如何变化',scope:'离线演示 · 模拟订单',chapter:'待单量',
  heroChart:'queue',figures:[figure],order:[]};
const driver=()=>{
  const panel=document.querySelector('[data-evidence-window]');
  const batch=[{x:4,label:'10:04',value:29},{x:5,label:'10:05',value:null},{x:6,label:'10:06',value:16},{x:7,label:'10:07',value:11}];
  const button=document.createElement('button'),status=document.createElement('output');
  const controls=document.createElement('div');
  controls.style.cssText='display:flex;align-items:baseline;gap:.8em;margin-top:1em;flex-wrap:wrap';
  button.type='button';button.textContent='追加下一条观测';
  button.style.cssText='font:inherit;color:inherit;border:1px solid currentColor;background:transparent;padding:.3em .65em;cursor:pointer';
  status.setAttribute('aria-live','polite');status.textContent='4 条离线观测待回放';
  controls.append(button,status);panel.append(controls);
  let index=0;
  button.addEventListener('click',()=>{
    const item=batch[index];
    if(!item)return;
    panel.appendObservation(item);index++;
    status.textContent=item.label+'　'+(item.value===null?'缺报':item.value+' 单');
    if(index===batch.length)button.disabled=true;
  });
};
const html=build(plan).replace('</body>','<script>('+driver.toString()+')();</script></body>');
fs.writeFileSync(path.join(__dirname,'append.html'),html);

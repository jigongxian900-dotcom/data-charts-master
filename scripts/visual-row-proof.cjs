'use strict';

const chartOnlyStyle=[
  '.hero-copy','.slide-head','.deck-mast','figcaption h2','.figure-analysis','.figure-note',
  '.slide-lead','.slide-narrative','.chapter-text','.editorial-slide-footer',
].join(',')+'{visibility:hidden!important}';

function readVisualRows({scope,figure,items}){
  const frame=document.querySelector(scope);
  const chart=figure?Array.from(frame?.querySelectorAll('figure[data-geometry]')??[])
    .find(node=>(node.dataset.evidenceFigure??node.id)===figure):frame?.querySelector('figure[data-geometry]');
  const normalize=value=>value.normalize('NFKC').replaceAll('−','-');
  const textMatch=(text,expected)=>{
    const token=normalize(expected).replace(/\s+/g,'');
    if(/^[+-]?\d[\d,.]*(?:%|‰)?$/.test(token)){
      return (normalize(text).match(/[+-]?\d[\d,]*(?:\.\d+)?(?:%|‰)?/g)||[]).includes(token);
    }
    return normalize(text).replace(/\s+/g,'').includes(token);
  };
  const rows=Array.from(chart?.querySelectorAll('[data-evidence-row],[data-pair-row],tbody tr')??[]);
  const name=row=>row.dataset.evidenceRow??row.dataset.pairRow??row.querySelector('th[scope="row"]')?.textContent.trim();
  return items.map(item=>{
    const matches=rows.filter(row=>name(row)===item.row);
    if(matches.length!==1){
      return {id:item.id,row:item.row,visible:false,boxes:[],missing:[],reason:matches.length?'对象行重复':'主图缺对象行'};
    }
    const walker=document.createTreeWalker(matches[0],NodeFilter.SHOW_TEXT);
    const marks=[];
    for(let node=walker.nextNode();node;node=walker.nextNode()){
      const text=node.textContent.trim(),parent=node.parentElement;
      if(!text||!parent||parent.closest('title,desc,script,style,[hidden]')||
        !parent.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))continue;
      const range=document.createRange();
      range.selectNodeContents(node);
      const {x,y,width,height,right,bottom}=range.getBoundingClientRect();
      if(width<=0||height<=0||x<-.5||y<-.5||right>innerWidth+.5||bottom>innerHeight+.5)continue;
      const svg=parent.closest('svg');
      if(svg){
        const viewport=svg.getBoundingClientRect();
        if(x<viewport.left-.5||right>viewport.right+.5||y<viewport.top-.5||bottom>viewport.bottom+.5)continue;
      }
      marks.push({text,bounds:[x,y,width,height].map(Math.round)});
    }
    const required=[...new Set([item.row,...item.tokens])];
    const found=required.map(token=>marks.find(mark=>textMatch(mark.text,token)));
    const missing=required.filter((_,i)=>!found[i]);
    return {id:item.id,row:item.row,visible:missing.length===0,
      boxes:found.filter(Boolean).map(mark=>mark.bounds),missing};
  });
}

module.exports={chartOnlyStyle,readVisualRows};

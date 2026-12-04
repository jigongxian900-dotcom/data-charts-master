/* Original local-only diagnostic. Inspired by rendered-label review, not copied code. */
(function(root){'use strict';
function auditChartLabels(svg,options={}){
 if(!svg||svg.namespaceURI!=='http://www.w3.org/2000/svg'||svg.localName!=='svg'||!svg.isConnected)throw new TypeError('Connected SVG required');
 const max=options.maxLabels??600,pad=options.tolerancePx??1;
 if(!Number.isInteger(max)||max<1||typeof pad!=='number'||!Number.isFinite(pad)||pad<0)throw new TypeError('Valid diagnostic limits required');
 const texts=Array.from(svg.querySelectorAll('text')),report={status:'not-checked',scope:'Visible SVG text bounding rectangles only; not chart correctness or full visual acceptance',measured:0,skipped:0,findings:[],limits:['No text-on-mark/color/clipPath audit','Rotated and multiline rectangles may over-report','Axis, denominator and natural-language claims require separate checks']};
 if(texts.length>max){report.reason='Label limit exceeded; no partial pass';return report;}
 const view=svg.ownerDocument.defaultView,canvas=svg.getBoundingClientRect(),rows=[];
 for(let index=0;index<texts.length;index++){
  const el=texts[index],own=view.getComputedStyle(el);let visible=!!el.textContent.trim()&&own.visibility!=='hidden'&&own.visibility!=='collapse';for(let p=el;p&&p.nodeType===1;p=p.parentElement){const s=view.getComputedStyle(p);if(s.display==='none'||Number(s.opacity)===0){visible=false;break;}}
  const box=el.getBoundingClientRect();if(!visible||!box.width||!box.height){report.skipped++;continue;}
  const row={index,text:el.textContent.trim(),box:{left:box.left,top:box.top,right:box.right,bottom:box.bottom,width:box.width,height:box.height}};rows.push(row);
  if(box.left<canvas.left-pad||box.right>canvas.right+pad||box.top<canvas.top-pad||box.bottom>canvas.bottom+pad)report.findings.push({kind:'outside-svg-bounds',labels:[index],text:row.text});
 }
 report.measured=rows.length;if(!rows.length){report.reason='No visible text measured';return report;}
 for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){const a=rows[i],b=rows[j],w=Math.min(a.box.right,b.box.right)-Math.max(a.box.left,b.box.left),h=Math.min(a.box.bottom,b.box.bottom)-Math.max(a.box.top,b.box.top);if(w>pad&&h>pad)report.findings.push({kind:'text-box-overlap',labels:[a.index,b.index],texts:[a.text,b.text],intersection:{width:w,height:h}});}
 report.status=report.findings.length?'review-required':'no-detected-issues';return report;
}
root.auditChartLabels=auditChartLabels;
})(typeof globalThis!=='undefined'?globalThis:this);


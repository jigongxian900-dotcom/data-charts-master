'use strict';
const path=require('path'), fs=require('fs'), os=require('os'), assert=require('assert');
const {preflight}=require('./artifact_preflight.cjs');
const dir=process.env.CHART_PREFLIGHT_TEST_DIR?path.resolve(process.env.CHART_PREFLIGHT_TEST_DIR):fs.mkdtempSync(path.join(os.tmpdir(),'chart-preflight-'));
fs.mkdirSync(dir,{recursive:true});
function page({good=true,range=false,stationary=false,jumpReverse=false,hidden=false,hideDuring=false}={}) {
 const input=range?'<input id="scope" type="range" min="0" max="1" value="0">':'<select id="scope"><option value="0">原范围</option><option value="1">目标范围</option></select>';
 return '<!doctype html><html lang="zh"><meta charset="utf-8"><title>合成业务状态</title><label for="scope">选择范围</label>'+input+'<svg width="320" height="60"><g '+(hidden?'style="opacity:0"':'')+'><rect id="bar" x="0" y="0" height="20" width="0"></rect></g></svg><p id="status">原范围</p><script>'+
 'const ctrl=document.querySelector("#scope"),bar=document.querySelector("#bar"),media=matchMedia("(prefers-reduced-motion: reduce)"); let raf=0,target=0;'+
 'function frame(){const start=Number(bar.getAttribute("width")), dest=target, began=performance.now(); cancelAnimationFrame(raf); function step(t){const f=Math.max(0,Math.min(1,(t-began)/400));bar.setAttribute("width",start+(dest-start)*f);if(f<1)raf=requestAnimationFrame(step)}; raf=requestAnimationFrame(step)}'+
 'function update(){target='+(stationary?'0':'Number(ctrl.value)*200')+';document.querySelector("#status").textContent=ctrl.value==="1"?"目标范围":"原范围";'+(hideDuring?'bar.style.visibility=ctrl.value==="1"?"hidden":"visible";':'')+'if((media.matches&&'+(good?'true':'false')+')||(ctrl.value==="0"&&'+(jumpReverse?'true':'false')+')){cancelAnimationFrame(raf);bar.setAttribute("width",target)}else frame();}'+
 'ctrl.addEventListener("'+(range?'input':'change')+'",update); '+(good?'media.addEventListener("change",e=>{if(e.matches){cancelAnimationFrame(raf);bar.setAttribute("width",target)}});':'')+'</script></html>';
}
function oldPage(){return '<!doctype html><meta charset="utf-8"><button id="a">甲</button><button id="b">乙</button><script>document.querySelectorAll("button").forEach(b=>b.onclick=()=>document.title=b.textContent)</script>'}
const opts={settleMs:20,required:['runtime-errors','console-errors'],stateProbe:{control:'#scope',value:'1',mark:'#bar',attribute:'width',sampleMs:700,reverseDelayMs:80,epsilon:.5}};
const checks=[];function verify(name,ok,extra){checks.push({name,pass:!!ok,extra});assert(ok,name);}
(async()=>{
 for(const [name,config] of Object.entries({healthy:{good:true},fault:{good:false},static:{good:true,stationary:true},range:{good:true,range:true},jump:{good:true,jumpReverse:true},hidden:{good:true,hidden:true},hiddenAfterChange:{good:true,hideDuring:true}})){
   const f=path.join(dir,name+'.html');fs.writeFileSync(f,page(config));const r=await preflight(f,{contract:JSON.parse(JSON.stringify(opts))});fs.writeFileSync(path.join(dir,name+'.json'),JSON.stringify(r,null,2));
   const get=n=>r.checks.find(c=>c.name===n)?.status;
   if(name==='healthy'||name==='range'){verify(name+' control',get('state-control')==='pass',r.checks);verify(name+' samples',get('state-geometry')==='pass',r.checks);verify(name+' reverse',get('state-reversal')==='pass',r.checks);verify(name+' reduce',get('state-reduce')==='pass',r.checks);verify(name+' ready',r.passed===true,r.checks);}
   if(name==='fault'){verify('rAF reduced-motion defect caught',get('state-reduce')==='fail',r.checks);verify('fault blocked',r.passed===false,r.checks);}
   if(name==='static'){verify('no measurable transition is untested',get('state-geometry')==='untested',r.checks);verify('static cannot pretend acceptance',r.passed===false,r.checks);}
   if(name==='jump'){verify('reverse geometry jump caught',get('state-reversal')==='fail',r.checks);verify('jump blocked',r.passed===false,r.checks);}
   if(name==='hidden'||name==='hiddenAfterChange'){verify(name+' mark is untested',get('state-geometry')==='untested',r.checks);verify(name+' blocked',r.passed===false,r.checks);}
 }
 const bad=JSON.parse(JSON.stringify(opts));bad.stateProbe.mark='#missing';const br=await preflight(path.join(dir,'healthy.html'),{contract:bad});verify('missing target fails',br.checks.some(c=>c.name==='state-probe'&&c.status==='fail')&&!br.passed,br.checks);
 const same=JSON.parse(JSON.stringify(opts));same.stateProbe.value='0';const sr=await preflight(path.join(dir,'healthy.html'),{contract:same});verify('no-op rejected',sr.checks.some(c=>c.name==='state-probe'&&c.status==='fail')&&!sr.passed,sr.checks);
 const old=path.join(dir,'old.html');fs.writeFileSync(old,oldPage());const or=await preflight(old,{contract:{settleMs:20,rapidSelectors:['#a','#b'],requireControls:true}});fs.writeFileSync(path.join(dir,'old.json'),JSON.stringify(or,null,2));verify('old contract unchanged',or.passed===true,or.checks);
 const plot='<style>.plot{position:relative;width:400px;height:180px}.plot div{position:absolute;left:0;right:0;border-top:1px solid #85949d}</style>';
 const lines='<div class="plot"><div style="top:30px"></div><div style="top:90px"></div><div class="zero" style="bottom:0"></div></div>';
 for(const [name,changed,expected] of [['plot-grids',plot+lines,false],['axis-ticks',plot+'<style>.plot div:not(.zero){right:auto;width:5px}</style>'+lines,true]]){
   const file=path.join(dir,name+'.html');
   fs.writeFileSync(file,'<!doctype html><meta charset="utf-8">'+changed);
   const result=await preflight(file,{contract:{settleMs:20,required:['runtime-errors','console-errors']}});
   verify(name,result.passed===expected,result.checks);
 }
 fs.writeFileSync(path.join(dir,'test-results.json'),JSON.stringify({checks},null,2));console.log('PASS '+checks.length+' checks; evidence: '+dir);
})().catch(e=>{console.error(e);process.exitCode=1});

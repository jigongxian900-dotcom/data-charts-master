'use strict';
// Bounded offline artifact gate. This is not an aesthetic, data-accuracy or full a11y audit.
const fs=require('fs'), path=require('path'), {pathToFileURL}=require('url');
const {findPlotGridlines}=require('./plot-grid-check.cjs');
function loadPlaywright(){if(process.env.PLAYWRIGHT_MODULE)return require(process.env.PLAYWRIGHT_MODULE);try{return require('playwright')}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;return require('playwright-core');}}
const {chromium}=loadPlaywright();
async function preflight(html,options={}) {
 const contract=options.contract||{}, settle=contract.settleMs??700;
 const report={html:path.resolve(html),reducedSamples:[],checks:[],errors:[],consoleErrors:[],controls:[],motion:[],evidence:{initialReducedFrames:[],repeatedActions:[]},scope:'offline Chromium; visible buttons only; no semantic/data or aesthetics score'};
 const add=(name,status,evidence)=>report.checks.push({name,status,evidence});
 const channel=options.channel||process.env.BROWSER_CHANNEL||(process.platform==='win32'?'msedge':undefined);
 const executablePath=process.env.JEE_BROWSER_PATH;
 const browser=await chromium.launch({...(executablePath?{executablePath}:channel?{channel}:{}),headless:true});
 const ctx=await browser.newContext({viewport:{width:1440,height:1000},acceptDownloads:true});
 let p; const url=pathToFileURL(path.resolve(html)).href;
 async function open(reduce='no-preference') {
  if(p)await p.close(); p=await ctx.newPage();
  p.on('pageerror',e=>report.errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text())});
  p.on('dialog',d=>d.dismiss());
  await p.route('**/*',r=>r.request().url()===url?r.continue():r.abort());
  await p.emulateMedia({reducedMotion:reduce});
    if(reduce==='reduce')await p.addInitScript(()=>{
   window.__artifactPreflightFrames=[];
   document.addEventListener('DOMContentLoaded',()=>{
    let n=0;function frame(){window.__artifactPreflightFrames.push({frame:n,animations:document.getAnimations().filter(a=>a.playState==='running').map(a=>({target:a.effect?.target?.tagName,id:a.effect?.target?.id,duration:a.effect?.getTiming().duration})),marks:[...document.querySelectorAll('svg path,svg rect,svg circle,[data-mark]')].slice(0,120).map(e=>{const r=e.getBoundingClientRect();return {tag:e.tagName,id:e.id,d:e.getAttribute('d'),width:r.width,height:r.height,x:r.x,y:r.y,opacity:getComputedStyle(e).opacity};})});if(++n<3)requestAnimationFrame(frame);}requestAnimationFrame(frame);
   },{once:true});
  });
  await p.goto(url); await p.waitForTimeout(settle);
  if(reduce==='reduce')report.evidence.initialReducedFrames=await p.evaluate(()=>window.__artifactPreflightFrames||[]);
 }
 async function refs(phase) {
  const missing=await p.evaluate(()=>[...document.querySelectorAll('[aria-labelledby],[aria-describedby]')].flatMap(e=>['aria-labelledby','aria-describedby'].flatMap(a=>(e.getAttribute(a)||'').trim().split(/\s+/).filter(Boolean).filter(id=>!document.getElementById(id)).map(id=>({tag:e.tagName,id:e.id,attribute:a,target:id})))));
  if(missing.length)add('aria-references:'+phase,'fail',missing);
  return missing;
 }
 async function plotGrids(phase) {
  const lines=await p.evaluate(findPlotGridlines);
  add('plot-gridlines:'+phase,lines.length?'fail':'pass',lines);
 }
 async function locate(c){
  const all=p.locator('button,[role="button"]');
  for(let i=0;i<await all.count();i++) {const q=all.nth(i);if(!await q.isVisible()||await q.isDisabled())continue;
   const id=await q.getAttribute('id'),text=(await q.innerText()).trim(),name=await q.getAttribute('aria-label');
   if(c.id ? id===c.id : text===c.text&&name===c.label) return q;
  }return null;
 }
  async function geometry(){return p.evaluate(()=>({marks:[...document.querySelectorAll('svg path,svg rect,svg circle,[data-mark]')].slice(0,120).map(e=>{const r=e.getBoundingClientRect();return {tag:e.tagName,id:e.id,d:e.getAttribute('d'),x:r.x,y:r.y,width:r.width,height:r.height,opacity:getComputedStyle(e).opacity};}),animations:document.getAnimations().filter(a=>a.playState==='running').map(a=>({tag:a.effect?.target?.tagName,id:a.effect?.target?.id,duration:a.effect?.getTiming().duration}))}));}
 async function animations(){return p.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running').map(a=>({target:a.effect?.target?.tagName,id:a.effect?.target?.id,duration:a.effect?.getTiming().duration,iterations:String(a.effect?.getTiming().iterations)})));}
 try {
  await open();const firstRefs=await refs('initial');
  await plotGrids('initial');
  const extraControls=await p.locator('select,input,textarea,a[href]').count();
  if(extraControls)add('nonbutton-controls','untested',{count:extraControls,reason:'Default gate does not cover selects, text inputs, links or textarea; stateProbe covers only its explicitly configured select/range.'});
  const all=p.locator('button,[role="button"]');const controls=[];
  for(let i=0;i<await all.count();i++){const q=all.nth(i);if(!await q.isVisible()||await q.isDisabled())continue;controls.push({id:await q.getAttribute('id'),text:(await q.innerText()).trim(),label:await q.getAttribute('aria-label')});}
  // Duplicate anonymous labels are ambiguous: do not pretend that all controls were tested.
  const keys=controls.map(c=>c.id?'id:'+c.id:'text:'+c.text+'|'+c.label);
  const duplicate=keys.filter((v,i)=>keys.indexOf(v)!==i);
  if(duplicate.length)add('control-identity','untested',{duplicate});
  for(const c of controls){
   await open();const q=await locate(c);if(!q){add('button:'+c.text,'untested','control cannot be located');continue;}
   await q.focus();const before=await q.evaluate(e=>document.activeElement===e);
   await q.press('Enter');await p.waitForTimeout(settle);
   const focus=await p.evaluate(()=>{const e=document.activeElement;return {tag:e?.tagName,id:e?.id,text:e&&e!==document.body?e.innerText?.trim():null,inDialog:!!e?.closest('[role="dialog"],dialog[open]')};});
   const newQ=await locate(c);const retained=newQ?await newQ.evaluate(e=>document.activeElement===e):false;
   let explicit=false;
   if(contract.focusTargets){const target=contract.focusTargets[c.id||c.text];if(target)explicit=await p.locator(target).evaluateAll(es=>es.some(e=>e===document.activeElement));}
   const ok=before&&(retained||focus.inDialog||explicit);
   report.controls.push({control:c,keyboardActivated:true,focus,ok});
   add('focus:'+ (c.id||c.text),ok?'pass':'fail',focus);
      await refs('after:'+ (c.id||c.text));
      await plotGrids('after:'+ (c.id||c.text));
   const repeat=await locate(c);
   if(repeat){const before=await geometry();await repeat.press('Enter');const start=await geometry();await p.waitForTimeout(60);const middle=await geometry();await p.waitForTimeout(settle);const end=await geometry();report.evidence.repeatedActions.push({control:c,before,start,middle,end,note:'Second activation may be a legitimate toggle; human decides whether unchanged marks improperly replay.'});}
  }
  if(!controls.length)add('keyboard-controls',contract.requireControls?'fail':'not-applicable','No visible enabled buttons. Selects/inputs/links are not covered by this gate.');
  else add('keyboard-controls',report.controls.length===controls.length&&!duplicate.length?'pass':'untested',{tested:report.controls.length,discovered:controls.length});
  if(!firstRefs.length&&!report.checks.some(c=>c.name.startsWith('aria-references:')))add('aria-references','pass','No dangling labelledby/describedby at sampled states.');
  await open();
  const rapid=contract.rapidSelectors;
  if(Array.isArray(rapid)&&new Set(rapid).size>=2){
   for(const selector of [...rapid,...rapid.slice().reverse()]){const q=p.locator(selector);if(await q.count()!==1)throw Error('rapid selector must match one element: '+selector);await q.focus();await q.press('Enter');await p.waitForTimeout(25);}
   await p.waitForTimeout(settle);await refs('rapid');
   add('rapid-reversal','pass','Configured sequence executed; runtime/focus checked separately. Semantic final-state assertion requires contract finalText.');
   if(contract.finalText)add('rapid-final-text',(await p.locator('body').innerText()).includes(contract.finalText)?'pass':'fail',contract.finalText);
  }else add('rapid-reversal','untested','Supply at least two rapidSelectors identifying reversible controls.');
    await open('reduce');
  // Always sample the reduced page itself: zero buttons must not mean zero coverage.
  for(const frame of report.evidence.initialReducedFrames){report.reducedSamples.push({mode:'initial-reduce-frame',frame:frame.frame,active:frame.animations||[]});if(frame.animations?.length)report.motion.push({mode:'initial-reduce-frame',frame:frame.frame,active:frame.animations});}
  const initialActive=await animations();report.reducedSamples.push({mode:'initial-reduce-idle',active:initialActive});if(initialActive.length)report.motion.push({mode:'initial-reduce-idle',active:initialActive});
  for(const c of controls){const q=await locate(c);if(!q)continue;await q.press('Enter');await p.waitForTimeout(30);const active=await animations();report.reducedSamples.push({mode:'initial-reduce',control:c,active});if(active.length)report.motion.push({mode:'initial-reduce',control:c,active});await p.waitForTimeout(settle);}
    await open();
  await p.emulateMedia({reducedMotion:'reduce'});await p.waitForTimeout(50);
  const runtimeIdle=await animations();report.reducedSamples.push({mode:'runtime-reduce-idle',active:runtimeIdle});if(runtimeIdle.length)report.motion.push({mode:'runtime-reduce-idle',active:runtimeIdle});
  await p.emulateMedia({reducedMotion:'no-preference'});
  for(const c of controls){const q=await locate(c);if(!q)continue;await q.press('Enter');await p.emulateMedia({reducedMotion:'reduce'});await p.waitForTimeout(50);const active=await animations();report.reducedSamples.push({mode:'runtime-reduce',control:c,active});if(active.length)report.motion.push({mode:'runtime-reduce',control:c,active});await p.emulateMedia({reducedMotion:'no-preference'});await p.waitForTimeout(settle);}
  add('reduced-motion-css-waapi',report.motion.length?'fail':report.reducedSamples.length?'pass':'untested',report.motion.length?report.motion:'No running CSS/WAAPI animation in reduced mode at samples. Does not inspect requestAnimationFrame/canvas geometry.');
  add('motion-geometry','untested','Generic gate collected first three reduced frames and repeated-action geometry/animations, but does not infer semantic marks or replay validity. Run a chart-specific probe for motion acceptance.');
  // Optional, explicit probe for a reversible native select/range and one numeric mark.
  // No inferred business semantics: callers must supply a real interaction and mark.
  if(contract.stateProbe) {
   const s=contract.stateProbe;
   if(!s || typeof s.control!=='string'||!s.control.trim()||typeof s.mark!=='string'||!s.mark.trim()||typeof s.attribute!=='string'||!s.attribute.trim()||!Object.hasOwn(s,'value')||!['string','number'].includes(typeof s.value))throw Error('stateProbe requires control, mark, attribute and value');
   const value=String(s.value), epsilon=s.epsilon??0.01, windowMs=s.sampleMs??450, delayMs=s.reverseDelayMs??80;
   if(!Number.isFinite(epsilon)||epsilon<=0||!Number.isFinite(windowMs)||windowMs<100||windowMs>5000||!Number.isFinite(delayMs)||delayMs<20||delayMs>windowMs)throw Error('invalid stateProbe timing or epsilon');
   async function stateSetup(){
    await open();
    const control=p.locator(s.control), mark=p.locator(s.mark);
    if(await control.count()!==1||await mark.count()!==1)throw Error('stateProbe control and mark must each match exactly one element');
    if(!await control.isVisible()||await control.isDisabled())throw Error('stateProbe control must be visible and enabled');
    // Zero geometry may be a valid measured zero, so visibility checks the CSS
    // ancestry and layout presence rather than requiring a non-zero box.
    await p.evaluate(()=>{window.__chartReadMark=({selector,attribute})=>{const list=document.querySelectorAll(selector);if(list.length!==1)return null;const e=list[0];if(!e.getClientRects().length)return null;for(let n=e;n;n=n.parentElement){const c=getComputedStyle(n);if(c.display==='none'||c.visibility==='hidden'||c.visibility==='collapse'||Number(c.opacity)===0)return null;}const raw=attribute.startsWith('bbox.')?e.getBoundingClientRect()[attribute.slice(5)]:e.getAttribute(attribute);if(raw===null||raw===''||raw===undefined)return null;const v=Number(raw);return Number.isFinite(v)?v:null;};});
    const info=await control.evaluate(e=>({tag:e.tagName,type:e.type,value:e.value}));
    if(!(info.tag==='SELECT'||(info.tag==='INPUT'&&info.type==='range')))throw Error('stateProbe supports select or input range');
    if(info.value===value)throw Error('stateProbe value must differ from current value');
    return {control,initial:info.value,tag:info.tag};
   }
   async function setState(control,tag,next){
    await control.focus();
    if(tag==='SELECT')await control.selectOption(next);
    else await control.evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));},next);
    return control.evaluate(e=>({value:e.value,focused:document.activeElement===e}));
   }
   async function readMark(){return p.evaluate(({selector,attribute})=>window.__chartReadMark({selector,attribute}),{selector:s.mark,attribute:s.attribute});}
   async function startSampling(){await p.evaluate(({selector,attribute,ms})=>{window.__chartProbe=[];const start=performance.now();function sample(){window.__chartProbe.push({t:performance.now()-start,v:window.__chartReadMark({selector,attribute})});if(performance.now()-start<ms)requestAnimationFrame(sample);}requestAnimationFrame(sample);},{selector:s.mark,attribute:s.attribute,ms:windowMs});}
   try {
    let {control,initial,tag}=await stateSetup();const before=await readMark();await startSampling();const change=await setState(control,tag,value);await p.waitForTimeout(windowMs+40);const frames=await p.evaluate(()=>window.__chartProbe||[]),firstFinal=await readMark();await p.waitForTimeout(100);const final=await readMark();
    const valid=frames.filter(f=>Number.isFinite(f.v));const fullyObserved=frames.length>0&&valid.length===frames.length;const stable=Number.isFinite(firstFinal)&&Number.isFinite(final)&&Math.abs(firstFinal-final)<=epsilon;const moved=Number.isFinite(before)&&Number.isFinite(final)&&Math.abs(final-before)>epsilon;const intermediate=moved&&valid.some(f=>Math.abs(f.v-before)>epsilon&&Math.abs(f.v-final)>epsilon);
    if(change.value!==value||!change.focused)add('state-control','fail',{before:initial,requested:value,after:change});
    else add('state-control','pass',{before:initial,requested:value,after:change,note:'Programmatic native selection/fill; keyboard activation is not covered.'});
    add('state-geometry',moved&&intermediate&&stable&&fullyObserved?'pass':'untested',{before,firstFinal,final,validFrames:valid.length,frames,reason:!fullyObserved?'A sampled mark was hidden, absent or not numerically measurable.':!stable?'Final geometry did not settle within the sampled window.':moved&&!intermediate?'No intermediate geometry captured.':!moved?'No measurable geometry change; static or unsuitable probe.':undefined});
    // Reverse while the geometry is genuinely between start and target; otherwise do not claim coverage.
    ({control,initial,tag}=await stateSetup());const revStart=await readMark();await setState(control,tag,value);await p.waitForTimeout(delayMs);const mid=await readMark();
    if(!(stable&&Number.isFinite(mid)&&Number.isFinite(revStart)&&Number.isFinite(final)&&Math.abs(mid-revStart)>epsilon&&Math.abs(mid-final)>epsilon))add('state-reversal','untested',{revStart,mid,final,reason:'Did not observe an active intermediate frame with a known settled target before reversal.'});
    else {const reversed=await p.evaluate(({control,mark,attribute,initial})=>{const e=document.querySelector(control),read=()=>window.__chartReadMark({selector:mark,attribute});e.focus();const immediatelyBefore=read();e.value=initial;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return {value:e.value,focused:document.activeElement===e,immediatelyBefore,immediatelyAfter:read()};},{control:s.control,mark:s.mark,attribute:s.attribute,initial});await p.waitForTimeout(windowMs+40);const revEnd=await readMark();const observed=Number.isFinite(reversed.immediatelyBefore)&&Number.isFinite(reversed.immediatelyAfter)&&Number.isFinite(revEnd);const ok=reversed.value===initial&&reversed.focused&&observed&&Math.abs(reversed.immediatelyBefore-reversed.immediatelyAfter)<=epsilon&&Math.abs(revEnd-revStart)<=epsilon;add('state-reversal',!observed?'untested':ok?'pass':'fail',{revStart,mid,revEnd,reversed,note:'Synthetic input/change tests synchronous geometry continuity and final reversal, not keyboard activation.'});}
    // Switch preferences during a confirmed in-flight transition and wait for the actual media change.
    ({control,initial,tag}=await stateSetup());const reduceStart=await readMark();
    await p.evaluate(()=>{window.__chartReduceEvent=false;matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',e=>{if(e.matches)window.__chartReduceEvent=true},{once:true});});
    await setState(control,tag,value);await p.waitForTimeout(delayMs);const reduceMid=await readMark();
    if(!(stable&&Number.isFinite(reduceMid)&&Number.isFinite(reduceStart)&&Number.isFinite(final)&&Math.abs(reduceMid-reduceStart)>epsilon&&Math.abs(reduceMid-final)>epsilon))add('state-reduce','untested',{reduceStart,reduceMid,final,reason:'No in-flight intermediate frame with a known settled target before changing preference.'});
    else {await p.emulateMedia({reducedMotion:'reduce'});try{await p.waitForFunction(()=>window.__chartReduceEvent===true,null,{timeout:1500});}catch{}const delivered=await p.evaluate(()=>window.__chartReduceEvent===true);if(!delivered)add('state-reduce','untested',{reason:'Media change event not observed.'});else{await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));const after=await readMark();await p.waitForTimeout(100);const later=await readMark();const observed=Number.isFinite(after)&&Number.isFinite(later);const ok=observed&&Math.abs(after-later)<=epsilon&&Math.abs(later-final)<=epsilon;add('state-reduce',!observed?'untested':ok?'pass':'fail',{reduceStart,reduceMid,after,later,final,eventDelivered:true});}}
   }catch(e){add('state-probe','fail',String(e.stack||e));}
  }
 }catch(e){add('runner','fail',String(e.stack||e));}
 finally{await browser.close();}
 add('runtime-errors',report.errors.length?'fail':'pass',[...new Set(report.errors)]);
 add('console-errors',report.consoleErrors.length?'fail':'pass',[...new Set(report.consoleErrors)]);
 const required=(contract.required||['runtime-errors','console-errors','keyboard-controls','aria-references','rapid-reversal','reduced-motion-css-waapi']).slice();
 if(contract.stateProbe)for(const name of ['state-control','state-geometry','state-reversal','state-reduce'])if(!required.includes(name))required.push(name);
 report.required=required;
 report.blocked=report.checks.some(c=>c.status==='fail')||required.some(name=>!report.checks.some(c=>(c.name===name||c.name.startsWith(name+':'))&&['pass','not-applicable'].includes(c.status)))||report.checks.some(c=>c.status==='untested'&&required.includes(c.name));
 report.passed=!report.blocked;
 return report;
}
module.exports={preflight};
if(require.main===module){const a=process.argv.slice(2);let opts={};for(let i=0;i<a.length;i+=2)opts[a[i].replace(/^--/,'')]=a[i+1];if(!opts.html||!opts.out){console.error('node artifact_preflight.cjs --html file.html --out report.json [--contract contract.json]');process.exit(2);}preflight(opts.html,{contract:opts.contract?JSON.parse(fs.readFileSync(opts.contract,'utf8')):{}}).then(r=>{fs.writeFileSync(opts.out,JSON.stringify(r,null,2));console.log(JSON.stringify({passed:r.passed,checks:r.checks.length,errors:r.errors.length,out:opts.out}));process.exitCode=r.passed?0:1;}).catch(e=>{console.error(e);process.exitCode=2;});}

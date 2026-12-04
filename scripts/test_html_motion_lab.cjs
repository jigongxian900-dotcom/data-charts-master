const {chromium}=require('playwright'),{pathToFileURL}=require('url'),fs=require('fs'),path=require('path'),assert=require('assert');
const target=path.join(__dirname,'../examples/html-motion-lab/index.html'),out=process.argv[2];if(!out){console.error('node test_html_motion_lab.cjs EMPTY_OUTPUT_DIRECTORY');process.exit(2)};fs.mkdirSync(out,{recursive:true});for(const f of ['desktop.png','transition.png','print.pdf','verification.json'])if(fs.existsSync(path.join(out,f))){console.error('output already exists: '+f);process.exit(2)}
(async()=>{
 const b=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:process.platform==='win32'?{channel:'msedge'}:{}),headless:true}), checks=[], errors=[];
 const p=await b.newPage({viewport:{width:1440,height:900},acceptDownloads:true});
 p.on('pageerror',e=>errors.push(e.message));
 const check=(name,ok,details)=>{checks.push({name,pass:!!ok,details});if(!ok)console.error('FAILED DETAILS',name,JSON.stringify(details));assert(ok,name)};
 const pause=ms=>p.waitForTimeout(ms), snap=()=>p.evaluate(()=>window.motionLab.snapshot());
 await p.goto(pathToFileURL(target).href);await pause(1000);
 let s=await snap();check('viewport entrance ends with full mask and original sum',s.entrance.seen&&!s.entrance.playing&&s.mask==='700'&&s.sum==='182',s);
 await p.screenshot({path:path.join(out,'desktop.png'),fullPage:true});
 await p.locator('[data-period="1"]').click();await pause(200);
 let mid=await p.evaluate(()=>({w:+document.querySelector('#bar-a').getAttribute('width'),v:+document.querySelector('#value-a').textContent,phase:document.querySelector('#phase').textContent}));
 check('bar and number share a mid-frame with transition label',mid.w>210&&mid.w<227.5&&Math.abs(mid.w-mid.v/120*350)<.4&&mid.phase.includes('过渡'),mid);
 const labelRisk=await p.evaluate(()=>{const text=document.querySelector('#value-c').getBoundingClientRect(),line=document.querySelector('#bar-c').nextElementSibling.getBoundingClientRect();return {text:{left:text.left,right:text.right},line:line.left,clear:text.right<line.left-2||text.left>line.right+2}});check('mid-transition label clears target marker',labelRisk.clear,labelRisk);
 await p.screenshot({path:path.join(out,'transition.png')});
 let reversal=await p.evaluate(()=>{let bar=document.querySelector('#bar-a'),before=+bar.getAttribute('width');document.querySelector('[data-period="0"]').click();return {before,after:+bar.getAttribute('width')}});
 check('interrupt begins at displayed frame',Math.abs(reversal.before-reversal.after)<.01,reversal);await pause(750);s=await snap();check('reverse ends at latest data',s.active===0&&s.sum==='182',s);
 await p.locator('[data-store="a"]').focus();await p.locator('[data-store="b"]').dispatchEvent('pointerenter');await p.locator('[data-store="b"]').dispatchEvent('pointerleave');check('pointer exit restores focused object',(await p.locator('#detail').innerText()).includes('滨河'));
 await p.locator('[data-store="b"]').click();check('keyboard/pointer selection pins object',(await p.locator('#detail').innerText()).includes('云山')&&await p.locator('[data-store="b"]').getAttribute('aria-pressed')==='true');await p.keyboard.press('Escape');check('escape clears pinned state',!(await snap()).pinned);
 await p.locator('[data-period="1"]').click();await pause(130);await p.evaluate(()=>{window.__reduceHit=false;matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',e=>{if(e.matches)window.__reduceHit=true},{once:true})});
 await p.emulateMedia({reducedMotion:'reduce'});await p.waitForFunction(()=>window.__reduceHit);await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));s=await snap();let width=+(await p.locator('#bar-a').getAttribute('width'));await pause(100);check('runtime reduce settles target and remains stable',s.active===1&&s.sum==='197'&&Math.abs(width-227.5)<.02&&Math.abs(width-(+await p.locator('#bar-a').getAttribute('width')))<.01,s);
 await p.emulateMedia({reducedMotion:'no-preference'});await pause(60);
 await p.locator('[data-period="1"]').click();await p.locator('[data-step="2"]').evaluate(e=>e.scrollIntoView({block:'center'}));await pause(300);s=await snap();check('manual choice survives scroll',s.story.locked&&s.active===1,s);
 const beforeResume=await p.evaluate(()=>({target:innerHeight*.4,steps:[...document.querySelectorAll('[data-step]')].map(e=>({i:+e.dataset.step,top:e.getBoundingClientRect().top,bottom:e.getBoundingClientRect().bottom}))}));const nearest=beforeResume.steps.reduce((a,b)=>Math.abs((a.top+a.bottom)/2-beforeResume.target)<Math.abs((b.top+b.bottom)/2-beforeResume.target)?a:b).i;await p.locator('#follow').click();await pause(750);s=await snap();check('resume follows nearest chapter',!s.story.locked&&s.active===nearest&&s.sum===['182','197','211'][nearest],{...s,beforeResume,nearest});
 await p.evaluate(()=>scrollTo(0,0));await pause(700);s=await snap();check('viewport re-entry does not restart entrance',s.entrance.seen&&!s.entrance.playing&&s.mask==='700',s);
 await p.locator('#replay').click();await pause(180);s=await snap();check('explicit replay reveals from intermediate mask',+s.mask>0&&+s.mask<700,s);await pause(700);check('replay ends complete',(await snap()).mask==='700');
 await p.locator('[data-period="0"]').click();await pause(100);const [download]=await Promise.all([p.waitForEvent('download'),p.locator('#export').click()]);const xml=fs.readFileSync(await download.path(),'utf8');s=await snap();check('export freezes latest SVG target',s.sum==='182'&&xml.includes('width="210"')&&xml.includes('滨河店')&&xml.includes('一月 · 合成数据')&&xml.includes('橙线：月目标'),{sum:s.sum,svgLength:xml.length});
 await p.evaluate(()=>window.dispatchEvent(new Event('beforeprint')));check('print freezes full chart',(await snap()).mask==='700');await p.emulateMedia({media:'print'});const pdf=await p.pdf({path:path.join(out,'print.pdf'),format:'A4',printBackground:true});check('actual PDF generated',pdf.length>1000,{bytes:pdf.length});await p.emulateMedia({media:'screen'});
 const q=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});await q.goto(pathToFileURL(target).href);await q.waitForTimeout(120);check('initial reduced motion immediately visible',await q.locator('#reveal-mask').getAttribute('width')==='700'&&await q.locator('#total').innerText()==='182');await q.close();
 const jump=await b.newPage({viewport:{width:1440,height:900}});await jump.goto(pathToFileURL(target).href);await jump.waitForTimeout(800);await jump.locator('[data-step="2"]').evaluate(e=>e.scrollIntoView({block:'center'}));await jump.waitForTimeout(900);const endJump=await jump.evaluate(()=>motionLab.snapshot());await jump.locator('[data-step="0"]').evaluate(e=>e.scrollIntoView({block:'center'}));await jump.waitForTimeout(900);const reverseJump=await jump.evaluate(()=>motionLab.snapshot());check('scroll jump and reverse reconstruct chapter state',endJump.active===2&&endJump.sum==='211'&&reverseJump.active===0&&reverseJump.sum==='182',{endJump,reverseJump});await jump.close();
 const n=await b.newPage({viewport:{width:1440,height:900},javaScriptEnabled:false});await n.goto(pathToFileURL(target).href);check('no-JS keeps chart and observed value',await n.locator('#reveal-mask').getAttribute('width')==='700'&&await n.locator('#value-a').textContent()==='72'&&await n.locator('[data-period]').first().isHidden());await n.close();
 const viewport=await b.newPage({viewport:{width:1000,height:800}});
 await viewport.goto(pathToFileURL(target).href);
 await viewport.evaluate(()=>{
   const plot=document.createElement('div');
   Object.assign(plot.style,{position:'fixed',top:'780px',width:'400px',height:'200px'});
   document.body.append(plot);
   const completions=[];
   const entrance=ChartViewport.create({
     element:plot,threshold:.5,enter(_reason,done){completions.push(done)},finish(){}
   });
   window.__entranceProbe={plot,entrance,completions};
 });
 await viewport.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 check('a 10% visible plot does not spend the entrance',
   await viewport.evaluate(()=>!__entranceProbe.entrance.state().seen));
 await viewport.evaluate(()=>{__entranceProbe.plot.style.top='680px'});
 await viewport.waitForFunction(()=>__entranceProbe.completions.length===1);
 check('crossing the requested ratio enters once',
   await viewport.evaluate(()=>__entranceProbe.entrance.state().playing));
 check('a stale completion cannot stop the replay',await viewport.evaluate(()=>{
   const {entrance,completions}=__entranceProbe;
   entrance.replay();
   completions[0]();
   if(completions.length!==2||!entrance.state().playing)return false;
   completions[1]();
   return !entrance.state().playing;
 }));
 await viewport.evaluate(()=>{__entranceProbe.plot.style.top='790px'});
 await viewport.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 await viewport.evaluate(()=>{__entranceProbe.plot.style.top='680px'});
 await viewport.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 check('re-entry does not start a third run',await viewport.evaluate(()=>__entranceProbe.completions.length===2));
 await viewport.close();
 check('no page error',errors.length===0,errors);
 fs.writeFileSync(path.join(out,'verification.json'),JSON.stringify({checks,errors,scope:'合成数据；桌面 Edge；几何与交互为代表性采样'},null,2));console.log('PASS '+checks.length+' checks');await b.close();
})().catch(e=>{console.error(e);process.exit(1)});

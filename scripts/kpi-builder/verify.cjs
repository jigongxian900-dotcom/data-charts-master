// Headless regression against the actual builder and template; outputs stay in
// the caller-supplied work directory, never next to the distributed skill.
const fs = require('fs');
const path = require('path');
const {spawnSync} = require('child_process');
const {pathToFileURL} = require('url');
const assert = require('assert');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const work = process.argv[2];
if (!work) throw new Error('Provide a writable verification directory: node verify.cjs <work-dir>');
fs.mkdirSync(work, {recursive:true});
const dir = path.resolve(work), builder = path.join(__dirname, 'kpi_builder.py');
const commands = process.env.KPI_PYTHON ? [[process.env.KPI_PYTHON, []]] : [['uv', ['run','--no-project','python']], ['python3', []], ['python', []]];
function runBuilder(name, data) {
  const input=path.join(dir,name+'.json'), output=path.join(dir,name+'.html');
  // Never mistake an old output for this invocation's result.
  if (fs.existsSync(output)) throw new Error('Verification output already exists: '+output);
  fs.writeFileSync(input,JSON.stringify(data,null,2));
  let result;
  for(const [program,prefix] of commands){
    result=spawnSync(program,[...prefix,builder,input,output],{encoding:'utf8'});
    if(!result.error && result.status!==null) break;
  }
  if(!result || result.status===null) throw new Error('No usable Python runtime; set KPI_PYTHON');
  return {status:result.status,error:result.stderr || '',output};
}
function fixture(){
  const metric={id:'visits',label:'服务记录',value:5,unit:'次',period:'2026-Q1',definition:'合成验证',kind:'number',polarity:'neutral',comparison:{label:'基期',value:3},trendLabel:'日期趋势',trend:[{date:'2026-01-01',value:0},{date:'2026-01-02',value:1},{date:'2026-01-03',value:null},{date:'2026-12-31',value:5}]};
  const next=JSON.parse(JSON.stringify(metric));next.period='2027-Q1';next.value=8;next.trend=[{date:'2027-01',value:3},{date:'2027-02',value:8},{date:'2027-04',value:0}];
  return {title:'时间尺度测试',scope:'合成数据',source:'合成',states:[{id:'first',label:'2026',metrics:[metric]},{id:'second',label:'2027',metrics:[next]}]};
}

(async()=>{
  const checks=[], errors=[];
  function check(name,pass,detail){checks.push({name,pass:!!pass,detail});assert(pass,name)}
  const original=fixture();original.states[0].metrics[0].trend=[{date:'2026-03',value:3},{date:'2026-01',value:1},{date:'2026-02',value:2}];
  const rejected=runBuilder('unsorted',original);
  check('unsorted original rejects without output',rejected.status!==0 && /strictly increasing/.test(rejected.error) && !fs.existsSync(rejected.output),rejected.error.split('\n').at(-2));
  const accepted=runBuilder('valid',fixture());check('ordered unequal periods build',accepted.status===0,accepted.error);
  const custom=fixture();custom.states=custom.states.slice(0,1);custom.states[0].metrics[0].trend=[{date:'阶段甲',order:0,value:2},{date:'阶段乙',order:1,value:3},{date:'阶段丙',order:4,value:5}];
  const customResult=runBuilder('custom',custom);check('explicit custom time coordinate builds',customResult.status===0,customResult.error);
  const ambiguous=fixture();ambiguous.states[0].metrics[0].trend=[{date:'1月',value:1},{date:'2月',value:2}];
  const invalid=runBuilder('ambiguous',ambiguous);check('unqualified labels fail without explicit order',invalid.status!==0 && /explicit numeric order/.test(invalid.error),invalid.error.split('\n').at(-2));
  const browser=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:process.platform==='win32'?{channel:'msedge'}:{}),headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:900}});page.on('pageerror',e=>errors.push(e.message));
    await page.goto(pathToFileURL(accepted.output).href);
    const points=()=>page.locator('[data-id="visits"] .figure circle').evaluateAll(es=>es.map(e=>({x:Number(e.getAttribute('cx')),title:e.querySelector('title').textContent})));
    let rows=await points();
    check('null creates no point and zero remains visible',rows.length===3 && rows[0].title.includes('2026-01-01：0'),rows);
    check('unequal day gaps have proportional x spacing',Math.abs((rows[1].x-rows[0].x)/(rows[2].x-rows[0].x)-1/364)<1e-6,rows);
    const pathData=await page.locator('[data-id="visits"] .figure path').getAttribute('d');
    check('explicit missing breaks line', (pathData.match(/M/g)||[]).length===2,pathData);
    const label=await page.locator('[data-id="visits"] .axis-labels').innerText();check('ordered date endpoints',label.includes('2026-01-01')&&label.includes('2026-12-31'),label);
    const switched=await page.evaluate(()=>{
      kpiApp.setState(1);
      return {period:document.querySelector('.period').textContent,value:document.querySelector('.value').textContent,
        delta:document.querySelector('.compare').textContent};
    });
    check('period, actual and comparison change in the same call',
      switched.period==='2027-Q1'&&switched.value==='8'&&switched.delta.includes('+5 次'),switched);
    rows=await points();
    check('state change retains correct point/date order',rows.map(x=>x.title.split('：')[0]).join(',')==='2027-01,2027-02,2027-04',rows);
    check('unequal month gaps have proportional x spacing', Math.abs((rows[1].x-rows[0].x)/(rows[2].x-rows[0].x)-1/3)<1e-6,rows);
    await page.locator('#detail-0').focus();await page.keyboard.press('Enter');
    check('keyboard detail contains selected state dates',(await page.locator('#detail').innerText()).includes('2027-04'));
    await page.keyboard.press('Escape');check('detail closes and restores focus',await page.evaluate(()=>document.activeElement.id==='detail-0'));
    await page.screenshot({path:path.join(dir,'ordered-months.png'),fullPage:true});
    await page.goto(pathToFileURL(customResult.output).href);
    rows=await points();check('explicit custom coordinate preserves unequal intervals',Math.abs((rows[1].x-rows[0].x)/(rows[2].x-rows[0].x)-.25)<1e-6,rows);
    check('no page errors',errors.length===0,errors);
    fs.writeFileSync(path.join(dir,'verification.json'),JSON.stringify({checks,errors,scope:'Synthetic KPI trends: input order, explicit coordinates, null/zero, cross-state and sampled keyboard interaction'},null,2));
    console.log('PASS '+checks.length+' browser/input checks');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

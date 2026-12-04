'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');

const months = Array.from({length:12},(_,i)=>i+1);
const isName = value => typeof value==='string'&&value.trim()===value&&value.length>0;
const isValue = value => value===null||Number.isFinite(value);
const sum = values => values.every(Number.isFinite)?values.reduce((total,value)=>total+value,0):null;
const diff = (now,then) => Number.isFinite(now)&&Number.isFinite(then)?now-then:null;
const close = (a,b) => Math.abs(a-b)<=1e-8*Math.max(1,Math.abs(a),Math.abs(b));

function yearTotals(book,metrics) {
  assert.ok(book&&Number.isInteger(book.year)&&book.year>=1&&book.year<=9999&&Array.isArray(book.rows),
    'Supply a reporting year and monthly observations');
  const lookup = new Map();
  for(const [month,...values] of book.rows) {
    assert.ok(months.includes(month)&&!lookup.has(month)&&values.length===metrics.length&&values.every(isValue),
      'Supply one unique month and each additive observation, using null for missing values');
    lookup.set(month,values);
  }
  const monthly = months.map(month=>({
    month, values:Object.fromEntries(metrics.map((name,i)=>[name,lookup.get(month)?.[i]??null])),
  }));
  const totalFor = list => Object.fromEntries(metrics.map(name=>[name,sum(list.map(row=>row.values[name]))]));
  return {
    year:book.year,
    missingMonths:months.filter(month=>!lookup.has(month)),
    monthly,
    quarters:months.slice(0,4).map((quarter,i)=>({quarter,values:totalFor(monthly.slice(3*i,3*i+3))})),
    cumulative:monthly.map(({month},i)=>({month,values:totalFor(monthly.slice(0,i+1))})),
    totals:totalFor(monthly),
  };
}

function compare(current,base,metrics) {
  if(!base)return null;
  return Object.fromEntries(metrics.map(name=>{
    const then=base[name],now=current[name],delta=diff(now,then);
    return [name,{delta, rate:delta!==null&&then>0?delta/then:null}];
  }));
}

function monthlyMomentum(book,metrics,prior) {
  return book.monthly.map(({month,values},i)=>{
    const previous=i>0?book.monthly[i-1]:prior?.monthly.at(-1);
    return {month,previous:previous?{year:i>0?book.year:prior.year,month:previous.month,values:previous.values}:null,
      change:compare(values,previous?.values,metrics)};
  });
}

function partitionFacts(partition,current,base,metrics) {
  const { label, metric, rows } = partition;
  assert.ok(isName(label)&&metrics.includes(metric)&&Array.isArray(rows)&&rows.length,
    'Name an additive metric and the disjoint groups in its partition');
  assert.ok(new Set(rows.map(([name])=>name)).size===rows.length&&rows.every(row=>
    row.length===(base?3:2)&&isName(row[0])&&row.slice(1).every(isValue)),
    'Give each group a distinct label and observations for the declared periods');
  const check = (total,index) => {
    const observed=sum(rows.map(row=>row[index]));
    if(!Number.isFinite(total)||!Number.isFinite(observed))return null;
    assert.ok(close(total,observed),'Partition does not reconcile: '+label);
    return true;
  };
  const currentClosed=check(current.totals[metric],1),baseClosed=base?check(base.totals[metric],2):null;
  const comparable=Boolean(currentClosed&&baseClosed);
  return { label,metric,currentClosed,baseClosed,rows:rows.map(([group,now,then])=>({
    label:group,current:now,base:base?then:null,delta:comparable?diff(now,then):null,
  })) };
}

function volumeAndRate(spec,current,base,metrics) {
  if(!spec)return null;
  const { value, volume } = spec;
  assert.ok(metrics.includes(value)&&metrics.includes(volume)&&value!==volume,'Name distinct additive value and volume metrics');
  if(!base)return null;
  const quantity = [base.totals[volume],current.totals[volume]];
  const amount = [base.totals[value],current.totals[value]];
  if(!quantity.every(q=>Number.isFinite(q)&&q>0)||!amount.every(Number.isFinite))return null;
  const rates=amount.map((revenue,i)=>revenue/quantity[i]);
  const volumeEffect=(quantity[1]-quantity[0])*rates[0];
  const rateEffect=(rates[1]-rates[0])*quantity[1];
  return { rates,volumeEffect,rateEffect,delta:amount[1]-amount[0] };
}

function audit(input) {
  const { metrics } = input;
  assert.ok(Array.isArray(metrics)&&metrics.length>0&&metrics.every(isName)&&new Set(metrics).size===metrics.length,
    'Declare distinct additive measures');
  const current=yearTotals(input.current,metrics),base=input.base?yearTotals(input.base,metrics):null;
  assert.ok(!base||base.year<current.year,'The baseline must precede the review year');
  const prior=base?.year===current.year-1?base:null;
  return {
    current,base,
    comparison:base?(base.year===current.year-1?'yoy':'baseline'):null,
    change:compare(current.totals,base?.totals,metrics),
    monthlyChange:base?current.monthly.map(({month,values},i)=>({month,change:compare(values,base.monthly[i].values,metrics)})):null,
    monthlyMomentum:monthlyMomentum(current,metrics,prior),
    baseMonthlyMomentum:base?monthlyMomentum(base,metrics):null,
    cumulativeChange:base?current.cumulative.map(({month,values},i)=>({month,change:compare(values,base.cumulative[i].values,metrics)})):null,
    quarterChange:base?current.quarters.map(({quarter,values},i)=>({quarter,change:compare(values,base.quarters[i].values,metrics)})):null,
    partitions:(input.partitions||[]).map(partition=>partitionFacts(partition,current,base,metrics)),
    bridge:volumeAndRate(input.volumeAndRate,current,base,metrics),
  };
}

if(require.main===module){
  const [source, output] = process.argv.slice(2);
  try{
    assert.ok(source,'Usage: node scripts/annual-review.cjs facts.json [audit.json]');
    const input=JSON.parse(fs.readFileSync(source,'utf8').replace(/^\uFEFF/,''));
    const result=JSON.stringify(audit(input),null,2)+'\n';
    if(output)fs.writeFileSync(output,result);
    else process.stdout.write(result);
  }catch(error){console.error(error.message);process.exitCode=1;}
}
module.exports={audit};

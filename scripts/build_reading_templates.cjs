'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const report = require('./build_editorial_report.cjs');
const diagram = require('./build_editorial_diagram.cjs');

const format = new Intl.NumberFormat('zh-CN', {maximumFractionDigits: 2});
const number = value => format.format(value);
const signed = value => (value > 0 ? '+' : '') + number(value);
const percentChange = new Intl.NumberFormat('zh-CN', {maximumFractionDigits:1, signDisplay:'exceptZero'});
const validText = value => typeof value === 'string' && value.trim().length > 0;
const positive = value => Number.isFinite(value) && value > 0;
const nonnegative = value => Number.isFinite(value) && value >= 0;
const sum = values => values.reduce((total, value) => total + value, 0);
const same = (a, b) => Number.isFinite(a) && Number.isFinite(b) &&
  Math.abs(a - b) <= Number.EPSILON * Math.max(1, Math.abs(a), Math.abs(b)) * 8;

function unique(labels) {
  assert.ok(Array.isArray(labels) && labels.every(validText) &&
    new Set(labels).size === labels.length, 'Supply distinct labels');
}

function selectFocus(rows, supplied) {
  if (supplied === undefined) {
    const largest = Math.max(...rows.map(([,v]) => Math.abs(v)));
    return rows.filter(([,v]) => largest - Math.abs(v) <= Number.EPSILON * largest * 8).map(([name]) => name);
  }
  unique(supplied);
  assert.ok(supplied.length && supplied.every(name => rows.some(([label]) => name === label)),
    'Choose one or more existing row labels for focusGroup');
  return supplied;
}

const shareFormat = new Intl.NumberFormat('zh-CN',{maximumFractionDigits:1});
function shareRead(value) {
  if (value > 0 && value < .05) return '<0.1%';
  if (value < 0 && value > -.05) return '约 0%';
  return shareFormat.format(value) + '%';
}

function reportPlan(input, direction, edition, content) {
  assert.ok(validText(input.unit) && validText(input.period) && validText(input.closing),
    'Supply the display unit, scope and a closing conclusion');
  const plan = {
    title: input.title, lead: input.lead, chapter: input.topic, scope: input.period,
    source: input.source, provenance: input.provenance, closing: input.closing, format: 'report',
    direction: input.direction || direction, palette: input.palette, layout: edition,
    ...content,
  };
  return plan;
}

function attribution(input) {
  const {periods, total, rows, unit} = input;
  unique(periods);
  assert.ok(periods.length === 2 && Array.isArray(total) && total.length === 2 && total.every(positive),
    'Supply two comparable periods and the published totals');
  assert.ok(Array.isArray(rows) && rows.length >= 2 && rows.length <= 7 &&
    rows.every(row => Array.isArray(row) && row.length === 3 && row.slice(1).every(nonnegative)), 'Supply 2–7 additive categories');
  unique(rows.map(row => row[0]));
  periods.forEach((_, i) => assert.ok(same(sum(rows.map(row => row[i + 1])), total[i]),
    'Each set of categories must reconcile to its own published total'));
  const difference = total[1] - total[0];
  const change = !total.every(Number.isSafeInteger) &&
    Math.abs(difference) <= Number.EPSILON * Math.max(...total) * 4 ? 0 : difference;
  const deltas = rows.map(([label, previous, current]) => [label, current - previous]);
  const order = [...deltas].sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  const focus = selectFocus(order,input.focusGroup);
  const contribution = {id:'change', kind:'bar', title:'各项对净变化的贡献', unit,
    data:order, ordered:true, signed:true, highlight:focus, proofStep:.10};
  if (input.focusGroup !== undefined || focus.length===1) {
    const group = focus;
    const selected = deltas.filter(([label]) => group.includes(label)).map(row => row[1]);
    const magnitude = sum(selected.map(Math.abs));
    const aggregate = sum(selected);
    // Opposing decimal changes can leave a floating-point residue at zero.
    const decimalResidue = !selected.every(Number.isSafeInteger) &&
      Math.abs(aggregate) <= Number.EPSILON * magnitude * 4;
    const groupChange = decimalResidue ? 0 : aggregate;
    const groupName = group.join('、');
    contribution.highlight = group;
    const groupRead = groupName + '合计净变化 ' + signed(groupChange) + ' ' + unit;
    if (change === 0) {
      contribution.keyRead = {value:signed(groupChange)+' '+unit,label:groupName+'净变化'};
      contribution.note = '整体净变化为 0，净变化贡献占比无定义。';
    } else {
      const share = groupChange / change * 100;
      const basis = '整体净' + (change > 0 ? '增' : '减') + ' ' + number(Math.abs(change)) + ' ' + unit;
      contribution.keyRead = {value:shareRead(share), label:groupName + '占' + basis + '的比例'};
      contribution.note = groupRead + '，整体净变化 ' + signed(change) + ' ' + unit + '。';
      if (share < 0) contribution.note += '所选分项与整体变化方向相反。';
      if (share > 100 && !same(share,100)) contribution.note += '其余分项合计抵消了部分变化。';
    }
    if (groupChange === 0 && magnitude > 0) contribution.note += '所选分项的增减相抵。';
  } else {
    const magnitude = Math.abs(order[0][1]);
    contribution.keyRead = {value:number(magnitude)+' '+unit,
      label:magnitude===0?'各项均无变化':focus.join('、')+'的变动幅度并列最大'};
    contribution.note = '整体净变化 '+signed(change)+' '+unit+'。';
  }
  const figures = [
    contribution,
    {id:'comparison', kind:'stack', title:input.comparisonTitle || '两期总量与构成', unit, labels:rows.map(row=>row[0]),
      data:periods.map((period, i) => [period, ...rows.map(row=>row[i+1])])},
  ];
  const detail = [['comparison','feature']];
  if (focus.length === 1 || input.focusGroup !== undefined) {
    const selected = rows.filter(([label])=>focus.includes(label));
    figures.push({id:'largest',kind:'years',title:focus.join('、')+'的两期'+(focus.length>1?'合计':'读数'),
      unit,treatment:'outline',data:periods.map((period,i)=>[period,sum(selected.map(row=>row[i+1]))])});
    detail[0][1]='span-7';
    detail.push(['largest','span-5']);
  }
  return reportPlan(input, 'print-red', 'attribution', {
    heroChart:'change',
    figures, order:detail,
  });
}

function trajectory(input) {
  const {periods, series, unit, baselineLabel} = input;
  unique(periods);
  const baselineIndex = baselineLabel === undefined ? 0 : periods.indexOf(baselineLabel);
  assert.ok(periods.length >= 4 && periods.length <= 12 && baselineIndex >= 0 && baselineIndex < periods.length - 2 &&
    Array.isArray(series) && series.length === 2 && series.every(item=>Array.isArray(item) && item.length === 2),
    'Supply two comparable series and 4–12 ordered periods with a usable common baseline');
  unique(series.map(([label])=>label));
  const end = periods.length - 1;
  assert.ok(series.every(([,values]) => Array.isArray(values) && values.length === periods.length &&
    values.every(value=>value===null || nonnegative(value)) && positive(values[baselineIndex]) && Number.isFinite(values[end])),
    'Supply baseline and final observations and leave intermediate gaps null');
  const growth = series.map(([, values]) => 100 * (values[end] / values[baselineIndex] - 1));
  assert.ok(series.every(([,values])=>values.every(value=>value===null ||
    Number.isFinite(100 * (value / values[baselineIndex])))), 'Normalize values to a displayable range');
  const figures = [
    {id:'trajectory', kind:'indexedTrend', title:'从同一起点看变化速度', labels:periods, series, baselineIndex,
      unit, focusRange:true, directNames:series.every(([name])=>name.length<=10), note:input.chartNote},
  ];
  return reportPlan(input, 'midnight-cyan', 'trajectory', {
    heroChart:'trajectory', heroRole:'tonal',
    order:[['@metrics',periods[end]+' 实际量']],
    detailMetrics:series.map(([name,values],i)=>({
      label:name,value:number(values[end]),unit,
      context:'起点 '+number(values[baselineIndex])+unit+' · '+percentChange.format(growth[i])+'%',
    })), figures,
  });
}

function composition(input) {
  const {rows, total, unit} = input;
  assert.ok(positive(total) && Array.isArray(rows) && rows.length >= 2 && rows.length <= 6 &&
    rows.every(row=>Array.isArray(row) && row.length===2 && positive(row[1])),
    'Supply 2–6 positive, non-overlapping parts and the published denominator');
  unique(rows.map(([label])=>label));
  assert.ok(same(sum(rows.map(row=>row[1])), total), 'Parts must sum to the denominator');
  const ranked = [...rows].sort((a,b)=>b[1]-a[1]);
  const focus = selectFocus(ranked,input.focusGroup);
  const tied = input.focusGroup===undefined && focus.length>1;
  const amount = tied ? ranked[0][1] : sum(rows.filter(([label])=>focus.includes(label)).map(([,value])=>value));
  const chartRows = ranked.filter(([label])=>focus.includes(label)).concat(ranked.filter(([label])=>!focus.includes(label)));
  const denominator = (input.totalLabel || '合计')+' '+number(total)+(input.totalLabel?.includes(unit)?'':' '+unit);
  const figures = [
    {id:'whole', kind:'shareStrip', title:input.wholeTitle||'整体构成', unit, data:chartRows, highlight:focus,
      keyRead:{value:shareRead(amount/total*100), label:focus.join('、')+(tied?'并列最大，各占整体':focus.length>1?'合计占整体':'占整体')},
      note:denominator+'。'+(input.chartNote||'')},
  ];
  return reportPlan(input,'shop-blue','composition',{
    heroChart:'whole', figures, order:[],
  });
}

function namesFor(actors, maximum) {
  assert.ok(Array.isArray(actors) && actors.length >= 2 && actors.length <= maximum &&
    actors.every(item=>Array.isArray(item) && item.length===2), 'Supply actor IDs and short display labels');
  unique(actors.map(([id])=>id));
  unique(actors.map(([,name])=>name));
  return new Map(actors.map(([id], i)=>[id,i]));
}

function handoff(input) {
  const {actors, steps, links} = input;
  const lanes = namesFor(actors,3);
  assert.ok(Array.isArray(steps) && steps.length >= 2 && steps.length <= 7 &&
    steps.every(item=>Array.isArray(item) && item.length===4), 'Supply 2–7 steps with ID, owner, phase and label');
  unique(steps.map(([id])=>id));
  const columns = Math.max(...steps.map(([, , phase])=>phase)) + 1;
  const cells = new Set(steps.map(([,actor,phase])=>JSON.stringify([actor,phase])));
  assert.ok(columns >= 2 && columns <= 5 && cells.size === steps.length &&
    new Set(steps.map(([, , phase])=>phase)).size===columns &&
    steps.every(([,actor,phase,label])=>lanes.has(actor) && Number.isInteger(phase) && phase>=0 && validText(label)),
    'Use consecutive phases, one step per actor and phase');
  assert.ok(Array.isArray(links) && links.length && links.every(item=>Array.isArray(item) &&
    (item.length===2 || (item.length===3 && validText(item[2])))),
    'Supply documented transfers, without a silent implied path');
  const ids = new Map(steps.map(([id], i)=>[id, i]));
  const edges = links.map(([from,to,label])=>{
    assert.ok(ids.has(from) && ids.has(to) && steps[ids.get(from)][2] < steps[ids.get(to)][2],
      'A transfer must connect known steps moving forward in phase');
    return [ids.get(from),ids.get(to),label||''];
  });
  assert.equal(new Set(edges.map(edge=>JSON.stringify(edge.slice(0,2)))).size, links.length,'Each transfer must be unique');
  const starts = new Set(edges.map(([from])=>from));
  const targets = new Set(edges.map(([,to])=>to));
  assert.ok(steps.every(([, , phase],i)=>phase===0?starts.has(i):targets.has(i)),
    'Every step after phase 0 must have a documented incoming transfer');
  const beats = Array.from({length:columns-1},(_,phase)=>
    edges.flatMap(([,target],i)=>steps[target][2]===phase+1?[i]:[])).filter(beat=>beat.length);
  return {
    lanes:actors.map(([,name])=>name), columns,
    nodes:steps.map(([,actor,phase,label])=>[phase,lanes.get(actor),label]),
    edges, beats, startNodes:steps.flatMap((_,i)=>targets.has(i)?[]:[i]), route:true,
  };
}

function sequence(input) {
  const {actors, messages} = input;
  const positions = namesFor(actors,4);
  assert.ok(Array.isArray(messages) && messages.length >= 2 && messages.length <= 6,
    'Supply 2–6 documented messages in sending order');
  return {actors:actors.map(([,name])=>name), pauses:true, messages:messages.map(item=>{
    assert.ok(Array.isArray(item) && (item.length===3 || (item.length===4 && item[3]==='return')),
      'Use source, destination and verb; optionally mark a visible return');
    const [from,to,verb,direction] = item;
    assert.ok(positions.has(from) && positions.has(to) && from!==to && validText(verb),
      'A message must have two different known actors and a verb');
    return [positions.get(from),positions.get(to),verb,direction==='return'?'dashed':undefined];
  })};
}

const reports = {attribution,trajectory,composition};
const diagrams = {
  handoff:{kind:'graph', palette:'shop-blue', duration:2850, model:handoff},
  sequence:{kind:'sequence', palette:'midnight-cyan', duration:2870, model:sequence},
};
async function build(input, options={}) {
  assert.ok(input && validText(input.topic) && validText(input.title) && validText(input.lead) &&
    /^https?:\/\//.test(input.source) && validText(input.provenance), 'Supply topic, title, lead and a traceable source');
  if (Object.hasOwn(reports,input.question)) return report.build(reports[input.question](input));
  assert.ok(Object.hasOwn(diagrams,input.question), 'Choose a supported reader question');
  const chosen = diagrams[input.question];
  return diagram.compile({
    title:input.topic, claim:input.title, input:input.lead, source:input.source, edition:input.question,
    provenance:input.provenance, palette:input.palette||chosen.palette, kind:chosen.kind, duration:chosen.duration,
    model:chosen.model(input),
  },options);
}

async function main() {
  const [input, output] = process.argv.slice(2);
  assert.ok(input && output, 'node build_reading_templates.cjs input.json output.html');
  const html = await build(JSON.parse(fs.readFileSync(input,'utf8')),{executablePath:process.env.JEE_BROWSER_PATH});
  fs.mkdirSync(path.dirname(path.resolve(output)),{recursive:true});
  fs.writeFileSync(output,html);
}

if (require.main===module) main().catch(error=>{console.error(error.message);process.exitCode=1;});
module.exports = {build};

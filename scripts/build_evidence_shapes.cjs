'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const number = (value, digits = 0) => value.toLocaleString('zh-CN', { maximumFractionDigits: digits });
const escape = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);

function funnel({label, cohort, stages, unit = '人', lossEdge = false, controls = true}) {
  assert.ok(typeof cohort === 'string' && cohort.trim(), 'Supply the shared cohort and time window');
  assert.ok(stages.length >= 2 && stages.length <= 9, 'Supply two to nine ordered stages');
  const values = stages.map(([, value]) => value);
  assert.ok(values[0] > 0 && values.every((value, index) =>
    Number.isSafeInteger(value) && value >= 0 && (index === 0 || value <= values[index - 1])));
  assert.equal(new Set(stages.map(([name]) => name)).size, stages.length, 'Stage names must be unique');
  const drops = values.slice(1).map((value,index)=>values[index]-value);
  const largestDrop = Math.max(...drops);
  const center = 207;
  const halfWidth = value => 168 * value / values[0];
  const grow = 64;
  const y = index => 39 + grow * index;
  const totalHeight = y(stages.length - 1) + 48;
  const walls = stages.map(([name, value], index) => {
    const top = y(index), width = halfWidth(value);
    const next = values[index + 1];
    const tip = halfWidth(next ?? value);
    const bottom = next === undefined ? top + 19 : y(index + 1);
    const hinge = (top+bottom)/2;
    const shape = lossEdge ?
      `M${center-width} ${top}H${center+width}C${center+width} ${hinge} ${center+tip} ${hinge} ${center+tip} ${bottom}H${center-tip}C${center-tip} ${hinge} ${center-width} ${hinge} ${center-width} ${top}Z` :
      `M${center - width} ${top}H${center + width}L${center + tip} ${bottom}H${center - tip}Z`;
    const loss = lossEdge && next !== undefined && next < value ?
      `<path class="funnel-spill" d="M${center-width} ${top}V${bottom}H${center-tip}C${center-tip} ${hinge} ${center-width} ${hinge} ${center-width} ${top}Z M${center+width} ${top}V${bottom}H${center+tip}C${center+tip} ${hinge} ${center+width} ${hinge} ${center+width} ${top}Z"/>` : '';
    const metadata = next !== undefined && value > 0
      ? `进入下阶段 ${number(next / value * 100, 1)}% · 其余 ${number(value - next)} ${escape(unit)}`
      : '';
    return `<g class="funnel-step${lossEdge&&largestDrop>0&&drops[index]===largestDrop?' largest-drop':''}" data-shape-step="${index}" style="--stage-arrival:${index*420+120}ms"><title>${escape(name)} ${number(value)} ${escape(unit)}</title>
      ${loss}<path class="funnel-slice" d="${shape}"/><path class="shape-rule" d="M${center - width} ${top}H${center + width}"/>
      <path class="shape-lead" d="M${center + width + 3} ${top}H410"/>
      <text class="stage-name" x="425" y="${top - 2}">${escape(name)}</text>
      <text class="stage-value" x="650" y="${top}" text-anchor="end">${number(value)}</text>
      <text class="stage-rate" x="425" y="${top + 24}">${metadata}</text>
    </g>`;
  }).join('');
  const conversion = number(values.at(-1) / values[0] * 100, 1);
  return `<figure class="evidence-shape evidence-funnel" data-shape="funnel">
    <figcaption><strong>${escape(label)}</strong>${controls?'<button type="button" data-shape-play>沿阶段播放</button>':''}</figcaption>
    <p class="shape-context">${escape(cohort)} · 入口到终点 ${conversion}%</p>
    <svg viewBox="0 0 690 ${totalHeight}" role="img" aria-label="${escape(stages.map(([name, value]) => name + ' ' + number(value) + ' ' + unit).join('，'))}">
      ${walls}</svg>
  </figure>`;
}

function ring({ label, numerator, denominator, unit = '人', digits = 1, mode = 'share', controls = true }) {
  assert.ok(['share', 'progress'].includes(mode));
  assert.ok(Number.isFinite(denominator) && denominator > 0);
  assert.ok(Number.isFinite(numerator) && numerator >= 0 && (mode === 'progress' || numerator <= denominator));
  assert.ok(Number.isInteger(digits) && digits >= 0 && digits <= 2);
  const share = numerator / denominator;
  const digitsValue = number(share * 100, digits) + '%';
  const geometry = Math.min(1, share);
  const excess = share > 1 ? ` · 超目标 ${number(numerator - denominator, 2)} ${escape(unit)}` : '';
  return `<figure class="evidence-shape evidence-ring" data-shape="ring" data-shape-ratio="${geometry}" style="--ring-ratio:${geometry}">
    <figcaption><strong>${escape(label)}</strong>${controls?'<button type="button" data-shape-play>重播比例</button>':''}</figcaption>
    <svg viewBox="0 0 170 170" role="img" aria-label="${escape(label)}，${digitsValue}，${number(numerator, 2)} 比 ${number(denominator, 2)} ${escape(unit)}">
      <circle class="shape-ring-base" cx="85" cy="85" r="61"/>
      <circle class="shape-ring-value" pathLength="1" cx="85" cy="85" r="61" transform="rotate(-90 85 85)" stroke-dasharray="${geometry} 1"/>
      <text class="shape-ring-number" x="85" y="92" text-anchor="middle">${digitsValue}</text>
    </svg>
    <p class="shape-context">${number(numerator, 2)} / ${number(denominator, 2)} ${escape(unit)}${excess}</p>
  </figure>`;
}

const style = `
.evidence-shape{--shape-ink:var(--ink,#253431);--shape-main:var(--accent,#284d42);--shape-muted:var(--muted,#514f44);--shape-pale:var(--wash,#dbe4db);color:var(--shape-ink);margin:0}
.evidence-shape figcaption{display:flex;align-items:baseline;justify-content:space-between;gap:12px;border-top:1px solid #a9b4a8;padding-top:8px;margin:0;font-size:16px}
.evidence-shape button{border:0;border-bottom:1px solid currentColor;padding:2px 0;background:none;color:var(--shape-muted);font:inherit;font-size:14px;white-space:nowrap;cursor:pointer}
.evidence-shape button:focus-visible{outline:2px solid var(--shape-main);outline-offset:4px}
.shape-context{color:var(--shape-muted);margin:7px 0;font-size:14px}
.evidence-shape svg{display:block;width:100%;height:auto;margin:0}
.evidence-funnel svg{max-width:850px;margin:10px auto}
.funnel-slice{fill:var(--shape-main);fill-opacity:.13;transition:fill-opacity .32s ease}
.funnel-spill{fill:var(--shape-main);fill-opacity:.055}
.funnel-step.largest-drop .funnel-spill{fill-opacity:.22}
.funnel-step.current .funnel-spill{fill-opacity:.13}
.funnel-step:nth-child(even) .funnel-slice{fill-opacity:.21}
.funnel-step.current .funnel-slice{fill-opacity:.73}
.funnel-step.past .funnel-slice{fill-opacity:.32}
.shape-rule{stroke:var(--shape-main);stroke-width:1.4;fill:none}
.shape-lead{stroke:#a4b3a4;stroke-width:1;fill:none}
.funnel-step.current .shape-lead{stroke:var(--shape-main);stroke-width:2}
.evidence-shape text{fill:var(--shape-ink);font-family:inherit}
.evidence-shape .stage-name{font-size:18px;font-weight:700}
.evidence-shape .stage-value{font-size:26px;font-weight:800;font-variant-numeric:tabular-nums}
.evidence-shape .stage-rate{font-size:14px;fill:var(--shape-muted)}
.evidence-ring svg{max-width:177px;margin:0 auto}
.shape-ring-base,.shape-ring-value{fill:none;stroke-width:12}
.shape-ring-base{stroke:var(--shape-pale)}
.shape-ring-value{stroke:var(--shape-main)}
.evidence-shape .shape-ring-number{font-size:33px;font-weight:800;letter-spacing:-.06em}
.evidence-ring .shape-context{text-align:center;margin:2px 0 9px}
.playing .shape-ring-value,.moving .shape-ring-value{animation:shape-arc .96s cubic-bezier(.25,.64,.24,1) .12s both}
.playing .shape-ring-number,.moving .shape-ring-number{animation:shape-evidence .32s ease .88s both}
.playing .funnel-step,.moving .funnel-step{animation:shape-evidence .36s ease var(--stage-arrival) both}
@keyframes shape-arc{from{stroke-dasharray:0 1}to{stroke-dasharray:var(--ring-ratio) 1}}
@keyframes shape-evidence{from{opacity:0}to{opacity:1}}
@media(max-width:560px){
 .evidence-shape .stage-name{font-size:23px}
 .evidence-shape .stage-value{font-size:31px}
 .evidence-shape .stage-rate{font-size:18px}
}
@media(prefers-reduced-motion:reduce){.funnel-slice{transition:none}.evidence-shape :is(.shape-ring-value,.shape-ring-number,.funnel-step){animation:none!important}}
`;

const motion = String.raw`
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  for (const figure of document.querySelectorAll('[data-shape]')) {
    const play = figure.querySelector('[data-shape-play]');
    if (!play) continue;
    const clock = JeeEvidenceTimeline.create();
    const steps = [...figure.querySelectorAll('[data-shape-step]')];
    const arc = figure.querySelector('.shape-ring-value');
    const fraction = Number(figure.dataset.shapeRatio);
    const initialLabel = play.textContent;
    function finish() {
      clock.stop();
      for (const step of steps) step.classList.remove('past', 'current');
      if (arc) arc.setAttribute('stroke-dasharray', fraction + ' 1');
      play.textContent = initialLabel;
    }
    play.addEventListener('click', () => {
      if (clock.isRunning() || reduced.matches) { finish(); return; }
      play.textContent = '停止';
      if (arc) {
        clock.start([{move:1000,hold:720}], ({progress}) =>
          arc.setAttribute('stroke-dasharray', (fraction * progress) + ' 1'), finish);
        return;
      }
      clock.start(steps.map(() => ({move:280,hold:590})), ({index}) => {
        for (const [position, step] of steps.entries()) {
          step.classList.toggle('current', position === index);
          step.classList.toggle('past', position < index);
        }
      }, finish);
    });
    reduced.addEventListener('change', finish);
  }
})();
`;

function buildPage() {
  const timeline = fs.readFileSync(path.join(__dirname, '../assets/evidence-timeline.js'), 'utf8');
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>漏斗与单项比例 · 见数</title><style>
    body{margin:0;background:#f4f3eb;color:#233b30;font:16px/1.6 "Microsoft YaHei",sans-serif}
    main{width:min(960px,calc(100% - 34px));margin:30px auto} h1{font-size:clamp(34px,5vw,58px);margin:0 0 16px}
    main>.evidence-shape{margin-bottom:25px}${style}</style><main>
    <h1>人数如何流失，目标走到哪</h1><p>演示数据。漏斗的宽度对应阶段人数，圆环的一整圈对应总目标。</p>
    ${funnel({ label: '同一队列的五步转化', cohort: '同一批次 · 同一观察窗', stages: [['访客',4200],['注册',1900],['激活',960],['留存',540],['付费',310]] })}
    ${ring({ label: '单项累计目标', numerator: 83, denominator: 100, unit: '单', mode:'progress' })}
    </main><script>${timeline}\n${motion}</script></html>`;
}

if (require.main === module) {
  const output = process.argv[2];
  assert.ok(output, 'node scripts/build_evidence_shapes.cjs output.html');
  fs.writeFileSync(output, buildPage());
}

module.exports = { funnel, ring, style, motion, buildPage };

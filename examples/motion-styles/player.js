'use strict';

const source = document.querySelector('#source').textContent;
const data = JSON.parse(source);
const lerp = (a, b, t) => a + (b - a) * t;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const download = document.querySelector('#download');
download.href = 'data:application/json;charset=utf-8,' + encodeURIComponent(source);
download.hidden = false;

function player(key, steps, paint, labels) {
  const panel = document.querySelector('#' + key);
  const activeControls = panel.querySelector('.controls');
  const scrub = activeControls.querySelector('input');
  const pause = activeControls.querySelector('.pause');
  const status = activeControls.querySelector('.status');
  const announce = activeControls.querySelector('.announcement');
  let show = false;
  const run = ChartPlayback.create({
    steps,
    stepMs: labels.stepMs,
    draw(frame) {
      panel.dataset.replay = show ? 'active' : 'idle';
      panel.dataset.moving = String(frame.moving);
      scrub.value = frame.position;
      pause.disabled = !frame.moving;
      const message = !show ? '静态对照' : frame.keyframe === null || frame.moving
        ? labels.playing : labels.observed(frame.keyframe);
      if (status.textContent !== message) status.textContent = message;
      if (!frame.moving) announce.textContent = message;
      scrub.setAttribute('aria-valuetext', message);
      paint(frame);
    }
  });
  const use = direction => { show = !reduced.matches; run.play(direction); };
  activeControls.querySelector('.play').onclick = () => use(1);
  activeControls.querySelector('.reverse').onclick = () => use(-1);
  pause.onclick = () => run.pause();
  scrub.oninput = () => {
    show = !reduced.matches;
    run.seek(reduced.matches ? Math.round(Number(scrub.value)) : Number(scrub.value));
  };
  function reset() { show = false; run.seek(0); }
  activeControls.querySelector('.reset').onclick = reset;
  reduced.addEventListener('change', event => { if (event.matches) reset(); });
  activeControls.hidden = false;
}

const salesMarkers = [...document.querySelectorAll('.sales-marker')];
player('sales', 2, ({position}) => {
  data.sales.rows.forEach((row, i) => {
    salesMarkers[i].setAttribute('cx', 145 + 4.15 * lerp(row.before, row.after, position));
  });
}, {
  stepMs: 1120,
  playing: '虚线圈示意两期变化，实心端点保留实数',
  observed: step => data.sales.periods[step] + '实际端点'
});

const bridge = [...document.querySelectorAll('.bridge-marker')];
const expenseSteps = data.expenses.changes;
const expenseStart = data.expenses.start;
const preceding = expenseSteps.map((row, i) => expenseStart +
  expenseSteps.slice(0, i).reduce((sum, other) => sum + other.value, 0));
bridge.forEach((mark, i) => { mark.dataset.negative = String(expenseSteps[i].value < 0); });
player('expenses', expenseSteps.length + 1, ({position}) => {
  bridge.forEach((mark, i) => {
    const low = preceding[i];
    const high = low + expenseSteps[i].value * Math.min(1, Math.max(0, position - i));
    mark.setAttribute('y', 268 - 1.36 * Math.max(low, high));
    mark.setAttribute('height', Math.abs(high - low) * 1.36);
  });
}, {
  stepMs: 490,
  playing: '按顺序核对算术分项，实际合计和分项保持可读',
  observed: step => step ? '已核对至' + expenseSteps[step - 1].name : '四月实际费用'
});

const dots = [...document.querySelectorAll('.trend-marker')];
const guides = [...document.querySelectorAll('.trend-guide')];
player('orders', data.orders.days.length, ({position, from, to, fraction}) => {
  data.orders.lanes.forEach((lane, i) => {
    const x = 28 + 46 * position;
    dots[i].setAttribute('cx', x);
    dots[i].setAttribute('cy', 138 - 8 * lerp(lane.values[from], lane.values[to], fraction));
    guides[i].setAttribute('x1', x);
    guides[i].setAttribute('x2', x);
  });
}, {
  stepMs: 420,
  playing: '对齐各仓日末快照，连线中间只作示意',
  observed: step => data.orders.days[step] + ' · 日末快照'
});

const mixMarkers = [...document.querySelectorAll('.mix-marker')];
const mixWeights = [...document.querySelectorAll('.mix-weight-marker')];
player('mix', 2, ({position}) => {
  data.mix.rows.forEach((row, i) => {
    const from = row.sample[0] / (row.sample[0] + row.sample[1]);
    const weight = lerp(from, 0.5, position);
    const rate = weight * row.passed[0] / row.sample[0] + (1 - weight) * row.passed[1] / row.sample[1];
    const x = 155 + 510 * rate;
    if (i === 0) mixMarkers[i].setAttribute('cx', x);
    else mixMarkers[i].setAttribute('x', x - 7);
    mixWeights[i].style.width = (100 * weight) + '%';
  });
}, {
  stepMs: 1350,
  playing: '描边示意权重变化，既有通过率标签保持原值',
  observed: step => step ? '统一权重 · 甲 80%／乙 75%' : '各站实际权重 · 甲 74%／乙 81%'
});

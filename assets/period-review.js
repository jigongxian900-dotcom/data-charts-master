(function () {
  'use strict';
  const formatters = new Map();
  function display(number, digits = 2, signed = false) {
    if (!Number.isFinite(number)) return '—';
    if (!formatters.has(digits)) {
      formatters.set(digits, new Intl.NumberFormat('zh-CN', {
        minimumFractionDigits: digits, maximumFractionDigits: digits,
      }));
    }
    const formatted = formatters.get(digits).format(Math.abs(number));
    if (number !== 0 && Number(formatted.replaceAll(',', '')) === 0) {
      return (number < 0 ? '↓ ' : '↑ ') + '<' + (10 ** -digits).toFixed(digits);
    }
    return (number < 0 ? '−' : signed && number > 0 ? '+' : '') + formatted;
  }
  const percent = rate => Number.isFinite(rate) ? display(rate * 100, 2, true) + '%' : '—';
  const difference = ([base, now]) => Number.isFinite(base) && Number.isFinite(now) ? now - base : null;
  const rateOf = ([base], delta) => Number.isFinite(delta) && base > 0 ? delta / base : null;
  const pairText = (pair, digits) => pair.map(value => display(value, digits)).join(' → ');

  function matrixEmphasis(pair, reading) {
    if (reading === 'levels') return null;
    const delta = difference(pair);
    return reading === 'rate' ? rateOf(pair, delta) : delta;
  }

  function matrixMax(frames, metric, reading) {
    let maximum = 1e-9;
    for (const frame of frames) {
      for (const cell of frame.cells) {
        maximum = Math.max(maximum, Math.abs(matrixEmphasis(cell.values[metric], reading) ?? 0));
      }
    }
    return maximum;
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = { display, percent, difference, rateOf, pairText, matrixEmphasis, matrixMax };
  }
  if (typeof document === 'undefined') return;

  const groups = new Map();
  function linkMonth(root, initial, render) {
    const name = root.dataset.periodGroup || 'monthly-review';
    if (!groups.has(name)) groups.set(name, { month:String(initial), listeners:[] });
    const state = groups.get(name);
    state.listeners.push(render);
    render(state.month);
    return choice => {
      const month = String(choice);
      if (state.month === month) return;
      state.month = month;
      state.listeners.forEach(show => show(month));
    };
  }

  function monthButtons(root, change) {
    root.querySelectorAll('[data-month-pick]').forEach(button =>
      button.addEventListener('click', () => change(button.dataset.monthPick)));
  }

  document.querySelectorAll('[data-period-review]').forEach(root => {
    const data = JSON.parse(root.querySelector('[data-period-review-data]').textContent);
    const month = root.querySelector('[data-comparison-month]');
    const metric = root.querySelector('[data-comparison-metric]');
    const unit = root.querySelector('[data-month-matrix-unit]');
    const marks = root.querySelectorAll('[data-period-index], [data-period-guide], [data-period-delta]');
    const reads = root.querySelectorAll('[data-month-reading]');
    const rows = root.querySelectorAll('[data-month-row]');
    const tables = root.querySelectorAll('[data-month-table]');
    function updateMonth(value) {
      month.value = value;
      const i = Number(value) - 1;
      marks.forEach(mark => {
        const position=mark.dataset.periodIndex ?? mark.dataset.periodGuide ?? mark.dataset.periodDelta;
        mark.classList.toggle('period-selected',Number(position)===i);
      });
      reads.forEach((read,j) => {
        const parts=data.readings[j][i];
        Array.from(read.children).forEach((slot,k) => {
          slot.textContent = parts[k];
          slot.hidden = !parts[k];
        });
      });
      rows.forEach(row => {
        const isCurrent = row.dataset.monthRow === month.value;
        row.toggleAttribute('data-active', isCurrent);
        row.querySelector('button').setAttribute('aria-pressed', isCurrent);
      });
      root.querySelectorAll('.review-extreme').forEach(button =>
        button.setAttribute('aria-pressed',button.dataset.monthPick===value));
    }
    function updateMetric() {
      unit.textContent = data.units[Number(metric.value)];
      tables.forEach(table => { table.hidden = table.dataset.monthTable !== metric.value; });
    }
    const change = linkMonth(root,month.value,updateMonth);
    month.addEventListener('change', () => change(month.value));
    monthButtons(root,change);
    metric.addEventListener('change', updateMetric);
    updateMetric();
  });

  document.querySelectorAll('[data-comparison-matrix]').forEach(root => {
    const { rows, columns, metrics, views, initialMonth, initialCell } =
      JSON.parse(root.querySelector('[data-comparison-data]').textContent);
    const mode = root.querySelector('[data-comparison-view]');
    const month = root.querySelector('[data-comparison-month]');
    const metric = root.querySelector('[data-comparison-metric]');
    const primary = root.querySelector('[data-matrix-reading]');
    const context = root.querySelector('[data-matrix-context]');
    const cells = root.querySelectorAll('[data-matrix-cell]');
    const drill = root.querySelector('.review-drill');
    const monthRows=root.querySelectorAll('[data-comparison-row-month]');
    const show = root.querySelector('[data-show-comparison-all]');
    const note = root.querySelector('[data-comparison-analysis]');
    const detailContainer = root.querySelector('[data-compare-drill-rows]');
    let active = initialCell;
    let showAll = false;

    function currentView() {
      const metricIndex = Number(metric.value);
      const view = views[Number(mode?.value ?? 0)];
      const frame = view.monthly ? view.monthly[Number(month?.value ?? initialMonth) - 1] : view.frame;
      return { view, frame, metricIndex, ...metrics[metricIndex] };
    }

    const nameAt = i => rows[Math.floor(i / columns.length)] + ' · ' + columns[i % columns.length];
    const appendCell = (tableRow, tag, value) => {
      const cell = document.createElement(tag);
      if (tag === 'th') cell.scope = 'row';
      cell.textContent = value;
      tableRow.append(cell);
    };

    function updateDetails({ frame, metricIndex, label, unit, digits }) {
      const selected = frame.cells[active];
      const pair = selected.values[metricIndex];
      const net = difference(pair);
      drill.querySelector('[data-compare-drill-title]').textContent = nameAt(active);
      drill.querySelector('[data-compare-drill-summary]').textContent =
        label + ' ' + pairText(pair, digits) + ' ' + unit + '，净变化 ' + display(net, digits, true) + '。';
      drill.querySelector('[data-drill-base]').textContent = frame.baseLabel;
      drill.querySelector('[data-drill-current]').textContent = frame.currentLabel;
      const detail = (selected.details || []).map(([name, ...pairs]) => {
        const values = pairs[metricIndex];
        return { name, values, delta: difference(values) };
      });
      const priority = delta => net === 0 || net === null ? Math.abs(delta) : Math.sign(net) * delta;
      detail.sort((a, b) => {
        if (a.delta === null || b.delta === null) return Number(a.delta === null) - Number(b.delta === null);
        return priority(b.delta) - priority(a.delta) || a.name.localeCompare(b.name, 'zh-CN');
      });
      detailContainer.replaceChildren();
      if (detail.length === 0) {
        const row = detailContainer.insertRow();
        const cell = row.insertCell();
        cell.colSpan = 5;
        cell.textContent = '本组暂无已报明细';
      }
      (showAll ? detail : detail.slice(0, 5)).forEach(({ name, values, delta }) => {
        const [base, now] = values;
        const row = detailContainer.insertRow();
        appendCell(row, 'th', name);
        appendCell(row, 'td', display(base, digits));
        appendCell(row, 'td', display(now, digits));
        appendCell(row, 'td', display(delta, digits, true));
        appendCell(row, 'td', percent(rateOf(values,delta)));
      });
      show.hidden = detail.length <= 5;
      show.setAttribute('aria-expanded', showAll);
      show.textContent = showAll ? '收起明细' : '查看全部 ' + detail.length + ' 项';
    }

    function render() {
      const reading = currentView();
      const { view, frame, metricIndex, label, unit, digits } = reading;
      if (month) month.parentElement.hidden = !view.monthly;
      context.textContent = frame.baseLabel + ' → ' + frame.currentLabel + ' · ' + unit;
      if(note) {
        const text=view.analysis?.[metricIndex]||'';
        note.textContent=text;
        note.hidden=!text;
      }
      root.dataset.primaryReading=primary.value;
      const pairs = frame.cells.map(cell => cell.values[metricIndex]);
      const max = matrixMax(view.monthly || [frame], metricIndex, primary.value);
      cells.forEach((cell, i) => {
        const pair = pairs[i], delta = difference(pair), rate = rateOf(pair, delta);
        const emphasis = matrixEmphasis(pair, primary.value);
        cell.querySelector('[data-cell-delta]').textContent = display(delta, digits, true);
        cell.querySelector('[data-cell-rate]').textContent = percent(rate);
        cell.querySelector('[data-cell-pair]').textContent = pairText(pair, digits);
        cell.dataset.negative = String(emphasis < 0);
        cell.style.setProperty('--cell-ink', (emphasis ? 4 + 19 * Math.abs(emphasis) / max : 0) + '%');
        if (drill) {
          cell.setAttribute('aria-pressed', i === active);
          cell.setAttribute('aria-label', nameAt(i) + '，' + label + ' ' + pairText(pair,digits)+' '+unit+
            '，净变化 '+display(delta,digits,true)+'，变动率 '+percent(rate));
        }
      });
      if (drill) updateDetails(reading);
    }

    const resetDetails = () => { showAll = false; render(); };
    mode?.addEventListener('change', resetDetails);
    metric.addEventListener('change', resetDetails);
    primary.addEventListener('change',render);
    if (drill) {
      cells.forEach((cell, i) => cell.addEventListener('click', () => {
        active = i;
        resetDetails();
      }));
      show.addEventListener('click', () => {
        showAll = !showAll;
        updateDetails(currentView());
      });
    }
    if (!month && !monthRows.length) { render(); return; }
    const choose = linkMonth(root,initialMonth,value => {
      if (month) month.value=value;
      monthRows.forEach(row => {
        const activeMonth=row.dataset.comparisonRowMonth===value;
        row.toggleAttribute('data-active',activeMonth);
        row.querySelector('[data-month-pick]').setAttribute('aria-pressed',activeMonth);
      });
      resetDetails();
    });
    month?.addEventListener('change',() => choose(month.value));
    monthButtons(root,choose);
  });

  document.querySelectorAll('[data-month-linked-chart]').forEach(root => {
    const control=root.querySelector('[data-period-inspector]');
    if(!control)return;
    const choose=linkMonth(root,Number(control.value)+1,value=>{
      const next=String(Number(value)-1);
      if(control.value===next)return;
      control.value=next;
      control.dispatchEvent(new Event('change'));
    });
    control.addEventListener('change',() => choose(Number(control.value)+1));
  });
}());

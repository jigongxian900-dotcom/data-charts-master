'use strict';

(function () {
  function cost(rate, inputTokens, outputTokens, hitPercent) {
    const cached = inputTokens * hitPercent / 100;
    const uncached = inputTokens - cached;
    const components = [uncached * rate.input / 1000, cached * rate.read / 1000, outputTokens * rate.output / 1000];
    return { components, total: components.reduce((sum, value) => sum + value, 0) };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { cost };
  if (typeof document === 'undefined') return;

  const motion = typeof IntersectionObserver === 'function'
    ? new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting && !entry.target.hidden) entry.target.classList.add('revealed');
      }
    }, {threshold: 0.12})
    : null;

  document.querySelectorAll('[data-view-group]').forEach(root => {
    const menu = root.querySelector('select');
    if (!menu) return;
    const panels = [...root.querySelectorAll('[data-plot-panel]')];
    menu.addEventListener('change', () => {
      panels.forEach(panel => {
        panel.hidden = panel.dataset.plotPanel !== menu.value;
        if (panel.hidden) panel.classList.remove('revealed');
      });
    });
  });
  document.querySelectorAll('[data-plot-panel]').forEach(panel => {
    motion?.observe(panel);
    const detail = panel.querySelector('[data-point-reading]');
    if (!detail) return;
    const marks = [...panel.querySelectorAll('[data-reading]')];
    function pick(mark) {
      marks.forEach(item => item.setAttribute('aria-pressed', String(item === mark)));
      detail.textContent = mark.dataset.reading;
    }
    marks.forEach(mark => {
      mark.addEventListener('click', () => pick(mark));
      if (mark.tagName.toLowerCase() !== 'button') {
        mark.addEventListener('keydown', event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            pick(mark);
          }
        });
      }
    });
    const initial = marks.find(mark => mark.dataset.reading === detail.textContent);
    if (initial) pick(initial);
  });

  const estimate = document.querySelector('[data-estimate]');
  if (!estimate) return;
  const rates = JSON.parse(estimate.querySelector('[data-rates]').textContent);
  const menu = estimate.querySelector('[name=tariff]');
  const fields = [...estimate.querySelectorAll('input')];
  const number = dollars => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:3}).format(dollars);
  function update() {
    const [input, output, hit] = fields.map(field => Math.min(Number(field.max), Math.max(0, Number(field.value) || 0)));
    const values = cost(rates[Number(menu?.value || 0)], input, output, hit);
    estimate.querySelector('[data-total]').textContent = number(values.total);
    estimate.querySelectorAll('[data-component]').forEach((item,index) => { item.textContent = number(values.components[index]); });
    estimate.querySelectorAll('[data-segment]').forEach((item,index) => {
      item.style.width = (values.total ? values.components[index] / values.total * 100 : 0) + '%';
    });
  }
  estimate.addEventListener('input', update);
  estimate.addEventListener('change', update);
  update();
}());

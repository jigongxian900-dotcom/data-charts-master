/* Optional comparison-size synchronizer. Connected, non-nested SVG roots only; declarations must remain unchanged. Does not validate data domains, actual marks or CSS transforms. */
function equalComparisonFrame(elements) {
  elements = Array.from(elements || []);
  if (!elements.length) throw new Error('Comparison requires at least one SVG');
  function tuple(raw, label) {
    if (typeof raw !== 'string' || !raw.trim()) throw new Error(label + ' is required');
    const tokens = raw.trim().split(/[\s,]+/);
    const number = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
    if (/,\s*,/.test(raw) || tokens.some(t => !number.test(t))) throw new Error(label + ' requires standard numeric tokens');
    const v = tokens.map(Number);
    if (v.length !== 4 || !v.every(Number.isFinite) || v[2] <= 0 || v[3] <= 0) throw new Error(label + ' requires four finite numbers and positive dimensions');
    return v;
  }
  const specs = elements.map(e => {
    if (!e || e.namespaceURI !== 'http://www.w3.org/2000/svg' || e.localName !== 'svg' || !e.parentElement || !e.isConnected || e.ownerSVGElement) throw new Error('Comparison requires connected non-nested SVG roots');
    const box = tuple(e.getAttribute('viewBox'), 'viewBox');
    const plot = tuple(e.getAttribute('data-plot-bounds'), 'plotBounds');
    if (![box[0]+box[2],box[1]+box[3],plot[0]+plot[2],plot[1]+plot[3],box[3]/box[2]].every(Number.isFinite)) throw new Error('Comparison bounds or aspect ratio overflow');
    if (plot[0] < box[0] || plot[1] < box[1] || plot[0]+plot[2] > box[0]+box[2] || plot[1]+plot[3] > box[1]+box[3]) throw new Error('plotBounds must be inside viewBox');
    return {box, plot};
  });
  const key = s => [...s.box, ...s.plot].join(',');
  if (specs.some(s => key(s) !== key(specs[0]))) throw new Error('Comparison requires identical viewBox and plotBounds');
  const parents = elements.map(e => e.parentElement);
  function update() {
    elements.forEach((e,i) => {
      const current = {box:tuple(e.getAttribute('viewBox'),'viewBox'),plot:tuple(e.getAttribute('data-plot-bounds'),'plotBounds')};
      if (key(current) !== key(specs[i])) throw new Error('Comparison declarations are immutable; destroy and recreate after changes');
    });
    const widths = parents.map(p => {
      const c = getComputedStyle(p);
      return p.clientWidth - Number.parseFloat(c.paddingLeft) - Number.parseFloat(c.paddingRight);
    });
    if (!widths.every(Number.isFinite)) throw new Error('Comparison container width must be finite');
    const width = Math.min(...widths);
    if (width <= 0) return; // Hidden containers retain last size until observed again.
    const height = width * (specs[0].box[3] / specs[0].box[2]);
    if (!Number.isFinite(height) || height <= 0) throw new Error('Comparison output size must be positive and finite');
    elements.forEach(e => {
      e.style.width = width + 'px';
      e.style.height = height + 'px';
    });
  }
  update();
  const observer = new ResizeObserver(update);
  [...new Set(parents)].forEach(p => observer.observe(p));
  return { update, destroy: () => observer.disconnect() };
}
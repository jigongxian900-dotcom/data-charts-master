'use strict';

// Runs in the rendered document. A layout grid, axes, and data geometry are not plot grids.
function findPlotGridlines() {
  const evidence = new Set();
  const reference = '.zero,.baseline,.axis-tick,.reference,.threshold,[data-reference-line]';
  const visible = node => {
    if (node.closest('defs,clipPath,mask')) return false;
    const rect = node.getBoundingClientRect();
    if (rect.width <= 0 && rect.height <= 0) return false;
    for (let element = node; element; element = element.parentElement) {
      const style = getComputedStyle(element);
      if (style.display === 'none' || style.visibility === 'hidden' || +style.opacity === 0) return false;
    }
    return true;
  };

  for (const part of document.querySelectorAll('.plot-grid,.gridline,.grid-line,[data-gridline],svg .grid')) {
    if (!part.closest(reference) && visible(part)) evidence.add(part);
  }
  for (const plot of document.querySelectorAll('.plot,.chart-plot,[data-plot]')) {
    const frame = plot.getBoundingClientRect();
    const horizontal = [], vertical = [];
    for (const part of plot.children) {
      if (!visible(part) || part.matches(reference)) continue;
      const r = part.getBoundingClientRect();
      const style = getComputedStyle(part);
      const border = side => parseFloat(style['border'+side+'Width']) > 0 &&
        !['none','hidden'].includes(style['border'+side+'Style']) &&
        style['border'+side+'Color'] !== 'rgba(0, 0, 0, 0)';
      if (r.width >= frame.width * .85 && r.height <= 2 && (border('Top') || border('Bottom'))) horizontal.push({part,at:r.top});
      if (r.height >= frame.height * .85 && r.width <= 2 && (border('Left') || border('Right'))) vertical.push({part,at:r.left});
    }
    for (const lines of [horizontal,vertical]) {
      if (new Set(lines.map(line=>Math.round(line.at))).size >= 2) {
        for (const {part} of lines) evidence.add(part);
      }
    }
  }
  return [...evidence].map(part=>({
    element:part.tagName.toLowerCase(),className:part.getAttribute('class'),
    figure:part.closest('figure')?.querySelector('figcaption,h2')?.textContent.trim().slice(0,90)
  }));
}

module.exports = {findPlotGridlines};

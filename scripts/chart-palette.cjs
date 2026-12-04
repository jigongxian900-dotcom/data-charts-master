'use strict';

const assert = require('node:assert/strict');

function luminance(hex) {
  const rgb = hex.slice(1).match(/../g).map(channel => parseInt(channel, 16) / 255);
  const linear = rgb.map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
  return .2126 * linear[0] + .7152 * linear[1] + .0722 * linear[2];
}

function contrast(a, b) {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + .05) / (dark + .05);
}

function hexColor(value) {
  assert.ok(typeof value === 'string' && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value), 'Use a hex color such as #873548');
  return (value.length === 4 ? '#' + [...value.slice(1)].map(digit => digit + digit).join('') : value).toUpperCase();
}

function readableInk(color, backgrounds) {
  const legible = ink => backgrounds.every(background => contrast(ink, background) >= 4.5);
  if (legible(color)) return color;
  const channels = color.slice(1).match(/../g).map(value => parseInt(value, 16));
  // The first passing mix makes the smallest change along either tint or shade.
  for (let step = 1; step <= 100; step++) {
    for (const end of [0, 255]) {
      const ink = '#' + channels.map(value => Math.round(value + (end - value) * step / 100)
        .toString(16).padStart(2, '0')).join('').toUpperCase();
      if (legible(ink)) return ink;
    }
  }
  throw new Error('Choose a base palette with compatible page and figure backgrounds');
}

function resolvePalette(choice, themes) {
  const custom = choice && typeof choice === 'object' && !Array.isArray(choice);
  const id = custom ? (choice.base ?? 'graphite') : choice;
  const base = themes.find(item => item.id === id);
  assert.ok(base, 'Choose an existing Jee palette: ' + id);
  if (!custom) return base;
  assert.ok(Object.keys(choice).every(key => ['base', 'accent', 'accent2'].includes(key)), 'A brand palette accepts base, accent and accent2');
  assert.ok(choice.accent !== undefined || choice.accent2 !== undefined, 'Supply a brand accent');
  const surfaces = [base.paper, base.surface];
  const palette = {...base};
  for (const role of ['accent', 'accent2']) {
    const brand = hexColor(choice[role] ?? base[role]);
    palette[role] = readableInk(brand, surfaces);
    palette[role + 'Brand'] = brand;
  }
  palette.ink = readableInk(base.ink, surfaces);
  palette.muted = readableInk(base.muted, surfaces);
  palette.categorical = base.categorical.map(color => {
    if (color.toLowerCase() === base.accent.toLowerCase()) return palette.accent;
    if (color.toLowerCase() === base.accent2.toLowerCase()) return palette.accent2;
    return color;
  });
  return palette;
}

module.exports = {contrast, luminance, resolvePalette};

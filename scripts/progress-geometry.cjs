'use strict';

function attainment(actual, target) {
  if (!Number.isFinite(target) || target <= 0 || !Number.isFinite(actual) || actual < 0) return null;
  const ratio = actual / target;
  if (!Number.isFinite(ratio)) return null;
  return {ratio, portion: Math.min(ratio, 1), balance: target - actual};
}

function point(cx, cy, radius, degrees) {
  const radians = degrees * Math.PI / 180;
  return [cx + radius * Math.cos(radians), cy + radius * Math.sin(radians)]
    .map(coordinate => Number(coordinate.toFixed(4)));
}

function progressArc(cx, cy, radius, start, degrees) {
  if (![cx, cy, radius, start, degrees].every(Number.isFinite) || radius <= 0 || degrees < 0 || degrees > 360) {
    throw new RangeError('Expected a positive radius and a clockwise sweep from 0 to 360 degrees');
  }
  if (degrees === 0) return '';
  const origin = point(cx, cy, radius, start);
  // Two valid SVG arc segments are needed to close a full circle.
  const sections = degrees === 360 ? [180, 180] : [degrees];
  let path = 'M' + origin.join(' ');
  let angle = start;
  for (const sweep of sections) {
    angle += sweep;
    path += ' A' + radius + ' ' + radius + ' 0 ' + (sweep > 180 ? 1 : 0) + ' 1 ' +
      point(cx, cy, radius, angle).join(' ');
  }
  return path;
}

module.exports = {attainment, point, progressArc};

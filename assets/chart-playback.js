(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./chart-motion.js'));
  else root.ChartPlayback = factory(root.ChartMotion);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (motion) {
  'use strict';

  function create({ steps, draw, stepMs = 460, initial = 0, environment } = {}) {
    if (!Number.isInteger(steps) || steps < 2 || typeof draw !== 'function' ||
        !Number.isFinite(stepMs) || stepMs <= 0) {
      throw new TypeError('Playback needs at least two steps, a draw callback and a positive step duration');
    }
    const last = steps - 1;
    function bounded(position) {
      if (!Number.isFinite(position)) throw new TypeError('Playback position must be finite');
      return Math.min(last, Math.max(0, position));
    }
    const scene = position => ({ track: { position: bounded(position) } });
    const engine = motion.create({
      scene: scene(initial),
      environment,
      paint(current, info) {
        const position = current.get('track').position;
        const from = Math.min(Math.floor(position), last - 1);
        const fraction = position - from;
        draw({
          position, from, to: from + 1, fraction,
          keyframe: Number.isInteger(position) ? position : null,
          moving: info.phase === 'transition',
          reason: info.reason
        });
      }
    });
    const visible = () => engine.snapshot().get('track').position;
    function seek(position) {
      engine.to(scene(position), { duration: 0 });
    }
    function play(direction = 1) {
      if (direction !== 1 && direction !== -1) throw new TypeError('Playback direction must be 1 or -1');
      const target = direction === 1 ? last : 0;
      let start = visible();
      if (start === target && !engine.isRunning()) {
        start = last - target;
        seek(start);
      }
      engine.to(scene(target), { duration: stepMs * Math.abs(target - start) });
    }
    return {
      seek, play,
      pause: () => { engine.cancel(); },
      destroy: engine.destroy
    };
  }

  return { create };
});

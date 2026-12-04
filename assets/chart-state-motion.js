/* ChartStateMotion 1.0.0 | coherent numeric scene adapter | MIT */
(function (root, factory) {
  'use strict';
  var core = typeof module === 'object' && module.exports ? require('./chart-motion.js') : root.ChartMotion;
  var api = factory(core);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ChartStateMotion = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (ChartMotion) {
  'use strict';
  if (!ChartMotion || typeof ChartMotion.create !== 'function') throw new Error('ChartMotion must be loaded first');

  // Restrict this convenience adapter to the same observed objects and finite
  // numeric measures. Missing observations, changing membership, nonlinear
  // paths and different units need an explicit author-defined staging strategy.
  function validated(input, ids) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('values must be an object keyed by stable IDs');
    var keys = Object.keys(input).sort();
    if (!keys.length || keys.some(function (key) { return !key || !Number.isFinite(input[key]); })) throw new TypeError('values require nonempty IDs and finite numbers; missing is not zero');
    if (ids && (ids.length !== keys.length || ids.some(function (key, i) { return key !== keys[i]; }))) throw new TypeError('object membership changed; choose an explicit static/staged transition');
    var out = Object.create(null); keys.forEach(function (key) { out[key] = input[key]; });
    return out;
  }

  function create(options) {
    options = options || {};
    if (typeof options.render !== 'function') throw new TypeError('render is required');
    if (!options.statusElement || options.statusElement.nodeType !== 1) throw new TypeError('a visible status element is required');
    if (options.aggregate !== undefined && typeof options.aggregate !== 'function') throw new TypeError('aggregate must be a function');
    if (options.classify !== undefined && typeof options.classify !== 'function') throw new TypeError('classify must be a function');
    if (options.presentValue !== undefined && typeof options.presentValue !== 'function') throw new TypeError('presentValue must be a function');
    var first = validated(options.initial), ids = Object.keys(first).sort();
    var initialLabel = String(options.initialLabel || '当前状态');
    var motion = ChartMotion.create({
      scene: first, duration: options.duration === undefined ? 420 : options.duration,
      meta: { label: initialLabel }, environment: options.environment,
      paint: function (scene, info) {
        var values = Object.create(null), labels = Object.create(null), classes = Object.create(null);
        var moving = info.phase === 'transition';
        scene.forEach(function (value, id) {
          // Geometry, label, threshold and summary must use the same value.
          // Quantization is for intermediate frames only. Exact observations
          // remain unchanged at rest, including their threshold classification.
          var shown = moving && options.presentValue ? options.presentValue(value, id) : value;
          if (!Number.isFinite(shown)) throw new TypeError('presentValue returned a non-finite number');
          values[id] = shown;
          labels[id] = String(shown);
          if (options.classify) classes[id] = options.classify(shown, id);
        });
        // Derive every visible summary and threshold classification from the
        // SAME displayed frame. The author supplies the business definitions.
        var summary = options.aggregate ? options.aggregate(Object.assign({}, values)) : null;
        if (typeof summary === 'number' && !Number.isFinite(summary)) throw new TypeError('aggregate returned a non-finite number');
        var label = info.meta && info.meta.label ? String(info.meta.label) : initialLabel;
        var message = moving ? ('切换中，目标为' + label + '：图形与数字为过渡值，并非新增观测') : (label + ' · 已稳定');
        if (options.statusElement.textContent !== message) options.statusElement.textContent = message;
        options.render({ values: values, labels: labels, summary: summary, classes: classes, phase: info.phase, progress: info.progress, label: label });
      }
    });
    return {
      set: function (values, label) {
        var next = validated(values, ids);
        motion.to(next, { meta: { label: String(label || '当前状态') } });
      },
      snapshot: function () { return motion.snapshot(); },
      finish: function () { return motion.finish(); },
      withStableFrame: function (callback) { return motion.withStableFrame(callback); },
      isRunning: function () { return motion.isRunning(); },
      destroy: function () { motion.destroy(); }
    };
  }
  return { version:'1.0.0', create:create };
});

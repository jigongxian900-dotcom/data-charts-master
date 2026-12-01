(function(root){
"use strict";

function create({request, cancel} = {}) {
  const requestFrame = request ?? (callback => root.requestAnimationFrame(callback));
  const cancelFrame = cancel ?? (id => root.cancelAnimationFrame(id));
  let generation = 0;
  let pending = null;
  let running = false;

  function stop() {
    generation++;
    if (pending !== null) cancelFrame(pending);
    pending = null;
    running = false;
  }

  function start(beats, paint, done = () => {}) {
    const ends = [];
    let total = 0;
    for (const beat of beats) {
      if (![beat.move, beat.hold].every(time => Number.isFinite(time) && time >= 0) ||
          beat.move + beat.hold === 0) throw new RangeError("Each beat needs a duration.");
      total += beat.move + beat.hold;
      ends.push(total);
    }
    if (!ends.length) throw new RangeError("At least one beat is required.");
    stop();
    running = true;
    const id = generation;
    let origin;
    function frame(time) {
      if (id !== generation) return;
      pending = null;
      origin ??= time;
      const elapsed = Math.max(0, time - origin);
      const index = ends.findIndex(end => elapsed < end);
      if (index === -1) {
        running = false;
        done();
        return;
      }
      const offset = elapsed - (ends[index - 1] || 0);
      const move = beats[index].move;
      const progress = move ? Math.min(1, offset / move) : 1;
      paint({index, progress, arrived: progress === 1});
      if (id === generation) pending = requestFrame(frame);
    }
    pending = requestFrame(frame);
  }

  return {start, stop, isRunning: () => running};
}

const api = {create};
if (typeof module === "object" && module.exports) module.exports = api;
else root.JeeEvidenceTimeline = api;
})(globalThis);

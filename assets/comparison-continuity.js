(() => {
  'use strict';

  const stage = document.querySelector('.stage');
  const markSelector = '[data-carry-key]';
  if (!stage?.querySelector(markSelector)) return;
  const svgNamespace = 'http://www.w3.org/2000/svg';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const printing = matchMedia('print');
  const create = name => document.createElementNS(svgNamespace, name);
  let outgoing = null;
  let active = null;

  function visible(mark, scene) {
    for (let node=mark; node && node!==scene; node=node.parentElement) {
      const css = getComputedStyle(node);
      if (css.visibility!=='visible' || Number(css.opacity)<.985) return false;
    }
    return true;
  }

  function read(mark, view) {
    const box = mark.getBoundingClientRect();
    const sx = stage.offsetWidth / view.width;
    const sy = stage.offsetHeight / view.height;
    if (!(box.width > .2 && box.height > .2 && Number.isFinite(sx) && Number.isFinite(sy))) return null;
    const form = mark.dataset.carryForm;
    const standing = form === 'column';
    const w = box.width*sx, h = box.height*sy;
    return {
      x:(box.left+box.width/2-view.left)*sx,
      y:(box.top+box.height/2-view.top)*sy,
      length:standing?h:w, thickness:standing?w:h,
      angle:standing?-90:0, rounding:form==='point'?Math.min(w,h)/2:0,
      color:getComputedStyle(mark).fill, form,
    };
  }

  function release() {
    if (!active) return;
    cancelAnimationFrame(active.clock);
    active.layer.remove();
    for (const {target} of active.pieces) target.removeAttribute('data-carry-incoming');
    for (const beat of active.beats) delete beat.dataset.carryUntil;
    active = null;
  }

  function takeBefore({detail:{from,to,adjacent}}) {
    outgoing = null;
    if (adjacent && !reduced.matches && !printing.matches && to.querySelector(markSelector)) {
      const values = new Map();
      const view = stage.getBoundingClientRect();
      for (const mark of from.querySelectorAll(markSelector)) {
        if (!visible(mark,from)) continue;
        const position = read(mark,view);
        if (position) values.set(mark.dataset.carryKey,position);
      }
      // On a quick reverse, carry on from the shape last painted on screen.
      if (active?.scene === from) {
        for (const item of active.pieces) values.set(item.key,{...item.frame,color:getComputedStyle(item.mark).fill});
      }
      outgoing = {to,values};
    }
    release();
  }

  function draw(piece, fraction) {
    const {mark,from,to} = piece;
    const linear = Math.min(1,Math.max(0,fraction));
    const ease = n => {
      const t = Math.min(1,Math.max(0,n));
      return t*t*(3-2*t);
    };
    const t = ease(linear);
    const toPoint = to.form==='point' && from.form!=='point';
    const fromPoint = from.form==='point' && to.form!=='point';
    const shape = toPoint ? ease(linear/.18) : fromPoint ? ease((linear-.82)/.18) : t;
    const flight = toPoint ? ease((linear-.16)/.84) : fromPoint ? ease(linear/.84) : t;
    const turn = toPoint ? ease((linear-.09)/.09) : fromPoint ? ease((linear-.82)/.09) : t;
    const mix = (key,progress) => from[key]+(to[key]-from[key])*progress;
    const frame = {
      x:mix('x',flight), y:mix('y',flight), length:mix('length',shape), thickness:mix('thickness',shape),
      angle:mix('angle',turn), rounding:mix('rounding',shape),
      form:to.form,
      color:linear===0?from.color:linear===1||from.color===to.color?to.color:
        'color-mix(in srgb, '+from.color+' '+Math.round(100*(1-t))+'%, '+to.color+')',
    };
    mark.setAttribute('transform','translate('+frame.x+' '+frame.y+') rotate('+frame.angle+')');
    mark.setAttribute('x',-frame.length/2);
    mark.setAttribute('y',-frame.thickness/2);
    mark.setAttribute('width',frame.length);
    mark.setAttribute('height',frame.thickness);
    mark.setAttribute('rx',frame.rounding);
    mark.setAttribute('fill',frame.color);
    piece.frame = frame;
  }

  function begin({detail:{to}}) {
    const pending = outgoing;
    outgoing = null;
    if (pending?.to !== to || !pending.values.size || reduced.matches || printing.matches) return;
    const view = stage.getBoundingClientRect();
    const pieces = [];
    for (const target of to.querySelectorAll(markSelector)) {
      const key = target.dataset.carryKey;
      const from = pending.values.get(key);
      if (!from) continue;
      const end = read(target,view);
      if (!end || from.form===end.form && Math.abs(from.x-end.x)+Math.abs(from.y-end.y)<.5) continue;
      pieces.push({key, target, from, to:end, mark:create('rect'), frame:from});
    }
    if (!pieces.length) return;

    const layer = create('svg');
    layer.setAttribute('class','ce-carry-plane');
    layer.setAttribute('aria-hidden','true');
    layer.setAttribute('viewBox','0 0 '+stage.offsetWidth+' '+stage.offsetHeight);
    layer.setAttribute('preserveAspectRatio','none');
    const duration = pieces.some(piece => piece.from.form==='point' || piece.to.form==='point') ? 800 : 980;
    const start = document.timeline.currentTime ?? performance.now();
    const beats = [...to.querySelectorAll('[data-edition-beat]')];
    for (const beat of beats) beat.dataset.carryUntil = start+duration;
    for (const piece of pieces) {
      piece.target.setAttribute('data-carry-incoming','');
      piece.mark.setAttribute('data-carry-key',piece.key);
      layer.append(piece.mark);
      draw(piece,0);
    }
    stage.append(layer);
    const movement = {layer,pieces,beats,scene:to,clock:0};
    active = movement;
    function paint(time) {
      if (active !== movement) return;
      const progress = (time-start)/duration;
      if (progress >= 1) { release(); return; }
      for (const item of pieces) draw(item,progress);
      movement.clock = requestAnimationFrame(paint);
    }
    movement.clock = requestAnimationFrame(paint);
  }

  stage.addEventListener('jee:before-page',takeBefore);
  stage.addEventListener('jee:after-page',begin);
  window.addEventListener('beforeprint',release);
  window.addEventListener('resize',release);
  window.addEventListener('pagehide',release);
  reduced.addEventListener('change',release);
  printing.addEventListener('change',release);
})();

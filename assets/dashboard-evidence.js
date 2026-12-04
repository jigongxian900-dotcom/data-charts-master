/* Inline this after the chart and before the dashboard's filter handler. */
window.JeeDashboardEvidence = (() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const inFlight = new Set();
  function rows(root) {
    return Array.from(root.querySelectorAll('.direct-bars .ed-bar'), row => {
      const track = row.querySelector('.track');
      const mark = track && track.querySelector('.bar');
      const read = track && track.querySelector('b');
      const key = row.dataset.evidenceKey || row.querySelector(':scope > span')?.textContent.trim();
      if (!key || !mark || !read || !track.clientWidth) return null;
      const rect = track.getBoundingClientRect(), bar = mark.getBoundingClientRect();
      return {key, mark, read, zero:getComputedStyle(track).getPropertyValue('--zero').trim() || '0%',
        left:100*(bar.left-rect.left)/rect.width, width:100*bar.width/rect.width,
        negative:row.classList.contains('negative')};
    }).filter(Boolean);
  }
  function play(node, frames, options) {
    const animation = node.animate(frames, options);
    inFlight.add(animation);
    animation.finished.then(()=>inFlight.delete(animation),()=>inFlight.delete(animation));
  }
  reduced.addEventListener('change', event => {
    if(event.matches) for(const animation of inFlight) animation.cancel();
  });
  function update(root, render, comparable = false) {
    const move = !reduced.matches && typeof Element.prototype.animate === 'function';
    const previous = new Map();
    if (move && comparable) for (const item of rows(root)) {
      previous.set(item.key,previous.has(item.key) ? null : item);
    }
    render();
    if (!move) return;
    for (const item of rows(root)) {
      const old = previous.get(item.key);
      const match = old && old.zero===item.zero && old.negative===item.negative;
      const left = match ? old.left : parseFloat(item.zero);
      const width = match ? old.width : 0;
      if (Math.abs(width-item.width)<.015 && Math.abs(left-item.left)<.015) continue;
      play(item.mark, [
        {left:left+'%',width:width+'%'},
        {left:item.left+'%',width:item.width+'%'}
      ], {duration:380,easing:'cubic-bezier(.22,.7,.24,1)'});
      play(item.read, [{opacity:0},{opacity:1}],
        {delay:300,duration:130,fill:'backwards'});
    }
  }
  return {update};
})();

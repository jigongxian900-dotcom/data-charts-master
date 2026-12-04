(() => {
  const sheet = document.querySelector('.poster');
  if (!sheet) return;
  const items = [...sheet.querySelectorAll('[data-start]')].map(node => ({
    node,
    start: Number(node.dataset.start),
    duration: Number(node.dataset.duration),
    action: node.dataset.action,
    until: node.dataset.until ? Number(node.dataset.until) : Infinity
  }));
  const end = Number(sheet.dataset.duration);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clock = JeeEvidenceTimeline.create();
  const toggle = document.querySelector('#poster-toggle');
  const replay = document.querySelector('#poster-replay');
  const query = new URLSearchParams(location.search);
  const exportMode = query.has('export');
  document.documentElement.classList.toggle('export', exportMode);
  let position = end;

  function seek(time) {
    position = Math.min(end, Math.max(0, time));
    for (const {node, start, duration, until, action} of items) {
      const share = Math.min(1, Math.max(0, (position - start) / duration));
      const eased = action === 'ink' || action === 'uncover' ? share * share * (3 - 2 * share) : share;
      const visible = position < until;
      if (action === 'ink') {
        node.style.strokeDasharray = '1 1';
        node.style.strokeDashoffset = String(1 - eased);
        node.style.opacity = String(visible && share > 0 ? 1 : 0);
      } else if (action === 'uncover') {
        node.style.clipPath = eased < 1 ? 'inset(0 ' + (100 * (1 - eased)) + '% 0 0)' : 'none';
        node.style.opacity = String(visible && share > 0 ? 1 : 0);
      } else {
        node.style.opacity = String(visible ? eased : 0);
      }
    }
  }

  function pause() {
    clock.stop();
    if (toggle) toggle.textContent = position < end ? '继续播放' : '播放';
  }

  function settle() {
    clock.stop();
    seek(end);
    if (toggle) toggle.textContent = '播放';
  }

  function play(from = 0) {
    if (reduced.matches) {
      settle();
      return;
    }
    seek(from);
    if (toggle) toggle.textContent = '暂停';
    clock.start([{move: end - from, hold: 0}], ({progress}) => {
      seek(from + (end - from) * progress);
    }, settle);
  }

  replay?.addEventListener('click', () => play());
  toggle?.addEventListener('click', () => {
    if (clock.isRunning()) pause();
    else play(position < end ? position : 0);
  });
  addEventListener('keydown', event => {
    if (event.key.toLowerCase() === 'r' && !event.ctrlKey && !event.metaKey) play();
  });
  reduced.addEventListener('change', event => {
    if (event.matches) settle();
  });
  addEventListener('beforeprint', settle);
  window.posterPlayback = Object.freeze({
    duration: end, seek(time) { pause(); seek(time); }, replay: () => play(), finish: settle
  });
  if (exportMode || query.has('still') || reduced.matches) settle();
  else play();
})();

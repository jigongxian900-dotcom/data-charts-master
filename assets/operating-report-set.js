(() => {
  'use strict';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const figures = [...document.querySelectorAll('[data-play]')];
  const clock = JeeEvidenceTimeline.create();
  let current;

  function stop() {
    clock.stop();
    if (!current) return;
    current.classList.remove('running');
    current.querySelectorAll('.seen,.focus').forEach(item => item.classList.remove('seen','focus'));
    current.querySelector('.play').textContent = '重播';
    current = undefined;
  }

  function play(figure) {
    stop();
    if (motion.matches) return;
    const marks = [...figure.querySelectorAll('[data-evidence]')];
    if (marks.length === 0) return;
    current = figure;
    current.classList.add('running');
    current.querySelector('.play').textContent = '停止';
    const delay = marks.length > 3 ? {move:210,hold:140} : {move:530,hold:560};
    clock.start(marks.map((_,i) => i === marks.length-1 ? {...delay,hold:800} : delay), ({index,progress}) => {
      for (const [i,mark] of marks.entries()) {
        mark.classList.toggle('seen',i<index);
        mark.classList.toggle('focus',i===index);
      }
      marks[index].style.setProperty('--draw',progress);
    },stop);
  }

  const observer = new IntersectionObserver(entries => {
    for (const {target,isIntersecting} of entries) {
      if (!isIntersecting || target.closest('[hidden]') || parent !== window) continue;
      if (!current) {
        observer.unobserve(target);
        play(target);
      }
    }
  },{threshold:.52});

  for (const figure of figures) {
    figure.querySelector('button').addEventListener('click', () => {
      if (figure === current) stop();
      else play(figure);
    });
    observer.observe(figure);
  }

  const controls = [...document.querySelectorAll('[data-scope]')];
  for (const btn of controls) btn.addEventListener('click', () => {
    stop();
    for (const control of controls) control.setAttribute('aria-pressed',String(btn===control));
    for (const view of document.querySelectorAll('[data-view]')) view.hidden=btn.dataset.scope!==view.dataset.view;
  });
  motion.addEventListener('change',stop);
  window.addEventListener('message',event => {
    if (event.source !== window.parent || event.data !== 'jee-play-first' || motion.matches) return;
    const figure = figures.find(item => !item.closest('[hidden]'));
    if (figure) play(figure);
  });
})();

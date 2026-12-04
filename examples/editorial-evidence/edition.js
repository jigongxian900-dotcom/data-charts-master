(() => {
  document.documentElement.classList.add('js');
  const figure = document.querySelector('.plate');
  const buttons = [...figure.querySelectorAll('[data-focus]')];
  const marks = [...figure.querySelectorAll('[data-marker]')];
  const summary = document.querySelector('.selection');
  function choose(button) {
    for (const option of buttons) option.setAttribute('aria-pressed', String(option === button));
    const key = button.dataset.focus;
    for (const mark of marks) {
      mark.classList.toggle('quiet-mark', key !== 'all' && mark.dataset.marker !== key);
    }
    summary.textContent = button.dataset.summary;
  }
  for (const button of buttons) button.addEventListener('click', () => choose(button));
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && typeof IntersectionObserver !== 'undefined') {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      for (const mark of figure.querySelectorAll('[data-reveal]')) mark.classList.add('entering');
      observer.disconnect();
    }, {threshold: .25});
    observer.observe(figure);
  }
})();

(() => {
  const svg = document.getElementById('diagram');
  const spec = JSON.parse(document.getElementById('diagram-data').textContent);
  const paint = buildDiagram(svg, spec);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const duration = Math.max(1100, Math.min(3100, spec.duration || 1760));
  let frame = 0;

  function settle() {
    cancelAnimationFrame(frame);
    paint(1);
    svg.dataset.phase = 'complete';
  }
  function play() {
    settle();
    if (reduced.matches) return;
    svg.dataset.phase = 'playing';
    paint(0);
    let start;
    const update = now => {
      start ??= now;
      const t = Math.min(1, (now-start)/duration);
      paint(t);
      if (t < 1) frame = requestAnimationFrame(update);
      else settle();
    };
    frame = requestAnimationFrame(update);
  }
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    play();
  }, { threshold: .28 });
  if(spec.edition && !reduced.matches) {
    paint(0);
    svg.dataset.phase = 'waiting';
  } else settle();
  observer.observe(svg);
  const panel = document.getElementById('trace-panel');
  let selected = null;
  function selectNode(index) {
    const last = selected;
    selected = index;
    const {edges,nodes,undirected} = spec.model;
    const labels = nodes.map(node => node[2].replaceAll('|',' '));
    const nearby = new Set([index]), relatedEdges = new Set();
    const directions = new Map();
    edges.forEach(([from,to,note,style],i) => {
      if (index===null || (index!==from && index!==to)) return;
      const other = from===index ? to : from;
      nearby.add(other);
      relatedEdges.add(i);
      const group = from===to ? '自身关联' : undirected || style==='plain' ? '相连' : from===index ? '下游' : '上游';
      if (!directions.has(group)) directions.set(group,[]);
      directions.get(group).push(labels[other]+(note?'（'+note+'）':''));
    });
    for (const n of svg.querySelectorAll('[data-trace-node]')) {
      const id=Number(n.dataset.traceNode);
      n.setAttribute('aria-pressed',String(id===index));
      n.classList.toggle('trace-muted',index!==null && !nearby.has(id));
      n.classList.toggle('trace-selected',id===index);
    }
    for (const el of svg.querySelectorAll('[data-trace-edge],[data-trace-caption]')) {
      const related = relatedEdges.has(Number(el.dataset.traceEdge ?? el.dataset.traceCaption));
      el.classList.toggle('trace-muted',index!==null && !related);
      el.classList.toggle('trace-active',related);
    }
    document.getElementById('trace-reset').hidden = index===null;
    const details = ['上游','下游','相连','自身关联'].filter(key=>directions.has(key))
      .map(key=>key+'：'+directions.get(key).join('、')).join('。');
    document.getElementById('trace-status').textContent=index===null?'选择节点可查看直接关联。':labels[index]+'　'+(details || '无直接关联')+'。';
    if(index===null && last!==null) svg.querySelector('[data-trace-node="'+last+'"]').focus();
  }
  if (panel) {
    panel.hidden=false;
    for (const n of svg.querySelectorAll('[data-trace-node]')) {
      n.setAttribute('role','button');
      n.setAttribute('tabindex','0');
      n.setAttribute('aria-label',spec.model.nodes[Number(n.dataset.traceNode)][2].replaceAll('|',' '));
    }
    selectNode(null);
    document.getElementById('trace-reset').addEventListener('click',()=>selectNode(null));
  }
  function activate(event) {
    observer.disconnect();
    const node=event.target.closest('[data-trace-node]');
    if (panel && node) {
      settle();
      selectNode(Number(node.dataset.traceNode));
    } else {
      if (panel && selected!==null) selectNode(null);
      play();
    }
  }
  svg.addEventListener('click',activate);
  document.addEventListener('keydown', event=>{
    if(event.key==='Escape' && panel && selected!==null) selectNode(null);
  });
  svg.addEventListener('keydown', event => {
    if(event.key!=='Enter'&&event.key!==' ') return;
    event.preventDefault();
    activate(event);
  });
  reduced.addEventListener('change', settle);
  document.addEventListener('visibilitychange', () => { if (document.hidden) settle(); });
  window.addEventListener('beforeprint', settle);
})();

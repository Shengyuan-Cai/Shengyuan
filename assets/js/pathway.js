/**
 * Experience: the row lists the positions, newest first, and shows the current one.
 * Meanwhile the path to it is retraced on the world map, starting from the complete path.
 * Pointing at a stop, or clicking it, shows that one and pauses the journey.
 */
(function () {
  const root = document.querySelector('.pathway');
  if (!root) return;

  const TRAVEL = 1.5; // seconds from one stop to the next
  const STAY = 0.7; // seconds at a stop on the way
  const REST = 7; // seconds at the current position
  const NS = 'http://www.w3.org/2000/svg';

  const narrow = window.matchMedia('(max-width: 575px)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const stops = [...root.querySelectorAll('.pathway-stop')];
  const items = [...root.querySelectorAll('.pathway-item')].sort((a, b) => a.dataset.stop - b.dataset.stop);
  const details = [...root.querySelectorAll('.pathway-details p')];
  const lines = root.querySelector('.pathway-lines');
  const traveller = root.querySelector('.pathway-traveller');
  const at = stops.map((s) => ({x: +s.dataset.x, y: +s.dataset.y, bow: +s.dataset.bow}));

  // Line i leads to stop i. `bow` lifts its middle (negative: lowers it).
  const paths = at.slice(1).map((b, i) => {
    const a = at[i];
    const d = `M${a.x} ${a.y}Q${(a.x + b.x) / 2} ${(a.y + b.y) / 2 - b.bow} ${b.x} ${b.y}`;
    const [ghost, line] = ['pathway-ghost', 'pathway-line'].map((name) => {
      const path = document.createElementNS(NS, 'path');
      path.setAttribute('class', name);
      path.setAttribute('d', d);
      lines.append(path);
      return path;
    });
    const length = line.getTotalLength();
    line.style.strokeDasharray = length;
    ghost.style.strokeDasharray = '2 5';
    return {line, length};
  });

  const latest = stops.length - 1;
  const step = STAY + TRAVEL;

  let onMap = -1; // stop highlighted on the map
  let inRow = -1; // stop described in the row
  let time = 0; // starts at the current position
  let last = 0;
  let frame = 0;
  let visible = false;
  let chosen = -1;

  function show(stop, travelled) {
    paths.forEach(({line, length}, i) => {
      const done = i < stop ? 1 : i === stop ? travelled : 0;
      line.style.strokeDashoffset = length * (1 - done);
      line.style.visibility = done > 0 ? 'visible' : 'hidden';
    });
    const moving = travelled > 0 && travelled < 1 && paths[stop];
    traveller.style.opacity = moving ? 1 : 0;
    if (moving) {
      const p = paths[stop].line.getPointAtLength(paths[stop].length * travelled);
      traveller.setAttribute('cx', p.x);
      traveller.setAttribute('cy', p.y);
    }
    const mark = (lists, i) => lists.forEach((list) => list.forEach((e, k) => e.classList.toggle('active', k === i)));
    if (stop !== onMap) mark([stops], (onMap = stop));
    const described = chosen < 0 ? latest : chosen;
    if (described !== inRow) mark([items, details], (inRow = described));
  }

  function loop(now) {
    time += Math.max(0, Math.min(now - last, 250)) / 1000;
    last = now;
    time %= REST + step * latest;
    const way = time - REST;
    if (way < 0) show(latest, 0);
    else {
      const stop = Math.floor(way / step);
      const s = Math.min(1, Math.max(0, (way - stop * step - STAY) / TRAVEL));
      show(stop, s * s * (3 - 2 * s));
    }
    frame = requestAnimationFrame(loop);
  }

  function start() {
    cancelAnimationFrame(frame);
    if (chosen >= 0) show(chosen, 0);
    else if (reducedMotion.matches) show(latest, 0);
    else if (visible && !document.hidden) {
      last = performance.now();
      frame = requestAnimationFrame(loop);
    }
  }

  const choose = (e) => {
    chosen = +e.currentTarget.dataset.stop;
    start();
  };
  const release = () => {
    if (chosen < 0 || narrow.matches) return; // on phones the choice stays
    time = 0;
    chosen = -1;
    start();
  };
  [...items, ...stops].forEach((e) => {
    e.addEventListener('pointerenter', (event) => event.pointerType === 'mouse' && choose(event));
    e.addEventListener('focus', choose);
    e.addEventListener('click', choose);
  });
  root.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && release());
  root.addEventListener('focusout', release);

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    start();
  }).observe(root);
  document.addEventListener('visibilitychange', start);
  reducedMotion.addEventListener('change', start);
  show(latest, 0);
})();

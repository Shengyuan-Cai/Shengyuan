/**
 * Experience: travels along the stops on the world map, one after the other.
 * Pointing at a stop, or clicking it, shows that one and pauses the journey.
 */
(function () {
  const root = document.querySelector('.pathway');
  if (!root) return;

  const TRAVEL = 1.5; // seconds from one stop to the next
  const STAY = 2.1; // seconds at a stop
  const NS = 'http://www.w3.org/2000/svg';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const stops = [...root.querySelectorAll('.pathway-stop')];
  const items = [...root.querySelectorAll('.pathway-item')];
  const details = [...root.querySelectorAll('.pathway-details p')];
  const lines = root.querySelector('.pathway-lines');
  const row = root.querySelector('.pathway-row');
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

  let current = -1;
  let time = 0;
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
    if (stop === current) return;
    current = stop;
    [stops, items, details].forEach((list) => list.forEach((e, i) => e.classList.toggle('active', i === stop)));
    stops.forEach((e, i) => e.classList.toggle('visited', i < stop));
    // On phones the stops are a row that is swiped: keep the current one in view
    if (row.scrollWidth > row.clientWidth && chosen < 0) {
      const item = items[stop].parentElement;
      row.scrollTo({left: item.offsetLeft - row.offsetLeft - (row.clientWidth - item.offsetWidth) / 2, behavior: 'smooth'});
    }
  }

  function loop(now) {
    time += Math.max(0, Math.min(now - last, 50)) / 1000;
    last = now;
    const step = STAY + TRAVEL;
    const total = step * stops.length + 1.5;
    time %= total;
    const stop = Math.min(stops.length - 1, Math.floor(time / step));
    const s = Math.min(1, Math.max(0, (time - stop * step - STAY) / TRAVEL));
    show(stop, stop < stops.length - 1 ? s * s * (3 - 2 * s) : 0);
    frame = requestAnimationFrame(loop);
  }

  function start() {
    cancelAnimationFrame(frame);
    if (chosen >= 0) show(chosen, 0);
    else if (reducedMotion.matches) show(stops.length - 1, 0);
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
    if (chosen < 0) return;
    time = chosen * (STAY + TRAVEL);
    chosen = -1;
    start();
  };
  [...items, ...stops].forEach((e) => {
    e.addEventListener('pointerenter', (event) => event.pointerType === 'mouse' && choose(event));
    e.addEventListener('focus', choose);
    e.addEventListener('click', choose);
  });
  root.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && release());
  row.addEventListener('touchmove', () => chosen < 0 && ((chosen = current), start()), {passive: true}); // swiping pauses
  root.addEventListener('focusout', release);

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    start();
  }).observe(root);
  document.addEventListener('visibilitychange', start);
  reducedMotion.addEventListener('change', start);
  show(0, 0);
})();

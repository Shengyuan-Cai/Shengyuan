/**
 * Neural network background.
 *
 * Nodes are scattered over the viewport and wired to their nearest neighbours.
 * Every so often a node "fires": spikes travel along its connections and may
 * trigger the nodes they reach. Moving the mouse makes nearby nodes fire.
 */
(function () {
  const canvas = document.getElementById('neural-bg');
  const ctx = canvas && canvas.getContext('2d');
  if (!ctx) return;

  const SPACING = 78; // average distance between nodes (px)
  const NEIGHBOURS = 4; // connections grown by each node
  const SPEED = 0.13; // spike speed (px per ms)
  const FIRE_EVERY = 650; // ms between spontaneous events
  const HOPS = 5; // how far a cascade can travel
  const SPREAD = 0.4; // chance of passing a spike on
  const MAX_SPIKES = 60;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let width = 0;
  let height = 0;
  let nodes = [];
  let edges = [];
  let spikes = [];
  let frame = 0;
  let last = 0;
  let sinceFire = 0;
  let lastPointerFire = 0;

  // Pre-rendered glow: much cheaper than a new gradient per spike and frame.
  const glow = document.createElement('canvas');
  glow.width = glow.height = 32;
  const g = glow.getContext('2d');
  const gradient = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gradient.addColorStop(0, 'rgba(215, 238, 255, 0.95)');
  gradient.addColorStop(0.3, 'rgba(130, 195, 250, 0.45)');
  gradient.addColorStop(1, 'rgba(99, 179, 237, 0)');
  g.fillStyle = gradient;
  g.fillRect(0, 0, 32, 32);

  function build() {
    nodes = [];
    edges = [];
    spikes = [];
    // Jittered grid: irregular, but without clumps or holes.
    for (let y = -SPACING / 2; y < height + SPACING; y += SPACING) {
      for (let x = -SPACING / 2; x < width + SPACING; x += SPACING) {
        nodes.push({
          x: x + (Math.random() - 0.5) * SPACING * 1.1,
          y: y + (Math.random() - 0.5) * SPACING * 1.1,
          links: [],
          charge: 0,
        });
      }
    }
    nodes.forEach((a, i) => {
      nodes
        .map((b, j) => ({j, length: Math.hypot(a.x - b.x, a.y - b.y)}))
        .filter((c) => c.j !== i && c.length < SPACING * 1.9)
        .sort((p, q) => p.length - q.length)
        .slice(0, NEIGHBOURS)
        .forEach(({j, length}) => {
          if (a.links.some((l) => l.to === j)) return;
          a.links.push({to: j, length});
          nodes[j].links.push({to: i, length});
          edges.push([a, nodes[j]]);
        });
    });
  }

  function send(from, link, hops) {
    if (spikes.length < MAX_SPIKES) spikes.push({from, to: link.to, length: link.length, t: 0, hops});
  }

  function fire(i) {
    const {links} = nodes[i];
    nodes[i].charge = 1;
    if (links.length) send(i, links[Math.floor(Math.random() * links.length)], HOPS);
  }

  function update(dt) {
    const travelling = spikes;
    spikes = [];
    const arrived = [];
    travelling.forEach((s) => {
      s.t += (SPEED * dt) / s.length;
      (s.t < 1 ? spikes : arrived).push(s);
    });
    arrived.forEach((s) => {
      nodes[s.to].charge = 1;
      if (s.hops === 0) return;
      nodes[s.to].links.forEach((l) => {
        if (l.to !== s.from && Math.random() < SPREAD) send(s.to, l, s.hops - 1);
      });
    });
    const decay = Math.exp(-dt / 260);
    nodes.forEach((n) => (n.charge *= decay));

    sinceFire += dt;
    if (sinceFire > FIRE_EVERY) {
      sinceFire = 0;
      fire(Math.floor(Math.random() * nodes.length));
    }
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);

    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(99, 179, 237, 0.13)';
    ctx.beginPath();
    edges.forEach(([a, b]) => {
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    });
    ctx.stroke();

    ctx.fillStyle = 'rgba(140, 190, 240, 0.4)';
    nodes.forEach((n) => ctx.fillRect(n.x - 1, n.y - 1, 2, 2));

    ctx.strokeStyle = 'rgba(99, 179, 237, 0.35)';
    spikes.forEach((s) => {
      const a = nodes[s.from];
      const b = nodes[s.to];
      const x = a.x + (b.x - a.x) * s.t;
      const y = a.y + (b.y - a.y) * s.t;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.drawImage(glow, x - 6, y - 6, 12, 12);
    });
    nodes.forEach((n) => {
      if (n.charge < 0.04) return;
      const r = 3 + 6 * n.charge;
      ctx.globalAlpha = n.charge;
      ctx.drawImage(glow, n.x - r, n.y - r, 2 * r, 2 * r);
    });
    ctx.globalAlpha = 1;
  }

  function loop(now) {
    update(Math.max(0, Math.min(now - last, 50)));
    last = now;
    draw();
    frame = requestAnimationFrame(loop);
  }

  function start() {
    cancelAnimationFrame(frame);
    if (reducedMotion.matches) {
      spikes = [];
      nodes.forEach((n) => (n.charge = 0));
      draw();
    } else if (!document.hidden) {
      last = performance.now();
      frame = requestAnimationFrame(loop);
    }
  }

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (w === width && h === height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = w;
    height = h;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    build();
    draw();
  }

  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', start);
  reducedMotion.addEventListener('change', start);
  window.addEventListener(
    'pointermove',
    (e) => {
      if (reducedMotion.matches || e.timeStamp - lastPointerFire < 140) return;
      lastPointerFire = e.timeStamp;
      let nearest = -1;
      let best = SPACING;
      nodes.forEach((n, i) => {
        const d = Math.hypot(n.x - e.clientX, n.y - e.clientY);
        if (d < best) {
          best = d;
          nearest = i;
        }
      });
      if (nearest >= 0) fire(nearest);
    },
    {passive: true},
  );

  resize();
  start();
})();

/**
 * Interactive network background.
 *
 * Nodes of different sizes drift slowly upwards and link up when they are close.
 * - Click or tap: pushes nearby nodes away, adds a node, and sends a pulse
 *   through the network from that point.
 * - Mouse move: nearby nodes gently make way.
 * Colours come from the --net-* variables in custom.scss (light and dark).
 */
(function () {
  const canvas = document.getElementById('neural-bg');
  const ctx = canvas && canvas.getContext('2d');
  if (!ctx) return;

  const AREA_PER_NODE = 11500; // px² of screen per node
  const MAX_NODES = 200;
  const MAX_ADDED = 15; // nodes added by clicking; the oldest goes first
  const MAX_RADIUS = 14;
  const LINK_DISTANCE = 150;
  const DRIFT = 0.012; // px per ms
  const HOVER_RADIUS = 100;
  const CLICK_RADIUS = 240;
  const CLICK_PUSH = 0.55; // px per ms at the click point
  const PULSE_SPEED = 0.32; // px per ms
  const PULSE_HOPS = 4;
  const MAX_PULSES = 150;
  const IDLE_PULSE_EVERY = 1800; // ms

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = {x: 0, y: 0, active: false};
  let colors = {};
  let width = 0;
  let height = 0;
  let nodes = [];
  let pulses = [];
  let ripples = [];
  let frame = 0;
  let last = 0;
  let sinceIdlePulse = 0;

  function readColors() {
    const css = getComputedStyle(document.body);
    const get = (name) => css.getPropertyValue(name).trim();
    colors = {
      node: get('--net-node'),
      link: get('--net-link'),
      linkOpacity: parseFloat(get('--net-link-opacity')),
      pulse: get('--net-pulse'),
    };
  }

  function createNode(x, y, added) {
    return {
      x,
      y,
      radius: added ? 5 + Math.random() * 5 : 1 + Math.random() * (MAX_RADIUS - 1),
      driftX: (Math.random() - 0.5) * DRIFT,
      driftY: -DRIFT * (0.5 + Math.random()),
      pushX: 0,
      pushY: 0,
      glow: 0,
      added: Boolean(added),
    };
  }

  function push(node, x, y, radius, strength) {
    const dx = node.x - x;
    const dy = node.y - y;
    const d = Math.hypot(dx, dy);
    if (d >= radius || d === 0) return;
    const force = strength * (1 - d / radius);
    node.pushX += (dx / d) * force;
    node.pushY += (dy / d) * force;
  }

  // Light up a node and pass the pulse on to linked nodes it has not visited yet.
  function activate(node, hops, visited, spread) {
    node.glow = 1;
    if (hops === 0) return;
    nodes.forEach((other) => {
      if (visited.has(other) || pulses.length >= MAX_PULSES) return;
      if (Math.hypot(other.x - node.x, other.y - node.y) > LINK_DISTANCE) return;
      if (Math.random() > spread) return;
      visited.add(other);
      pulses.push({from: node, to: other, t: 0, hops: hops - 1, visited, spread});
    });
  }

  function click(x, y) {
    const added = nodes.filter((n) => n.added);
    if (added.length >= MAX_ADDED) nodes.splice(nodes.indexOf(added[0]), 1);
    const node = createNode(x, y, true);
    nodes.push(node);
    if (reducedMotion.matches) {
      draw();
      return;
    }
    nodes.forEach((n) => push(n, x, y, CLICK_RADIUS, CLICK_PUSH));
    ripples.push({x, y, age: 0});
    activate(node, PULSE_HOPS, new Set([node]), 0.8);
  }

  function update(dt) {
    const damping = Math.exp(-dt / 380);
    const margin = MAX_RADIUS;
    nodes.forEach((n) => {
      if (pointer.active) push(n, pointer.x, pointer.y, HOVER_RADIUS, 0.0006 * dt);
      n.x += (n.driftX + n.pushX) * dt;
      n.y += (n.driftY + n.pushY) * dt;
      n.pushX *= damping;
      n.pushY *= damping;
      n.glow *= Math.exp(-dt / 500);
      if (n.x < -margin) n.x = width + margin;
      else if (n.x > width + margin) n.x = -margin;
      if (n.y < -margin) n.y = height + margin;
      else if (n.y > height + margin) n.y = -margin;
    });

    const arrived = [];
    pulses = pulses.filter((p) => {
      const length = Math.hypot(p.to.x - p.from.x, p.to.y - p.from.y);
      if (length > LINK_DISTANCE * 1.5) return false; // the link broke
      p.t += (PULSE_SPEED * dt) / Math.max(length, 1);
      if (p.t < 1) return true;
      arrived.push(p);
      return false;
    });
    arrived.forEach((p) => activate(p.to, p.hops, p.visited, p.spread));

    ripples.forEach((r) => (r.age += dt / 700));
    ripples = ripples.filter((r) => r.age < 1);

    sinceIdlePulse += dt;
    if (sinceIdlePulse > IDLE_PULSE_EVERY && nodes.length) {
      sinceIdlePulse = 0;
      const start = nodes[Math.floor(Math.random() * nodes.length)];
      activate(start, 3, new Set([start]), 0.3);
    }
  }

  function circle(x, y, radius) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);

    ctx.lineWidth = 1;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i];
        const b = nodes[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d >= LINK_DISTANCE) continue;
        ctx.strokeStyle = `rgba(${colors.link}, ${colors.linkOpacity * (1 - d / LINK_DISTANCE)})`;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }

    ctx.lineWidth = 1.5;
    pulses.forEach((p) => {
      const x = p.from.x + (p.to.x - p.from.x) * p.t;
      const y = p.from.y + (p.to.y - p.from.y) * p.t;
      ctx.strokeStyle = `rgba(${colors.pulse}, 0.5)`;
      ctx.beginPath();
      ctx.moveTo(p.from.x, p.from.y);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.fillStyle = `rgba(${colors.pulse}, 0.9)`;
      circle(x, y, 2.2);
      ctx.fill();
    });

    nodes.forEach((n) => {
      ctx.fillStyle = colors.node;
      circle(n.x, n.y, n.radius);
      ctx.fill();
      if (n.glow < 0.03) return;
      ctx.fillStyle = `rgba(${colors.pulse}, ${0.6 * n.glow})`;
      circle(n.x, n.y, n.radius + 1.5 * n.glow);
      ctx.fill();
    });

    ripples.forEach((r) => {
      ctx.strokeStyle = `rgba(${colors.pulse}, ${0.45 * (1 - r.age)})`;
      circle(r.x, r.y, CLICK_RADIUS * 0.6 * Math.sqrt(r.age));
      ctx.stroke();
    });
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
      pulses = [];
      ripples = [];
      nodes.forEach((n) => (n.glow = 0));
      draw();
    } else if (!document.hidden) {
      last = performance.now();
      frame = requestAnimationFrame(loop);
    }
  }

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h || (w === width && h === height)) return;
    // Stretch the existing network, then add or drop nodes to keep the density.
    nodes.forEach((n) => {
      n.x *= w / width;
      n.y *= h / height;
    });
    width = w;
    height = h;
    const count = Math.min(MAX_NODES, Math.round((w * h) / AREA_PER_NODE));
    while (nodes.length < count) nodes.push(createNode(Math.random() * w, Math.random() * h));
    nodes.length = count;

    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw();
  }

  // A press only counts as a click if the pointer stayed put (not a scroll or a
  // text selection) and did not land on a link, button or other control.
  let pressed = null;
  window.addEventListener('pointerdown', (e) => {
    const control = e.target.closest && e.target.closest('a, button, input, textarea, select, label, .modal, .fancybox-container');
    pressed = e.isPrimary && e.button === 0 && !control ? {x: e.clientX, y: e.clientY} : null;
  });
  window.addEventListener('pointerup', (e) => {
    if (pressed && Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) < 8) click(e.clientX, e.clientY);
    pressed = null;
  });
  window.addEventListener('pointercancel', () => (pressed = null));

  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    },
    {passive: true},
  );
  document.documentElement.addEventListener('pointerleave', () => (pointer.active = false));

  // The light/dark switch toggles the `dark` class on <body>.
  new MutationObserver(() => {
    readColors();
    draw();
  }).observe(document.body, {attributes: true, attributeFilter: ['class']});

  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', start);
  reducedMotion.addEventListener('change', start);

  readColors();
  resize();
  start();
})();

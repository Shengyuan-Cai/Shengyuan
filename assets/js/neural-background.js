/**
 * Interactive higher-order network (simplicial complex) behind every page.
 *
 * Nodes sit on a jittered triangular lattice, so the network fills the screen
 * evenly. Besides links between pairs, it draws groups: shaded triangles (three
 * nodes) and tetrahedra (four nodes, all linked). Unshaded triangles are holes.
 * Nodes that belong to more groups are larger.
 * - Hover: the nearest node lights up together with its groups.
 * - Drag a node: the network stretches with it and settles back.
 * - Click or tap: a faint activation spreads from group to group.
 * The network is fainter wherever text sits on top of it.
 * Colours come from the --net-* variables in custom.scss (light and dark).
 */
(function () {
  const canvas = document.getElementById('neural-bg');
  const ctx = canvas && canvas.getContext('2d');
  if (!ctx) return;

  const MIN_SPACING = 104; // px between nodes
  const MAX_NODES = 320; // on very large screens the spacing grows instead
  const JITTER = 0.3; // share of the spacing
  const SWAY = 5; // px
  const HOVER_RADIUS = 60;
  const GRAB_RADIUS = 18;
  const SPREAD_HOPS = 3;
  const HOP_DELAY = 190; // ms
  const CLICK_STRENGTH = 0.55;
  const TEXT = 'h1, h2, h3, h4, p, li, .pub-list-item, .view-citation, .article-metadata, .brain-cloud, .pathway';
  const TEXT_MARGIN = 28; // px around text that is faded too
  const TEXT_FADE = 0.3; // share of the normal contrast that is left behind text
  const TEXT_CHECK_EVERY = 150; // ms

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = {x: 0, y: 0, active: false};
  let colors = {};
  let width = 0;
  let height = 0;
  let nodes = [];
  let links = [];
  let groups = []; // {nodes: [3 or 4 indices], faces, shade}
  let waves = []; // scheduled activations: {node, delay, strength}
  let dragged = null;
  let frame = 0;
  let last = 0;
  let strength = 1; // opacity of the whole network
  let sinceTextCheck = Infinity;

  function readColors() {
    const css = getComputedStyle(document.body);
    const get = (name) => css.getPropertyValue(name).trim();
    colors = {
      node: get('--net-node'),
      link: get('--net-link'),
      linkOpacity: parseFloat(get('--net-link-opacity')),
      triangle: get('--net-triangle'),
      tetrahedron: get('--net-tetrahedron'),
      fillOpacity: parseFloat(get('--net-fill-opacity')),
      active: get('--net-active'),
    };
  }

  // Repeatable random number in [0, 1) for a lattice cell, so the network keeps
  // its shape between pages and when the window is resized.
  function random(i, j, k) {
    const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453;
    return s - Math.floor(s);
  }

  // Smooth field that decides where groups cluster and where holes open up.
  function field(x, y) {
    return Math.sin(x * 0.0062 + 1.3) * Math.cos(y * 0.0071 - 0.6) + 0.6 * Math.sin((x + y) * 0.0043 + 2.1);
  }

  // Delaunay triangulation (Bowyer-Watson).
  function triangulate(points) {
    const n = points.length;
    const far = 20 * Math.max(width, height, 1000);
    const all = points.concat([{x: -far, y: -far}, {x: far, y: -far}, {x: 0, y: far}]);
    const make = (a, b, c) => {
      const [p, q, r] = [all[a], all[b], all[c]];
      const d = 2 * (p.x * (q.y - r.y) + q.x * (r.y - p.y) + r.x * (p.y - q.y));
      const [p2, q2, r2] = [p, q, r].map((v) => v.x * v.x + v.y * v.y);
      const x = (p2 * (q.y - r.y) + q2 * (r.y - p.y) + r2 * (p.y - q.y)) / d;
      const y = (p2 * (r.x - q.x) + q2 * (p.x - r.x) + r2 * (q.x - p.x)) / d;
      return {v: [a, b, c], x, y, r2: (p.x - x) ** 2 + (p.y - y) ** 2};
    };
    let triangles = [make(n, n + 1, n + 2)];
    for (let i = 0; i < n; i++) {
      const edges = new Map();
      triangles = triangles.filter((t) => {
        if ((all[i].x - t.x) ** 2 + (all[i].y - t.y) ** 2 >= t.r2) return true;
        for (let e = 0; e < 3; e++) {
          const pair = [t.v[e], t.v[(e + 1) % 3]].sort((a, b) => a - b);
          const key = pair.join();
          if (edges.has(key)) edges.delete(key);
          else edges.set(key, pair);
        }
        return false;
      });
      edges.forEach(([a, b]) => triangles.push(make(a, b, i)));
    }
    return triangles.map((t) => t.v).filter((v) => v.every((i) => i < n));
  }

  function build() {
    const spacing = Math.max(MIN_SPACING, Math.sqrt((width * height) / (MAX_NODES * 0.866)));
    const rowHeight = spacing * 0.866;
    nodes = [];
    for (let j = -1; j * rowHeight < height + 2 * rowHeight; j++) {
      for (let i = -1; i * spacing < width + 2 * spacing; i++) {
        const shift = j % 2 ? 0.5 : 0;
        nodes.push({
          homeX: (i + shift + (random(i, j, 1) - 0.5) * 2 * JITTER) * spacing,
          homeY: (j + (random(i, j, 2) - 0.5) * 2 * JITTER) * rowHeight,
          phase: random(i, j, 3) * Math.PI * 2,
          pace: 0.00025 + random(i, j, 4) * 0.0002,
          offsetX: 0,
          offsetY: 0,
          speedX: 0,
          speedY: 0,
          glow: 0,
          target: 0,
          fade: 1,
          fadeTarget: 1,
          neighbours: [],
          radius: 0,
        });
      }
    }
    nodes.forEach((n) => {
      n.x = n.homeX;
      n.y = n.homeY;
    });

    const triangles = triangulate(nodes.map((n) => ({x: n.homeX, y: n.homeY})));
    const byEdge = new Map();
    triangles.forEach((v, t) => {
      for (let e = 0; e < 3; e++) {
        const pair = [v[e], v[(e + 1) % 3]].sort((a, b) => a - b);
        const key = pair.join();
        if (!byEdge.has(key)) byEdge.set(key, {pair, triangles: []});
        byEdge.get(key).triangles.push(t);
      }
    });
    links = [...byEdge.values()].map((e) => e.pair);

    // Join some neighbouring triangles into tetrahedra by linking the two far corners.
    groups = [];
    const used = new Set();
    byEdge.forEach(({pair: [a, b], triangles: sides}) => {
      if (sides.length < 2 || sides.some((t) => used.has(t))) return;
      const midX = (nodes[a].homeX + nodes[b].homeX) / 2;
      const midY = (nodes[a].homeY + nodes[b].homeY) / 2;
      if (random(a, b, 5) > 0.11 || field(midX, midY) < -0.1) return;
      const [c, d] = sides.map((t) => triangles[t].find((i) => i !== a && i !== b));
      if (Math.hypot(nodes[c].homeX - nodes[d].homeX, nodes[c].homeY - nodes[d].homeY) > spacing * 2.1) return;
      sides.forEach((t) => used.add(t));
      links.push([c, d]);
      groups.push({nodes: [a, b, c, d], faces: [[a, c, d], [b, c, d], [a, b, c], [a, b, d]], shade: 0.55});
    });
    triangles.forEach((v, t) => {
      if (used.has(t)) return;
      const x = (nodes[v[0]].homeX + nodes[v[1]].homeX + nodes[v[2]].homeX) / 3;
      const y = (nodes[v[0]].homeY + nodes[v[1]].homeY + nodes[v[2]].homeY) / 3;
      const level = field(x, y) + (random(v[0], v[1], v[2]) - 0.5) * 0.9;
      if (level > -0.15) groups.push({nodes: v, faces: [v], shade: 0.45 + 0.55 * Math.min(1, level + 0.15)});
    });

    links.forEach(([a, b]) => {
      nodes[a].neighbours.push(nodes[b]);
      nodes[b].neighbours.push(nodes[a]);
    });
    groups.forEach((g) => g.nodes.forEach((i) => (nodes[i].radius += 1)));
    nodes.forEach((n) => (n.radius = 2 + 0.75 * n.radius));
    waves = [];
    dragged = null;
  }

  // Find out which nodes are behind text at the current scroll position.
  function checkText() {
    const boxes = [];
    document.querySelectorAll(TEXT).forEach((element) => {
      const box = element.getBoundingClientRect();
      if (box.width && box.height && box.bottom > -TEXT_MARGIN && box.top < height + TEXT_MARGIN) boxes.push(box);
    });
    nodes.forEach((n) => {
      const behind = boxes.some(
        (b) =>
          n.x > b.left - TEXT_MARGIN && n.x < b.right + TEXT_MARGIN && n.y > b.top - TEXT_MARGIN && n.y < b.bottom + TEXT_MARGIN,
      );
      n.fadeTarget = behind ? TEXT_FADE : 1;
    });
  }

  function drawStill() {
    checkText();
    nodes.forEach((n) => (n.fade = n.fadeTarget));
    draw();
  }

  // The opening section has its own animation, so the network fades in below it.
  function fadeIn() {
    const opening = document.querySelector('.opening');
    strength = opening ? Math.min(1, Math.max(0, 1 - (opening.getBoundingClientRect().bottom - 70) / (height * 0.6))) : 1;
    canvas.style.opacity = strength;
    canvas.style.visibility = strength > 0 ? 'visible' : 'hidden';
  }

  function nearest(x, y, radius) {
    if (strength < 0.3) return null;
    let best = null;
    let distance = radius;
    nodes.forEach((n) => {
      const d = Math.hypot(n.x - x, n.y - y);
      if (d < distance) {
        distance = d;
        best = n;
      }
    });
    return best;
  }

  function activate(start) {
    const seen = new Set([start]);
    let ring = [start];
    waves = [];
    for (let hop = 0; hop <= SPREAD_HOPS; hop++) {
      ring.forEach((node) => waves.push({node, delay: hop * HOP_DELAY, strength: CLICK_STRENGTH * 0.6 ** hop}));
      const next = [];
      ring.forEach((node) =>
        node.neighbours.forEach((other) => {
          if (seen.has(other)) return;
          seen.add(other);
          next.push(other);
        }),
      );
      ring = next;
    }
  }

  function update(now, dt) {
    const hovered = dragged || (pointer.active ? nearest(pointer.x, pointer.y, HOVER_RADIUS) : null);
    nodes.forEach((n) => (n.target = 0));
    if (hovered) {
      hovered.neighbours.forEach((n) => (n.target = 0.3));
      hovered.target = 0.85;
    }
    waves = waves.filter((w) => {
      w.delay -= dt;
      if (w.delay > 0) return true;
      w.node.target = Math.max(w.node.target, w.strength);
      return w.delay > -160; // hold briefly, then fade
    });

    sinceTextCheck += dt;
    if (sinceTextCheck > TEXT_CHECK_EVERY) {
      sinceTextCheck = 0;
      checkText();
    }

    const step = dt / 1000;
    nodes.forEach((n) => {
      n.fade += (n.fadeTarget - n.fade) * (1 - Math.exp(-dt / 160));
      n.glow += (n.target - n.glow) * (1 - Math.exp(-dt / (n.target > n.glow ? 140 : 520)));
      if (n === dragged) return;
      let pullX = 0;
      let pullY = 0;
      n.neighbours.forEach((other) => {
        pullX += other.offsetX - n.offsetX;
        pullY += other.offsetY - n.offsetY;
      });
      const share = 60 / Math.max(n.neighbours.length, 1);
      n.speedX += (share * pullX - 22 * n.offsetX - 11 * n.speedX) * step;
      n.speedY += (share * pullY - 22 * n.offsetY - 11 * n.speedY) * step;
    });
    nodes.forEach((n) => {
      const swayX = SWAY * Math.sin(now * n.pace + n.phase);
      const swayY = SWAY * Math.cos(now * n.pace * 0.83 + n.phase * 1.7);
      if (n === dragged) {
        n.offsetX = pointer.x - n.homeX - swayX;
        n.offsetY = pointer.y - n.homeY - swayY;
        n.speedX = 0;
        n.speedY = 0;
      } else {
        n.offsetX += n.speedX * step;
        n.offsetY += n.speedY * step;
      }
      n.x = n.homeX + swayX + n.offsetX;
      n.y = n.homeY + swayY + n.offsetY;
    });
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);

    groups.forEach((g) => {
      // A group lights up only when all of its nodes are active.
      const glow = Math.min(...g.nodes.map((i) => nodes[i].glow));
      const color = g.nodes.length === 4 ? colors.tetrahedron : colors.triangle;
      const fade = g.nodes.reduce((sum, i) => sum + nodes[i].fade, 0) / g.nodes.length;
      ctx.fillStyle = `rgba(${color}, ${colors.fillOpacity * fade * (g.shade + 4 * glow)})`;
      g.faces.forEach((face) => {
        ctx.beginPath();
        face.forEach((i) => ctx.lineTo(nodes[i].x, nodes[i].y));
        ctx.fill();
      });
    });

    ctx.lineWidth = 1;
    links.forEach(([i, j]) => {
      const a = nodes[i];
      const b = nodes[j];
      const glow = Math.min(a.glow, b.glow);
      const fade = (a.fade + b.fade) / 2;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = `rgba(${colors.link}, ${colors.linkOpacity * fade})`;
      ctx.stroke();
      if (glow < 0.02) return;
      ctx.strokeStyle = `rgba(${colors.active}, ${Math.min(1, 1.6 * glow) * fade})`;
      ctx.stroke();
    });

    nodes.forEach((n) => {
      ctx.globalAlpha = n.fade;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.radius + 1.5 * n.glow, 0, Math.PI * 2);
      ctx.fillStyle = colors.node;
      ctx.fill();
      if (n.glow < 0.02) return;
      ctx.fillStyle = `rgba(${colors.active}, ${n.glow})`;
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function loop(now) {
    if (strength > 0) {
      update(now, Math.max(0, Math.min(now - last, 40)));
      draw();
    }
    last = now;
    frame = requestAnimationFrame(loop);
  }

  function start() {
    cancelAnimationFrame(frame);
    if (reducedMotion.matches) {
      waves = [];
      dragged = null;
      nodes.forEach((n) => (n.glow = 0));
      drawStill();
    } else if (!document.hidden) {
      last = performance.now();
      frame = requestAnimationFrame(loop);
    }
  }

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h || (w === width && h === height)) return;
    width = w;
    height = h;
    fadeIn();
    build();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    drawStill();
  }

  const CONTROLS = 'a, button, input, textarea, select, label, .modal, .fancybox-container';
  const CONTENT = 'p, h1, h2, h3, h4, h5, h6, li, img, .card, .navbar, .article-container';
  const within = (e, selector) => Boolean(e.target.closest && e.target.closest(selector));

  // A press counts as a click if the pointer stayed put (not a scroll or a text
  // selection) and did not land on a link, button or other control.
  let pressed = null;
  window.addEventListener('pointerdown', (e) => {
    pressed = null;
    if (reducedMotion.matches || !e.isPrimary || e.button !== 0 || within(e, CONTROLS)) return;
    pressed = {x: e.clientX, y: e.clientY};
    if (e.pointerType !== 'mouse' || within(e, CONTENT)) return;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    dragged = nearest(e.clientX, e.clientY, GRAB_RADIUS);
  });
  // Do not select text while a node is being dragged.
  window.addEventListener('selectstart', (e) => dragged && e.preventDefault());
  window.addEventListener('pointerup', (e) => {
    dragged = null;
    if (pressed && Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) < 8) {
      const node = nearest(e.clientX, e.clientY, Infinity);
      if (node) activate(node);
    }
    pressed = null;
  });
  window.addEventListener('pointercancel', () => {
    pressed = null;
    dragged = null;
  });

  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
      const grabbable = !reducedMotion.matches && !within(e, `${CONTROLS}, ${CONTENT}`) && nearest(e.clientX, e.clientY, GRAB_RADIUS);
      document.documentElement.style.cursor = dragged ? 'grabbing' : grabbable ? 'grab' : '';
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
  window.addEventListener(
    'scroll',
    () => {
      fadeIn();
      if (reducedMotion.matches) drawStill();
    },
    {passive: true},
  );
  document.addEventListener('visibilitychange', start);
  reducedMotion.addEventListener('change', start);

  readColors();
  resize();
  start();
})();

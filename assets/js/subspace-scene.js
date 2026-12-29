/**
 * Opening scene: how brain regions share activity.
 *
 * Every cluster is a brain region with its own neurons. Regions come in pairs:
 * - Private shared subspace (small planes): activity that only one pair shares.
 * - Global shared subspace (large plane): activity that all regions share.
 * One latent trajectory runs in each plane, and the same trajectories drive the
 * neurons, so a neuron can take part in both subspaces.
 * The scene takes turns between the subspaces. Pointing at or tapping a region
 * or a plane shows that one. Colours: --scene-* in custom.scss.
 */
(function () {
  const canvas = document.getElementById('subspace-scene');
  const ctx = canvas && canvas.getContext('2d');
  if (!ctx) return;

  const TAU = Math.PI * 2;
  const NEURONS = 9;
  const REST = 0.12; // activity of a subspace while another one has its turn
  const TURNS = [2.8, 2.8, 2.8, 6]; // seconds: each private subspace, then the global one
  const HOLD = 5; // seconds a tapped subspace stays on
  const TRAIL = 0.8; // share of a full turn that stays visible behind the trajectory
  const PRIVATE_LABEL = 'private shared subspace';
  const GLOBAL_LABEL = 'global shared subspace';

  // Latent trajectories, in plane coordinates from -1 to 1.
  const PRIVATE_PATHS = [
    (t) => [0.68 * Math.cos(t) + 0.1 * Math.cos(2 * t), 0.62 * Math.sin(t)],
    (t) => [0.72 * Math.sin(t), 0.58 * Math.sin(2 * t)],
    (t) => [0.64 * Math.cos(t) - 0.16 * Math.cos(3 * t), 0.58 * Math.sin(t + 0.5) + 0.12 * Math.sin(2 * t)],
  ];
  const globalPath = (t) => [0.74 * Math.cos(t) + 0.12 * Math.cos(2 * t + 1), 0.6 * Math.sin(t) + 0.14 * Math.sin(3 * t)];

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let colors = {};
  let width = 0;
  let height = 0;
  let small = false;
  let regions = [];
  let planes = []; // private planes first, the global plane last
  let time = 0;
  let last = 0;
  let frame = 0;
  let visible = true;
  let hovered = null;
  let held = null;
  let heldUntil = 0;

  function readColors() {
    const css = getComputedStyle(document.body);
    const get = (name) => css.getPropertyValue(name).trim();
    colors = {ink: get('--scene-ink'), paper: get('--scene-paper'), private: get('--scene-private'), global: get('--scene-global')};
  }

  function random(i, j) {
    const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  function makeRegion(index, x, y, size, pair, wayX, wayY) {
    const neurons = [];
    for (let i = 0; i < NEURONS; i++) {
      const angle = (i / (NEURONS - 1)) * TAU + random(index, i) * 0.5;
      const reach = i === NEURONS - 1 ? 0.1 : 0.62 + 0.38 * random(index + 9, i);
      const bias = random(index + 20, i);
      neurons.push({
        x: x + Math.cos(angle) * size * reach,
        y: y + Math.sin(angle) * size * reach,
        privateShare: 0.35 + 0.65 * bias,
        globalShare: 1 - 0.65 * bias,
        phase: random(index + 40, i) * TAU,
        radius: Math.max(3, size * 0.075) * (0.85 + 0.4 * random(index + 60, i)),
      });
    }
    const links = [];
    neurons.forEach((a, i) =>
      neurons.forEach((b, j) => {
        if (j > i && Math.hypot(a.x - b.x, a.y - b.y) < size * 0.98) links.push([a, b]);
      }),
    );
    return {index, x, y, size, pair, wayX, wayY, neurons, links};
  }

  function layout() {
    const X = (v) => v * width;
    const Y = (v) => v * height;
    small = width < 768;
    if (small) {
      const size = Math.min(X(0.12), Y(0.062));
      const planeWidth = X(0.27);
      const spots = [[0.17, 0.1, 0], [0.83, 0.1, 0], [0.17, 0.27, 1], [0.83, 0.27, 1]];
      regions = spots.map(([x, y, pair], i) => makeRegion(i, X(x), Y(y), size, pair, X(x < 0.5 ? 0.02 - 0.14 * (1 - pair) : 0.98 + 0.14 * (1 - pair)), Y(0.55)));
      planes = [0.1, 0.27].map((y, k) => ({x: X(0.5), y: Y(y), w: planeWidth, h: planeWidth * 0.5, skew: planeWidth * 0.14, path: PRIVATE_PATHS[k]}));
      planes.push({x: X(0.5), y: Y(0.84), w: X(0.68), h: Math.min(Y(0.13), X(0.3)), skew: X(0.07), path: globalPath});
    } else {
      const size = Math.max(34, Math.min(X(0.052), Y(0.095)));
      const planeWidth = Math.max(110, Math.min(X(0.12), Y(0.22)));
      const spots = [
        [0.09, 0.2, 0, 0.25, 0.5], [0.09, 0.72, 0, 0.24, 0.9],
        [0.34, 0.13, 1, 0.2, 0.54], [0.66, 0.13, 1, 0.8, 0.54],
        [0.91, 0.2, 2, 0.75, 0.5], [0.91, 0.72, 2, 0.76, 0.9],
      ];
      regions = spots.map(([x, y, pair, wx, wy], i) => makeRegion(i, X(x), Y(y), size, pair, X(wx), Y(wy)));
      planes = [[0.13, 0.46], [0.5, 0.13], [0.87, 0.46]].map(([x, y], k) => ({
        x: X(x), y: Y(y), w: planeWidth, h: planeWidth * 0.5, skew: planeWidth * (k === 2 ? 0.14 : -0.14), path: PRIVATE_PATHS[k],
      }));
      planes.push({x: X(0.5), y: Y(0.82), w: Math.min(X(0.34), Y(0.75)), h: Y(0.17), skew: -X(0.035), path: globalPath});
    }
    planes.forEach((p) => (p.on = REST));
  }

  const isGlobal = (k) => k === planes.length - 1;
  const onPlane = (p, u, v) => [p.x + (u * p.w) / 2 + v * p.skew, p.y - (v * p.h) / 2];

  // Which subspaces are on: the one pointed at or tapped, otherwise the one whose turn it is.
  function activeSet() {
    const pick = hovered || (time < heldUntil ? held : null);
    if (pick) return pick;
    const turns = TURNS.slice(-planes.length);
    let t = time % turns.reduce((a, b) => a + b, 0);
    for (let k = 0; k < planes.length; k++) {
      if (t < turns[k]) return [k];
      t -= turns[k];
    }
    return [0];
  }

  function find(x, y) {
    const k = planes.findIndex((p) => Math.abs(x - p.x) < p.w * 0.6 && Math.abs(y - p.y) < p.h * 0.75);
    if (k >= 0) return [k];
    const region = regions.find((r) => Math.hypot(r.x - x, r.y - y) < r.size * 1.35);
    return region ? [region.pair, planes.length - 1] : null;
  }

  const angleOf = (k) => time * (isGlobal(k) ? 1.05 : 1.7) + k * 1.3;

  // A curve from a region to a plane: straight to the private plane, around the text to the global one.
  function route(region, k) {
    const p = planes[k];
    if (!isGlobal(k)) return [[region.x, region.y], [(region.x + p.x) / 2, (region.y + p.y) / 2], [p.x, p.y]];
    const side = region.x < width / 2 ? -1 : 1;
    const end = onPlane(p, side * 1, region.y < height * 0.5 ? 0.5 : -0.35);
    return [[region.x, region.y], [region.wayX, region.wayY], end];
  }

  function along([a, b, c], s) {
    const q = 1 - s;
    return [q * q * a[0] + 2 * q * s * b[0] + s * s * c[0], q * q * a[1] + 2 * q * s * b[1] + s * s * c[1]];
  }

  function drawRoute(region, k) {
    const color = isGlobal(k) ? colors.global : colors.private;
    const on = planes[k].on;
    const r = route(region, k);
    const from = isGlobal(k) ? 0.12 : (region.size * 1.1) / Math.hypot(r[2][0] - r[0][0], r[2][1] - r[0][1]);
    const p = planes[k];
    const to = isGlobal(k) ? 1 : 1 - Math.min(0.5, (Math.abs(r[2][0] - r[0][0]) > Math.abs(r[2][1] - r[0][1]) ? p.w * 0.6 : p.h * 0.62) / Math.hypot(r[2][0] - r[0][0], r[2][1] - r[0][1]));
    if (to <= from) return;
    ctx.lineWidth = 1;
    ctx.strokeStyle = `rgba(${colors.ink}, ${0.1 + 0.12 * on})`;
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) ctx.lineTo(...along(r, from + ((to - from) * i) / 24));
    ctx.stroke();
    if (on < 0.2) return;
    ctx.lineWidth = 2;
    for (let j = 0; j < 3; j++) {
      const s = (time * (isGlobal(k) ? 0.42 : 0.7) + j / 3 + region.index * 0.17) % 1;
      const start = along(r, from + (to - from) * s * 0.94);
      const end = along(r, from + (to - from) * (s * 0.94 + 0.05));
      ctx.strokeStyle = `rgba(${color}, ${on * Math.sin(Math.PI * s)})`;
      ctx.beginPath();
      ctx.moveTo(...start);
      ctx.lineTo(...end);
      ctx.stroke();
    }
  }

  function drawPlane(k) {
    const p = planes[k];
    const color = isGlobal(k) ? colors.global : colors.private;
    ctx.beginPath();
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, v]) => ctx.lineTo(...onPlane(p, u, v)));
    ctx.closePath();
    ctx.fillStyle = `rgba(${color}, ${0.03 + 0.07 * p.on})`;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = `rgba(${colors.ink}, ${0.28 + 0.3 * p.on})`;
    ctx.stroke();
    ctx.strokeStyle = `rgba(${colors.ink}, 0.08)`;
    [-0.5, 0, 0.5].forEach((g) => {
      ctx.beginPath();
      ctx.moveTo(...onPlane(p, g, -1));
      ctx.lineTo(...onPlane(p, g, 1));
      ctx.moveTo(...onPlane(p, -1, g));
      ctx.lineTo(...onPlane(p, 1, g));
      ctx.stroke();
    });

    // One line per region that takes part. Shared dynamics: nearly the same path.
    const members = regions.filter((r) => isGlobal(k) || r.pair === k);
    const now = angleOf(k);
    members.forEach((region, m) => {
      const offset = m - (members.length - 1) / 2;
      const scale = 1 + offset * (isGlobal(k) ? 0.045 : 0.13);
      const at = (t) => {
        const [u, v] = p.path(t);
        return onPlane(p, u * scale, v * scale);
      };
      const steps = 44;
      ctx.lineWidth = 1.4;
      for (let i = 0; i < steps; i++) {
        const a = now - TRAIL * TAU * (1 - i / steps);
        const b = now - TRAIL * TAU * (1 - (i + 1) / steps);
        ctx.strokeStyle = `rgba(${color}, ${(0.25 + 0.75 * p.on) * ((i + 1) / steps) ** 1.5})`;
        ctx.beginPath();
        ctx.moveTo(...at(a));
        ctx.lineTo(...at(b));
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(...at(now), 1.6 + 1.2 * p.on, 0, TAU);
      ctx.fillStyle = `rgba(${color}, ${0.3 + 0.7 * p.on})`;
      ctx.fill();
    });

    if (small && !isGlobal(k)) return;
    ctx.font = `${small ? 12 : 13}px ${getComputedStyle(document.body).fontFamily}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = `rgba(${colors.ink}, ${isGlobal(k) ? 0.45 + 0.5 * p.on : Math.max(0, p.on * 1.1 - 0.2)})`;
    ctx.fillText(isGlobal(k) ? GLOBAL_LABEL : PRIVATE_LABEL, p.x, p.y + p.h / 2 + 20);
  }

  function drawRegion(region) {
    ctx.lineWidth = 1;
    ctx.strokeStyle = `rgba(${colors.ink}, 0.2)`;
    region.links.forEach(([a, b]) => {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    });
    const g = planes.length - 1;
    region.neurons.forEach((n) => {
      const drive = (k, share) => planes[k].on * share * Math.max(0, Math.cos(angleOf(k) - n.phase)) ** 2;
      const fromPrivate = drive(region.pair, n.privateShare);
      const fromGlobal = drive(g, n.globalShare);
      const activity = Math.min(1, fromPrivate + fromGlobal);
      const color = fromGlobal > fromPrivate ? colors.global : colors.private;
      if (activity > 0.05) {
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius * (1.4 + 1.1 * activity), 0, TAU);
        ctx.fillStyle = `rgba(${color}, ${0.18 * activity})`;
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.radius, 0, TAU);
      ctx.fillStyle = `rgb(${colors.paper})`;
      ctx.fill();
      ctx.fillStyle = `rgba(${color}, ${activity})`;
      ctx.fill();
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = `rgba(${colors.ink}, 0.75)`;
      ctx.stroke();
    });
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    regions.forEach((r) => {
      drawRoute(r, r.pair);
      drawRoute(r, planes.length - 1);
    });
    planes.forEach((_, k) => drawPlane(k));
    regions.forEach(drawRegion);
  }

  function loop(now) {
    const dt = Math.max(0, Math.min(now - last, 50)) / 1000;
    last = now;
    time += dt;
    const active = activeSet();
    planes.forEach((p, k) => (p.on += ((active.includes(k) ? 1 : REST) - p.on) * (1 - Math.exp(-dt * 3.2))));
    draw();
    frame = requestAnimationFrame(loop);
  }

  function start() {
    cancelAnimationFrame(frame);
    if (reducedMotion.matches) {
      planes.forEach((p) => (p.on = 0.75));
      time = 3;
      draw();
    } else if (visible && !document.hidden) {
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
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    layout();
    if (reducedMotion.matches) start();
    else draw();
  }

  const hero = canvas.parentElement;
  const locate = (e) => {
    const box = canvas.getBoundingClientRect();
    return e.target.closest('a') ? null : find(e.clientX - box.left, e.clientY - box.top);
  };
  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    hovered = locate(e);
    hero.style.cursor = hovered ? 'pointer' : '';
  });
  hero.addEventListener('pointerleave', () => (hovered = null));
  hero.addEventListener('click', (e) => {
    const found = locate(e);
    if (!found) return;
    held = found;
    heldUntil = time + HOLD;
  });

  new MutationObserver(() => {
    readColors();
    draw();
  }).observe(document.body, {attributes: true, attributeFilter: ['class']});
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    start();
  }).observe(canvas);
  document.addEventListener('visibilitychange', start);
  reducedMotion.addEventListener('change', start);

  readColors();
  resize();
  start();
})();

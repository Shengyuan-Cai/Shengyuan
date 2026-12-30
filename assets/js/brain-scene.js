/**
 * Opening scene: a transparent mouse brain with six highlighted components.
 *
 * 1. Together: the components sit in the brain and exchange pulses.
 * 2. Apart:    they move out of the brain and keep interacting.
 * 3. Private:  each one gets a plane with activity of its own.
 * 4. Shared:   each pair of neighbours feeds one plane, where both follow the same path.
 * 5. Global:   all of them feed one plane together.
 *
 * Only scrolling moves through these keyframes: a small scroll goes to the next one,
 * scrolling on to those after it, scrolling up goes back. The page stays at this
 * section until the last keyframe is shown. The brain turns with the mouse, and
 * pointing at a component makes it fire. Colours: --region-* in custom.scss.
 *
 * Shapes: Allen Mouse Brain Common Coordinate Framework (CCFv3), simplified, in
 * assets/media/opening/brain.bin. The file holds seven blocks: the brain,
 * superior colliculus (motor), substantia nigra (reticular part), sensory thalamus,
 * striatum, primary and secondary motor cortex. Each has uint16 counts
 * [vertices, triangles, neurons, 0], int16 vertices, uint16 triangles, int16 neurons.
 */
(function () {
  const stage = document.querySelector('.opening');
  const canvas3d = document.getElementById('opening-brain');
  const canvas2d = document.getElementById('opening-activity');
  const ctx = canvas2d && canvas2d.getContext('2d');
  if (!stage || !ctx) return;

  const TAU = Math.PI * 2;
  const LAST = 4; // number of the last keyframe; the first one is 0
  const SPACING = 100; // px of the page per keyframe; custom.scss holds the section for LAST * SPACING
  const FIRST_SCROLL = 30; // px of scrolling to the first keyframe of a gesture
  const NEXT_SCROLL = 100; // px to every further one
  const TOUCH = 0.6; // fingers move further than wheels
  const PAUSE = 380; // ms that every keyframe gets at least, however fast the scrolling
  const REST = 600; // ms that the last keyframe stays before a gesture that goes on can leave the section
  const GAP = 180; // ms without scrolling after which a new gesture begins
  const COUNT = 6;
  const PAIRS = [0, 1, 2]; // pair p holds the components 2p and 2p + 1
  const TRAIL = 0.78; // share of a full turn that stays visible behind a trajectory
  const YAW = -0.42;
  const PITCH = 0.3;

  // Trajectories in plane coordinates from -1 to 1: one per component, one per pair, and the global one.
  const PRIVATE_PATHS = [
    (t) => [0.62 * Math.cos(t), 0.5 * Math.sin(t) + 0.18 * Math.sin(2 * t + 0.6)],
    (t) => [0.6 * Math.cos(t) + 0.14 * Math.cos(3 * t), 0.6 * Math.sin(t)],
    (t) => [0.66 * Math.cos(t) + 0.12 * Math.cos(2 * t), 0.62 * Math.sin(t)],
    (t) => [0.68 * Math.sin(t + 0.4), 0.56 * Math.cos(t) + 0.14 * Math.cos(2 * t)],
    (t) => [0.7 * Math.sin(t), 0.6 * Math.sin(2 * t)],
    (t) => [0.6 * Math.cos(t) - 0.18 * Math.cos(3 * t), 0.56 * Math.sin(t + 0.5) + 0.14 * Math.sin(2 * t)],
  ];
  const PAIR_PATHS = [
    (t) => [0.7 * Math.cos(t), 0.54 * Math.sin(t) + 0.12 * Math.sin(2 * t + 1)],
    (t) => [0.72 * Math.sin(t), 0.54 * Math.cos(t) - 0.14 * Math.cos(3 * t)],
    (t) => [0.66 * Math.cos(t) + 0.14 * Math.cos(2 * t), 0.56 * Math.sin(t + 0.4)],
  ];
  const globalPath = (t) => [0.74 * Math.cos(t) + 0.12 * Math.cos(2 * t + 1), 0.6 * Math.sin(t) + 0.14 * Math.sin(3 * t)];
  const LINKS = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [0, 3], [2, 5]];
  const speedOf = (i) => 1.45 + 0.17 * ((i * 2) % 5); // private activity
  const pairSpeed = (p) => 1.3 + 0.12 * p;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let colors = {};
  let dark = false;
  let width = 0;
  let height = 0;
  let brain = null; // {x, y, scale}
  let parts = []; // the components
  let pairs = []; // planes of the pairs
  let global = null; // plane of all
  let blocks = null; // shapes from brain.bin
  let gl = null;
  let step = 0; // the keyframe on screen; fractions are transitions
  let target = 0; // the keyframe that scrolling asks for
  let clock = 0; // seconds, for the activity
  let last = 0;
  let frame = 0;
  let reachedAt = -Infinity; // when the target last changed
  let scrolledAt = -Infinity;
  let travel = 0; // px scrolled since then
  let needed = FIRST_SCROLL;
  let force = 0; // size of the latest scroll events; a flick of the trackpad fades out
  let pace = 0; // size of the scrolls over the last fifth of a second
  let gliding = false; // the fingers have left the trackpad and the scroll is running out
  let leaving = false; // this gesture may move the page on
  let visible = true;
  const turn = {yaw: 0, pitch: 0, sway: 1};
  let pointer = null; // the mouse: {x, y} in the section
  const fire = new Array(COUNT).fill(0);
  let hovered = -1;

  const clamp = (v) => Math.min(1, Math.max(0, v));
  const ease = (from, length, t) => {
    const v = clamp((t - from) / length);
    return v * v * v * (v * (6 * v - 15) + 10);
  };
  const mix = (a, b, v) => a + (b - a) * v;

  function readColors() {
    const css = getComputedStyle(document.body);
    const get = (name) => css.getPropertyValue(name).trim();
    dark = document.body.classList.contains('dark');
    colors = {
      ink: get('--scene-ink'),
      paper: get('--scene-paper'),
      brain: get('--region-brain'),
      neuron: get('--region-neuron'),
      global: get('--region-global'),
      pairs: PAIRS.map((p) => get(`--region-pair-${p + 1}`)),
      parts: Array.from({length: COUNT}, (_, i) => get(`--region-${i + 1}`)),
    };
  }
  const rgb = (text) => text.split(',').map((v) => parseFloat(v) / 255);

  /* ---------- Shapes and WebGL ---------- */

  function parse(buffer) {
    const list = [];
    let at = 0;
    while (at < buffer.byteLength) {
      const [nv, nt, nn] = new Uint16Array(buffer, at, 4);
      at += 8;
      const read = (n) => {
        const values = Float32Array.from(new Int16Array(buffer, at, n * 3), (v) => v / 30000);
        at += n * 6;
        return values;
      };
      const vertices = read(nv);
      const triangles = new Uint16Array(buffer.slice(at, at + nt * 6));
      at += nt * 6;
      list.push({vertices, triangles, neurons: read(nn)});
    }
    return list;
  }

  function addNormals(block) {
    const {vertices: v, triangles: f} = block;
    const n = new Float32Array(v.length);
    for (let i = 0; i < f.length; i += 3) {
      const [a, b, c] = [f[i] * 3, f[i + 1] * 3, f[i + 2] * 3];
      const p = [v[b] - v[a], v[b + 1] - v[a + 1], v[b + 2] - v[a + 2]];
      const q = [v[c] - v[a], v[c + 1] - v[a + 1], v[c + 2] - v[a + 2]];
      const m = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
      [a, b, c].forEach((k) => m.forEach((value, j) => (n[k + j] += value)));
    }
    block.normals = n;
  }

  // Centre and radius of a component, so that it can turn around itself.
  function addCentre(block) {
    const min = [9, 9, 9];
    const max = [-9, -9, -9];
    block.vertices.forEach((v, i) => {
      min[i % 3] = Math.min(min[i % 3], v);
      max[i % 3] = Math.max(max[i % 3], v);
    });
    block.centre = min.map((v, i) => (v + max[i]) / 2);
    block.radius = Math.hypot(max[0] - min[0], max[1] - min[1]) / 2;
  }

  function setUpGl() {
    const g = canvas3d.getContext('webgl', {alpha: true, antialias: true, premultipliedAlpha: true});
    if (!g) return null;
    const compile = (type, source) => {
      const shader = g.createShader(type);
      g.shaderSource(shader, source);
      g.compileShader(shader);
      return shader;
    };
    const program = g.createProgram();
    g.attachShader(program, compile(g.VERTEX_SHADER, `
      attribute vec3 position; attribute vec3 normal;
      uniform mat3 turn; uniform vec3 centre; uniform vec2 at; uniform float size; uniform vec2 view;
      varying vec3 n; varying float depth;
      void main() {
        vec3 p = turn * (position - centre) * size;
        n = turn * normal;
        depth = p.z / size;
        gl_Position = vec4((at.x + p.x) / view.x * 2.0 - 1.0, 1.0 - (at.y - p.y) / view.y * 2.0, -p.z / 4000.0, 1.0);
      }`));
    g.attachShader(program, compile(g.FRAGMENT_SHADER, `
      precision mediump float;
      uniform vec3 color; uniform float opacity; uniform float glass; uniform float glow;
      varying vec3 n; varying float depth;
      void main() {
        vec3 m = normalize(n);
        float facing = abs(m.z);
        float rim = pow(1.0 - facing, 2.4);
        if (glass > 0.5) {
          // Transparent shell: only the edges and folds are visible.
          float a = opacity * (0.035 + 0.62 * rim) * (0.72 + 0.28 * smoothstep(-0.8, 0.8, depth));
          gl_FragColor = vec4(color * a, a);
        } else {
          m *= sign(m.z);
          float light = 0.78 + 0.26 * max(0.0, dot(m, normalize(vec3(-0.4, 0.75, 0.55))));
          vec3 c = mix(color * light, vec3(1.0), 0.16 * rim + 0.12 * glow);
          gl_FragColor = vec4(c * opacity, opacity);
        }
      }`));
    g.linkProgram(program);
    if (!g.getProgramParameter(program, g.LINK_STATUS)) return null;
    g.useProgram(program);
    const names = ['turn', 'centre', 'at', 'size', 'view', 'color', 'opacity', 'glass', 'glow'];
    const uniforms = {};
    names.forEach((name) => (uniforms[name] = g.getUniformLocation(program, name)));
    blocks.forEach((block) => {
      const buffer = (type, data) => {
        const b = g.createBuffer();
        g.bindBuffer(type, b);
        g.bufferData(type, data, g.STATIC_DRAW);
        return b;
      };
      block.buffers = [
        buffer(g.ARRAY_BUFFER, block.vertices),
        buffer(g.ARRAY_BUFFER, block.normals),
        buffer(g.ELEMENT_ARRAY_BUFFER, block.triangles),
      ];
    });
    const locations = ['position', 'normal'].map((name) => g.getAttribLocation(program, name));
    locations.forEach((l) => g.enableVertexAttribArray(l));
    g.enable(g.BLEND);
    g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    return {g, uniforms, locations};
  }

  function drawShape(block, matrix, at, size, color, opacity, glass, glow) {
    if (opacity < 0.01) return;
    const {g, uniforms: u, locations} = gl;
    block.buffers.slice(0, 2).forEach((buffer, i) => {
      g.bindBuffer(g.ARRAY_BUFFER, buffer);
      g.vertexAttribPointer(locations[i], 3, g.FLOAT, false, 0, 0);
    });
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, block.buffers[2]);
    g.uniformMatrix3fv(u.turn, false, matrix);
    g.uniform3fv(u.centre, block.centre);
    g.uniform2f(u.at, at[0], at[1]);
    g.uniform1f(u.size, size);
    g.uniform2f(u.view, width, height);
    g.uniform3fv(u.color, rgb(color));
    g.uniform1f(u.opacity, opacity);
    g.uniform1f(u.glass, glass ? 1 : 0);
    g.uniform1f(u.glow, glow);
    g.drawElements(g.TRIANGLES, block.triangles.length, g.UNSIGNED_SHORT, 0);
  }

  // Column-major rotation: around the vertical axis, then towards the viewer.
  function rotation(yaw, pitch) {
    const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
    return [cy, sp * sy, -cp * sy, 0, cp, sp, sy, -sp * cy, cp * cy];
  }
  const apply = (m, x, y, z) => [m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z];

  /* ---------- Layout ---------- */

  function layout() {
    const small = width < 768;
    const gap = small ? width * 0.325 : Math.min(width * 0.31, height * 0.74); // between the pairs
    const size = small ? Math.min(width * 0.066, height * 0.05) : Math.min(width * 0.052, height * 0.098);
    const planeWidth = small ? width * 0.135 : Math.min(width * 0.108, height * 0.2);
    const pairWidth = small ? width * 0.27 : Math.min(width * 0.19, height * 0.36);
    const globalWidth = small ? width * 0.7 : Math.min(width * 0.4, height * 0.78);
    const plane = (x, y, w, flat) => ({x, y, w, h: w * flat, skew: -w * flat * 0.32});
    brain = {x: width / 2, y: height * (small ? 0.27 : 0.31), scale: Math.min(width * 0.44, height * (small ? 0.36 : 0.42))};
    parts = Array.from({length: COUNT}, (_, i) => {
      const x = width / 2 + (Math.floor(i / 2) - 1) * gap + (i % 2 ? 1 : -1) * gap * 0.24;
      return {x, y: height * (small ? 0.115 : 0.135), size: size * [0.8, 0.72, 0.8, 1, 1, 1][i], plane: plane(x, height * (small ? 0.235 : 0.302), planeWidth, 0.4)};
    });
    pairs = PAIRS.map((p) => plane(width / 2 + (p - 1) * gap, height * (small ? 0.345 : 0.43), pairWidth, 0.25));
    global = plane(width / 2, height * (small ? 0.475 : 0.566), globalWidth, small ? 0.22 : 0.165);
  }

  const onPlane = (p, u, v) => [p.x + (u * p.w) / 2 + v * p.skew, p.y - (v * p.h) / 2];

  /* ---------- Drawing ---------- */

  // `unfolded` is how far the plane has opened, `on` how strongly it shows.
  function drawPlane(p, color, on, unfolded) {
    if (on < 0.01) return;
    const open = {...p, w: p.w * mix(0.6, 1, unfolded), h: p.h * mix(0.3, 1, unfolded)};
    ctx.beginPath();
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, v]) => ctx.lineTo(...onPlane(open, u, v)));
    ctx.closePath();
    ctx.fillStyle = `rgba(${color}, ${0.1 * on})`;
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = `rgba(${color}, ${0.7 * on})`;
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.strokeStyle = `rgba(${color}, ${0.16 * on})`;
    [-0.5, 0, 0.5].forEach((g) => {
      ctx.beginPath();
      ctx.moveTo(...onPlane(open, g, -1));
      ctx.lineTo(...onPlane(open, g, 1));
      ctx.moveTo(...onPlane(open, -1, g));
      ctx.lineTo(...onPlane(open, 1, g));
      ctx.stroke();
    });
  }

  function drawTrajectory(p, path, now, color, on, lineWidth) {
    if (on < 0.01) return;
    const steps = Math.round(Math.min(30, 10 + p.w / 16)); // fewer pieces on small planes
    const at = (t) => onPlane(p, ...path(t));
    ctx.lineWidth = lineWidth;
    for (let i = 0; i < steps; i++) {
      ctx.strokeStyle = `rgba(${color}, ${on * ((i + 1) / steps) ** 1.4})`;
      ctx.beginPath();
      ctx.moveTo(...at(now - TRAIL * TAU * (1 - i / steps)));
      ctx.lineTo(...at(now - TRAIL * TAU * (1 - (i + 1) / steps)));
      ctx.stroke();
    }
    dot(...at(now), lineWidth * 1.7, color, on);
  }

  function dot(x, y, radius, color, alpha) {
    ctx.fillStyle = `rgba(${color}, ${0.2 * alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, radius * 2.4, 0, TAU);
    ctx.fill();
    ctx.fillStyle = `rgba(${color}, ${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
  }

  // A curve with pulses that run along it.
  function drawRoute([a, b, c], color, line, pulses, speed, offset) {
    const at = (s) => {
      const q = 1 - s;
      return [q * q * a[0] + 2 * q * s * b[0] + s * s * c[0], q * q * a[1] + 2 * q * s * b[1] + s * s * c[1]];
    };
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = `rgba(${color}, ${line})`;
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.quadraticCurveTo(...b, ...c);
    ctx.stroke();
    if (pulses < 0.02) return;
    for (let j = 0; j < 2; j++) {
      const s = (clock * speed + j / 2 + offset) % 1;
      const alpha = pulses * Math.sin(Math.PI * s);
      dot(...at(s), 2.2, color, alpha);
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = `rgba(${color}, ${0.45 * alpha})`;
      ctx.beginPath();
      ctx.moveTo(...at(Math.max(0, s - 0.07)));
      ctx.lineTo(...at(s));
      ctx.stroke();
    }
  }

  function draw() {
    if (!brain) return;
    const apart = ease(0, 1, step);
    const own = ease(1, 1, step);
    const paired = ease(2, 1, step);
    const all = ease(3, 1, step);
    const ownOn = own * mix(1, 0.55, paired) * mix(1, 0.6, all);
    const pairedOn = paired * mix(1, 0.55, all);

    const sway = reducedMotion.matches ? 0 : Math.sin(clock * 0.35) * 0.2 * turn.sway;
    const matrix = rotation(YAW + sway + turn.yaw, PITCH + turn.pitch);
    const shell = mix(1, 0.22, apart) * mix(1, 0.45, own);

    ctx.clearRect(0, 0, width, height);
    if (gl) {
      const {g} = gl;
      g.viewport(0, 0, canvas3d.width, canvas3d.height);
      g.clearColor(0, 0, 0, 0);
      g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    }

    // Where every component is now: in the brain, or at its own place.
    const now = parts.map((part, i) => {
      if (!blocks) return {x: part.x, y: part.y, scale: part.size, matrix};
      const block = blocks[i + 1];
      const [dx, dy] = apply(matrix, ...block.centre);
      const own = rotation(YAW + sway * 1.6 + turn.yaw + (i - 2.5) * 0.12 * apart, PITCH + turn.pitch);
      const lift = Math.sin(apart * Math.PI) * height * 0.03;
      return {
        x: mix(brain.x + dx * brain.scale, part.x, apart),
        y: mix(brain.y - dy * brain.scale, part.y, apart) - lift,
        scale: mix(brain.scale, part.size / block.radius, apart),
        matrix: own,
      };
    });

    if (gl) {
      const {g} = gl;
      g.enable(g.DEPTH_TEST);
      parts.forEach((_, i) => {
        const p = now[i];
        drawShape(blocks[i + 1], p.matrix, [p.x, p.y], p.scale, colors.parts[i], mix(0.86, 0.95, apart), false, fire[i]);
      });
      g.disable(g.DEPTH_TEST);
      drawShape(blocks[0], matrix, [brain.x, brain.y], brain.scale, colors.brain, shell, true, 0);
    }

    // Neurons all over the brain, blinking now and then.
    if (blocks) {
      const cells = blocks[0].neurons;
      for (let i = 0; i < cells.length; i += 3) {
        const [x, y] = apply(matrix, cells[i], cells[i + 1], cells[i + 2]);
        const blink = Math.max(0, Math.sin(clock * (0.7 + (i % 7) * 0.13) + i * 1.7)) ** 6;
        ctx.fillStyle = `rgba(${colors.ink}, ${shell * (0.14 + 0.5 * blink)})`;
        ctx.beginPath();
        ctx.arc(brain.x + x * brain.scale, brain.y - y * brain.scale, 1.1 + 1.1 * blink, 0, TAU);
        ctx.fill();
      }
    }

    // The components talk to one another all the time.
    LINKS.forEach(([i, j], k) => {
      const [a, b] = [now[i], now[j]];
      const far = j - i > 1;
      const reach = (far ? -0.2 : -0.075) * (width < 768 ? 0.6 : 1);
      const bow = mix(-0.2 * brain.scale, reach * height, apart);
      const middle = [(a.x + b.x) / 2, (a.y + b.y) / 2 + bow];
      const burst = Math.max(fire[i], fire[j]);
      const calm = mix(1, 0.4, own);
      drawRoute([[a.x, a.y], middle, [b.x, b.y]], colors.parts[i], (0.26 + 0.3 * burst) * calm, Math.min(1, 0.75 * calm + burst), 0.36, k * 0.21);
      drawRoute([[b.x, b.y], middle, [a.x, a.y]], colors.parts[j], 0, Math.min(1, 0.75 * calm + burst), 0.3, k * 0.17 + 0.25);
    });

    // From the components to the plane of their pair, and from the pairs to the global plane.
    if (paired > 0.01) {
      parts.forEach((part, i) => {
        const p = pairs[Math.floor(i / 2)];
        const end = onPlane(p, (i % 2 ? 1 : -1) * 0.1, 1);
        drawRoute([[now[i].x, now[i].y], [mix(part.x, end[0], 0.92), mix(part.y, end[1], 0.22)], end], colors.parts[i], 0.45 * pairedOn, pairedOn, 0.42, i * 0.13);
      });
    }
    if (all > 0.01) {
      pairs.forEach((p, k) => {
        const [from, to] = [onPlane(p, 0, -1), onPlane(global, (k - 1) * 0.6, 1)];
        drawRoute([from, [from[0], mix(from[1], to[1], 0.7)], to], colors.pairs[k], 0.5 * all, all, 0.46, k * 0.17);
      });
    }

    parts.forEach((part, i) => {
      if (own < 0.01) return;
      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(${colors.parts[i]}, ${0.5 * ownOn})`;
      ctx.beginPath();
      ctx.moveTo(part.x, part.y + part.size * 0.9);
      ctx.lineTo(part.x, part.plane.y - part.plane.h / 2);
      ctx.stroke();
      drawPlane(part.plane, colors.parts[i], ownOn, own);
      drawTrajectory(part.plane, PRIVATE_PATHS[i], clock * speedOf(i) + i * 2, colors.parts[i], ownOn, 1.6);
    });

    // The activity of the members follows the same path, a little apart from each other.
    const drawTogether = (p, path, members, on, speed, distance) =>
      members.forEach((i, k) => {
        const scale = 1 + (k - (members.length - 1) / 2) * distance;
        drawTrajectory(p, (s) => path(s).map((v) => v * scale), clock * speed, colors.parts[i], on, 1.7);
      });
    pairs.forEach((p, k) => {
      drawPlane(p, colors.pairs[k], pairedOn, paired);
      drawTogether(p, PAIR_PATHS[k], [2 * k, 2 * k + 1], pairedOn, pairSpeed(k), 0.11);
    });
    drawPlane(global, colors.global, all, all);
    drawTogether(global, globalPath, parts.map((_, i) => i), all, 1.2, 0.045);

    // Neurons of the components: driven by their own, the pair's and the global activity.
    if (blocks) {
      parts.forEach((_, i) => {
        const {neurons, centre} = blocks[i + 1];
        for (let k = 0; k < neurons.length; k += 3) {
          const p = apply(now[i].matrix, neurons[k] - centre[0], neurons[k + 1] - centre[1], neurons[k + 2] - centre[2]);
          const phase = k * 2.399;
          const alone = Math.max(0, Math.cos(clock * speedOf(i) + i * 2 - phase)) ** 3;
          const joint = Math.max(0, Math.cos(clock * pairSpeed(Math.floor(i / 2)) - phase)) ** 3;
          const together = Math.max(0, Math.cos(clock * 1.2 - phase)) ** 3;
          const active = Math.min(1, mix(mix(alone, joint, paired), together, all) + fire[i] * 0.8);
          const [x, y] = [now[i].x + p[0] * now[i].scale, now[i].y - p[1] * now[i].scale];
          ctx.fillStyle = `rgba(${colors.neuron}, ${0.25 + 0.65 * active})`;
          ctx.beginPath();
          ctx.arc(x, y, 0.9 + 1.1 * active, 0, TAU);
          ctx.fill();
          if (active > 0.5) {
            ctx.fillStyle = `rgba(${colors.neuron}, ${0.16 * active})`;
            ctx.beginPath();
            ctx.arc(x, y, 4.4 * active, 0, TAU);
            ctx.fill();
          }
        }
      });
    }
    parts.now = now;
  }

  /* ---------- Time and interaction ---------- */

  const keyframeAt = (y) => Math.min(LAST, Math.max(0, Math.round(y / SPACING)));

  function goTo(n) {
    if (n === target) return;
    target = n;
    reachedAt = performance.now();
  }

  // Scrolling by d pixels (positive is down) while the page is held at this section.
  // Returns whether the scroll was used here; otherwise the page may move.
  function scrolled(d) {
    const at = performance.now();
    const size = Math.abs(d);
    const isNew = at - scrolledAt > GAP || size > 2 * force + 8; // a pause, or a new push
    const paused = at - scrolledAt > GAP;
    const before = paused ? size : pace;
    pace = before + (size - before) * (1 - Math.exp((scrolledAt - at) / 200));
    scrolledAt = at;
    force = isNew ? size : Math.max(size, force * 0.9);
    if ((isNew && Math.abs(travel) < needed) || d * travel < 0) {
      travel = 0;
      needed = FIRST_SCROLL;
    }
    if (paused || d < 0) gliding = leaving = false;
    if (size < 0.8 * before) gliding = true;
    if (d > 0 && target === LAST) {
      // The page moves on with a new push, also one during the glide of the push before,
      // or when the fingers simply keep going. Only the glide itself is used up here.
      const pushed = gliding && size > 1.3 * before + 3;
      const goesOn = at - reachedAt > REST && size >= 4 && size > 0.8 * before;
      leaving = leaving || paused || pushed || goesOn;
      return !leaving;
    }
    if (d < 0 && target === 0) return !isNew && window.scrollY > 0;
    travel = Math.sign(d) * Math.min(needed + NEXT_SCROLL, Math.abs(travel + d));
    advance(at);
    return true;
  }

  // The next keyframe, when enough was scrolled and the one before had its time
  function advance(at) {
    if (Math.abs(travel) < needed || at - reachedAt < PAUSE) return;
    const way = Math.sign(travel);
    travel -= way * needed;
    needed = NEXT_SCROLL;
    goTo(Math.min(LAST, Math.max(0, target + way)));
    if (target === 0 || target === LAST) travel = 0;
    window.scrollTo({top: target * SPACING, behavior: 'instant'});
  }

  // Whether scrolling by d belongs to this section rather than to the page
  function isHeld(d) {
    const y = window.scrollY;
    return brain && !reducedMotion.matches && (d > 0 ? y <= LAST * SPACING : y > 0 && y <= LAST * SPACING);
  }

  function loop(at) {
    const dt = Math.max(0, Math.min(at - last, 250)) / 1000;
    last = at;
    clock += dt;
    advance(at);
    const way = target - step;
    step += Math.sign(way) * Math.min(Math.abs(way), dt * Math.max(1.5, 2.5 * Math.abs(way)));
    // The side under the mouse follows it closely; without the mouse the brain turns back slowly.
    const follow = 1 - Math.exp(-dt * (pointer ? 16 : 2.5));
    const toYaw = pointer ? 1.4 * Math.tanh((pointer.x - brain.x) / (brain.scale * 0.75)) : 0;
    const down = pointer ? Math.tanh((pointer.y - brain.y) / (brain.scale * 0.6)) : 0;
    const toPitch = down * (down > 0 ? 0.22 : 0.8); // less downwards, to stay clear of the menu and the name
    turn.yaw += (toYaw - turn.yaw) * follow;
    turn.pitch += (toPitch - turn.pitch) * follow;
    turn.sway += ((pointer ? 0 : 1) - turn.sway) * follow;
    hovered = pointer && parts.now ? parts.now.findIndex((p, i) => Math.hypot(p.x - pointer.x, p.y - pointer.y) < parts[i].size * 1.1) : -1;
    fire.forEach((v, i) => (fire[i] = i === hovered ? Math.min(1, v + dt * 5) : v * Math.exp(-dt * 2.2)));
    draw();
    frame = requestAnimationFrame(loop);
  }

  function start() {
    cancelAnimationFrame(frame);
    if (!width) return;
    if (reducedMotion.matches) {
      step = LAST;
      clock = 3;
      draw();
    } else if (visible && !document.hidden) {
      last = performance.now();
      frame = requestAnimationFrame(loop);
    }
  }

  function resize() {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h || (w === width && h === height)) return;
    width = w;
    height = h;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    [[canvas2d, ratio], [canvas3d, Math.min(ratio, 1.5)]].forEach(([c, r]) => {
      c.width = Math.round(w * r);
      c.height = Math.round(h * r);
    });
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    layout();
    draw();
  }

  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const box = stage.getBoundingClientRect();
    pointer = {x: e.clientX - box.left, y: e.clientY - box.top};
  });
  stage.addEventListener('pointerleave', () => {
    pointer = null;
  });
  const onWheel = (e) => {
    if (e.ctrlKey || !e.cancelable || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return;
    if (e.target.closest('dialog, .navbar-collapse') || !isHeld(e.deltaY)) return;
    if (scrolled(e.deltaY * (e.deltaMode ? 33 : 1))) e.preventDefault();
  };

  // Touch: the first movement decides whether the whole swipe belongs to this section.
  let swipe = null; // {x, y, held}
  window.addEventListener('touchstart', (e) => {
    const {clientX: x, clientY: y} = e.touches[0];
    swipe = e.touches.length === 1 && !e.target.closest('dialog, .navbar-collapse') ? {x, y, held: null} : null;
    travel = 0;
    needed = FIRST_SCROLL;
  }, {passive: true});
  const onTouchMove = (e) => {
    if (!swipe) return;
    const {clientX: x, clientY: y} = e.touches[0];
    const d = swipe.y - y;
    if (swipe.held === null) {
      if (!d && x === swipe.x) return;
      const leaves = d > 0 ? target === LAST : target === 0;
      swipe.held = e.cancelable && Math.abs(d) >= Math.abs(x - swipe.x) && isHeld(d) && !leaves;
    }
    if (!swipe.held) return;
    e.preventDefault();
    scrolledAt = performance.now(); // a finger that rests is still the same swipe
    if (d) scrolled(d * TOUCH);
    swipe.y = y;
  };

  // The browser has to wait for these two before it scrolls, so they are only there near this section.
  let listening = false;
  function listen() {
    const near = window.scrollY <= LAST * SPACING + 200;
    if (near === listening) return;
    listening = near;
    const change = near ? 'addEventListener' : 'removeEventListener';
    window[change]('wheel', onWheel, {passive: false});
    window[change]('touchmove', onTouchMove, {passive: false});
  }

  // Everything else that scrolls (keys, scroll bar, links, coming back from below)
  const follow = () => {
    if (window.scrollY > LAST * SPACING) travel = 0;
    goTo(keyframeAt(window.scrollY));
    listen();
  };
  window.addEventListener('scroll', follow, {passive: true});
  follow();
  step = target;

  new MutationObserver(() => {
    readColors();
    draw();
  }).observe(document.body, {attributes: true, attributeFilter: ['class']});
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    start();
  }).observe(stage);
  document.addEventListener('visibilitychange', start);
  reducedMotion.addEventListener('change', start);

  readColors();
  fetch(stage.dataset.brain)
    .then((response) => (response.ok ? response.arrayBuffer() : Promise.reject(response.status)))
    .then((buffer) => {
      blocks = parse(buffer);
      blocks.forEach((block, i) => {
        addNormals(block);
        addCentre(block);
        if (i === 0) block.centre = [0, 0, 0];
      });
      gl = setUpGl();
    })
    .catch((error) => console.warn('Brain shapes not available:', error))
    .finally(() => {
      resize();
      start();
    });
})();

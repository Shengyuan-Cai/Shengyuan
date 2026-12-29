/**
 * Opening scene: a transparent mouse brain with three highlighted components.
 *
 * 1. Together: the components sit in the brain and exchange pulses.
 * 2. Apart:    they move out of the brain and keep interacting.
 * 3. Private:  each one gets a plane with activity of its own.
 * 4. Shared:   all of them feed one plane, where their activity follows the same path.
 *
 * Moving the mouse turns the brain, pointing at a component makes it fire and a
 * click goes to the next step. Colours: --scene-* in custom.scss.
 *
 * Shapes: Allen Mouse Brain Common Coordinate Framework (CCFv3), simplified, in
 * assets/media/opening/brain.bin. The file holds four blocks (brain, sensory
 * thalamus, primary and secondary motor cortex), each with uint16 counts
 * [vertices, triangles, neurons, 0], int16 vertices, uint16 triangles, int16 neurons.
 */
(function () {
  const stage = document.querySelector('.opening');
  const canvas3d = document.getElementById('opening-brain');
  const canvas2d = document.getElementById('opening-activity');
  const ctx = canvas2d && canvas2d.getContext('2d');
  if (!stage || !ctx) return;

  const TAU = Math.PI * 2;
  // Start of each step and length of the loop, in seconds.
  const STEPS = {together: 0, apart: 3.4, private: 5.8, shared: 10, back: 15.6, end: 18.2};
  const TRAIL = 0.78; // share of a full turn that stays visible behind a trajectory
  const YAW = -0.42;
  const PITCH = 0.3;

  // Trajectories in plane coordinates from -1 to 1: one per component, and the shared one.
  const PRIVATE_PATHS = [
    (t) => [0.66 * Math.cos(t) + 0.12 * Math.cos(2 * t), 0.62 * Math.sin(t)],
    (t) => [0.7 * Math.sin(t), 0.6 * Math.sin(2 * t)],
    (t) => [0.6 * Math.cos(t) - 0.18 * Math.cos(3 * t), 0.56 * Math.sin(t + 0.5) + 0.14 * Math.sin(2 * t)],
  ];
  const sharedPath = (t) => [0.74 * Math.cos(t) + 0.12 * Math.cos(2 * t + 1), 0.6 * Math.sin(t) + 0.14 * Math.sin(3 * t)];
  const LINKS = [[0, 1], [1, 2], [2, 0]];

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let colors = {};
  let dark = false;
  let width = 0;
  let height = 0;
  let brain = null; // {x, y, scale}
  let parts = []; // the three components
  let shared = null;
  let blocks = null; // shapes from brain.bin
  let gl = null;
  let time = 0;
  let clock = 0; // like time, but never jumps
  let last = 0;
  let frame = 0;
  let visible = true;
  const turn = {yaw: 0, pitch: 0, toYaw: 0, toPitch: 0};
  const fire = [0, 0, 0];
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
      shared: get('--scene-global'),
      parts: [get('--scene-thalamus'), get('--scene-motor-1'), get('--scene-motor-2')],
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
          float light = 0.62 + 0.42 * max(0.0, dot(m, normalize(vec3(-0.4, 0.75, 0.55))));
          vec3 c = mix(color * light, vec3(1.0), 0.28 * rim + 0.16 * glow);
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
    const size = small ? Math.min(width * 0.12, height * 0.075) : Math.min(width * 0.075, height * 0.125);
    const span = small ? 0.33 : Math.min(0.31, (height * 0.62) / width);
    const planeWidth = small ? width * 0.26 : Math.min(width * 0.15, height * 0.26);
    const plane = (x, y, w, h, skew) => ({x, y, w, h, skew});
    brain = {x: width / 2, y: height * (small ? 0.25 : 0.3), scale: Math.min(width * 0.44, height * (small ? 0.36 : 0.42))};
    parts = [0, 1, 2].map((i) => {
      const x = width / 2 + (i - 1) * span * width;
      return {x, y: height * (small ? 0.12 : 0.145), size: size * [0.72, 1, 1][i], plane: plane(x, height * (small ? 0.255 : 0.325), planeWidth, planeWidth * 0.42, -planeWidth * 0.13)};
    });
    const w = small ? width * 0.7 : Math.min(width * 0.4, height * 0.72);
    shared = plane(width / 2, height * (small ? 0.42 : 0.53), w, w * 0.25, -w * 0.09);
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
    const steps = 36;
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
      for (let k = 0; k < 7; k++) dot(...at(Math.max(0, s - k * 0.012)), 2.3 - k * 0.24, color, alpha * (1 - k / 7));
    }
  }

  function draw() {
    if (!brain) return;
    const t = time;
    const gone = ease(STEPS.back, 2.2, t);
    const apart = ease(STEPS.apart, 2.4, t) * (1 - gone);
    const own = ease(STEPS.private, 1.1, t) * (1 - ease(STEPS.back - 0.5, 0.9, t));
    const common = ease(STEPS.shared, 1.6, t) * (1 - ease(STEPS.back - 0.3, 1, t));
    const ownOn = own * mix(1, 0.35, common);

    const sway = reducedMotion.matches ? 0 : Math.sin(clock * 0.35) * 0.2;
    const matrix = rotation(YAW + sway + turn.yaw, PITCH + turn.pitch);
    const shell = mix(1, 0.22, apart) * mix(1, 0.5, Math.max(own, common));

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
      const own = rotation(YAW + sway * 1.6 + turn.yaw * 1.4 + (i - 1) * 0.25 * apart, PITCH + turn.pitch);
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
      drawShape(blocks[0], matrix, [brain.x, brain.y], brain.scale, dark ? '205, 220, 240' : '84, 98, 118', shell, true, 0);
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
      const reach = (k === 2 ? -0.24 : -0.1) * (width < 768 ? 0.6 : 1);
      const bow = mix(-0.22 * brain.scale, reach * height * (k === 2 ? 1 : 0.8), apart);
      const middle = [(a.x + b.x) / 2, (a.y + b.y) / 2 + bow];
      const burst = Math.max(fire[i], fire[j]);
      const calm = mix(1, 0.45, own);
      drawRoute([[a.x, a.y], middle, [b.x, b.y]], colors.parts[i], (0.32 + 0.3 * burst) * calm, Math.min(1, 0.9 * calm + burst), 0.42, k * 0.21);
      drawRoute([[b.x, b.y], middle, [a.x, a.y]], colors.parts[j], 0, Math.min(1, 0.9 * calm + burst), 0.36, k * 0.17 + 0.25);
    });

    // From every component to the shared plane.
    if (common > 0.01) {
      parts.forEach((part, i) => {
        const end = onPlane(shared, (i - 1) * 0.72, 1);
        const route = [[now[i].x, now[i].y], [mix(part.x, end[0], 0.12), mix(part.y, end[1], 0.86)], end];
        drawRoute(route, colors.parts[i], 0.4 * common, common, 0.5, i * 0.13);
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
      drawTrajectory(part.plane, PRIVATE_PATHS[i], clock * (1.5 + 0.35 * i) + i * 2, colors.parts[i], ownOn, 1.8);
    });

    drawPlane(shared, colors.shared, common, common);
    parts.forEach((_, i) => {
      const scale = 1 + (i - 1) * 0.075;
      const path = (s) => sharedPath(s).map((v) => v * scale);
      drawTrajectory(shared, path, clock * 1.25, colors.parts[i], common, 2);
    });

    // Neurons of the components: driven by their own and by the shared activity.
    if (blocks) {
      parts.forEach((_, i) => {
        const {neurons, centre} = blocks[i + 1];
        for (let k = 0; k < neurons.length; k += 3) {
          const p = apply(now[i].matrix, neurons[k] - centre[0], neurons[k + 1] - centre[1], neurons[k + 2] - centre[2]);
          const phase = k * 2.399;
          const alone = Math.max(0, Math.cos(clock * (1.5 + 0.35 * i) + i * 2 - phase)) ** 3;
          const joint = Math.max(0, Math.cos(clock * 1.25 - phase)) ** 3;
          const active = Math.min(1, mix(alone, joint, common) + fire[i] * 0.8);
          const [x, y] = [now[i].x + p[0] * now[i].scale, now[i].y - p[1] * now[i].scale];
          ctx.fillStyle = `rgba(255, 255, 255, ${0.25 + 0.75 * active})`;
          ctx.beginPath();
          ctx.arc(x, y, 1 + 1.5 * active, 0, TAU);
          ctx.fill();
          if (active > 0.5) {
            ctx.fillStyle = `rgba(255, 255, 255, ${0.22 * active})`;
            ctx.beginPath();
            ctx.arc(x, y, 5.5 * active, 0, TAU);
            ctx.fill();
          }
        }
      });
    }
    parts.now = now;
  }

  /* ---------- Time and interaction ---------- */

  function loop(at) {
    const dt = Math.max(0, Math.min(at - last, 50)) / 1000;
    last = at;
    clock += dt;
    time = (time + dt) % STEPS.end;
    const follow = 1 - Math.exp(-dt * 4);
    turn.yaw += (turn.toYaw - turn.yaw) * follow;
    turn.pitch += (turn.toPitch - turn.pitch) * follow;
    fire.forEach((v, i) => (fire[i] = i === hovered ? Math.min(1, v + dt * 5) : v * Math.exp(-dt * 2.2)));
    draw();
    frame = requestAnimationFrame(loop);
  }

  function start() {
    cancelAnimationFrame(frame);
    if (!width) return;
    if (reducedMotion.matches) {
      time = STEPS.back - 1;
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
    if (e.pointerType !== 'mouse' || !parts.now) return;
    const box = stage.getBoundingClientRect();
    const [x, y] = [e.clientX - box.left, e.clientY - box.top];
    turn.toYaw = (x / width - 0.5) * 0.9;
    turn.toPitch = (y / height - 0.4) * 0.5;
    hovered = parts.now.findIndex((p, i) => Math.hypot(p.x - x, p.y - y) < parts[i].size * 1.1);
  });
  stage.addEventListener('pointerleave', () => {
    turn.toYaw = turn.toPitch = 0;
    hovered = -1;
  });
  stage.addEventListener('click', (e) => {
    if (e.target.closest('a') || reducedMotion.matches) return;
    time = [STEPS.apart, STEPS.private, STEPS.shared, STEPS.back].find((s) => s > time) || STEPS.together;
  });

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

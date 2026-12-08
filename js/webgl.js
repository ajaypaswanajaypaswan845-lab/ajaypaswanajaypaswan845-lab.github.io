// V18 WebGL Generative Art Engine — Hero Particle Sculpture, 3D Interactive Thought Space, Composer Ink Shader & Museum Poster Offscreen GLSL
// Strict GPU Discipline: rAF auto-freezes when scrolled out of view or closed; offscreen contexts immediately release VRAM.

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shannonEntropy(str) {
  if (!str) return 0.5;
  const freq = {};
  for (const ch of str) freq[ch] = (freq[ch] || 0) + 1;
  let ent = 0;
  const len = str.length;
  for (const k in freq) {
    const p = freq[k] / len;
    ent -= p * Math.log2(p);
  }
  return Math.max(0.2, Math.min(1, ent / 5.5));
}

function compileShader(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

function createProgram(gl, vsSrc, fsSrc) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

function getThemeColors() {
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  return dark
    ? { bg: [0.071, 0.071, 0.063], ink: [0.898, 0.886, 0.863], accent: [0.831, 0.647, 0.416], dark: 1.0 }
    : { bg: [0.973, 0.965, 0.945], ink: [0.118, 0.114, 0.102], accent: [0.604, 0.420, 0.196], dark: 0.0 };
}

/* ============================================
   1. HERO PARTICLE SCULPTURE (Onformative Curl-Noise Molecular Cloud)
   ============================================ */
export function createHeroSculpture(canvas) {
  if (!canvas) return { setNotes() {}, destroy() {} };
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!gl) return { setNotes() {}, destroy() {} };

  const vsSrc = `
    precision mediump float;
    attribute vec3 aPos;
    attribute float aCluster;
    attribute float aPhase;
    attribute float aFresh;
    uniform float uTime;
    uniform vec2 uMouse;
    uniform float uAspect;
    uniform float uPointScale;
    varying float vFresh;
    varying float vAlpha;

    // Lightweight 3D curl-like flow field
    vec3 flowField(vec3 p, float t) {
      float s1 = sin(p.y * 2.4 + t * 0.42) * cos(p.z * 2.1 - t * 0.31);
      float s2 = cos(p.x * 2.3 - t * 0.37) * sin(p.z * 2.5 + t * 0.29);
      float s3 = sin(p.x * 2.0 + p.y * 2.2 + t * 0.34);
      return vec3(s1, s2, s3) * 0.16;
    }

    void main() {
      vec3 p = aPos;
      float t = uTime + aPhase * 6.2831;
      vec3 curl = flowField(p * 1.4, uTime * 0.85 + aCluster * 0.7);
      p += curl;

      // Gentle orbital breathing
      float ang = uTime * 0.09 + uMouse.x * 0.35;
      float ca = cos(ang), sa = sin(ang);
      vec3 rot = vec3(p.x * ca - p.z * sa, p.y + uMouse.y * 0.12, p.x * sa + p.z * ca);

      float depth = 2.65 - rot.z;
      float persp = 1.65 / max(0.7, depth);
      vec2 screen = vec2(rot.x * persp / uAspect, rot.y * persp);

      gl_Position = vec4(screen, clamp(rot.z * 0.2, -0.9, 0.9), 1.0);
      gl_PointSize = clamp((2.1 + aFresh * 1.35) * persp * uPointScale, 1.6, 5.8);
      vFresh = aFresh;
      vAlpha = clamp((0.36 + 0.52 * smoothstep(2.9, 1.3, depth)) * (0.76 + 0.24 * sin(t * 0.9)), 0.16, 0.88);
    }
  `;

  const fsSrc = `
    precision mediump float;
    uniform vec3 uInk;
    uniform vec3 uAccent;
    varying float vFresh;
    varying float vAlpha;
    void main() {
      vec2 c = gl_PointCoord - 0.5;
      float d = length(c);
      if (d > 0.5) discard;
      float soft = smoothstep(0.5, 0.08, d);
      vec3 col = mix(uInk, uAccent, vFresh * 0.92);
      gl_FragColor = vec4(col, soft * vAlpha);
    }
  `;

  const lineVsSrc = `
    precision mediump float;
    attribute vec3 aPos;
    uniform float uTime;
    uniform vec2 uMouse;
    uniform float uAspect;
    void main() {
      float ang = uTime * 0.09 + uMouse.x * 0.35;
      float ca = cos(ang), sa = sin(ang);
      vec3 rot = vec3(aPos.x * ca - aPos.z * sa, aPos.y + uMouse.y * 0.12, aPos.x * sa + aPos.z * ca);
      float depth = 2.65 - rot.z;
      float persp = 1.65 / max(0.7, depth);
      gl_Position = vec4(rot.x * persp / uAspect, rot.y * persp, 0.0, 1.0);
    }
  `;
  const lineFsSrc = `
    precision mediump float;
    uniform vec3 uAccent;
    void main() {
      gl_FragColor = vec4(uAccent, 0.48);
    }
  `;

  const prog = createProgram(gl, vsSrc, fsSrc);
  const lineProg = createProgram(gl, lineVsSrc, lineFsSrc);
  if (!prog || !lineProg) return { setNotes() {}, destroy() {} };

  const posBuf = gl.createBuffer();
  const clusterBuf = gl.createBuffer();
  const phaseBuf = gl.createBuffer();
  const freshBuf = gl.createBuffer();
  const lineBuf = gl.createBuffer();

  let pointCount = 0;
  let lineVertCount = 0;
  let rafId = null;
  let frozen = false;
  let mouseX = 0, mouseY = 0, targetMX = 0, targetMY = 0;
  let startTime = performance.now();

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  function setNotes(notes = [], linksList = []) {
    const valid = notes.filter((n) => !n._virtual);
    const count = Math.max(1, valid.length);
    const totalParticles = 9600;
    const positions = new Float32Array(totalParticles * 3);
    const clusters = new Float32Array(totalParticles);
    const phases = new Float32Array(totalParticles);
    const freshes = new Float32Array(totalParticles);

    const centers = [];
    for (let i = 0; i < count; i++) {
      const n = valid[i];
      const ang = i * 2.39996 + 0.5;
      const rad = count === 1 ? 0.0 : 0.42 + (i / Math.max(1, count - 1)) * 0.42;
      const cx = Math.cos(ang) * rad * 1.15;
      const cy = Math.sin(ang * 0.85) * 0.34;
      const cz = Math.sin(ang) * rad * 0.72;
      const fresh = n && n.updated_at && (Date.now() - new Date(n.updated_at).getTime()) < 86400000 ? 1.0 : 0.0;
      centers.push({ x: cx, y: cy, z: cz, num: n ? n.number : i + 1, fresh });
    }

    const rand = mulberry32(hashSeed(valid.map((n) => n.number).join(',') || 'hero'));
    for (let i = 0; i < totalParticles; i++) {
      const cIdx = i % centers.length;
      const c = centers[cIdx];
      // Spherical shell + cloud distribution around each note attractor
      const u = rand() * 2 - 1;
      const theta = rand() * Math.PI * 2;
      const r = Math.pow(rand(), 0.58) * (0.36 + (i % 7 === 0 ? 0.38 : 0));
      const s = Math.sqrt(Math.max(0, 1 - u * u));
      positions[i * 3] = c.x + s * Math.cos(theta) * r;
      positions[i * 3 + 1] = c.y + u * r * 0.75;
      positions[i * 3 + 2] = c.z + s * Math.sin(theta) * r;
      clusters[i] = cIdx;
      phases[i] = rand();
      freshes[i] = c.fresh && rand() > 0.74 ? 1.0 : (rand() > 0.95 ? 0.85 : 0.0);
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, clusterBuf);
    gl.bufferData(gl.ARRAY_BUFFER, clusters, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, phaseBuf);
    gl.bufferData(gl.ARRAY_BUFFER, phases, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, freshBuf);
    gl.bufferData(gl.ARRAY_BUFFER, freshes, gl.STATIC_DRAW);
    pointCount = totalParticles;

    // Build luminous arc strands between linked note attractors
    const lineVerts = [];
    const byNum = new Map(centers.map((c) => [c.num, c]));
    linksList.forEach(([aNum, bNum]) => {
      const A = byNum.get(aNum), B = byNum.get(bNum);
      if (!A || !B) return;
      const segs = 20;
      const mx = (A.x + B.x) * 0.5;
      const my = (A.y + B.y) * 0.5 + 0.22;
      const mz = (A.z + B.z) * 0.5;
      for (let s = 0; s < segs; s++) {
        const t0 = s / segs, t1 = (s + 1) / segs;
        const p0x = (1 - t0) * (1 - t0) * A.x + 2 * (1 - t0) * t0 * mx + t0 * t0 * B.x;
        const p0y = (1 - t0) * (1 - t0) * A.y + 2 * (1 - t0) * t0 * my + t0 * t0 * B.y;
        const p0z = (1 - t0) * (1 - t0) * A.z + 2 * (1 - t0) * t0 * mz + t0 * t0 * B.z;
        const p1x = (1 - t1) * (1 - t1) * A.x + 2 * (1 - t1) * t1 * mx + t1 * t1 * B.x;
        const p1y = (1 - t1) * (1 - t1) * A.y + 2 * (1 - t1) * t1 * my + t1 * t1 * B.y;
        const p1z = (1 - t1) * (1 - t1) * A.z + 2 * (1 - t1) * t1 * mz + t1 * t1 * B.z;
        lineVerts.push(p0x, p0y, p0z, p1x, p1y, p1z);
      }
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lineVerts), gl.STATIC_DRAW);
    lineVertCount = lineVerts.length / 3;
    renderOnce();
  }

  function renderOnce() {
    resize();
    const theme = getThemeColors();
    const t = (performance.now() - startTime) * 0.001;
    mouseX += (targetMX - mouseX) * 0.06;
    mouseY += (targetMY - mouseY) * 0.06;

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    const aspect = canvas.width / Math.max(1, canvas.height);

    // Draw citation flow strands
    if (lineVertCount > 0) {
      gl.useProgram(lineProg);
      gl.uniform1f(gl.getUniformLocation(lineProg, 'uTime'), t);
      gl.uniform2f(gl.getUniformLocation(lineProg, 'uMouse'), mouseX, mouseY);
      gl.uniform1f(gl.getUniformLocation(lineProg, 'uAspect'), aspect);
      gl.uniform3fv(gl.getUniformLocation(lineProg, 'uAccent'), theme.accent);
      const lPos = gl.getAttribLocation(lineProg, 'aPos');
      gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
      gl.enableVertexAttribArray(lPos);
      gl.vertexAttribPointer(lPos, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.LINES, 0, lineVertCount);
    }

    // Draw particle cloud
    if (pointCount > 0) {
      gl.useProgram(prog);
      gl.uniform1f(gl.getUniformLocation(prog, 'uTime'), t);
      gl.uniform2f(gl.getUniformLocation(prog, 'uMouse'), mouseX, mouseY);
      gl.uniform1f(gl.getUniformLocation(prog, 'uAspect'), aspect);
      gl.uniform1f(gl.getUniformLocation(prog, 'uPointScale'), Math.min(2, window.devicePixelRatio || 1));
      gl.uniform3fv(gl.getUniformLocation(prog, 'uInk'), theme.ink);
      gl.uniform3fv(gl.getUniformLocation(prog, 'uAccent'), theme.accent);

      const bindAttr = (name, buf, size) => {
        const loc = gl.getAttribLocation(prog, name);
        if (loc < 0) return;
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
      };
      bindAttr('aPos', posBuf, 3);
      bindAttr('aCluster', clusterBuf, 1);
      bindAttr('aPhase', phaseBuf, 1);
      bindAttr('aFresh', freshBuf, 1);
      gl.drawArrays(gl.POINTS, 0, pointCount);
    }
  }

  function loop() {
    if (frozen || document.hidden) { rafId = null; return; }
    renderOnce();
    rafId = requestAnimationFrame(loop);
  }

  function setFrozen(nextFrozen) {
    frozen = Boolean(nextFrozen);
    canvas.classList.toggle('frozen', frozen);
    if (!frozen && !rafId) rafId = requestAnimationFrame(loop);
    if (frozen && rafId) { cancelAnimationFrame(rafId); rafId = null; }
  }

  window.addEventListener('mousemove', (e) => {
    if (frozen) return;
    targetMX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    targetMY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
  }, { passive: true });

  window.addEventListener('resize', () => { if (!frozen) renderOnce(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (rafId) { cancelAnimationFrame(rafId); rafId = null; } }
    else if (!frozen && !rafId) rafId = requestAnimationFrame(loop);
  });

  // Reading Protection: freeze WebGL rAF completely once reader scrolls into #mainFeed
  window.addEventListener('scroll', () => {
    const threshold = Math.max(220, canvas.clientHeight * 0.62);
    setFrozen(window.scrollY > threshold || document.body.classList.contains('stack-open'));
  }, { passive: true });

  rafId = requestAnimationFrame(loop);
  return { setNotes, setFrozen, renderOnce };
}

/* ============================================
   2. FULL-SCREEN 360° 3D INTERACTIVE SCULPTURE SPACE
   ============================================ */
export function createSculptureSpace(canvas, onHoverNote, onSelectNote) {
  if (!canvas) return { open() {}, close() {} };
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true });
  if (!gl) return { open() {}, close() {} };

  const vsSrc = `
    precision mediump float;
    attribute vec3 aPos;
    attribute float aCluster;
    attribute float aPhase;
    uniform float uTime;
    uniform vec2 uRot;
    uniform float uZoom;
    uniform float uAspect;
    uniform float uHoverIdx;
    uniform float uPointScale;
    varying float vHighlight;
    varying float vAlpha;

    void main() {
      float t = uTime * 0.6 + aPhase * 6.2831;
      vec3 p = aPos + vec3(sin(t + aPos.y * 3.0), cos(t + aPos.x * 3.0), sin(t * 0.8)) * 0.032;

      // Rotate Y then X
      float cy = cos(uRot.x), sy = sin(uRot.x);
      vec3 r1 = vec3(p.x * cy - p.z * sy, p.y, p.x * sy + p.z * cy);
      float cx = cos(uRot.y), sx = sin(uRot.y);
      vec3 rot = vec3(r1.x, r1.y * cx - r1.z * sx, r1.y * sx + r1.z * cx);

      float depth = uZoom - rot.z;
      float persp = 1.9 / max(0.55, depth);
      gl_Position = vec4(rot.x * persp / uAspect, rot.y * persp, clamp(rot.z * 0.15, -0.95, 0.95), 1.0);

      float isHov = 1.0 - step(0.5, abs(aCluster - uHoverIdx));
      vHighlight = isHov;
      gl_PointSize = clamp((1.7 + isHov * 1.9) * persp * uPointScale, 1.4, 7.0);
      vAlpha = clamp((0.28 + 0.55 * isHov + 0.25 * smoothstep(3.8, 1.3, depth)), 0.12, 0.92);
    }
  `;
  const fsSrc = `
    precision mediump float;
    uniform vec3 uInk;
    uniform vec3 uAccent;
    varying float vHighlight;
    varying float vAlpha;
    void main() {
      vec2 c = gl_PointCoord - 0.5;
      float d = length(c);
      if (d > 0.5) discard;
      float soft = smoothstep(0.5, 0.06, d);
      vec3 col = mix(uInk, uAccent, vHighlight);
      gl_FragColor = vec4(col, soft * vAlpha);
    }
  `;

  const lineVsSrc = `
    precision mediump float;
    attribute vec3 aPos;
    uniform vec2 uRot;
    uniform float uZoom;
    uniform float uAspect;
    void main() {
      float cy = cos(uRot.x), sy = sin(uRot.x);
      vec3 r1 = vec3(aPos.x * cy - aPos.z * sy, aPos.y, aPos.x * sy + aPos.z * cy);
      float cx = cos(uRot.y), sx = sin(uRot.y);
      vec3 rot = vec3(r1.x, r1.y * cx - r1.z * sx, r1.y * sx + r1.z * cx);
      float depth = uZoom - rot.z;
      float persp = 1.9 / max(0.55, depth);
      gl_Position = vec4(rot.x * persp / uAspect, rot.y * persp, 0.0, 1.0);
    }
  `;
  const lineFsSrc = `
    precision mediump float;
    uniform vec3 uAccent;
    void main() { gl_FragColor = vec4(uAccent, 0.34); }
  `;

  const prog = createProgram(gl, vsSrc, fsSrc);
  const lineProg = createProgram(gl, lineVsSrc, lineFsSrc);
  if (!prog || !lineProg) return { open() {}, close() {} };

  const posBuf = gl.createBuffer();
  const clusterBuf = gl.createBuffer();
  const phaseBuf = gl.createBuffer();
  const lineBuf = gl.createBuffer();

  let active = false;
  let rafId = null;
  let pointCount = 0;
  let lineVertCount = 0;
  let clustersData = [];
  let rotY = 0.4, rotX = 0.18, velY = 0.0025, velX = 0, zoom = 2.85;
  let dragging = false, dragDist = 0, lastX = 0, lastY = 0;
  let hoverIdx = -1;
  let startTime = performance.now();

  function projectCenter(c) {
    const cy = Math.cos(rotY), sy = Math.sin(rotY);
    const r1x = c.x * cy - c.z * sy, r1z = c.x * sy + c.z * cy;
    const cx = Math.cos(rotX), sx = Math.sin(rotX);
    const ry = c.y * cx - r1z * sx, rz = c.y * sx + r1z * cx;
    const depth = zoom - rz;
    const persp = 1.9 / Math.max(0.55, depth);
    const aspect = canvas.width / Math.max(1, canvas.height);
    const ndcX = (r1x * persp) / aspect;
    const ndcY = ry * persp;
    return {
      sx: (ndcX * 0.5 + 0.5) * canvas.clientWidth,
      sy: (-ndcY * 0.5 + 0.5) * canvas.clientHeight,
      depth
    };
  }

  function open(notes = [], linksList = []) {
    const valid = notes.filter((n) => !n._virtual);
    const nCount = Math.max(1, valid.length);
    clustersData = [];
    for (let i = 0; i < nCount; i++) {
      const a = i * 2.39996;
      const r = nCount === 1 ? 0 : 0.58 + (i / Math.max(1, nCount - 1)) * 0.46;
      clustersData.push({
        idx: i,
        note: valid[i],
        x: Math.cos(a) * r,
        y: (i / Math.max(1, nCount - 1) - 0.5) * 0.72,
        z: Math.sin(a) * r
      });
    }

    const total = Math.min(12000, Math.max(4500, nCount * 2200));
    const positions = new Float32Array(total * 3);
    const cIds = new Float32Array(total);
    const phases = new Float32Array(total);
    const rand = mulberry32(hashSeed('space:' + valid.map((x) => x.number).join(',')));

    for (let i = 0; i < total; i++) {
      const c = clustersData[i % clustersData.length];
      const u = rand() * 2 - 1;
      const th = rand() * Math.PI * 2;
      const rad = Math.pow(rand(), 0.55) * 0.28;
      const s = Math.sqrt(Math.max(0, 1 - u * u));
      positions[i * 3] = c.x + s * Math.cos(th) * rad;
      positions[i * 3 + 1] = c.y + u * rad;
      positions[i * 3 + 2] = c.z + s * Math.sin(th) * rad;
      cIds[i] = c.idx;
      phases[i] = rand();
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, clusterBuf);
    gl.bufferData(gl.ARRAY_BUFFER, cIds, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, phaseBuf);
    gl.bufferData(gl.ARRAY_BUFFER, phases, gl.STATIC_DRAW);
    pointCount = total;

    const byNum = new Map(clustersData.map((c) => [c.note.number, c]));
    const lVerts = [];
    linksList.forEach(([aNum, bNum]) => {
      const A = byNum.get(aNum), B = byNum.get(bNum);
      if (!A || !B) return;
      lVerts.push(A.x, A.y, A.z, B.x, B.y, B.z);
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lVerts), gl.STATIC_DRAW);
    lineVertCount = lVerts.length / 3;

    active = true;
    hoverIdx = -1;
    if (onHoverNote) onHoverNote(null);
    if (!rafId) rafId = requestAnimationFrame(loop);
  }

  function close() {
    active = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
  }

  function loop() {
    if (!active) { rafId = null; return; }
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, canvas.width, canvas.height);

    if (!dragging) {
      rotY += velY;
      rotX += velX;
      velY = velY * 0.94 + 0.0022 * 0.06;
      velX *= 0.92;
      rotX = Math.max(-1.1, Math.min(1.1, rotX));
    }

    const theme = getThemeColors();
    const aspect = canvas.width / Math.max(1, canvas.height);
    const t = (performance.now() - startTime) * 0.001;

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    if (lineVertCount > 0) {
      gl.useProgram(lineProg);
      gl.uniform2f(gl.getUniformLocation(lineProg, 'uRot'), rotY, rotX);
      gl.uniform1f(gl.getUniformLocation(lineProg, 'uZoom'), zoom);
      gl.uniform1f(gl.getUniformLocation(lineProg, 'uAspect'), aspect);
      gl.uniform3fv(gl.getUniformLocation(lineProg, 'uAccent'), theme.accent);
      const loc = gl.getAttribLocation(lineProg, 'aPos');
      gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.LINES, 0, lineVertCount);
    }

    gl.useProgram(prog);
    gl.uniform1f(gl.getUniformLocation(prog, 'uTime'), t);
    gl.uniform2f(gl.getUniformLocation(prog, 'uRot'), rotY, rotX);
    gl.uniform1f(gl.getUniformLocation(prog, 'uZoom'), zoom);
    gl.uniform1f(gl.getUniformLocation(prog, 'uAspect'), aspect);
    gl.uniform1f(gl.getUniformLocation(prog, 'uHoverIdx'), hoverIdx);
    gl.uniform1f(gl.getUniformLocation(prog, 'uPointScale'), dpr);
    gl.uniform3fv(gl.getUniformLocation(prog, 'uInk'), theme.ink);
    gl.uniform3fv(gl.getUniformLocation(prog, 'uAccent'), theme.accent);

    const bind = (n, b, s) => {
      const l = gl.getAttribLocation(prog, n);
      if (l < 0) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, s, gl.FLOAT, false, 0, 0);
    };
    bind('aPos', posBuf, 3);
    bind('aCluster', clusterBuf, 1);
    bind('aPhase', phaseBuf, 1);
    gl.drawArrays(gl.POINTS, 0, pointCount);

    rafId = requestAnimationFrame(loop);
  }

  canvas.addEventListener('pointerdown', (e) => {
    dragging = true; dragDist = 0; lastX = e.clientX; lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left, my = e.clientY - rect.top;
    if (dragging) {
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      dragDist += Math.hypot(dx, dy);
      lastX = e.clientX; lastY = e.clientY;
      rotY += dx * 0.0065;
      rotX = Math.max(-1.1, Math.min(1.1, rotX + dy * 0.0055));
      velY = dx * 0.0035;
      velX = dy * 0.0025;
      return;
    }
    // Find nearest 3D nebula cluster to cursor
    let best = -1, bestD = 78;
    for (let i = 0; i < clustersData.length; i++) {
      const p = projectCenter(clustersData[i]);
      const d = Math.hypot(p.sx - mx, p.sy - my);
      if (d < bestD) { bestD = d; best = i; }
    }
    if (best !== hoverIdx) {
      hoverIdx = best;
      if (onHoverNote) onHoverNote(best >= 0 ? clustersData[best].note : null);
    }
  });
  canvas.addEventListener('pointerup', (e) => {
    dragging = false;
    try { canvas.releasePointerCapture(e.pointerId); } catch {}
    if (dragDist < 8 && hoverIdx >= 0 && clustersData[hoverIdx] && onSelectNote) {
      onSelectNote(clustersData[hoverIdx].note);
    }
  });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    zoom = Math.max(1.75, Math.min(4.6, zoom + e.deltaY * 0.0018));
  }, { passive: false });

  return { open, close };
}

/* ============================================
   3. COMPOSER REAL-TIME GLSL FLUID INK RITUAL
   ============================================ */
export function createComposerInkShader(canvas) {
  if (!canvas) return { start() {}, stop() {}, pulse() {} };
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) return { start() {}, stop() {}, pulse() {} };

  const vsSrc = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }
  `;
  const fsSrc = `
    precision mediump float;
    varying vec2 vUv;
    uniform float uTime;
    uniform float uEnergy;
    uniform float uSeed;
    uniform float uDensity;
    uniform vec3 uInk;
    uniform vec3 uAccent;

    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                 mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
    }
    float fbm(vec2 p) {
      float v = 0.0, a = 0.5;
      for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.02 + vec2(1.7, 9.2); a *= 0.5; }
      return v;
    }

    void main() {
      vec2 p = (vUv - 0.5) * 2.4 + vec2(uSeed * 0.13, uSeed * 0.07);
      float t = uTime * (0.14 + uEnergy * 0.25);
      vec2 q = vec2(fbm(p + vec2(t, -t * 0.6)), fbm(p + vec2(5.2, 1.3) - t * 0.4));
      float f = fbm(p + (1.6 + uEnergy * 1.4) * q);
      float contour = smoothstep(0.42, 0.46, f) - smoothstep(0.48, 0.52, f);
      float bloom = smoothstep(0.35, 0.85, f) * (0.12 + uDensity * 0.18 + uEnergy * 0.22);
      vec3 col = mix(uInk, uAccent, smoothstep(0.45, 0.78, f));
      float vignette = smoothstep(1.35, 0.25, length(vUv - 0.5));
      gl_FragColor = vec4(col, (bloom + contour * 0.24) * vignette);
    }
  `;

  const prog = createProgram(gl, vsSrc, fsSrc);
  if (!prog) return { start() {}, stop() {}, pulse() {} };
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  let active = false, rafId = null, energy = 0.12, density = 0.1, seed = 1.0;
  let startTime = performance.now();

  function pulse(vel = 0.4, charLen = 20, isDelete = false) {
    energy = Math.min(1.0, energy + (isDelete ? 0.35 : 0.22) * vel);
    density = Math.min(1.0, charLen / 400);
    if (isDelete) seed += 0.37;
  }

  function loop() {
    if (!active) { rafId = null; return; }
    const w = Math.max(1, Math.floor(canvas.clientWidth * 0.75));
    const h = Math.max(1, Math.floor(canvas.clientHeight * 0.75));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, canvas.width, canvas.height);

    energy = Math.max(0.06, energy * 0.965);
    const theme = getThemeColors();
    const t = (performance.now() - startTime) * 0.001;

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(prog);
    gl.uniform1f(gl.getUniformLocation(prog, 'uTime'), t);
    gl.uniform1f(gl.getUniformLocation(prog, 'uEnergy'), energy);
    gl.uniform1f(gl.getUniformLocation(prog, 'uSeed'), seed);
    gl.uniform1f(gl.getUniformLocation(prog, 'uDensity'), density);
    gl.uniform3fv(gl.getUniformLocation(prog, 'uInk'), theme.ink);
    gl.uniform3fv(gl.getUniformLocation(prog, 'uAccent'), theme.accent);

    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    rafId = requestAnimationFrame(loop);
  }

  return {
    start(initialSeed = 1) { seed = initialSeed; active = true; if (!rafId) rafId = requestAnimationFrame(loop); },
    stop() { active = false; if (rafId) { cancelAnimationFrame(rafId); rafId = null; } },
    pulse
  };
}

/* ============================================
   4. OFFSCREEN WEBGL MUSEUM POSTER GENERATOR (Quote Card Art)
   ============================================ */
export function renderWebGLPosterLayer(width, height, quoteText, noteNum, stock = 'cream') {
  const off = document.createElement('canvas');
  off.width = width;
  off.height = height;
  const gl = off.getContext('webgl', { preserveDrawingBuffer: true, alpha: true, antialias: true });
  if (!gl) return null;

  const vsSrc = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }
  `;
  const fsSrc = `
    precision highp float;
    varying vec2 vUv;
    uniform float uSeed;
    uniform float uEntropy;
    uniform vec3 uBg;
    uniform vec3 uInk;
    uniform vec3 uAccent;

    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                 mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
    }
    float fbm(vec2 p) {
      float v = 0.0, a = 0.5;
      for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.04 + vec2(3.1, 7.4); a *= 0.5; }
      return v;
    }

    void main() {
      vec2 uv = vUv;
      // Domain-warped fluid ink + topographic museum contour sculpture in upper & diagonal negative space
      vec2 p = (uv - vec2(0.58, 0.66)) * vec2(2.6, 3.2) + vec2(uSeed * 1.37, uSeed * 0.91);
      vec2 q = vec2(fbm(p), fbm(p + vec2(4.1, 2.3)));
      vec2 r = vec2(fbm(p + 2.2 * q + vec2(1.7, 9.2)), fbm(p + 2.2 * q + vec2(8.3, 2.8)));
      float f = fbm(p + (1.4 + uEntropy * 1.3) * r);

      // Crisp topographic contour lines
      float rings = abs(fract(f * (9.0 + uEntropy * 8.0)) - 0.5);
      float contour = 1.0 - smoothstep(0.012, 0.048, rings);

      // Soft ink wash mask focused in upper-right gallery zone so text zone stays serene
      float zone = smoothstep(0.95, 0.12, length((uv - vec2(0.62, 0.72)) * vec2(1.15, 1.05)));
      vec3 col = uBg;
      col = mix(col, uInk, smoothstep(0.32, 0.78, f) * zone * 0.24);
      col = mix(col, uAccent, smoothstep(0.52, 0.84, length(r)) * zone * 0.34);
      col = mix(col, uInk, contour * zone * 0.28);

      // Subtle archival film grain
      float g = (hash(uv * 900.0 + uSeed) - 0.5) * 0.025;
      gl_FragColor = vec4(col + g, 1.0);
    }
  `;

  const prog = createProgram(gl, vsSrc, fsSrc);
  if (!prog) return null;

  const palettes = {
    cream:    { bg: [0.973, 0.965, 0.945], ink: [0.118, 0.114, 0.102], accent: [0.604, 0.420, 0.196] },
    charcoal: { bg: [0.071, 0.071, 0.063], ink: [0.898, 0.886, 0.863], accent: [0.831, 0.647, 0.416] },
    warmgray: { bg: [0.918, 0.902, 0.867], ink: [0.118, 0.114, 0.102], accent: [0.604, 0.420, 0.196] }
  };
  const pal = palettes[stock] || palettes.cream;
  const seed = (hashSeed(`${noteNum}|${quoteText}`) % 1000) / 100.0;
  const ent = shannonEntropy(quoteText);

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  gl.viewport(0, 0, width, height);
  gl.useProgram(prog);
  gl.uniform1f(gl.getUniformLocation(prog, 'uSeed'), seed);
  gl.uniform1f(gl.getUniformLocation(prog, 'uEntropy'), ent);
  gl.uniform3fv(gl.getUniformLocation(prog, 'uBg'), pal.bg);
  gl.uniform3fv(gl.getUniformLocation(prog, 'uInk'), pal.ink);
  gl.uniform3fv(gl.getUniformLocation(prog, 'uAccent'), pal.accent);

  const loc = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

  // Copy pixels out to a lightweight 2D canvas and immediately release WebGL VRAM
  const out2d = document.createElement('canvas');
  out2d.width = width;
  out2d.height = height;
  out2d.getContext('2d').drawImage(off, 0, 0);
  const ext = gl.getExtension('WEBGL_lose_context');
  if (ext) ext.loseContext();
  off.width = 0; off.height = 0;
  return { canvas: out2d, entropy: ent };
}


/* ============================================
   5. INTERACTIVE DOMAIN-WARPING FLUID INK STUDY (Work 03 in Exhibition)
   ============================================ */
export function createDomainWarpStudy(canvas) {
  if (!canvas) return { start() {}, stop() {}, mutate() {} };
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false });
  if (!gl) return { start() {}, stop() {}, mutate() {} };

  const vsSrc = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }
  `;
  const fsSrc = `
    precision highp float;
    varying vec2 vUv;
    uniform float uTime;
    uniform float uSeed;
    uniform vec2 uMouse;
    uniform vec3 uBg;
    uniform vec3 uInk;
    uniform vec3 uAccent;

    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                 mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
    }
    float fbm(vec2 p) {
      float v = 0.0, a = 0.5;
      for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.02 + vec2(2.7, 6.9); a *= 0.5; }
      return v;
    }

    void main() {
      vec2 p = (vUv - 0.5) * 2.8 + uMouse * 0.25 + vec2(uSeed * 1.1, uSeed * 0.7);
      float t = uTime * 0.12;
      vec2 q = vec2(fbm(p + vec2(t, -t * 0.5)), fbm(p + vec2(4.2, 1.9) - t * 0.4));
      vec2 r = vec2(fbm(p + 2.1 * q + vec2(1.7, 8.3) + t * 0.3), fbm(p + 2.1 * q + vec2(7.4, 2.6)));
      float f = fbm(p + 1.8 * r);

      float rings = abs(fract(f * 13.0) - 0.5);
      float contour = 1.0 - smoothstep(0.015, 0.055, rings);

      vec3 col = uBg;
      col = mix(col, uInk, smoothstep(0.28, 0.82, f) * 0.30);
      col = mix(col, uAccent, smoothstep(0.48, 0.84, length(r)) * 0.38);
      col = mix(col, uInk, contour * 0.34);
      gl_FragColor = vec4(col, 1.0);
    }
  `;

  const prog = createProgram(gl, vsSrc, fsSrc);
  if (!prog) return { start() {}, stop() {}, mutate() {} };
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  let active = false, rafId = null, seed = 1.4, mx = 0, my = 0, tmx = 0, tmy = 0;
  let startTime = performance.now();

  function loop() {
    if (!active) { rafId = null; return; }
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, canvas.width, canvas.height);

    mx += (tmx - mx) * 0.05;
    my += (tmy - my) * 0.05;
    const theme = getThemeColors();
    const t = (performance.now() - startTime) * 0.001;

    gl.useProgram(prog);
    gl.uniform1f(gl.getUniformLocation(prog, 'uTime'), t);
    gl.uniform1f(gl.getUniformLocation(prog, 'uSeed'), seed);
    gl.uniform2f(gl.getUniformLocation(prog, 'uMouse'), mx, my);
    gl.uniform3fv(gl.getUniformLocation(prog, 'uBg'), theme.bg);
    gl.uniform3fv(gl.getUniformLocation(prog, 'uInk'), theme.ink);
    gl.uniform3fv(gl.getUniformLocation(prog, 'uAccent'), theme.accent);

    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    rafId = requestAnimationFrame(loop);
  }

  canvas.addEventListener('pointermove', (e) => {
    if (!active) return;
    tmx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    tmy = -(e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
  }, { passive: true });

  return {
    start(s = 1.4) { seed = s; active = true; if (!rafId) rafId = requestAnimationFrame(loop); },
    stop() { active = false; if (rafId) { cancelAnimationFrame(rafId); rafId = null; } },
    mutate() { seed += 1.618; }
  };
}

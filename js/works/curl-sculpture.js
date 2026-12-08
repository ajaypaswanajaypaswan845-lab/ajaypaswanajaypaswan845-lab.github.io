// Work 01: Curl-Noise Particle Sculpture
import { hashSeed, mulberry32, createProgram, getThemeColors } from '../webgl/gl-utils.js';

export const CURL_WORK_META = {
  id: 'curl',
  num: '01',
  title: 'Curl-Noise 粒子雕塑',
  year: '2026',
  medium: 'WebGL · GPU Curl Noise',
  type: 'webgl',
  webglKey: 'curl',
  summary: '9,600 颗松烟墨与琥珀金粒子按实时笔记引力场流动，互引关系化作光弧。',
  detail: '基于三维旋度噪声（Curl Noise）与笔记引文拓扑实时驱动的分子云雕塑。移动光标可轻柔扰动空间流场。'
};

/* ============================================
   1. HERO PARTICLE SCULPTURE (Onformative Curl-Noise Molecular Cloud)
   ============================================ */
export function createHeroSculpture(canvas) {
  if (!canvas) return { setNotes() {}, setFrozen() {}, renderOnce() {}, destroy() {} };
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!gl) return { setNotes() {}, setFrozen() {}, renderOnce() {}, destroy() {} };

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
      gl_PointSize = clamp((2.6 + aFresh * 1.6) * persp * uPointScale, 2.0, 6.8);
      vFresh = aFresh;
      vAlpha = clamp((0.52 + 0.44 * smoothstep(3.0, 1.2, depth)) * (0.82 + 0.18 * sin(t * 0.9)), 0.32, 0.96);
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
      gl_FragColor = vec4(uAccent, 0.68);
    }
  `;

  const prog = createProgram(gl, vsSrc, fsSrc);
  const lineProg = createProgram(gl, lineVsSrc, lineFsSrc);
  if (!prog || !lineProg) return { setNotes() {}, setFrozen() {}, renderOnce() {}, destroy() {} };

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
    // exhibition-managed pause only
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

  // Start paused until Exhibition opens
  frozen = true;
  return { setNotes, setFrozen, renderOnce };
}



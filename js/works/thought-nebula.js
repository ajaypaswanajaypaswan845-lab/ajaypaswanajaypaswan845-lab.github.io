// Work 02: 360° Interactive Thought Nebula
import { hashSeed, mulberry32, createProgram, getThemeColors } from '../webgl/gl-utils.js';

export const NEBULA_WORK_META = {
  id: 'nebula',
  num: '02',
  title: '360° 思维星云',
  year: '2026',
  medium: 'WebGL · 3D Interactive Space',
  type: 'webgl',
  webglKey: 'nebula',
  summary: '可 360° 拖拽旋转与缩放的立体思维星云，悬停预览，点击直达阅读。',
  detail: '所有公开笔记按黄金角螺旋展开为立体粒子星云，彼此引用的条目以细丝相连。拖拽旋转，滚轮缩放，点击任意星云即可切入正文。'
};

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
      gl_PointSize = clamp((2.4 + isHov * 2.2) * persp * uPointScale, 2.0, 8.0);
      vAlpha = clamp((0.46 + 0.48 * isHov + 0.26 * smoothstep(3.8, 1.3, depth)), 0.28, 0.96);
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



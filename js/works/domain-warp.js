// Work 03: Interactive Domain-Warping Topographic Ink Study
import { createProgram, getThemeColors } from '../webgl/gl-utils.js';

export const WARP_WORK_META = {
  id: 'warp',
  num: '03',
  title: '域翘曲水墨等高线',
  year: '2026',
  medium: 'GLSL · Domain Warping',
  type: 'webgl',
  webglKey: 'warp',
  summary: '多层 Domain Warping 实时演算的流动水墨与地形等高线研究。',
  detail: '以当前笔记数量与文本熵为数学种子，实时生成不断缓慢演化的宣纸水墨与等高线。点击画布即可切换下一组随机种子。'
};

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

// Composer Real-Time GLSL Fluid Ink Ritual Shader
import { createProgram, getThemeColors } from '../webgl/gl-utils.js';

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



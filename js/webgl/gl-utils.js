// Shared WebGL Shader Compiler, Seeded PRNG & Theme Color Utilities
// V18 WebGL Generative Art Engine — Hero Particle Sculpture, 3D Interactive Thought Space, Composer Ink Shader & Museum Poster Offscreen GLSL
// Strict GPU Discipline: rAF auto-freezes when scrolled out of view or closed; offscreen contexts immediately release VRAM.

export function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shannonEntropy(str) {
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

export function compileShader(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

export function createProgram(gl, vsSrc, fsSrc) {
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

export function getThemeColors() {
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  return dark
    ? { bg: [0.071, 0.071, 0.063], ink: [0.898, 0.886, 0.863], accent: [0.831, 0.647, 0.416], dark: 1.0 }
    : { bg: [0.973, 0.965, 0.945], ink: [0.118, 0.114, 0.102], accent: [0.604, 0.420, 0.196], dark: 0.0 };
}


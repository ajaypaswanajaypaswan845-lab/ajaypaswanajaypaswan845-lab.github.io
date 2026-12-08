// Offscreen WebGL Museum Poster & Quote Card Renderer
import { hashSeed, mulberry32, shannonEntropy, createProgram } from './webgl/gl-utils.js';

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



// 10. V16 Generative Text Specimen Card (Seeded by Text Hash, Length & Punctuation Rhythm)
export function renderQuoteCardAsset(quoteText, noteNum, dateStr, stock = 'cream') {
  return new Promise((resolve) => {
    const stocks = {
      cream:    { bg: '#F8F6F1', ink: '#1E1D1A', muted: '#75726A', rule: 'rgba(30,29,26,0.18)', accent: 'rgba(154,107,50,0.34)', frame: 'rgba(30,29,26,0.10)', fiber: 'rgba(45,35,20,0.032)' },
      charcoal: { bg: '#121210', ink: '#E5E2DC', muted: '#8E8A80', rule: 'rgba(229,226,220,0.22)', accent: 'rgba(212,165,106,0.38)', frame: 'rgba(229,226,220,0.11)', fiber: 'rgba(255,250,240,0.03)' },
      warmgray: { bg: '#EAE6DD', ink: '#1E1D1A', muted: '#6E6B62', rule: 'rgba(30,29,26,0.20)', accent: 'rgba(154,107,50,0.38)', frame: 'rgba(30,29,26,0.12)', fiber: 'rgba(45,35,20,0.038)' }
    };
    const p = stocks[stock] || stocks.cream;
    const seed = hashSeed(`${noteNum}|${quoteText}|${dateStr}`);
    const rand = mulberry32(seed);
    const seedHex = seed.toString(16).slice(0, 4).toUpperCase();
    const clauses = Math.max(1, (quoteText.match(/[，。、；：！？,.;:!?—]/g) || []).length + 1);

    const canvas = document.createElement('canvas');
    const W = 1080, padX = 96, maxW = W - padX * 2;
    const ctx = canvas.getContext('2d');
    ctx.font = '400 36px "Newsreader", "Songti SC", Georgia, serif';

    const lines = [];
    let line = '';
    for (const ch of quoteText) {
      if (ch === '\n') { lines.push(line); line = ''; continue; }
      const test = line + ch;
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = ch; }
      else line = test;
    }
    if (line) lines.push(line);

    const lineH = 60;
    const H = Math.max(1350, 560 + lines.length * lineH);
    canvas.width = W; canvas.height = H;

    // 1. Museum-Grade Offscreen WebGL Domain-Warping Fluid & Topographic Contour Base
    const glPoster = renderWebGLPosterLayer(W, H, quoteText, noteNum, stock);
    if (glPoster && glPoster.canvas) {
      ctx.drawImage(glPoster.canvas, 0, 0);
      glPoster.canvas.width = 0; glPoster.canvas.height = 0;
    } else {
      ctx.fillStyle = p.bg;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.strokeStyle = p.fiber;
    ctx.lineWidth = 1;
    const fiberCount = 65 + Math.min(90, quoteText.length);
    for (let i = 0; i < fiberCount; i++) {
      const fx = rand() * W;
      const fy = rand() * H;
      const flen = 10 + rand() * 34;
      const fang = rand() * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.quadraticCurveTo(fx + Math.cos(fang + 0.3) * flen * 0.5, fy + Math.sin(fang + 0.3) * flen * 0.5, fx + Math.cos(fang) * flen, fy + Math.sin(fang) * flen);
      ctx.stroke();
    }

    // 2. Generative Content-Fingerprint Orbital Topology (Top-Right Specimen Emblem)
    const cx = W - 146;
    const cy = 128;
    const rings = Math.min(7, 2 + clauses);
    const nodes = [];
    ctx.save();
    for (let r = 0; r < rings; r++) {
      const rad = 22 + r * 14 + rand() * 6;
      const startA = rand() * Math.PI * 2;
      const spanA = Math.PI * (0.65 + rand() * 1.15);
      ctx.beginPath();
      ctx.strokeStyle = r === 0 ? p.accent : p.frame;
      ctx.lineWidth = r === 0 ? 1.5 : 1;
      ctx.arc(cx, cy, rad, startA, startA + spanA);
      ctx.stroke();
      const nx = cx + Math.cos(startA + spanA) * rad;
      const ny = cy + Math.sin(startA + spanA) * rad;
      nodes.push({ x: nx, y: ny });
    }
    // Chord connections between generated orbital nodes
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 0.9;
    for (let i = 0; i < nodes.length - 1; i++) {
      ctx.beginPath();
      ctx.moveTo(nodes[i].x, nodes[i].y);
      ctx.lineTo(nodes[i + 1].x, nodes[i + 1].y);
      ctx.stroke();
    }
    nodes.forEach((n, idx) => {
      ctx.fillStyle = idx === 0 ? p.ink : p.muted;
      ctx.beginPath();
      ctx.arc(n.x, n.y, idx === 0 ? 3 : 2, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    // 3. Outer Archival Frame & Margiela Four-Stitch Corner Marks
    ctx.strokeStyle = p.frame;
    ctx.lineWidth = 1;
    ctx.strokeRect(26, 26, W - 52, H - 52);
    ctx.fillStyle = p.muted;
    for (let s = 0; s < 4; s++) {
      ctx.fillRect(padX + s * 11, 50, 6, 1.5);
    }

    // 4. Top Specimen Colophon
    const numStr = `SPECIMEN // ARC—${String(noteNum || 1).padStart(2, '0')} · SEED·${seedHex}`;
    ctx.fillStyle = p.muted;
    ctx.font = '400 13px "JetBrains Mono", monospace';
    ctx.fillText(numStr, padX, 82);

    // 5. Quote Vertical Rule & Body Positioned in Serene Lower-Left Museum Negative Space
    const textStartY = Math.max(440, H - 220 - lines.length * lineH);
    ctx.fillStyle = p.accent;
    ctx.fillRect(padX - 28, textStartY - 34, 2.5, Math.max(44, lines.length * lineH - 8));

    ctx.fillStyle = p.ink;
    ctx.font = '400 36px "Newsreader", "Songti SC", Georgia, serif';
    lines.forEach((l, i) => ctx.fillText(l, padX, textStartY + i * lineH));

    // 6. Bottom Colophon (Text Metrics + Date + Domain)
    ctx.fillStyle = p.muted;
    ctx.font = '400 12.5px "JetBrains Mono", monospace';
    ctx.fillText(`${quoteText.length}CH · ${clauses} CLAUSES · ${dateStr}`, padX, H - 58);
    const host = 'ajaypaswanajaypaswan845-lab.github.io';
    ctx.fillText(host, W - padX - ctx.measureText(host).width, H - 58);

    if (canvas.toBlob) {
      canvas.toBlob((blob) => {
        canvas.width = 0; canvas.height = 0;
        resolve({ blob, url: blob ? URL.createObjectURL(blob) : '' });
      }, 'image/png');
    } else {
      const url = canvas.toDataURL('image/png');
      canvas.width = 0; canvas.height = 0;
      resolve({ blob: null, url });
    }
  });
}

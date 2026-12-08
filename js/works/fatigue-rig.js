// Work 04: Fatigue Testing Rig (Balenciaga Anxiety Loop — High-IOR Crystal vs. Raw Steel at 120 BPM)
// Pure Native WebGL Raymarched SDF Glass + Stress Birefringence + Web Audio Crystal Resonance
import { createProgram, getThemeColors } from '../webgl/gl-utils.js';

export const FATIGUE_WORK_META = {
  id: 'fatigue',
  num: '04',
  title: '耐疲劳实验 / 99.98%',
  year: '2026',
  medium: 'WebGL SDF Optics · 120 BPM Fatigue Rig · Audio',
  type: 'webgl',
  webglKey: 'fatigue',
  summary: '高折射率水晶与粗粝钢块以 120 BPM 冰冷节拍反复对撞；偏振应力纹一瞬炸裂却永不破碎。',
  detail: '以 120 BPM 工业耐疲劳测试节拍不断拉长「即将毁灭却永不毁灭」的神经焦虑循环。可用鼠标直接抓起钢锤或水晶猛摔——无论撞击多少次、力度多大，偏振光下的彩虹应力纹都会在 260ms 内消散复原，完整度永远冷酷地停在 99.98%。'
};

let crystalAudioCtx = null;
function playCrystalImpact(intensity = 0.7) {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!crystalAudioCtx) crystalAudioCtx = new Ctx();
    if (crystalAudioCtx.state === 'suspended') crystalAudioCtx.resume().catch(() => {});
    const ctx = crystalAudioCtx;
    const now = ctx.currentTime;
    const v = Math.max(0.25, Math.min(1.4, intensity));

    // High-Q inharmonic crystal glass partials (makes the brain flinch expecting a shatter)
    const freqs = [2840, 5190, 7620, 10410];
    const gains = [0.052, 0.036, 0.022, 0.012];
    const decays = [0.46, 0.34, 0.22, 0.14];

    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f * (1 + (v - 0.7) * 0.018), now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gains[i] * v, now + 0.0018);
      g.gain.exponentialRampToValueAtTime(0.0001, now + decays[i]);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + decays[i] + 0.02);
    });

    // Crisp sub-metallic thud from the raw steel striker
    const thud = ctx.createOscillator();
    const tg = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(210 * v, now);
    thud.frequency.exponentialRampToValueAtTime(68, now + 0.045);
    tg.gain.setValueAtTime(0.0001, now);
    tg.gain.linearRampToValueAtTime(0.045 * v, now + 0.002);
    tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
    thud.connect(tg);
    tg.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.055);
  } catch {}
}

export function createFatigueRigWork(canvas, onTelemetry) {
  if (!canvas) return { start() {}, stop() {} };
  const gl = canvas.getContext('webgl', { alpha: false, antialias: true });
  if (!gl) return { start() {}, stop() {} };

  const vsSrc = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }
  `;

  const fsSrc = `
    precision highp float;
    varying vec2 vUv;
    uniform vec2 uRes;
    uniform float uTime;
    uniform vec2 uCrystalPos;
    uniform vec2 uSteelPos;
    uniform float uImpact;
    uniform float uDark;
    uniform vec2 uImpactPt;

    // Spectral rainbow palette for Photoelastic Stress Birefringence
    vec3 spectral(float t) {
      vec3 c = 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
      return c;
    }

    float sdSphere(vec3 p, float r) { return length(p) - r; }
    float sdRoundBox(vec3 p, vec3 b, float r) {
      vec3 q = abs(p) - b;
      return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
    }
    float sdSegment(vec3 p, vec3 a, vec3 b, float r) {
      vec3 pa = p - a, ba = b - a;
      float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
      return length(pa - ba * h) - r;
    }

    // Scene SDF: 1 = crystal sphere, 2 = raw steel block, 3 = rig frame/bench
    vec2 mapScene(vec3 p) {
      // Crystal sphere with subtle faceted tension squash on impact
      vec3 cp = p - vec3(uCrystalPos.x, uCrystalPos.y, 0.0);
      cp.x *= 1.0 + uImpact * 0.045;
      cp.y *= 1.0 - uImpact * 0.032;
      float dCrystal = sdSphere(cp, 0.34);

      // Brutal raw steel striker block
      vec3 sp = p - vec3(uSteelPos.x, uSteelPos.y, 0.0);
      float dSteel = sdRoundBox(sp, vec3(0.24, 0.30, 0.24), 0.025);

      // Suspension cables (Newton's cradle rig)
      float c1 = sdSegment(p, vec3(uCrystalPos.x, uCrystalPos.y + 0.33, 0.0), vec3(-0.36, 1.55, 0.0), 0.008);
      float c2 = sdSegment(p, vec3(uSteelPos.x, uSteelPos.y + 0.29, 0.0), vec3(0.36, 1.55, 0.0), 0.008);
      // Cold concrete/steel bench plane
      float dBench = p.y + 0.58;
      float dRig = min(min(c1, c2), dBench);

      vec2 res = vec2(dCrystal, 1.0);
      if (dSteel < res.x) res = vec2(dSteel, 2.0);
      if (dRig < res.x) res = vec2(dRig, 3.0);
      return res;
    }

    vec3 calcNormal(vec3 p) {
      vec2 e = vec2(0.0018, -0.0018);
      return normalize(
        e.xyy * mapScene(p + e.xyy).x +
        e.yyx * mapScene(p + e.yyx).x +
        e.yxy * mapScene(p + e.yxy).x +
        e.xxx * mapScene(p + e.xxx).x
      );
    }

    vec3 studioEnv(vec3 rd) {
      vec3 base = mix(vec3(0.955, 0.948, 0.935), vec3(0.085, 0.085, 0.082), uDark);
      float strip1 = smoothstep(0.55, 0.92, dot(rd, normalize(vec3(-0.5, 0.8, 0.4))));
      float strip2 = smoothstep(0.75, 0.98, dot(rd, normalize(vec3(0.7, 0.5, 0.5))));
      float floorGrad = smoothstep(-0.05, -0.45, rd.y);
      vec3 col = base + vec3(strip1 * 0.42 + strip2 * 0.65);
      col = mix(col, base * 0.72, floorGrad * 0.5);
      return col;
    }

    void main() {
      vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
      // Micro shock tremor on impact
      uv += vec2(sin(uTime * 190.0), cos(uTime * 210.0)) * uImpact * 0.0038;

      vec3 ro = vec3(0.0, 0.06, 2.35);
      vec3 rd = normalize(vec3(uv, -1.65));

      vec3 col = studioEnv(rd);
      // Subtle sterile laboratory grid lines in background
      float gridX = smoothstep(0.003, 0.0, abs(fract(uv.x * 6.0 + 0.5) - 0.5));
      float gridY = smoothstep(0.003, 0.0, abs(fract(uv.y * 6.0 + 0.5) - 0.5));
      col = mix(col, mix(vec3(0.78), vec3(0.22), uDark), (gridX + gridY) * 0.06);

      float t = 0.0;
      float mat = 0.0;
      for (int i = 0; i < 68; i++) {
        vec3 p = ro + rd * t;
        vec2 h = mapScene(p);
        if (h.x < 0.0014) { mat = h.y; break; }
        t += h.x;
        if (t > 6.0) break;
      }

      if (mat > 0.5) {
        vec3 p = ro + rd * t;
        vec3 n = calcNormal(p);
        vec3 lightDir = normalize(vec3(-0.45, 0.85, 0.65));
        float fresnel = pow(1.0 - max(0.0, dot(-rd, n)), 4.0);

        if (mat < 1.5) {
          // 1. HIGH-IOR OPTICAL CRYSTAL (IOR ~1.58 with R/G/B Chromatic Dispersion)
          vec3 rR = refract(rd, n, 1.0 / 1.54);
          vec3 rG = refract(rd, n, 1.0 / 1.58);
          vec3 rB = refract(rd, n, 1.0 / 1.63);
          vec3 refr = vec3(studioEnv(rR).r, studioEnv(rG).g, studioEnv(rB).b);
          vec3 refl = studioEnv(reflect(rd, n));
          float spec = pow(max(0.0, dot(reflect(-lightDir, n), -rd)), 96.0);
          float rim = pow(1.0 - max(0.0, dot(-rd, n)), 2.2);

          col = mix(refr * 0.96, refl, clamp(0.14 + fresnel * 0.82, 0.0, 1.0));
          col += vec3(1.0) * spec * 1.15;
          col += mix(vec3(0.08), vec3(0.28), uDark) * rim * 0.45;

          // PHOTOELASTIC STRESS BIREFRINGENCE (flashes inside crystal from impact contact point)
          if (uImpact > 0.008) {
            float dContact = length(p.xy - uImpactPt);
            float stress = exp(-dContact * 3.4) * uImpact;
            float wave = sin(dContact * 34.0 - uImpact * 14.0);
            vec3 biref = spectral(dContact * 2.4 + wave * 0.25 + fresnel * 0.6);
            col = mix(col, biref, clamp(stress * 0.85, 0.0, 0.78));
            // Razor-sharp internal hairline stress flash
            float fringe = smoothstep(0.86, 0.98, abs(wave)) * stress;
            col += biref * fringe * 0.65;
          }
        } else if (mat < 2.5) {
          // 2. BRUTAL COLD-ROLLED RAW STEEL BLOCK
          float grain = sin(p.y * 140.0 + sin(p.x * 45.0) * 2.0) * 0.035;
          float diff = max(0.0, dot(n, lightDir));
          float spec = pow(max(0.0, dot(reflect(-lightDir, n), -rd)), 28.0);
          vec3 steelBase = mix(vec3(0.20, 0.205, 0.215), vec3(0.26, 0.265, 0.28), uDark) + grain;
          col = steelBase * (0.38 + diff * 0.68) + studioEnv(reflect(rd, n)) * (0.18 + fresnel * 0.35) + vec3(0.92) * spec * 0.55;
        } else {
          // 3. BENCH & CABLES (with soft contact ambient occlusion under objects)
          float ao1 = smoothstep(0.12, 0.72, length(p.xz - vec2(uCrystalPos.x, 0.0)));
          float ao2 = smoothstep(0.12, 0.68, length(p.xz - vec2(uSteelPos.x, 0.0)));
          vec3 bench = mix(vec3(0.91, 0.90, 0.88), vec3(0.11, 0.11, 0.105), uDark);
          // Subtle caustic light focus under crystal
          float caustic = exp(-length(p.xz - vec2(uCrystalPos.x - 0.08, 0.05)) * 6.5) * 0.22;
          col = bench * (0.62 + 0.38 * ao1 * ao2) + vec3(1.0, 0.96, 0.88) * caustic;
        }
      }

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  const prog = createProgram(gl, vsSrc, fsSrc);
  if (!prog) return { start() {}, stop() {} };
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  let active = false;
  let rafId = null;
  let collisions = 0;
  let impact = 0;
  let lastBeat = -1;
  let startTime = performance.now();

  // Interactive drag-and-slam state
  let dragging = false;
  let dragOffsetX = 0;
  let dragVelX = 0;
  let lastDragX = 0;
  let slamOffset = 0;
  let slamVel = 0;

  function emitTelemetry() {
    if (onTelemetry) {
      onTelemetry(`RIG 04 // 120 BPM · COLLISIONS: ${String(collisions).padStart(4, '0')} · FRACTURES: 0 · INTEGRITY: 99.98%`);
    }
  }

  function triggerImpact(power = 0.85) {
    collisions += 1;
    impact = Math.min(1.35, Math.max(impact, power));
    playCrystalImpact(power);
    emitTelemetry();
  }

  function loop() {
    if (!active) { rafId = null; return; }
    const dpr = Math.min(1.75, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, canvas.width, canvas.height);

    const elapsed = (performance.now() - startTime) * 0.001;
    // Exact 120 BPM mechanical cycle (2.0 beats per second = 0.5s period)
    const beatFloat = elapsed * 2.0;
    const beatIdx = Math.floor(beatFloat);
    const phase = beatFloat - beatIdx;

    let crystalX = -0.32;
    let steelX = 0.30;

    if (dragging) {
      steelX = Math.max(0.27, Math.min(1.15, 0.30 + dragOffsetX));
    } else if (Math.abs(slamOffset) > 0.005 || Math.abs(slamVel) > 0.005) {
      // User-slammed spring return into crystal!
      slamVel -= slamOffset * 0.28;
      slamVel *= 0.86;
      slamOffset += slamVel;
      if (slamOffset <= 0.0) {
        const hitPower = Math.min(1.4, 0.7 + Math.abs(slamVel) * 9.0);
        slamOffset = 0.0;
        slamVel = Math.abs(slamVel) * 0.55;
        triggerImpact(hitPower);
      }
      steelX = 0.26 + slamOffset;
      crystalX = -0.32 - impact * 0.08;
    } else {
      // Relentless 120 BPM Newton's Cradle strike curve:
      // 0.0..0.48: crystal recoils left & returns; 0.48..1.0: steel draws right & accelerates into strike at phase -> 0
      if (beatIdx !== lastBeat && beatIdx > 0) {
        lastBeat = beatIdx;
        triggerImpact(0.85);
      }
      const steelSwing = Math.pow(Math.sin(phase * Math.PI), 1.6) * 0.56;
      const crystalRecoil = Math.sin(Math.min(1, phase * 1.9) * Math.PI) * 0.22;
      steelX = 0.26 + steelSwing;
      crystalX = -0.32 - crystalRecoil;
    }

    impact *= 0.89;
    const crystalY = -0.14 + Math.abs(crystalX + 0.32) * 0.14;
    const steelY = -0.14 + Math.abs(steelX - 0.26) * 0.16;
    const theme = getThemeColors();

    gl.useProgram(prog);
    gl.uniform2f(gl.getUniformLocation(prog, 'uRes'), canvas.width, canvas.height);
    gl.uniform1f(gl.getUniformLocation(prog, 'uTime'), elapsed);
    gl.uniform2f(gl.getUniformLocation(prog, 'uCrystalPos'), crystalX, crystalY);
    gl.uniform2f(gl.getUniformLocation(prog, 'uSteelPos'), steelX, steelY);
    gl.uniform1f(gl.getUniformLocation(prog, 'uImpact'), impact);
    gl.uniform1f(gl.getUniformLocation(prog, 'uDark'), theme.dark);
    gl.uniform2f(gl.getUniformLocation(prog, 'uImpactPt'), crystalX + 0.31, crystalY);

    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    rafId = requestAnimationFrame(loop);
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (!active) return;
    dragging = true;
    lastDragX = e.clientX;
    dragOffsetX = 0.35;
    dragVelX = 0;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging || !active) return;
    const dx = (e.clientX - lastDragX) / Math.max(240, canvas.clientWidth * 0.45);
    lastDragX = e.clientX;
    dragVelX = dx;
    dragOffsetX = Math.max(0.02, Math.min(0.88, dragOffsetX + dx));
  });
  const releaseSlam = (e) => {
    if (!dragging) return;
    dragging = false;
    try { canvas.releasePointerCapture(e.pointerId); } catch {}
    slamOffset = dragOffsetX;
    slamVel = Math.min(-0.08, dragVelX * 1.4 - 0.06);
  };
  canvas.addEventListener('pointerup', releaseSlam);
  canvas.addEventListener('pointercancel', releaseSlam);

  return {
    start() {
      active = true;
      startTime = performance.now();
      lastBeat = 0;
      emitTelemetry();
      if (!rafId) rafId = requestAnimationFrame(loop);
    },
    stop() {
      active = false;
      dragging = false;
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    }
  };
}

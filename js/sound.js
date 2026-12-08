// Memory-Optimized Tactile Micro-Sound Synthesizer (Single Reused Noise Buffer, Zero GC Churn)
let audioCtx = null;
let sharedNoiseBuf = null;
let soundEnabled = false;
let lastStringTickAt = 0;

function ensureContext() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}

function getSharedNoiseBuffer(ctx) {
  if (sharedNoiseBuf && sharedNoiseBuf.sampleRate === ctx.sampleRate) return sharedNoiseBuf;
  const len = Math.floor(ctx.sampleRate * 0.07);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  // Deterministic LCG seeded paper-grain buffer (zero Math.random)
  let s = 0x517cc1b7;
  for (let i = 0; i < len; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    data[i] = ((s / 2147483648) - 1) * Math.sin((i / len) * Math.PI);
  }
  sharedNoiseBuf = buf;
  return buf;
}

export function isSoundEnabled() { return soundEnabled; }
export function setSoundEnabled(val) { soundEnabled = Boolean(val); if (soundEnabled) ensureContext(); }

export function playTick(pitch = 1650, volume = 0.030) {
  if (!soundEnabled) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(pitch, now);
  osc.frequency.exponentialRampToValueAtTime(pitch * 0.48, now + 0.012);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.0018);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.014);
  osc.connect(gain); gain.connect(ctx.destination);
  osc.start(now); osc.stop(now + 0.016);
}

export function playVernierPluck(ratio = 0.5) {
  if (!soundEnabled) return;
  const t = performance.now();
  if (t - lastStringTickAt < 38) return;
  lastStringTickAt = t;
  playTick(1480 + (1 - Math.max(0, Math.min(1, ratio))) * 880, 0.018);
}

export function playSegmentDetent(stepIndex = 0) {
  if (!soundEnabled) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const scale = [1160, 1340, 1540, 1780];
  const baseFreq = scale[Math.max(0, Math.min(3, stepIndex))];
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(baseFreq, now);
  osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.56, now + 0.018);
  filter.type = 'bandpass'; filter.frequency.value = baseFreq * 1.1; filter.Q.value = 1.6;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.042, now + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
  osc.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
  osc.start(now); osc.stop(now + 0.025);
}

export function playRatchetStep(step = 1) {
  if (!soundEnabled) return;
  const freqs = [1120, 1340, 1600];
  playTick(freqs[Math.max(0, Math.min(2, step - 1))], 0.022);
}

export function playStamp() {
  if (!soundEnabled) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(340, now);
  osc.frequency.exponentialRampToValueAtTime(115, now + 0.028);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.055, now + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
  osc.connect(gain); gain.connect(ctx.destination);
  osc.start(now); osc.stop(now + 0.036);
}

export function playRatchetClick() {
  if (!soundEnabled) return;
  playTick(1420, 0.04);
  setTimeout(() => playTick(2180, 0.034), 26);
}

function playNoiseSweep(fStart, fEnd, dur, vol, type = 'bandpass') {
  const ctx = ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = getSharedNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(fStart, now);
  filter.frequency.exponentialRampToValueAtTime(fEnd, now + dur);
  if (type === 'bandpass') filter.Q.value = 1.5;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(vol, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
  src.start(now); src.stop(now + dur);
}

export function playShuffleRiffle() {
  if (!soundEnabled) return;
  [0, 58, 118].forEach((delay, idx) => {
    setTimeout(() => playNoiseSweep(950 + idx * 240, 1200 + idx * 240, 0.032, 0.034, 'bandpass'), delay);
  });
}

let lastKeyAt = 0;
export function playKeystroke(charCode = 65) {
  if (!soundEnabled) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const t = performance.now();
  const cadence = Math.max(0, Math.min(1, 1 - (t - lastKeyAt) / 360));
  lastKeyAt = t;
  const pitch = 920 + ((charCode * 37) % 260) + cadence * 160;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(pitch, now);
  osc.frequency.exponentialRampToValueAtTime(pitch * 0.35, now + 0.009);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.018, now + 0.0012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.010);
  osc.connect(gain); gain.connect(ctx.destination);
  osc.start(now); osc.stop(now + 0.012);
}

export function playPaperLift() {
  if (!soundEnabled) return;
  playNoiseSweep(620, 1450, 0.065, 0.038, 'bandpass');
}

export function playPaperSettle() {
  if (!soundEnabled) return;
  playNoiseSweep(1100, 340, 0.055, 0.032, 'lowpass');
}


// V15 Hidden Zen Dot-Grid Pentatonic Marimba / Overtone Chime
export function playZenChime(xRatio = 0.5, isDeep = false) {
  const ctx = ensureContext();
  if (!ctx) return;
  const scale = isDeep ? [293.66, 349.23, 392.00, 440.00, 523.25] : [587.33, 698.46, 783.99, 880.00, 1046.50, 1174.66];
  const idx = Math.max(0, Math.min(scale.length - 1, Math.floor(xRatio * scale.length)));
  const f = scale[idx];
  const now = ctx.currentTime;

  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const gain = ctx.createGain();
  osc1.type = 'sine';
  osc2.type = 'triangle';
  osc1.frequency.setValueAtTime(f, now);
  osc2.frequency.setValueAtTime(f * 2, now);

  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.14, now);
  osc2.connect(g2);
  g2.connect(gain);
  osc1.connect(gain);

  const dur = isDeep ? 0.68 : 0.42;
  const vol = isDeep ? 0.042 : 0.028;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(vol, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  gain.connect(ctx.destination);
  osc1.start(now); osc2.start(now);
  osc1.stop(now + dur + 0.02); osc2.stop(now + dur + 0.02);
}

// V15 Selection Resonance Two-Note Overtone
export function playResonanceChime() {
  const ctx = ensureContext();
  if (!ctx) return;
  [587.33, 880.00].forEach((f, i) => {
    const now = ctx.currentTime + i * 0.065;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.032, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.55);
  });
}


// V16 Generative Soundscape: Data-Modulated Voice (Byte Length -> Pitch, Link Depth & Age -> Harmonic Tail)
export function playGenerativeNoteSound({ byteLen = 200, ageDays = 0, linkCount = 0, maturity = 'spark' } = {}) {
  if (!soundEnabled) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  // Map byte length (60B..2400B) inversely to a pentatonic-quantized frequency (heavier essays resonate deeper)
  const normLen = Math.max(0, Math.min(1, (Math.log2(Math.max(40, byteLen)) - 5.3) / 6.2));
  const baseFreq = 680 - normLen * 360; // 680Hz (tiny spark) -> 320Hz (deep essay)
  const harmonicRatio = maturity === 'essay' ? 1.5 : maturity === 'growing' ? 2.0 : 2.5;
  const decay = Math.min(0.62, 0.16 + Math.min(1, linkCount / 6) * 0.22 + Math.min(1, ageDays / 90) * 0.16);

  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  const g2 = ctx.createGain();

  osc1.type = 'sine';
  osc2.type = 'triangle';
  osc1.frequency.setValueAtTime(baseFreq, now);
  osc2.frequency.setValueAtTime(baseFreq * harmonicRatio, now);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1400 + (1 - normLen) * 1200, now);

  g2.gain.setValueAtTime(0.08 + Math.min(0.18, linkCount * 0.03), now);
  osc1.connect(filter);
  osc2.connect(g2);
  g2.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.032, now + 0.009);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + decay);

  osc1.start(now); osc2.start(now);
  osc1.stop(now + decay + 0.02); osc2.stop(now + decay + 0.02);
}

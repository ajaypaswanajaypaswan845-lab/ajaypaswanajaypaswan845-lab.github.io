// Tactile Micro-Sound Synthesizer (Web Audio API — zero external files, 15-40ms latency-free)
let audioCtx = null;
let soundEnabled = false;

function ensureContext() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isSoundEnabled() {
  return soundEnabled;
}

export function setSoundEnabled(val) {
  soundEnabled = Boolean(val);
  if (soundEnabled) ensureContext();
}

// Generic 12ms damped mechanical tick
export function playTick(pitch = 1650, volume = 0.032) {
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

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.016);
}

// 4-step ascending wooden/pick rotary detent scale for Dock segments (0..3)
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

  filter.type = 'bandpass';
  filter.frequency.value = baseFreq * 1.1;
  filter.Q.value = 1.6;

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.042, now + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.025);
}

// Warm stamp / pen-settle thud-click for copy/save confirmation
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

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.036);
}

// Crisp two-stage mechanical lock click (unlocking Writer Mode / overscroll detent)
export function playRatchetClick() {
  if (!soundEnabled) return;
  playTick(1420, 0.04);
  setTimeout(() => playTick(2180, 0.034), 26);
}

// 3 rapid paper-riffle brush sounds for Random Shuffle ritual
export function playShuffleRiffle() {
  if (!soundEnabled) return;
  [0, 58, 118].forEach((delay, idx) => {
    setTimeout(() => {
      const ctx = ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const dur = 0.032;
      const bufSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufSize) * Math.PI);
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 950 + idx * 240;
      filter.Q.value = 1.8;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.034, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
    }, delay);
  });
}

// Organic pitch-varied 8ms tactile keystroke
export function playKeystroke() {
  if (!soundEnabled) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const pitch = 920 + Math.random() * 420;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(pitch, now);
  osc.frequency.exponentialRampToValueAtTime(pitch * 0.35, now + 0.009);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.018, now + 0.0012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.010);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.012);
}

// 60ms warm air-damped paper lift
export function playPaperLift() {
  if (!soundEnabled) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = 0.065;
  const bufSize = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufSize) * Math.PI);
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(620, now);
  filter.frequency.exponentialRampToValueAtTime(1450, now + dur);
  filter.Q.value = 1.4;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.038, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
}

// 55ms soft settle brush
export function playPaperSettle() {
  if (!soundEnabled) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = 0.055;
  const bufSize = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufSize; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1100, now);
  filter.frequency.exponentialRampToValueAtTime(340, now + dur);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.032, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
}

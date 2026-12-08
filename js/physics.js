import { renderWebGLPosterLayer } from './webgl.js';
// Memory-Optimized Physics Engine + Letterpress Quote Card (3 Paper Stocks + Blob Copy)
export function prefersReducedMotion() {
  return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

let lastRapidAt = 0;
let cadenceResetTimer = null;

export function registerRapidAction() {
  const now = performance.now();
  const isRapid = (now - lastRapidAt) < 1500;
  lastRapidAt = now;
  document.documentElement.classList.toggle('fast-cadence', isRapid);
  clearTimeout(cadenceResetTimer);
  cadenceResetTimer = setTimeout(() => document.documentElement.classList.remove('fast-cadence'), 1550);
  return isRapid;
}

export function isFastCadence() {
  return document.documentElement.classList.contains('fast-cadence');
}

export function createSpring(initial, stiffness = 340, damping = 28) {
  return { value: initial, target: initial, velocity: 0, stiffness, damping };
}

export function stepSpring(s, dt) {
  const force = -s.stiffness * (s.value - s.target);
  const damper = -s.damping * s.velocity;
  s.velocity += (force + damper) * dt;
  s.value += s.velocity * dt;
  return Math.abs(s.value - s.target) > 0.08 || Math.abs(s.velocity) > 0.08;
}

// 0. Zero-Canvas Lightweight Pen-Tip Spotlight (220px GPU div, 2.5s idle sleep)
export function initPenSpotlight(spotEl) {
  if (!spotEl) return;
  let lastX = -9999, lastY = -9999;
  let idleTimer = null;
  let rafId = null;
  let pendingX = 0, pendingY = 0;

  window.addEventListener('mousemove', (e) => {
    if (prefersReducedMotion()) return;
    if (Math.hypot(e.clientX - lastX, e.clientY - lastY) < 2) return;
    lastX = e.clientX;
    lastY = e.clientY;
    pendingX = e.clientX;
    pendingY = e.clientY;
    if (!spotEl.classList.contains('awake')) spotEl.classList.add('awake');
    document.body.classList.toggle('dock-near', (window.innerHeight - e.clientY) <= 150);

    if (!rafId) {
      rafId = requestAnimationFrame(() => {
        spotEl.style.transform = `translate3d(${pendingX}px, ${pendingY}px, 0)`;
        spotEl.style.backgroundPosition = `${-(pendingX - 220) % 24}px ${-(pendingY - 220) % 24}px`;
        rafId = null;
      });
    }

    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => spotEl.classList.remove('awake'), 2500);
  }, { passive: true });

  document.addEventListener('mouseleave', () => {
    clearTimeout(idleTimer);
    spotEl.classList.remove('awake');
    document.body.classList.remove('dock-near');
  });
}

// 1. Segmented Dock Capsule Spring
const segX = createSpring(2, 360, 29);
const segW = createSpring(48, 360, 29);
let segRaf = null;

export function moveSegIndicator(segmentEl, indicatorEl, btn, instant = false) {
  if (!btn || !segmentEl || !indicatorEl) return;
  const pRect = segmentEl.getBoundingClientRect();
  const bRect = btn.getBoundingClientRect();
  const targetX = bRect.left - pRect.left;
  const targetW = bRect.width;

  if (instant || prefersReducedMotion()) {
    segX.value = segX.target = targetX;
    segW.value = segW.target = targetW;
    segX.velocity = segW.velocity = 0;
    indicatorEl.style.transform = `translate3d(${targetX}px, 0, 0)`;
    indicatorEl.style.width = `${targetW}px`;
    return;
  }
  const fast = isFastCadence();
  segX.stiffness = segW.stiffness = fast ? 680 : 360;
  segX.damping = segW.damping = fast ? 42 : 29;
  segX.target = targetX;
  segW.target = targetW;
  if (!segRaf) {
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      const mX = stepSpring(segX, dt);
      const mW = stepSpring(segW, dt);
      indicatorEl.style.transform = `translate3d(${segX.value.toFixed(2)}px, 0, 0)`;
      indicatorEl.style.width = `${segW.value.toFixed(2)}px`;
      if (mX || mW) segRaf = requestAnimationFrame(tick);
      else segRaf = null;
    };
    segRaf = requestAnimationFrame(tick);
  }
}

// 2. Gliding Hover Plate Spring
const plateY = createSpring(0, 320, 28);
const plateH = createSpring(0, 320, 28);
let plateRaf = null;
let plateInit = false;

export function glideHoverPlate(wrapEl, plateEl, rowEl) {
  if (!wrapEl || !plateEl || !rowEl) return;
  const targetY = rowEl.offsetTop;
  const targetH = rowEl.offsetHeight;

  if (!plateInit || prefersReducedMotion()) {
    plateY.value = plateY.target = targetY;
    plateH.value = plateH.target = targetH;
    plateInit = true;
    plateEl.style.transform = `translate3d(0, ${targetY}px, 0)`;
    plateEl.style.height = `${targetH}px`;
    plateEl.classList.add('visible');
    return;
  }
  plateY.target = targetY;
  plateH.target = targetH;
  plateEl.classList.add('visible');

  if (!plateRaf) {
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      const mY = stepSpring(plateY, dt);
      const mH = stepSpring(plateH, dt);
      plateEl.style.transform = `translate3d(0, ${plateY.value.toFixed(2)}px, 0)`;
      plateEl.style.height = `${plateH.value.toFixed(2)}px`;
      if (mY || mH) plateRaf = requestAnimationFrame(tick);
      else plateRaf = null;
    };
    plateRaf = requestAnimationFrame(tick);
  }
}

export function hideHoverPlate(plateEl) {
  if (plateEl) plateEl.classList.remove('visible');
  plateInit = false;
}

// 3. Dock Icon Proximity Magnification (Cached centers -> zero layout thrash)
export function initDockPhysics(iconsBox) {
  if (!iconsBox) return;
  let cachedButtons = [];

  function cacheCenters() {
    cachedButtons = Array.from(iconsBox.querySelectorAll('.dock-btn'))
      .filter((b) => b.style.display !== 'none')
      .map((btn) => {
        const r = btn.getBoundingClientRect();
        return { btn, cx: r.left + r.width / 2 };
      });
  }

  iconsBox.addEventListener('mouseenter', cacheCenters);
  iconsBox.addEventListener('mousemove', (e) => {
    if (prefersReducedMotion()) return;
    if (!cachedButtons.length) cacheCenters();
    for (let i = 0; i < cachedButtons.length; i++) {
      const { btn, cx } = cachedButtons[i];
      const dist = Math.abs(e.clientX - cx);
      const inf = Math.max(0, 1 - dist / 90);
      btn.style.setProperty('--dock-hover-y', `${(-inf * 3).toFixed(2)}px`);
      btn.style.setProperty('--dock-hover-s', (1 + inf * 0.14).toFixed(3));
    }
  });
  iconsBox.addEventListener('mouseleave', () => {
    for (let i = 0; i < cachedButtons.length; i++) {
      cachedButtons[i].btn.style.setProperty('--dock-hover-y', '0px');
      cachedButtons[i].btn.style.setProperty('--dock-hover-s', '1');
    }
    cachedButtons = [];
  });
}

// 4. FLIP Shared-Element Morph
export function flipOpenPane(paneEl, originRect) {
  if (!paneEl || !originRect || prefersReducedMotion()) return;
  const targetRect = paneEl.getBoundingClientRect();
  if (!targetRect.width || !targetRect.height) return;

  const dx = originRect.left - targetRect.left;
  const dy = originRect.top - targetRect.top;
  const sx = Math.max(0.45, Math.min(1.05, originRect.width / targetRect.width));
  const sy = Math.max(0.18, Math.min(0.85, originRect.height / targetRect.height));
  const dur = isFastCadence() ? 150 : 340;

  paneEl.style.transition = 'none';
  paneEl.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
  paneEl.style.opacity = '0.7';
  paneEl.getBoundingClientRect();

  requestAnimationFrame(() => {
    paneEl.style.transition = `transform ${dur}ms cubic-bezier(0.19, 1, 0.22, 1), opacity ${Math.round(dur * 0.72)}ms ease`;
    paneEl.style.transform = 'translate3d(0, 0, 0) scale(1, 1)';
    paneEl.style.opacity = '1';
    setTimeout(() => { paneEl.style.transform = ''; paneEl.style.transition = ''; }, dur + 30);
  });
}

export function flipClosePane(paneEl, originRect, onDone) {
  if (!paneEl || !originRect || prefersReducedMotion()) { if (onDone) onDone(); return; }
  const curRect = paneEl.getBoundingClientRect();
  const dx = originRect.left - curRect.left;
  const dy = originRect.top - curRect.top;
  const sx = Math.max(0.45, Math.min(1.05, originRect.width / curRect.width));
  const sy = Math.max(0.18, Math.min(0.85, originRect.height / curRect.height));
  const dur = isFastCadence() ? 110 : 230;

  paneEl.style.transition = `transform ${dur}ms cubic-bezier(0.22, 1, 0.36, 1), opacity ${Math.round(dur * 0.85)}ms ease`;
  paneEl.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
  paneEl.style.opacity = '0';
  setTimeout(() => { if (onDone) onDone(); }, dur - 15);
}

export function animateListFlipInsert(streamEl, newEntryId) {
  if (!streamEl || prefersReducedMotion()) return;
  const newEl = document.getElementById(newEntryId);
  if (!newEl) return;
  const shiftH = newEl.offsetHeight + 4;

  newEl.style.transition = 'none';
  newEl.style.opacity = '0';
  newEl.style.transform = 'translate3d(0, -14px, 0) scale(0.985)';

  const siblings = Array.from(streamEl.children).filter((c) => c !== newEl);
  siblings.forEach((el) => { el.style.transition = 'none'; el.style.transform = `translate3d(0, -${shiftH}px, 0)`; });
  streamEl.getBoundingClientRect();

  requestAnimationFrame(() => {
    newEl.style.transition = 'transform 0.44s cubic-bezier(0.19, 1, 0.22, 1), opacity 0.32s ease';
    newEl.style.opacity = '1';
    newEl.style.transform = 'translate3d(0, 0, 0) scale(1)';
    siblings.forEach((el) => { el.style.transition = 'transform 0.44s cubic-bezier(0.19, 1, 0.22, 1)'; el.style.transform = 'translate3d(0, 0, 0)'; });
    setTimeout(() => {
      newEl.style.transition = ''; newEl.style.transform = '';
      siblings.forEach((el) => { el.style.transition = ''; el.style.transform = ''; });
    }, 460);
  });
}

// 5. Dynamic Occlusion Shadows & Depth Scaling
export function updateOcclusionShadows(workspaceEl) {
  if (!workspaceEl) return;
  const panes = Array.from(workspaceEl.querySelectorAll('.pane'));
  if (!panes.length) return;
  const rects = panes.map((p) => p.getBoundingClientRect());
  const total = panes.length;

  panes.forEach((pane, idx) => {
    if (idx === 0) pane.style.setProperty('--occ', '0');
    else {
      const prev = rects[idx - 1], cur = rects[idx];
      pane.style.setProperty('--occ', Math.max(0, Math.min(1, 1 - (cur.left - prev.left) / Math.max(1, prev.width))).toFixed(3));
    }
    pane.style.setProperty('--depth-scale', Math.max(0.955, 1 - (total - 1 - idx) * 0.015).toFixed(4));
    if (idx < total - 1) {
      const cur = rects[idx], next = rects[idx + 1];
      pane.style.setProperty('--under-dim', Math.max(0, Math.min(1, 1 - (next.left - cur.left) / Math.max(1, cur.width))).toFixed(3));
    } else {
      pane.style.setProperty('--under-dim', '0');
    }
  });
}

// 5b. Flick-to-Dismiss Horizontal Drag
export function attachFlickToDismiss(paneEl, handleEls, onDismiss) {
  if (!paneEl || !handleEls.length) return;
  let startX = 0, startTime = 0, curDx = 0, dragging = false;

  handleEls.forEach((handle) => {
    if (!handle) return;
    handle.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      dragging = true; startX = e.clientX; startTime = performance.now(); curDx = 0;
      paneEl.style.transition = 'none';
      handle.setPointerCapture(e.pointerId);
    });
    handle.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const rawDx = e.clientX - startX;
      curDx = rawDx <= 0 ? rawDx * 0.14 : rawDx * 0.85;
      const rot = Math.min(2.2, Math.max(-0.5, curDx * 0.008));
      const fade = Math.max(0.35, 1 - Math.max(0, curDx) / 420);
      paneEl.style.transform = `translate3d(${curDx.toFixed(1)}px, 0, 0) rotate(${rot.toFixed(2)}deg)`;
      paneEl.style.opacity = fade.toFixed(3);
    });
    const endDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      try { handle.releasePointerCapture(e.pointerId); } catch {}
      const velocity = curDx / Math.max(16, performance.now() - startTime);
      if (curDx > 125 || velocity > 0.62) {
        paneEl.style.transition = 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.18s ease';
        paneEl.style.transform = `translate3d(${Math.max(420, window.innerWidth * 0.55)}px, 0, 0) rotate(3deg)`;
        paneEl.style.opacity = '0';
        setTimeout(() => onDismiss(), 190);
      } else {
        paneEl.style.transition = 'transform 0.34s cubic-bezier(0.19, 1, 0.22, 1), opacity 0.22s ease';
        paneEl.style.transform = ''; paneEl.style.opacity = '1';
        setTimeout(() => { paneEl.style.transition = ''; }, 350);
      }
    };
    handle.addEventListener('pointerup', endDrag);
    handle.addEventListener('pointercancel', endDrag);
  });
}

// 6. Inertial Hover Popover with Safe-Triangle 140ms Intent Grace
const tiltRot = createSpring(0, 260, 22);
const popX = createSpring(0, 320, 28);
const popY = createSpring(0, 320, 28);
let popRaf = null, popLastMouseX = null, popElRef = null, popHideTimer = null, popInsidePopover = false;

function runPopLoop() {
  if (popRaf || !popElRef) return;
  let last = performance.now();
  const tick = (now) => {
    const dt = Math.min(0.032, (now - last) / 1000);
    last = now;
    tiltRot.target *= 0.86;
    const mX = stepSpring(popX, dt);
    const mY = stepSpring(popY, dt);
    const mR = stepSpring(tiltRot, dt);
    popElRef.style.transform = `translate3d(${popX.value.toFixed(1)}px, ${popY.value.toFixed(1)}px, 0) rotate(${tiltRot.value.toFixed(2)}deg)`;
    if (mX || mY || mR) popRaf = requestAnimationFrame(tick);
    else popRaf = null;
  };
  popRaf = requestAnimationFrame(tick);
}

export function initPopoverSafeTriangle(popEl) {
  if (!popEl) return;
  popEl.addEventListener('mouseenter', () => { popInsidePopover = true; clearTimeout(popHideTimer); });
  popEl.addEventListener('mouseleave', () => { popInsidePopover = false; scheduleHidePopover(popEl, 110); });
}

export function showInertialPopover(popEl, event) {
  clearTimeout(popHideTimer);
  popElRef = popEl;
  const x = Math.min(window.innerWidth - 304, Math.max(12, event.clientX + 12));
  const y = event.clientY + 150 > window.innerHeight ? Math.max(12, event.clientY - 134) : event.clientY + 14;
  popX.value = popX.target = x;
  popY.value = popY.target = y;
  tiltRot.value = tiltRot.target = 0;
  popLastMouseX = event.clientX;
  popEl.style.left = '0px'; popEl.style.top = '0px';
  popEl.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(0deg)`;
  popEl.classList.add('visible');
}

export function moveInertialPopover(popEl, event) {
  if (!popEl || !popEl.classList.contains('visible') || popInsidePopover || prefersReducedMotion()) return;
  popElRef = popEl;
  const x = Math.min(window.innerWidth - 304, Math.max(12, event.clientX + 12));
  const y = event.clientY + 150 > window.innerHeight ? Math.max(12, event.clientY - 134) : event.clientY + 14;
  const vx = popLastMouseX === null ? 0 : event.clientX - popLastMouseX;
  popLastMouseX = event.clientX;
  popX.target = x; popY.target = y;
  tiltRot.target = Math.max(-2.4, Math.min(2.4, vx * 0.2));
  runPopLoop();
}

export function scheduleHidePopover(popEl, delay = 140) {
  clearTimeout(popHideTimer);
  popHideTimer = setTimeout(() => {
    if (!popInsidePopover && popEl) { popEl.classList.remove('visible'); popLastMouseX = null; }
  }, delay);
}

export function hideInertialPopoverNow(popEl) {
  clearTimeout(popHideTimer);
  popInsidePopover = false;
  if (popEl) popEl.classList.remove('visible');
  popLastMouseX = null;
}

// 7. View Transition Circular Reveal
export function transitionThemeFromPoint(anchorEl, applyThemeFn) {
  if (!document.startViewTransition || !anchorEl || prefersReducedMotion()) { applyThemeFn(); return; }
  const rect = anchorEl.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const endRadius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  try {
    const t = document.startViewTransition(() => applyThemeFn());
    t.ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${endRadius}px at ${x}px ${y}px)`] },
        { duration: 460, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' }
      );
    }).catch(() => {});
  } catch { applyThemeFn(); }
}

// 8. In-Place Blur + Scale Morphing Feedback
export function morphButtonText(btn, nextLabel = '已复制', restoreMs = 1200) {
  if (!btn) return;
  const orig = btn.getAttribute('data-orig-html') || btn.innerHTML;
  btn.setAttribute('data-orig-html', orig);
  clearTimeout(btn._morphTimer);

  const checkSvg = `<svg class="morph-check" width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.2 8.6 6.4 11.8 13 4.6"/></svg>`;
  btn.classList.add('morphing');
  setTimeout(() => { btn.innerHTML = `<span style="display:inline-flex;align-items:center;gap:3px;">${checkSvg}${nextLabel}</span>`; btn.classList.remove('morphing'); }, 95);
  btn._morphTimer = setTimeout(() => {
    btn.classList.add('morphing');
    setTimeout(() => { btn.innerHTML = orig; btn.classList.remove('morphing'); }, 95);
  }, restoreMs);
}

// 9. Keycap HUD
let keycapTimer = null;
export function flashKeycapHUD(hudEl, label) {
  if (!hudEl) return;
  hudEl.textContent = label;
  hudEl.classList.remove('show');
  void hudEl.offsetWidth;
  hudEl.classList.add('show');
  clearTimeout(keycapTimer);
  keycapTimer = setTimeout(() => hudEl.classList.remove('show'), 540);
}

// 10. V16 Generative Text Specimen Card (Seeded by Text Hash, Length & Punctuation Rhythm)
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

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

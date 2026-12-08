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

// 10. Craig Mod Letterpress Quote Card (3 Paper Stocks: cream / charcoal / warmgray -> { blob, url })
export function renderQuoteCardAsset(quoteText, noteNum, dateStr, stock = 'cream') {
  return new Promise((resolve) => {
    const stocks = {
      cream:    { bg: '#FAF8F3', ink: '#161614', muted: '#85827A', rule: 'rgba(22,22,20,0.16)', frame: 'rgba(22,22,20,0.09)', pattern: 'dots', patColor: 'rgba(22,22,20,0.065)' },
      charcoal: { bg: '#111113', ink: '#F0EFEA', muted: '#7A7A82', rule: 'rgba(240,239,234,0.22)', frame: 'rgba(240,239,234,0.10)', pattern: 'grid', patColor: 'rgba(240,239,234,0.045)' },
      warmgray: { bg: '#EAE7E0', ink: '#1A1917', muted: '#726F67', rule: 'rgba(26,25,23,0.20)', frame: 'rgba(26,25,23,0.11)', pattern: 'lines', patColor: 'rgba(26,25,23,0.045)' }
    };
    const p = stocks[stock] || stocks.cream;
    const canvas = document.createElement('canvas');
    const W = 920, padX = 84, maxW = W - padX * 2;
    const ctx = canvas.getContext('2d');
    ctx.font = '400 31px "Newsreader", "Songti SC", Georgia, serif';

    const lines = [];
    let line = '';
    for (const ch of quoteText) {
      if (ch === '\n') { lines.push(line); line = ''; continue; }
      const test = line + ch;
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = ch; }
      else line = test;
    }
    if (line) lines.push(line);

    const lineH = 52;
    const H = Math.max(460, 260 + lines.length * lineH);
    canvas.width = W; canvas.height = H;

    // Paper Base
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, W, H);

    // Paper Stock Pattern
    if (p.pattern === 'dots') {
      ctx.fillStyle = p.patColor;
      for (let y = 26; y < H; y += 26) for (let x = 26; x < W; x += 26) ctx.fillRect(x, y, 1.5, 1.5);
    } else if (p.pattern === 'grid') {
      ctx.strokeStyle = p.patColor;
      ctx.lineWidth = 1;
      for (let x = 32; x < W; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 32; y < H; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    } else {
      ctx.strokeStyle = p.patColor;
      ctx.lineWidth = 1;
      for (let y = 136; y < H - 100; y += lineH) { ctx.beginPath(); ctx.moveTo(padX, y); ctx.lineTo(W - padX, y); ctx.stroke(); }
    }

    // Letterpress Border Frame
    ctx.strokeStyle = p.frame;
    ctx.lineWidth = 1;
    ctx.strokeRect(26, 26, W - 52, H - 52);

    // Top Colophon (No.02 · Date)
    const numStr = `No.${String(noteNum || 1).padStart(2, '0')}`;
    ctx.fillStyle = p.muted;
    ctx.font = '400 15px "JetBrains Mono", monospace';
    ctx.fillText(numStr, padX, 74);
    const dw = ctx.measureText(dateStr).width;
    ctx.fillText(dateStr, W - padX - dw, 74);

    // Quote Vertical Rule
    ctx.fillStyle = p.rule;
    ctx.fillRect(padX - 24, 122, 2, Math.max(40, lines.length * lineH - 12));

    // Quote Body
    ctx.fillStyle = p.ink;
    ctx.font = '400 31px "Newsreader", "Songti SC", Georgia, serif';
    lines.forEach((l, i) => ctx.fillText(l, padX, 154 + i * lineH));

    // Bottom Colophon
    ctx.fillStyle = p.muted;
    ctx.font = 'italic 400 18px "Newsreader", Georgia, serif';
    ctx.fillText('working in public', padX, H - 58);
    ctx.font = '400 14px "JetBrains Mono", monospace';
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

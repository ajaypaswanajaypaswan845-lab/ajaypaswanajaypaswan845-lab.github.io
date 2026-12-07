// Physics Engine: Interactive Dot Grid Canvas, Springs, FLIP Morph, Flick-to-Dismiss, Depth Occlusion & Keycap HUD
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

// 0. Interactive Magnetic Pen-Tip Dot Grid Canvas (60fps, auto-sleeps when idle)
export function initInteractiveDotGrid(canvas) {
  if (!canvas) return () => {};
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const SPACING = 24;
  const RADIUS = 115;
  let width = 0, height = 0, dpr = 1;
  let mouseX = -9999, mouseY = -9999;
  let smoothX = -9999, smoothY = -9999;
  let active = false;
  let rafId = null;

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawFrame();
  }

  function drawFrame() {
    ctx.clearRect(0, 0, width, height);
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const baseRgb = isDark ? '255,255,255' : '17,17,17';
    const baseAlpha = isDark ? 0.07 : 0.075;
    const cx = width * 0.5;
    const cy = height * 0.34;
    const rx = width * 0.62;
    const ry = height * 0.68;

    for (let y = SPACING * 0.5; y < height; y += SPACING) {
      for (let x = SPACING * 0.5; x < width; x += SPACING) {
        // Soft radial vignette falloff
        const vx = (x - cx) / rx;
        const vy = (y - cy) / ry;
        const vig = Math.max(0, 1 - (vx * vx + vy * vy) * 0.85);
        if (vig <= 0.02) continue;

        let dx = smoothX - x;
        let dy = smoothY - y;
        let dist = Math.hypot(dx, dy);
        let drawX = x;
        let drawY = y;
        let dotR = 0.95;
        let alpha = baseAlpha * vig;

        if (active && dist < RADIUS) {
          const inf = Math.pow(1 - dist / RADIUS, 1.8);
          // Subtle 1.8px magnetic pull toward pen tip
          const pull = inf * 1.9;
          if (dist > 0.5) {
            drawX += (dx / dist) * pull;
            drawY += (dy / dist) * pull;
          }
          dotR = 0.95 + inf * 0.95;
          alpha = Math.min(isDark ? 0.36 : 0.28, alpha + inf * (isDark ? 0.26 : 0.18));
        }

        ctx.fillStyle = `rgba(${baseRgb}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(drawX, drawY, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function loop() {
    const dx = mouseX - smoothX;
    const dy = mouseY - smoothY;
    smoothX += dx * 0.22;
    smoothY += dy * 0.22;
    drawFrame();
    if (Math.abs(dx) > 0.3 || Math.abs(dy) > 0.3) {
      rafId = requestAnimationFrame(loop);
    } else {
      rafId = null;
    }
  }

  window.addEventListener('mousemove', (e) => {
    if (!active) {
      smoothX = e.clientX;
      smoothY = e.clientY;
    }
    active = true;
    mouseX = e.clientX;
    mouseY = e.clientY;
    if (!rafId) rafId = requestAnimationFrame(loop);
  }, { passive: true });

  document.addEventListener('mouseleave', () => {
    active = false;
    mouseX = -9999;
    mouseY = -9999;
    drawFrame();
  });

  window.addEventListener('resize', resize);
  resize();
  return drawFrame;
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

  if (instant) {
    segX.value = segX.target = targetX;
    segW.value = segW.target = targetW;
    segX.velocity = segW.velocity = 0;
    indicatorEl.style.transform = `translate3d(${targetX}px, 0, 0)`;
    indicatorEl.style.width = `${targetW}px`;
    return;
  }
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
  const wRect = wrapEl.getBoundingClientRect();
  const rRect = rowEl.getBoundingClientRect();
  const targetY = rRect.top - wRect.top;
  const targetH = rRect.height;

  if (!plateInit) {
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

// 3. Dock Icon Proximity Magnification
export function initDockPhysics(iconsBox) {
  if (!iconsBox) return;
  iconsBox.addEventListener('mousemove', (e) => {
    iconsBox.querySelectorAll('.dock-btn').forEach((btn) => {
      if (btn.style.display === 'none') return;
      const rect = btn.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const dist = Math.abs(e.clientX - cx);
      const influence = Math.max(0, 1 - dist / 90);
      const scale = 1 + influence * 0.14;
      const lift = -influence * 3;
      btn.style.transform = `translate3d(0, ${lift.toFixed(2)}px, 0) scale(${scale.toFixed(3)})`;
    });
  });
  iconsBox.addEventListener('mouseleave', () => {
    iconsBox.querySelectorAll('.dock-btn').forEach((btn) => {
      btn.style.transform = 'translate3d(0, 0, 0) scale(1)';
    });
  });
}

// 4. FLIP Shared-Element Morph (Note Card <-> Reading Pane)
export function flipOpenPane(paneEl, originRect) {
  if (!paneEl || !originRect) return;
  const targetRect = paneEl.getBoundingClientRect();
  if (!targetRect.width || !targetRect.height) return;

  const dx = originRect.left - targetRect.left;
  const dy = originRect.top - targetRect.top;
  const sx = Math.max(0.45, Math.min(1.05, originRect.width / targetRect.width));
  const sy = Math.max(0.18, Math.min(0.85, originRect.height / targetRect.height));

  paneEl.style.transition = 'none';
  paneEl.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
  paneEl.style.opacity = '0.68';
  paneEl.getBoundingClientRect();

  requestAnimationFrame(() => {
    paneEl.style.transition = 'transform 0.46s cubic-bezier(0.19, 1, 0.22, 1), opacity 0.3s cubic-bezier(0.19, 1, 0.22, 1)';
    paneEl.style.transform = 'translate3d(0, 0, 0) scale(1, 1)';
    paneEl.style.opacity = '1';
    setTimeout(() => { paneEl.style.transform = ''; paneEl.style.transition = ''; }, 480);
  });
}

export function flipClosePane(paneEl, originRect, onDone) {
  if (!paneEl || !originRect) { if (onDone) onDone(); return; }
  const curRect = paneEl.getBoundingClientRect();
  const dx = originRect.left - curRect.left;
  const dy = originRect.top - curRect.top;
  const sx = Math.max(0.45, Math.min(1.05, originRect.width / curRect.width));
  const sy = Math.max(0.18, Math.min(0.85, originRect.height / curRect.height));

  paneEl.style.transition = 'transform 0.34s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.26s ease';
  paneEl.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
  paneEl.style.opacity = '0';
  setTimeout(() => { if (onDone) onDone(); }, 280);
}

// 4b. FLIP List-Insertion Animation (smoothly pushes existing notes down when publishing a new note)
export function animateListFlipInsert(streamEl, newEntryId) {
  if (!streamEl) return;
  const newEl = document.getElementById(newEntryId);
  if (!newEl) return;
  const shiftH = newEl.getBoundingClientRect().height + 4;

  // Animate new entry settling in
  newEl.style.transition = 'none';
  newEl.style.opacity = '0';
  newEl.style.transform = 'translate3d(0, -14px, 0) scale(0.985)';

  // Invert existing siblings upward by shiftH
  const siblings = Array.from(streamEl.children).filter((c) => c !== newEl);
  siblings.forEach((el) => {
    el.style.transition = 'none';
    el.style.transform = `translate3d(0, -${shiftH}px, 0)`;
  });

  streamEl.getBoundingClientRect();

  requestAnimationFrame(() => {
    newEl.style.transition = 'transform 0.48s cubic-bezier(0.19, 1, 0.22, 1), opacity 0.36s ease';
    newEl.style.opacity = '1';
    newEl.style.transform = 'translate3d(0, 0, 0) scale(1)';

    siblings.forEach((el) => {
      el.style.transition = 'transform 0.48s cubic-bezier(0.19, 1, 0.22, 1)';
      el.style.transform = 'translate3d(0, 0, 0)';
    });
    setTimeout(() => {
      newEl.style.transition = '';
      newEl.style.transform = '';
      siblings.forEach((el) => { el.style.transition = ''; el.style.transform = ''; });
    }, 520);
  });
}

// 5. Dynamic Physical Occlusion Shadows & Depth Scaling
export function updateOcclusionShadows(workspaceEl) {
  if (!workspaceEl) return;
  const panes = Array.from(workspaceEl.querySelectorAll('.pane'));
  if (!panes.length) return;
  const rects = panes.map((p) => p.getBoundingClientRect());
  const total = panes.length;

  panes.forEach((pane, idx) => {
    if (idx === 0) {
      pane.style.setProperty('--occ', '0');
    } else {
      const prev = rects[idx - 1];
      const cur = rects[idx];
      const overlap = Math.max(0, Math.min(1, 1 - (cur.left - prev.left) / Math.max(1, prev.width)));
      pane.style.setProperty('--occ', overlap.toFixed(3));
    }

    const depthFromTop = total - 1 - idx;
    const depthScale = Math.max(0.955, 1 - depthFromTop * 0.015);
    pane.style.setProperty('--depth-scale', depthScale.toFixed(4));

    if (idx < total - 1) {
      const cur = rects[idx];
      const next = rects[idx + 1];
      const covered = Math.max(0, Math.min(1, 1 - (next.left - cur.left) / Math.max(1, cur.width)));
      pane.style.setProperty('--under-dim', covered.toFixed(3));
    } else {
      pane.style.setProperty('--under-dim', '0');
    }
  });
}

// 5b. Flick-to-Dismiss Horizontal Drag Gesture on Pane Header / Spine
export function attachFlickToDismiss(paneEl, handleEls, onDismiss) {
  if (!paneEl || !handleEls.length) return;
  let startX = 0, startTime = 0, curDx = 0, dragging = false;

  handleEls.forEach((handle) => {
    if (!handle) return;
    handle.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      dragging = true;
      startX = e.clientX;
      startTime = performance.now();
      curDx = 0;
      paneEl.style.transition = 'none';
      handle.setPointerCapture(e.pointerId);
    });

    handle.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const rawDx = e.clientX - startX;
      if (rawDx <= 0) {
        curDx = rawDx * 0.14; // strong resistance pulling left
      } else {
        curDx = rawDx * 0.85;
      }
      const rot = Math.min(2.2, Math.max(-0.5, curDx * 0.008));
      const fade = Math.max(0.35, 1 - Math.max(0, curDx) / 420);
      paneEl.style.transform = `translate3d(${curDx.toFixed(1)}px, 0, 0) rotate(${rot.toFixed(2)}deg)`;
      paneEl.style.opacity = fade.toFixed(3);
    });

    const endDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      try { handle.releasePointerCapture(e.pointerId); } catch {}
      const elapsed = Math.max(16, performance.now() - startTime);
      const velocity = curDx / elapsed; // px/ms

      if (curDx > 125 || velocity > 0.62) {
        paneEl.style.transition = 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease';
        paneEl.style.transform = `translate3d(${Math.max(420, window.innerWidth * 0.55)}px, 0, 0) rotate(3deg)`;
        paneEl.style.opacity = '0';
        setTimeout(() => onDismiss(), 230);
      } else {
        paneEl.style.transition = 'transform 0.38s cubic-bezier(0.19, 1, 0.22, 1), opacity 0.25s ease';
        paneEl.style.transform = '';
        paneEl.style.opacity = '1';
        setTimeout(() => { paneEl.style.transition = ''; }, 390);
      }
    };

    handle.addEventListener('pointerup', endDrag);
    handle.addEventListener('pointercancel', endDrag);
  });
}

// 6. Inertial Cursor-Velocity Tilt Hover Popover
const tiltRot = createSpring(0, 260, 22);
const popX = createSpring(0, 320, 28);
const popY = createSpring(0, 320, 28);
let popRaf = null;
let popLastMouseX = null;
let popElRef = null;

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

export function showInertialPopover(popEl, event) {
  popElRef = popEl;
  const x = Math.min(window.innerWidth - 304, Math.max(12, event.clientX + 14));
  const y = event.clientY + 150 > window.innerHeight ? Math.max(12, event.clientY - 134) : event.clientY + 16;
  popX.value = popX.target = x;
  popY.value = popY.target = y;
  tiltRot.value = tiltRot.target = 0;
  popLastMouseX = event.clientX;
  popEl.style.left = '0px';
  popEl.style.top = '0px';
  popEl.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(0deg)`;
  popEl.classList.add('visible');
}

export function moveInertialPopover(popEl, event) {
  if (!popEl || !popEl.classList.contains('visible')) return;
  popElRef = popEl;
  const x = Math.min(window.innerWidth - 304, Math.max(12, event.clientX + 14));
  const y = event.clientY + 150 > window.innerHeight ? Math.max(12, event.clientY - 134) : event.clientY + 16;
  const vx = popLastMouseX === null ? 0 : event.clientX - popLastMouseX;
  popLastMouseX = event.clientX;
  popX.target = x;
  popY.target = y;
  tiltRot.target = Math.max(-2.6, Math.min(2.6, vx * 0.22));
  runPopLoop();
}

export function hideInertialPopover(popEl) {
  if (popEl) popEl.classList.remove('visible');
  popLastMouseX = null;
}

// 7. View Transition Circular Light/Dark Reveal from Click Point
export function transitionThemeFromPoint(anchorEl, applyThemeFn) {
  if (!document.startViewTransition || !anchorEl) {
    applyThemeFn();
    return;
  }
  const rect = anchorEl.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const endRadius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

  try {
    const transition = document.startViewTransition(() => {
      applyThemeFn();
    });
    transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`
          ]
        },
        {
          duration: 480,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)'
        }
      );
    }).catch(() => {});
  } catch {
    applyThemeFn();
  }
}

// 8. Icon/Text Morphing Feedback with Hand-drawn Checkmark SVG
export function morphButtonText(btn, nextLabel = '已复制', restoreMs = 1500) {
  if (!btn) return;
  const orig = btn.getAttribute('data-orig-html') || btn.innerHTML;
  btn.setAttribute('data-orig-html', orig);
  clearTimeout(btn._morphTimer);

  const checkSvg = `<svg class="morph-check" width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.2 8.6 6.4 11.8 13 4.6"/></svg>`;
  btn.classList.add('morphing');
  setTimeout(() => {
    btn.innerHTML = `<span style="display:inline-flex;align-items:center;gap:3px;">${checkSvg}${nextLabel}</span>`;
    btn.classList.remove('morphing');
  }, 100);

  btn._morphTimer = setTimeout(() => {
    btn.classList.add('morphing');
    setTimeout(() => {
      btn.innerHTML = orig;
      btn.classList.remove('morphing');
    }, 100);
  }, restoreMs);
}

// 9. Keycap HUD (0.55s tactile floating keycap feedback)
let keycapTimer = null;
export function flashKeycapHUD(hudEl, label) {
  if (!hudEl) return;
  hudEl.textContent = label;
  hudEl.classList.remove('show');
  void hudEl.offsetWidth;
  hudEl.classList.add('show');
  clearTimeout(keycapTimer);
  keycapTimer = setTimeout(() => hudEl.classList.remove('show'), 560);
}

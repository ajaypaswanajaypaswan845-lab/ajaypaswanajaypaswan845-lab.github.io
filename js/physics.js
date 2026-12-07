// Physics Engine: Springs, FLIP Morph, Occlusion Shadows, Inertial Tilt, View Transition Reveal & Morphing Text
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

// 4. FLIP Shared-Element Morph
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

// 5. Dynamic Physical Occlusion Shadows
export function updateOcclusionShadows(workspaceEl) {
  if (!workspaceEl) return;
  const panes = Array.from(workspaceEl.querySelectorAll('.pane'));
  if (!panes.length) return;
  const rects = panes.map((p) => p.getBoundingClientRect());
  panes.forEach((pane, idx) => {
    if (idx === 0) {
      pane.style.setProperty('--occ', '0');
    } else {
      const prev = rects[idx - 1];
      const cur = rects[idx];
      const overlap = Math.max(0, Math.min(1, 1 - (cur.left - prev.left) / Math.max(1, prev.width)));
      pane.style.setProperty('--occ', overlap.toFixed(3));
    }
    if (idx < panes.length - 1) {
      const cur = rects[idx];
      const next = rects[idx + 1];
      const covered = Math.max(0, Math.min(1, 1 - (next.left - cur.left) / Math.max(1, cur.width)));
      pane.style.setProperty('--under-dim', covered.toFixed(3));
    } else {
      pane.style.setProperty('--under-dim', '0');
    }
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

// 8. Morphing Button Text Feedback (micro-blur swap)
export function morphButtonText(btn, nextText, restoreMs = 1500) {
  if (!btn) return;
  const orig = btn.getAttribute('data-orig-text') || btn.textContent;
  btn.setAttribute('data-orig-text', orig);
  clearTimeout(btn._morphTimer);

  btn.classList.add('morphing');
  setTimeout(() => {
    btn.textContent = nextText;
    btn.classList.remove('morphing');
  }, 110);

  btn._morphTimer = setTimeout(() => {
    btn.classList.add('morphing');
    setTimeout(() => {
      btn.textContent = orig;
      btn.classList.remove('morphing');
    }, 110);
  }, restoreMs);
}

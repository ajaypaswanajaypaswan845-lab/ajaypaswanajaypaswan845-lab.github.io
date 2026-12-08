// Main Application Orchestrator — Thin Entry Point Wiring Modular UI & Core Engines
import { CONFIG, FALLBACK_NOTES, analyzeNote } from './config.js';
import {
  isSoundEnabled, setSoundEnabled, playTick, playSegmentDetent,
  playStamp, playRatchetClick, playKeystroke, playPaperLift, playPaperSettle,
  playZenChime, playResonanceChime
} from './sound.js';
import {
  registerRapidAction, initPenSpotlight, moveSegIndicator, initDockPhysics,
  updateOcclusionShadows, initPopoverSafeTriangle, transitionThemeFromPoint,
  morphButtonText, flashKeycapHUD
} from './physics.js';
import { storageGet, storageSet, storageRemove, loadRepoAndIssues } from './github.js';
import {
  state, $, bus, showToast, copyText, shortNoteHash, spawnZenRipple,
  applyContinuousSolarLight, recordPatinaVisit
} from './store.js';
import { renderAll, renderPatinaTrails, setupFeedDelegation } from './ui/feed.js';
import {
  focusStackedPane, openAboutCard, openNoteInStack, closeStack,
  updateStackProgress, renderStack, setupStackDelegation,
  runRandomShuffleRitual, handleHashDeepLink
} from './ui/stack.js';
import { initWorksGallery, openSculptureOverlay, closeSculptureOverlay } from './ui/works.js';
import {
  initComposerShader, pulseComposerShader,
  hideSelectionChip, handleTextSelection, generateAndShowQuoteCard, closeQuoteModal,
  openCmdk, closeCmdk, renderCmdkBody, copyBundle,
  openComposer, closeComposer, saveDraftLocally, publishNote, handleImageUpload,
  applyWriterMode, openAuthModal, handleVerifyToken, handleSaveNow
} from './ui/overlays.js';

// Register cross-module callbacks on the lightweight bus
Object.assign(bus, {
  renderAll,
  renderPatinaTrails,
  openNoteInStack,
  openAboutCard,
  closeStack,
  openComposer,
  openAuthModal,
  closeQuoteModal,
  hideSelectionChip,
  openSculptureOverlay,
  closeSculptureOverlay,
  runRandomShuffleRitual,
  generateAndShowQuoteCard,
  copyBundle,
  applyTheme
});

function initTheme() {
  applyContinuousSolarLight();
  const saved = storageGet('notes_theme');
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  applyTheme(saved || (prefersDark ? 'dark' : 'light'));
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  storageSet('notes_theme', theme);
  applyContinuousSolarLight();
}

function initSound() {
  const saved = storageGet('notes_sound', '0') === '1';
  setSoundEnabled(saved);
  updateSoundButtonUI();
}

function updateSoundButtonUI() {
  const on = isSoundEnabled();
  const btn = $('dockSoundBtn');
  if (!btn) return;
  btn.classList.toggle('sound-on', on);
  $('soundOffPath').style.display = on ? 'none' : 'block';
  $('dockSoundTip').textContent = on ? '触觉微音效：开' : '触觉微音效：关';
}

async function loadData() {
  try {
    const { description, notes } = await loadRepoAndIssues(state.token);
    if (description) $('nowStatusText').textContent = description;
    state.notes = notes;
    $('syncMetaCount').textContent = `${String(state.notes.length).padStart(2, '0')} ARCHIVED`;
    const tel = $('archiveTelemetry');
    if (tel && state.notes.length) tel.textContent = `ARC—${String(state.notes.length).padStart(2, '0')} // SHA·${shortNoteHash(state.notes[0])} · ${state.solarTag || 'SOL'}`;
  } catch {
    state.notes = FALLBACK_NOTES;
    $('syncMetaCount').textContent = `${String(state.notes.length).padStart(2, '0')} ARCHIVED`;
    const tel = $('archiveTelemetry');
    if (tel && state.notes.length) tel.textContent = `ARC—${String(state.notes.length).padStart(2, '0')} // SHA·${shortNoteHash(state.notes[0])} · ${state.solarTag || 'SOL'}`;
  }
  renderAll(false);
  handleHashDeepLink();
}

function bindEvents() {
  initPopoverSafeTriangle($('hoverPopover'));
  setupFeedDelegation();
  setupStackDelegation();

  // Wake Reading Sanctuary silently when cursor approaches top/bottom edge
  window.addEventListener('mousemove', (e) => {
    if (!document.body.classList.contains('reading-sanctuary')) return;
    if (e.clientY < 76 || e.clientY > window.innerHeight - 96) {
      document.body.classList.remove('reading-sanctuary');
    }
  }, { passive: true });

  // Path Trail click navigation
  $('pathTrail').addEventListener('click', (e) => {
    const node = e.target.closest('[data-trail-idx]');
    if (!node) return;
    playTick(1600);
    focusStackedPane(Number(node.getAttribute('data-trail-idx')));
  });

  $('openAboutBtn').addEventListener('click', openAboutCard);

  // V15 Maison Archive Matrix (00-03) 0ms Hard Cut
  const matEl = $('maisonMatrix');
  if (matEl) {
    matEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-matrix-maturity]');
      if (!btn) return;
      const val = btn.getAttribute('data-matrix-maturity');
      const dockBtn = $('dockSegment').querySelector(`[data-maturity="${val}"]`);
      if (dockBtn) dockBtn.click();
    });
  }

  // V15 Hidden Zen Dot-Grid Ripple Toy (Blank Space Click / Long-Press)
  let zenPressTimer = null;
  let zenDeepTriggered = false;
  let zenStartX = 0, zenStartY = 0;
  document.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    if (e.target.closest('.note-entry, .masthead, .dock, .pane, .modal-card, .cmdk-card, .composer-drawer, .vernier-rail, .selection-chip, .path-trail, .active-context, button, a, input, textarea')) return;
    zenStartX = e.clientX;
    zenStartY = e.clientY;
    zenDeepTriggered = false;
    clearTimeout(zenPressTimer);
    zenPressTimer = setTimeout(() => {
      zenDeepTriggered = true;
      spawnZenRipple(zenStartX, zenStartY, false, true);
      playZenChime(zenStartX / Math.max(1, window.innerWidth), true);
    }, 320);
  });
  document.addEventListener('pointerup', (e) => {
    clearTimeout(zenPressTimer);
    if (zenDeepTriggered) { zenDeepTriggered = false; return; }
    if (e.button !== 0) return;
    if (e.target.closest('.note-entry, .masthead, .dock, .pane, .modal-card, .cmdk-card, .composer-drawer, .vernier-rail, .selection-chip, .path-trail, .active-context, button, a, input, textarea')) return;
    if (Math.hypot(e.clientX - zenStartX, e.clientY - zenStartY) > 10) return;
    if (window.getSelection && window.getSelection().toString().trim().length > 0) return;
    spawnZenRipple(e.clientX, e.clientY, false, false);
    playZenChime(e.clientX / Math.max(1, window.innerWidth), false);
  });
  document.addEventListener('pointercancel', () => clearTimeout(zenPressTimer));
  $('homeResetBtn').addEventListener('click', () => {
    registerRapidAction(); playSegmentDetent(0);
    state.maturityFilter = 'all'; state.activeTag = null; state.searchQuery = ''; state.monographMode = false;
    const firstSeg = $('dockSegment').querySelector('[data-maturity="all"]');
    $('dockSegment').querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === firstSeg));
    moveSegIndicator($('dockSegment'), $('segIndicator'), firstSeg, false);
    closeStack(false); renderAll(true);
  });

  $('dockSegment').querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.getAttribute('data-maturity');
      const step = Number(btn.getAttribute('data-step') || 0);
      if (state.maturityFilter === val && !state.monographMode) return;
      registerRapidAction(); playSegmentDetent(step);
      state.maturityFilter = val; state.monographMode = false;
      $('dockSegment').querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
      moveSegIndicator($('dockSegment'), $('segIndicator'), btn, false);
      closeStack(true); renderAll(true);
    });
  });

  $('clearFilterBtn').addEventListener('click', () => { playTick(1400); state.activeTag = null; state.searchQuery = ''; state.monographMode = false; renderAll(true); });
  $('inlineMonographBtn').addEventListener('click', () => { playTick(1600); state.monographMode = !state.monographMode; renderAll(true); });

  $('dockSearchBtn').addEventListener('click', openCmdk);
  $('dockRandomBtn').addEventListener('click', () => { playPaperLift(); openSculptureOverlay(); });
  $('dockThemeBtn').addEventListener('click', (e) => {
    playTick(1500);
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    transitionThemeFromPoint(e.currentTarget, () => applyTheme(next));
  });
  $('dockSoundBtn').addEventListener('click', () => {
    const next = !isSoundEnabled();
    setSoundEnabled(next); storageSet('notes_sound', next ? '1' : '0'); updateSoundButtonUI();
    if (next) playRatchetClick();
    showToast(next ? '触觉微音效已开启' : '已静音');
  });
  $('dockAuthBtn').addEventListener('click', openAuthModal);
  $('dockWriteBtn').addEventListener('click', () => openComposer(null));

  // Selection-as-Canvas
  document.addEventListener('mouseup', () => setTimeout(handleTextSelection, 10));
  document.addEventListener('mousedown', (e) => { if (!e.target.closest('#selectionChip')) hideSelectionChip(); });

  $('selCopyBtn').addEventListener('click', (e) => {
    playStamp();
    const srcNote = state.notes.find((n) => n.number === state.selectedQuoteSourceNum);
    const title = srcNote ? analyzeNote(srcNote).displayTitle : `Note #${state.selectedQuoteSourceNum}`;
    const url = `${location.origin}${location.pathname}#note-${state.selectedQuoteSourceNum}`;
    morphButtonText(e.currentTarget, '已复制', 700);
    copyText(`> ${state.selectedQuoteText}\n\n— [${title}](${url})`, '', true);
    setTimeout(() => { hideSelectionChip(); window.getSelection().removeAllRanges(); }, 620);
  });

  $('selResonateBtn').addEventListener('click', (e) => {
    const btn = e.currentTarget;
    const rect = btn.getBoundingClientRect();
    spawnZenRipple(rect.left + rect.width / 2, rect.top + rect.height / 2, true, true);
    playResonanceChime();
    const num = state.selectedQuoteSourceNum;
    const quote = state.selectedQuoteText;
    const prefill = `> ${quote}\n\n看到这句很有共鸣：`;
    copyText(prefill, '', true);
    morphButtonText(btn, '已同频', 900);
    const issueUrl = `https://github.com/${CONFIG.owner}/${CONFIG.repo}/issues/${num}#new_comment_field`;
    showToast(`已复制这句引文，想聊两句？<a href="${issueUrl}" target="_blank" rel="noopener">去 #${num} 留个暗号 ↗</a>`, true);
    setTimeout(() => { hideSelectionChip(); window.getSelection().removeAllRanges(); }, 760);
  });

  $('selCardBtn').addEventListener('click', async () => {
    playStamp();
    const defaultStock = document.documentElement.getAttribute('data-theme') === 'dark' ? 'charcoal' : 'cream';
    await generateAndShowQuoteCard(defaultStock);
    $('quoteCardModal').classList.add('open');
    hideSelectionChip();
    window.getSelection().removeAllRanges();
  });

  $('paperDots').addEventListener('click', async (e) => {
    const dot = e.target.closest('.paper-dot');
    if (!dot) return;
    playTick(1700);
    await generateAndShowQuoteCard(dot.getAttribute('data-stock'));
  });

  $('copyQuoteImgBtn').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    playStamp();
    let copied = false;
    try {
      if (state.activeQuoteBlob && navigator.clipboard && navigator.clipboard.write && window.ClipboardItem) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': state.activeQuoteBlob })]);
        copied = true;
      }
    } catch {}
    if (copied) {
      morphButtonText(btn, '已复制', 1200);
    } else {
      // Graceful fallback: trigger PNG download if clipboard image write is restricted
      $('downloadQuoteCardBtn').click();
      morphButtonText(btn, '已保存', 1200);
    }
  });

  $('closeQuoteCardBtn').addEventListener('click', closeQuoteModal);
  $('quoteCardModal').addEventListener('click', (e) => { if (e.target === $('quoteCardModal')) closeQuoteModal(); });
  $('quoteToNoteBtn').addEventListener('click', () => {
    closeQuoteModal();
    openComposer(null, `> ${state.selectedQuoteText}\n\n（引自 #${state.selectedQuoteSourceNum}）\n\n`);
  });

  let scrollRaf = null;
  $('stackWorkspace').addEventListener('scroll', () => {
    hideSelectionChip();
    if (scrollRaf) return;
    scrollRaf = requestAnimationFrame(() => { const w = $('stackWorkspace'); updateOcclusionShadows(w); updateStackProgress(w); scrollRaf = null; });
  }, { passive: true });
  $('stackBackdrop').addEventListener('click', () => closeStack(false));

  $('cmdkCloseBtn').addEventListener('click', closeCmdk);
  $('cmdkOverlay').addEventListener('click', (e) => { if (e.target === $('cmdkOverlay')) closeCmdk(); });
  $('cmdkInput').addEventListener('input', renderCmdkBody);
  $('cmdkInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') { state.searchQuery = $('cmdkInput').value.trim(); closeCmdk(); closeStack(true); renderAll(true); } });

  $('closeComposerBtn').addEventListener('click', closeComposer);
  $('publishNoteBtn').addEventListener('click', publishNote);
  ['composerTitle', 'composerContent', 'composerTags'].forEach((id) => $(id).addEventListener('input', saveDraftLocally));
  $('composerContent').addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); publishNote(); return; }
    pulseComposerShader(e.key === 'Backspace' ? 0.9 : 0.55, $('composerContent').value.length, e.key === 'Backspace');
    if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.length === 1) playKeystroke(e.key.charCodeAt(0));
  });
  $('composerTitle').addEventListener('keydown', (e) => { pulseComposerShader(e.key === 'Backspace' ? 0.9 : 0.55, $('composerContent').value.length, e.key === 'Backspace');
    if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.length === 1) playKeystroke(e.key.charCodeAt(0)); });
  $('composerContent').addEventListener('paste', (e) => {
    const items = e.clipboardData && e.clipboardData.items;
    if (!items) return;
    for (const item of items) { if (item.type.startsWith('image/')) { e.preventDefault(); handleImageUpload(item.getAsFile()); break; } }
  });
  $('imageFileInput').addEventListener('change', (e) => { if (e.target.files && e.target.files[0]) { handleImageUpload(e.target.files[0]); e.target.value = ''; } });

  $('cancelAuthBtn').addEventListener('click', () => $('authModal').classList.remove('open'));
  $('saveTokenBtn').addEventListener('click', handleVerifyToken);
  $('clearTokenBtn').addEventListener('click', () => { storageRemove('gh_writer_token'); applyWriterMode(''); closeComposer(); $('authModal').classList.remove('open'); showToast('已退出'); });
  $('editNowBtn').addEventListener('click', () => { $('nowInput').value = $('nowStatusText').textContent; $('nowModal').classList.add('open'); setTimeout(() => $('nowInput').focus(), 50); });
  $('cancelNowBtn').addEventListener('click', () => $('nowModal').classList.remove('open'));
  $('saveNowBtn').addEventListener('click', handleSaveNow);

  // Capture-phase keyboard handler so ArrowLeft / ArrowRight reliably navigate stacked panes
  window.addEventListener('keydown', (e) => {
    const tag = document.activeElement && document.activeElement.tagName;
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || (document.activeElement && document.activeElement.isContentEditable);

    if (e.key === 'Escape') {
      registerRapidAction(); flashKeycapHUD($('keycapHud'), 'ESC');
      closeCmdk(); closeComposer(); hideSelectionChip(); closeQuoteModal(); closeSculptureOverlay();
      $('authModal').classList.remove('open'); $('nowModal').classList.remove('open');
      if (state.paneStack.length === 1) closeStack(false);
      else if (state.paneStack.length > 1) {
        playPaperSettle(); state.paneStack.pop();
        state.focusedPaneIdx = Math.min(state.focusedPaneIdx, state.paneStack.length - 1);
        renderStack(null);
      }
      return;
    }

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault(); flashKeycapHUD($('keycapHud'), '⌘K'); openCmdk(); return;
    }
    if (typing) return;

    if (state.paneStack.length > 1 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      e.stopPropagation();
      const delta = e.key === 'ArrowLeft' ? -1 : 1;
      const nextIdx = Math.max(0, Math.min(state.paneStack.length - 1, state.focusedPaneIdx + delta));
      flashKeycapHUD($('keycapHud'), e.key === 'ArrowLeft' ? '←' : '→');
      if (nextIdx !== state.focusedPaneIdx) {
        playTick(e.key === 'ArrowLeft' ? 1420 : 1680, 0.024);
        focusStackedPane(nextIdx);
      }
      return;
    }

    if (e.key === '/') { e.preventDefault(); flashKeycapHUD($('keycapHud'), '/'); openCmdk(); }
    else if (e.key.toLowerCase() === 'n' && state.token) { e.preventDefault(); flashKeycapHUD($('keycapHud'), 'N'); openComposer(null); }
    else if (e.shiftKey && e.key.toLowerCase() === 'w') { e.preventDefault(); flashKeycapHUD($('keycapHud'), '⇧W'); openAuthModal(); }
  }, true);

  window.addEventListener('resize', () => {
    const activeSeg = $('dockSegment').querySelector('.seg-btn.active');
    if (activeSeg) moveSegIndicator($('dockSegment'), $('segIndicator'), activeSeg, true);
    updateOcclusionShadows($('stackWorkspace'));
    updateStackProgress($('stackWorkspace'));
  });
  window.addEventListener('hashchange', handleHashDeepLink);

  // V17 Scroll-Phase + Clamped Scroll-Velocity Field Tension + Persistent Trail Sync
  let bgScrollRaf = null;
  let lastScrollY = window.scrollY;
  let velDecayTimer = null;
  window.addEventListener('scroll', () => {
    if (bgScrollRaf) return;
    bgScrollRaf = requestAnimationFrame(() => {
      const dy = Math.abs(window.scrollY - lastScrollY);
      lastScrollY = window.scrollY;
      const vel = Math.min(1, dy / 90);
      document.documentElement.style.setProperty('--scroll-phase', `${(-window.scrollY * 0.18).toFixed(1)}px`);
      document.documentElement.style.setProperty('--scroll-vel', vel.toFixed(3));
      renderPatinaTrails();
      clearTimeout(velDecayTimer);
      velDecayTimer = setTimeout(() => document.documentElement.style.setProperty('--scroll-vel', '0'), 180);
      bgScrollRaf = null;
    });
  }, { passive: true });

  setInterval(() => {
    if (document.hidden || !state.paneStack.length) return;
    const focusedNum = state.paneStack[state.focusedPaneIdx];
    if (focusedNum && focusedNum > 0) recordPatinaVisit(focusedNum, 5);
  }, 5000);
}

// Boot
initPenSpotlight($('penSpotlight'));
initWorksGallery();
initComposerShader();
initTheme();
initSound();
applyWriterMode(storageGet('gh_writer_token', ''));
bindEvents();
initDockPhysics($('dockIcons'));
requestAnimationFrame(() => {
  const activeSeg = $('dockSegment').querySelector('.seg-btn.active');
  if (activeSeg) moveSegIndicator($('dockSegment'), $('segIndicator'), activeSeg, true);
});
loadData();
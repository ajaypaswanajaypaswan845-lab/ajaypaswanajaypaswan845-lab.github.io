// Stacked Reading Panes — Horizontal Stack, Appends, Overscroll Page-Flip, Path Trail & Deep-Links
import { CONFIG, escapeHtml, formatDate, formatDateTime, formatElapsedSpan, analyzeNote, renderMarkdown, findNoteLinks } from '../config.js';
import { playTick, playRatchetStep, playStamp, playShuffleRiffle, playPaperLift, playPaperSettle, playGenerativeNoteSound } from '../sound.js';
import {
  registerRapidAction,
  isFastCadence,
  flipOpenPane,
  flipClosePane,
  updateOcclusionShadows,
  attachFlickToDismiss,
  showInertialPopover,
  moveInertialPopover,
  scheduleHidePopover,
  hideInertialPopoverNow,
  morphButtonText
} from '../physics.js';
import { loadIssueComments, updateNoteIssue, addIssueComment } from '../github.js';
import {
  state, $, showToast, copyText, cacheComments, shortNoteHash,
  saveSessionReadSet, recordPatinaVisit, recordTrailEdge,
  getFilteredNotes, getNextNoteInStream, bus
} from '../store.js';
import { renderFeed, setLiftedRow, triggerReturnPulse, pulseOpenPaneIfPresent } from './feed.js';

export function renderPathTrail() {
  const trail = $('pathTrail');
  if (!trail) return;
  if (state.paneStack.length < 2) {
    trail.classList.remove('visible');
    trail.innerHTML = '';
    return;
  }
  trail.innerHTML = state.paneStack.map((num, idx) => {
    const active = idx === state.focusedPaneIdx ? 'active' : '';
    const arrow = idx < state.paneStack.length - 1 ? `<span class="trail-arrow">→</span>` : '';
    return `<button class="trail-node ${active}" data-trail-idx="${idx}">#${num}</button>${arrow}`;
  }).join('');
  trail.classList.add('visible');
}

export function focusStackedPane(idx) {
  const ws = $('stackWorkspace');
  if (!ws || idx < 0 || idx >= state.paneStack.length) return;
  state.focusedPaneIdx = idx;
  document.body.classList.remove('reading-sanctuary');
  ws.querySelectorAll('.pane').forEach((p) => {
    p.classList.toggle('focused-pane', Number(p.getAttribute('data-pane-idx')) === idx);
  });
  renderPathTrail();
  const target = ws.querySelector(`.pane[data-pane-idx="${idx}"]`);
  if (target) {
    target.scrollIntoView({ behavior: 'smooth', inline: 'start' });
    setTimeout(() => updateOcclusionShadows(ws), 260);
  }
}

function markSessionRead(noteNum) {
  if (!state.sessionReadNotes.has(noteNum)) {
    state.sessionReadNotes.add(noteNum);
    saveSessionReadSet(state.sessionReadNotes);
  }
}

function syncStackHash() {
  try {
    if (!state.paneStack.length) {
      history.replaceState(null, '', location.pathname);
    } else if (state.paneStack.length === 1) {
      history.replaceState(null, '', `#note-${state.paneStack[0]}`);
    } else {
      history.replaceState(null, '', `#stack=${state.paneStack.join(',')}`);
    }
  } catch {}
}

export function openAboutCard() {
  const existing = state.notes.find((n) => {
    const ls = (n.labels || []).map((l) => (typeof l === 'string' ? l : l.name).toLowerCase());
    return ls.includes('about') || ls.includes('start-here');
  });
  if (existing) {
    openNoteInStack(existing.number, -1, null);
    return;
  }
  const virtualNum = 0;
  if (!state.notes.some((n) => n.number === 0)) {
    state.notes.push({
      number: 0,
      title: '关于这个花园与我',
      body: '这里是我日常思考的公开工作台，用来存放还在生长中的碎片、拆解与实验记录，顺便等几个同频的人。\n\n## 怎么逛这个花园\n\n- **底部 Dock** 按思考成熟度分层：**碎片 → 生长中 → 成型**，点击 `#标签` 可与成熟度叠加筛选。\n- 点击正文里的 `#编号` 会在右侧**横向叠开**关联卡片，支持键盘 `← / →` 漫游，且网址会自动记录整条思考路径（`#stack=...`）方便直接分享。\n- 划选任意句子即可生成**活版摘录卡片**或复制带出处引用。\n\n## 找到我\n\n如果你对某条笔记有共鸣或反驳，欢迎直接前往 [GitHub Issues](https://github.com/ajaypaswanajaypaswan845-lab/ajaypaswanajaypaswan845-lab.github.io/issues) 留言交流。',
      labels: [{ name: 'about' }],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      comments: 0,
      _virtual: true
    });
  }
  openNoteInStack(virtualNum, -1, null);
}

export function openNoteInStack(noteNum, fromPaneIdx, originRect = null) {
  if (!state.notes.some((n) => n.number === noteNum)) return;
  bus.hideSelectionChip();
  document.body.classList.remove('reading-sanctuary');
  markSessionRead(noteNum);
  const isFreshOpen = fromPaneIdx === -1;

  if (isFreshOpen) {
    state.paneStack = [noteNum];
    state.focusedPaneIdx = 0;
    state.liftedOriginRect = originRect;
    setLiftedRow(noteNum);
  } else {
    const existing = state.paneStack.indexOf(noteNum);
    state.paneStack = existing !== -1
      ? state.paneStack.slice(0, existing + 1)
      : [...state.paneStack.slice(0, fromPaneIdx + 1), noteNum];
    state.focusedPaneIdx = state.paneStack.length - 1;
  }

  playPaperLift();
  renderStack(isFreshOpen ? originRect : null);
  syncStackHash();
}

export function closeStack(instant = false) {
  if (!state.paneStack.length) return;
  bus.hideSelectionChip();
  hideInertialPopoverNow($('hoverPopover'));
  document.body.classList.remove('reading-sanctuary');
  const returnNum = state.paneStack[state.focusedPaneIdx] ?? state.liftedNoteNum;
  const ws = $('stackWorkspace');
  const firstPane = ws.querySelector('.pane[data-pane-idx="0"]');
  const originEl = state.liftedNoteNum !== null ? $(`feed-entry-${state.liftedNoteNum}`) : null;
  const targetRect = originEl ? originEl.getBoundingClientRect() : state.liftedOriginRect;

  playPaperSettle();
  state.paneStack = [];
  state.focusedPaneIdx = 0;
  renderPathTrail();
  document.body.classList.remove('stack-open');
  $('stackBackdrop').classList.remove('open');

  const cleanup = () => {
    ws.classList.remove('open');
    ws.setAttribute('aria-hidden', 'true');
    ws.innerHTML = '';
    setLiftedRow(null);
    state.liftedOriginRect = null;
    renderFeed(); // refresh pencil marks on homepage
    if (!instant) triggerReturnPulse(returnNum);
  };

  if (!instant && firstPane && targetRect) flipClosePane(firstPane, targetRect, cleanup);
  else cleanup();
  try { history.replaceState(null, '', location.pathname); } catch {}
}

function wirePaneScrollSanctuaryAndFlip(scrollEl, paneIdx, nextNote) {
  if (!scrollEl) return;
  let lastTop = 0;

  // Reading Sanctuary: quietly recede Dock & pane actions after scrolling down > 120px
  scrollEl.addEventListener('scroll', () => {
    const top = scrollEl.scrollTop;
    const delta = top - lastTop;
    lastTop = top;
    if (top > 120 && delta > 4) {
      document.body.classList.add('reading-sanctuary');
    } else if (delta < -10 || top < 60) {
      document.body.classList.remove('reading-sanctuary');
    }
  }, { passive: true });

  if (!nextNote) return;
  const arc = scrollEl.querySelector('.pull-arc-fg');
  const svg = scrollEl.querySelector('.pull-arc-svg');
  const cue = scrollEl.querySelector('.next-pull-cue');
  if (!arc || !cue) return;

  const CIRC = 62.83;
  let tension = 0, lastDetent = 0, decayTimer = null, flipped = false;

  function renderTension() {
    arc.style.strokeDashoffset = `${(CIRC * (1 - tension)).toFixed(2)}`;
    cue.style.transform = `translateY(${(-tension * 7).toFixed(1)}px)`;
  }

  scrollEl.addEventListener('wheel', (e) => {
    if (flipped) return;
    const atBottom = scrollEl.scrollTop + scrollEl.clientHeight >= scrollEl.scrollHeight - 6;
    if (atBottom && e.deltaY > 0) {
      tension = Math.min(1, tension + (e.deltaY / 240) * (1 - tension * 0.58));
      renderTension();
      const curDetent = tension >= 0.9 ? 3 : tension >= 0.6 ? 2 : tension >= 0.3 ? 1 : 0;
      if (curDetent > lastDetent) { lastDetent = curDetent; playRatchetStep(curDetent); }
      clearTimeout(decayTimer);
      if (tension >= 1) {
        flipped = true;
        if (svg) svg.classList.add('pop');
        playStamp();
        setTimeout(() => {
          playPaperLift();
          state.paneStack[paneIdx] = nextNote.number;
          markSessionRead(nextNote.number);
          if (paneIdx === 0) setLiftedRow(nextNote.number);
          renderStack(null);
        }, 160);
      } else {
        decayTimer = setTimeout(() => { tension = 0; lastDetent = 0; renderTension(); }, 260);
      }
    }
  }, { passive: true });

  cue.addEventListener('click', () => {
    if (svg) svg.classList.add('pop');
    playStamp();
    setTimeout(() => {
      playPaperLift();
      state.paneStack[paneIdx] = nextNote.number;
      markSessionRead(nextNote.number);
      if (paneIdx === 0) setLiftedRow(nextNote.number);
      renderStack(null);
    }, 120);
  });
}

export function updateStackProgress(ws) {
  const track = $('stackProgressTrack');
  const fill = $('stackProgressFill');
  if (!track || !fill || !ws) return;
  const maxScroll = ws.scrollWidth - ws.clientWidth;
  if (!state.paneStack.length || maxScroll <= 6) {
    track.classList.remove('visible');
    return;
  }
  const ratio = Math.max(0.12, Math.min(1, (ws.scrollLeft + ws.clientWidth) / ws.scrollWidth));
  track.classList.add('visible');
  fill.style.transform = `scaleX(${ratio.toFixed(4)})`;
}

export function renderStack(flipOriginRect = null) {
  const ws = $('stackWorkspace');
  if (!state.paneStack.length) { closeStack(true); return; }
  document.body.classList.add('stack-open');
  $('stackBackdrop').classList.add('open');
  ws.classList.add('open');
  ws.setAttribute('aria-hidden', 'false');

  ws.innerHTML = state.paneStack.map((num, idx) => {
    const note = state.notes.find((n) => n.number === num);
    if (!note) return '';
    const info = analyzeNote(note);
    const links = findNoteLinks(note, state.notes.filter((x) => !x._virtual));
    const nextNote = note._virtual ? null : getNextNoteInStream(note.number);
    const nextInfo = nextNote ? analyzeNote(nextNote) : null;
    const animClass = (idx === 0 && flipOriginRect) ? '' : 'slide-in';
    const isFocused = idx === state.focusedPaneIdx;
    return `
      <section class="pane ${animClass} ${isFocused ? 'focused-pane' : ''}" data-pane-idx="${idx}" data-note-num="${note.number}" style="left:${idx * 44}px;z-index:${50 + idx};">
        <div class="pane-spine" data-focus-pane="${idx}" title="悬停抽看 · ←/→ 漫游 · 右拖关闭">
          <span class="pane-spine-num">${note.number}</span>
          <span class="pane-spine-title">${escapeHtml(info.displayTitle)}</span>
          <span class="spine-dot" title="${isFocused ? '当前焦点' : '本次已读'}"></span>
        </div>
        <div class="pane-main">
          <div class="pane-head" title="向右拖拽可甩关">
            <span style="font-family:var(--font-mono);font-size:11px;color:var(--ink-muted);display:inline-flex;align-items:center;">
              ${info.freshInk ? '<span class="fresh-ink-dot" title="24小时内更新"></span>' : ''}${formatDateTime(note.created_at)}
            </span>
            <div class="pane-head-actions" style="display:flex;align-items:center;gap:12px;">
              <button class="text-btn" data-copy-link="${note.number}" title="${state.paneStack.length > 1 ? '复制整条思考路径链接' : '复制本篇链接'}">链接</button>
              <button class="text-btn" data-copy-md="${note.number}" title="复制本篇 Markdown 源码">MD</button>
              ${state.token && !note._virtual ? `<button class="text-btn" data-edit-note="${note.number}" title="编辑本篇">编辑</button>` : ''}
              ${state.token && !note._virtual ? `<button class="text-btn" data-archive-note="${note.number}" title="归档至 Closed Issues">归档</button>` : ''}
              <button class="text-btn" data-close-pane="${idx}" title="关闭此卡片 (ESC)" style="font-size:14px;">×</button>
            </div>
          </div>
          <div class="pane-scroll" data-scroll-pane="${idx}">
            ${!info.isTitleless ? `<h1 class="pane-title">${escapeHtml(note.title)}</h1>` : ''}
            <div class="pane-meta">
              <span class="pane-archive-tag">ARC—${String(note.number).padStart(2, '0')} · ${shortNoteHash(note)} · ${new Blob([note.body || '']).size}B</span>
              ${info.labels.filter((l) => l !== 'featured').map((l) => `<button class="entry-tag-btn" data-tag="${escapeHtml(l)}">#${escapeHtml(l)}</button>`).join('')}
            </div>
            <article class="md" data-selectable-note="${note.number}">${renderMarkdown(note.body, state.notes)}</article>

            ${links.outbound.length ? `
              <div class="pane-section">
                <div class="pane-section-label"><span>提及了 · 出链</span><span>${links.outbound.length}</span></div>
                ${links.outbound.slice(0, 5).map((r) => {
                  const ri = analyzeNote(r);
                  return `<button class="related-row" data-ref-note="${r.number}"><span>${escapeHtml(ri.displayTitle)}</span><span style="font-family:var(--font-mono);font-size:11px;color:var(--ink-muted);">#${r.number}</span></button>`;
                }).join('')}
                ${links.outbound.length > 5 ? `<div class="extra-links" style="display:none;">${links.outbound.slice(5).map((r) => `<button class="related-row" data-ref-note="${r.number}"><span>${escapeHtml(analyzeNote(r).displayTitle)}</span><span style="font-family:var(--font-mono);font-size:11px;color:var(--ink-muted);">#${r.number}</span></button>`).join('')}</div><button class="text-btn collapse-links-btn" data-expand-links>展开其余 ${links.outbound.length - 5} 条</button>` : ''}
              </div>
            ` : ''}

            ${links.backlinks.length ? `
              <div class="pane-section">
                <div class="pane-section-label"><span>被提及于 · 反链</span><span>${links.backlinks.length}</span></div>
                ${links.backlinks.slice(0, 5).map((b) => {
                  const bi = analyzeNote(b.note);
                  return `<button class="backlink-card" data-ref-note="${b.note.number}"><div class="backlink-top"><span>${escapeHtml(bi.displayTitle)}</span><span style="font-family:var(--font-mono);font-size:11px;color:var(--ink-muted);">#${b.note.number}</span></div>${b.context ? `<div class="backlink-ctx">${escapeHtml(b.context)}</div>` : ''}</button>`;
                }).join('')}
                ${links.backlinks.length > 5 ? `<div class="extra-links" style="display:none;">${links.backlinks.slice(5).map((b) => `<button class="backlink-card" data-ref-note="${b.note.number}"><div class="backlink-top"><span>${escapeHtml(analyzeNote(b.note).displayTitle)}</span><span style="font-family:var(--font-mono);font-size:11px;color:var(--ink-muted);">#${b.note.number}</span></div>${b.context ? `<div class="backlink-ctx">${escapeHtml(b.context)}</div>` : ''}</button>`).join('')}</div><button class="text-btn collapse-links-btn" data-expand-links>展开其余 ${links.backlinks.length - 5} 条</button>` : ''}
              </div>
            ` : ''}

            ${!links.outbound.length && !links.backlinks.length && links.sharedTagNotes.length ? `
              <div class="pane-section">
                <div class="pane-section-label"><span>同主题</span><span>${links.sharedTagNotes.length}</span></div>
                ${links.sharedTagNotes.slice(0, 4).map((r) => `<button class="related-row" data-ref-note="${r.number}"><span>${escapeHtml(analyzeNote(r).displayTitle)}</span><span style="font-family:var(--font-mono);font-size:11px;color:var(--ink-muted);">#${r.number}</span></button>`).join('')}
              </div>
            ` : ''}

            <div class="pane-section">
              <div class="pane-section-label"><span>追记</span><span id="pane-append-cnt-${note.number}">${note.comments || 0}</span></div>
              <div id="pane-appends-${note.number}" style="font-size:13px;color:var(--ink-muted);">加载中…</div>
              <div class="append-form">
                <textarea class="append-input" id="pane-append-in-${note.number}" placeholder="补一条追记…（⌘↵ 提交）"></textarea>
                <div style="display:flex;justify-content:flex-end;">
                  <button class="btn solid" data-submit-append="${note.number}">追加</button>
                </div>
              </div>
            </div>

            ${nextNote ? `
              <div class="next-pull-cue" title="继续向下滚动或点击翻至下一篇">
                <svg class="pull-arc-svg" viewBox="0 0 24 24">
                  <circle class="pull-arc-bg" cx="12" cy="12" r="10"/>
                  <circle class="pull-arc-fg" cx="12" cy="12" r="10" stroke-dasharray="62.83" stroke-dashoffset="62.83"/>
                </svg>
                <span>继续下拉<span class="sep-dot">·</span>下一篇：${escapeHtml(nextInfo.displayTitle)}</span>
              </div>
            ` : ''}
          </div>
        </div>
      </section>
    `;
  }).join('');

  renderPathTrail();
  if (flipOriginRect) flipOpenPane(ws.querySelector('.pane[data-pane-idx="0"]'), flipOriginRect);

  ws.querySelectorAll('.pane').forEach((paneEl) => {
    const idx = Number(paneEl.getAttribute('data-pane-idx'));
    const num = Number(paneEl.getAttribute('data-note-num'));
    wirePaneScrollSanctuaryAndFlip(paneEl.querySelector('.pane-scroll'), idx, getNextNoteInStream(num));
    const spine = paneEl.querySelector('.pane-spine');
    if (spine && idx < state.paneStack.length - 1) {
      spine.addEventListener('mouseenter', () => { paneEl.classList.add('spine-peek'); playTick(2000, 0.012); });
      spine.addEventListener('mouseleave', () => paneEl.classList.remove('spine-peek'));
    }
    attachFlickToDismiss(paneEl, [paneEl.querySelector('.pane-head'), spine], () => {
      if (idx === 0) closeStack(true);
      else { playPaperSettle(); state.paneStack = state.paneStack.slice(0, idx); state.focusedPaneIdx = state.paneStack.length - 1; renderStack(null); }
    });
    const ta = $(`pane-append-in-${num}`);
    if (ta) ta.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); submitAppend(num); } });
  });

  setTimeout(() => {
    ws.scrollTo({ left: ws.scrollWidth, behavior: 'smooth' });
    updateOcclusionShadows(ws);
    updateStackProgress(ws);
  }, 50);
  state.paneStack.forEach((num) => loadPaneAppends(num));
}

export function setupStackDelegation() {
  const ws = $('stackWorkspace');

  ws.addEventListener('mouseover', (e) => {
    const ref = e.target.closest('[data-ref-note]');
    if (!ref) return;
    const num = Number(ref.getAttribute('data-ref-note'));
    const note = state.notes.find((n) => n.number === num);
    if (!note) return;
    const info = analyzeNote(note);
    $('hoverPopTitle').textContent = info.displayTitle;
    $('hoverPopBody').textContent = info.plain.slice(0, 170);
    showInertialPopover($('hoverPopover'), e);
    pulseOpenPaneIfPresent(num);
    playTick(2200, 0.014);
  });

  ws.addEventListener('mousemove', (e) => {
    if (e.target.closest('[data-ref-note]')) moveInertialPopover($('hoverPopover'), e);
  });

  ws.addEventListener('mouseout', (e) => {
    if (e.target.closest('[data-ref-note]') && (!e.relatedTarget || !e.relatedTarget.closest('[data-ref-note]'))) {
      scheduleHidePopover($('hoverPopover'), 140);
    }
  });

  ws.addEventListener('mousedown', (e) => {
    const pane = e.target.closest('.pane');
    if (!pane) return;
    const idx = Number(pane.getAttribute('data-pane-idx'));
    if (state.focusedPaneIdx !== idx) {
      state.focusedPaneIdx = idx;
      ws.querySelectorAll('.pane').forEach((p) => p.classList.toggle('focused-pane', Number(p.getAttribute('data-pane-idx')) === idx));
      renderPathTrail();
    }
  });

  ws.addEventListener('click', (e) => {
    if (e.target === ws) { closeStack(false); return; }

    const closeBtn = e.target.closest('[data-close-pane]');
    if (closeBtn) {
      registerRapidAction();
      const idx = Number(closeBtn.getAttribute('data-close-pane'));
      if (idx === 0) closeStack(false);
      else { playPaperSettle(); state.paneStack = state.paneStack.slice(0, idx); state.focusedPaneIdx = state.paneStack.length - 1; renderStack(null); }
      return;
    }
    const focusSp = e.target.closest('[data-focus-pane]');
    if (focusSp) { playTick(1500); focusStackedPane(Number(focusSp.getAttribute('data-focus-pane'))); return; }

    const expandBtn = e.target.closest('[data-expand-links]');
    if (expandBtn) {
      const box = expandBtn.previousElementSibling;
      if (box) box.style.display = 'block';
      expandBtn.remove();
      return;
    }
    const copyLinkBtn = e.target.closest('[data-copy-link]');
    if (copyLinkBtn) {
      playStamp();
      const hashPart = state.paneStack.length > 1 ? `#stack=${state.paneStack.join(',')}` : `#note-${copyLinkBtn.getAttribute('data-copy-link')}`;
      morphButtonText(copyLinkBtn, state.paneStack.length > 1 ? '路径已复制' : '已复制', 1200);
      copyText(`${location.origin}${location.pathname}${hashPart}`, '', true);
      return;
    }
    const copyMdBtn = e.target.closest('[data-copy-md]');
    if (copyMdBtn) {
      playStamp();
      const n = state.notes.find((x) => x.number === Number(copyMdBtn.getAttribute('data-copy-md')));
      if (n) {
        const info = analyzeNote(n);
        morphButtonText(copyMdBtn, '已复制', 1200);
        copyText(`${info.isTitleless ? '' : '# ' + n.title + '\n\n'}${n.body}`, '', true);
      }
      return;
    }
    const editBtn = e.target.closest('[data-edit-note]');
    if (editBtn) {
      const n = state.notes.find((x) => x.number === Number(editBtn.getAttribute('data-edit-note')));
      if (n) bus.openComposer(n);
      return;
    }
    const archBtn = e.target.closest('[data-archive-note]');
    if (archBtn) { archiveNote(Number(archBtn.getAttribute('data-archive-note'))); return; }

    const subAppendBtn = e.target.closest('[data-submit-append]');
    if (subAppendBtn) { submitAppend(Number(subAppendBtn.getAttribute('data-submit-append'))); return; }

    const tagBtn = e.target.closest('[data-tag]');
    if (tagBtn) {
      e.stopPropagation();
      playTick(1600);
      state.activeTag = tagBtn.getAttribute('data-tag');
      closeStack(true);
      bus.renderAll(true);
      return;
    }
    const refBtn = e.target.closest('[data-ref-note]');
    if (refBtn) {
      e.stopPropagation();
      hideInertialPopoverNow($('hoverPopover'));
      const pane = refBtn.closest('.pane');
      const fromIdx = pane ? Number(pane.getAttribute('data-pane-idx')) : 0;
      openNoteInStack(Number(refBtn.getAttribute('data-ref-note')), fromIdx, null);
    }
  });
}

export function runRandomShuffleRitual() {
  if (!state.notes.length) return;
  const btn = $('dockRandomBtn');
  btn.classList.remove('spinning'); void btn.offsetWidth; btn.classList.add('spinning');
  setTimeout(() => btn.classList.remove('spinning'), 440);

  playShuffleRiffle();
  const pool = state.notes.filter((n) => !n._virtual);
  if (!pool.length) return;
  if (!state.shuffleBag.length) {
    state.shuffleBag = pool.map((n) => n.number).sort(() => Math.random() - 0.5);
  }
  const pickedNum = state.shuffleBag.pop();
  const finalPick = pool.find((n) => n.number === pickedNum) || pool[0];

  if (pool.length <= 1) {
    const row = $(`feed-entry-${finalPick.number}`);
    openNoteInStack(finalPick.number, -1, row ? row.getBoundingClientRect() : null);
    return;
  }

  const ghost1 = pool[Math.floor(Math.random() * pool.length)];
  const ghost2 = pool[Math.floor(Math.random() * pool.length)];
  const ws = $('stackWorkspace');

  state.paneStack = [ghost1.number]; state.focusedPaneIdx = 0; renderStack(null);
  let p = ws.querySelector('.pane'); if (p) p.classList.add('shuffle-ghost');

  setTimeout(() => {
    state.paneStack = [ghost2.number]; renderStack(null);
    p = ws.querySelector('.pane'); if (p) p.classList.add('shuffle-ghost');
  }, 75);

  setTimeout(() => {
    state.paneStack = [finalPick.number];
    markSessionRead(finalPick.number);
    setLiftedRow(finalPick.number);
    renderStack(null);
    try { history.replaceState(null, '', `#note-${finalPick.number}`); } catch {}
  }, 155);
}


async function loadPaneAppends(noteNum) {
  const note = state.notes.find((n) => n.number === noteNum);
  const box = $(`pane-appends-${noteNum}`);
  if (!note || !box) return;
  if (!note.comments && !note._fallbackComments) { box.textContent = '暂无追记。'; return; }
  if (note._fallbackComments) { renderPaneAppends(note, note._fallbackComments); return; }
  if (state.commentsCache.has(noteNum)) { renderPaneAppends(note, state.commentsCache.get(noteNum)); return; }
  try {
    const comments = await loadIssueComments(noteNum, state.token);
    cacheComments(noteNum, comments);
    renderPaneAppends(note, comments);
  } catch { box.textContent = '加载失败。'; }
}

function renderPaneAppends(note, comments) {
  const box = $(`pane-appends-${note.number}`);
  const cnt = $(`pane-append-cnt-${note.number}`);
  if (!box) return;
  if (cnt) cnt.textContent = `${comments.length}`;
  if (!comments.length) { box.textContent = '暂无追记。'; return; }
  box.innerHTML = `
    <div class="appends-timeline">
      <svg class="ink-rail-svg" preserveAspectRatio="none" viewBox="0 0 2 100">
        <line class="ink-rail-line" x1="1" y1="0" x2="1" y2="100" />
      </svg>
      ${comments.map((c) => {
        const span = formatElapsedSpan(note.created_at, c.created_at);
        return `
          <div class="append-item">
            <div class="append-ts">${formatDateTime(c.created_at)}${span ? `<span class="append-span">${escapeHtml(span)}</span>` : ''}</div>
            <div class="md" style="font-size:14px;color:var(--ink);">${renderMarkdown(c.body, state.notes)}</div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

async function submitAppend(noteNum) {
  const ta = $(`pane-append-in-${noteNum}`);
  if (!ta || !state.token) return;
  const text = ta.value.trim();
  if (!text) return;
  try {
    const created = await addIssueComment(noteNum, text, state.token);
    ta.value = '';
    const existing = state.commentsCache.get(noteNum) || [];
    existing.push(created);
    cacheComments(noteNum, existing);
    const note = state.notes.find((n) => n.number === noteNum);
    if (note) {
      note.comments = (note.comments || 0) + 1;
      note.updated_at = created.created_at;
      renderPaneAppends(note, existing);
    }
    renderFeed();
    playStamp();
    showToast('追记已同步');
  } catch { showToast('追加失败'); }
}

async function archiveNote(noteNum) {
  if (!state.token) return;
  try {
    await updateNoteIssue(noteNum, { state: 'closed' }, state.token);
    state.notes = state.notes.filter((n) => n.number !== noteNum);
    state.paneStack = state.paneStack.filter((n) => n !== noteNum);
    renderStack(null); bus.renderAll(false); showToast('已归档');
  } catch { showToast('归档失败'); }
}


export function handleHashDeepLink() {
  const sm = location.hash.match(/^#stack=([\d,]+)$/);
  if (sm) {
    const nums = sm[1].split(',').map(Number).filter((n) => state.notes.some((x) => x.number === n));
    if (nums.length) {
      state.paneStack = nums;
      state.focusedPaneIdx = nums.length - 1;
      nums.forEach(markSessionRead);
      renderStack(null);
      return;
    }
  }
  const m = location.hash.match(/^#note-(\d+)$/);
  if (m) openNoteInStack(Number(m[1]), -1, null);
}

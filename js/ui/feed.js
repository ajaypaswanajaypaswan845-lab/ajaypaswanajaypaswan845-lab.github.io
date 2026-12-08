// Homepage Feed — Dia 3-Column Book-Page Spread, Vernier Rail, Patina Trails & Topology Glyphs
import { escapeHtml, formatDate, analyzeNote, renderMarkdown, buildHitSnippet, findNoteLinks } from '../config.js';
import { playTick, playVernierPluck, playStamp } from '../sound.js';
import {
  registerRapidAction,
  glideHoverPlate,
  hideHoverPlate,
  animateListFlipInsert,
  morphButtonText
} from '../physics.js';
import {
  state, $, shortNoteHash, syncMaisonMatrix, getFilteredNotes,
  getPatinaScore, loadTrailEdges, bus
} from '../store.js';

export function renderPatinaTrails() {
  const svg = $('patinaTrailSvg');
  if (!svg || document.body.classList.contains('stack-open') || state.monographMode) {
    if (svg) svg.innerHTML = '';
    return;
  }
  const edges = loadTrailEdges();
  if (!edges.length) { svg.innerHTML = ''; return; }
  const now = Date.now();
  const seen = new Map();
  edges.forEach((e) => {
    const k = `${e.from}->${e.to}`;
    const prev = seen.get(k);
    const days = Math.max(0, (now - (e.at || now)) / 86400000);
    const decay = Math.exp(-days / 30);
    seen.set(k, { from: e.from, to: e.to, weight: Math.min(1, (prev ? prev.weight : 0) + 0.28 * decay) });
  });
  const paths = [];
  seen.forEach((edge) => {
    const elA = document.getElementById(`feed-entry-${edge.from}`);
    const elB = document.getElementById(`feed-entry-${edge.to}`);
    if (!elA || !elB) return;
    const rA = elA.getBoundingClientRect();
    const rB = elB.getBoundingClientRect();
    if (rA.bottom < -120 && rB.bottom < -120) return;
    if (rA.top > window.innerHeight + 120 && rB.top > window.innerHeight + 120) return;
    const x1 = rA.left - 8;
    const y1 = rA.top + rA.height * 0.5;
    const x2 = rB.left - 8;
    const y2 = rB.top + rB.height * 0.5;
    const bend = Math.min(72, Math.max(22, Math.abs(y2 - y1) * 0.26));
    const cx = Math.max(8, Math.min(x1, x2) - bend);
    const cy = (y1 + y2) * 0.5;
    const op = Math.min(0.48, 0.12 + edge.weight * 0.36).toFixed(3);
    paths.push(`<path class="patina-trail-arc" d="M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}" style="opacity:${op};"/>`);
  });
  svg.innerHTML = paths.join('');
}

// V16 Form Follows Data: Deterministic SVG Topology Glyph per Note
function buildNoteTopologyGlyph(note, info, linkCount) {
  const seed = parseInt(shortNoteHash(note), 16) || 1;
  const parts = [];
  if (info.maturity === 'essay') {
    const r1 = 4 + (seed % 3);
    const rot = (seed % 180);
    parts.push(`<circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="${14 + (seed % 12)} 6" transform="rotate(${rot} 10 10)"/>`);
    parts.push(`<circle cx="10" cy="10" r="${r1}" fill="none" stroke="currentColor" stroke-width="1"/>`);
    parts.push(`<circle cx="10" cy="10" r="1.4" fill="currentColor"/>`);
  } else if (info.maturity === 'growing') {
    const branches = Math.min(5, Math.max(2, 2 + linkCount));
    for (let i = 0; i < branches; i++) {
      const a = ((seed + i * 71) % 360) * Math.PI / 180;
      const x2 = (10 + Math.cos(a) * 7.5).toFixed(1);
      const y2 = (10 + Math.sin(a) * 7.5).toFixed(1);
      parts.push(`<line x1="10" y1="10" x2="${x2}" y2="${y2}" stroke="currentColor" stroke-width="1"/>`);
      parts.push(`<circle cx="${x2}" cy="${y2}" r="1.3" fill="currentColor"/>`);
    }
    parts.push(`<circle cx="10" cy="10" r="1.8" fill="currentColor"/>`);
  } else {
    const dots = 3 + (seed % 3);
    for (let i = 0; i < dots; i++) {
      const a = ((seed * 3 + i * 97) % 360) * Math.PI / 180;
      const rad = 2.5 + ((seed + i * 19) % 6);
      const dx = (10 + Math.cos(a) * rad).toFixed(1);
      const dy = (10 + Math.sin(a) * rad).toFixed(1);
      parts.push(`<circle cx="${dx}" cy="${dy}" r="${i === 0 ? 1.6 : 1.1}" fill="currentColor"/>`);
    }
  }
  return `<svg class="note-glyph" viewBox="0 0 20 20" aria-hidden="true">${parts.join('')}</svg>`;
}


let lastVernierIdx = -1;
let mercuryObserver = null;

function setupMercuryObserver() {
  if (mercuryObserver) { mercuryObserver.disconnect(); mercuryObserver = null; }
  if (!('IntersectionObserver' in window)) return;
  const rail = $('vernierRail');
  if (!rail) return;

  mercuryObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        const activeNum = entry.target.getAttribute('data-open-stack');
        rail.querySelectorAll('.vernier-tick').forEach((t) => {
          t.classList.toggle('mercury', t.getAttribute('data-vernier-num') === activeNum);
        });
        break;
      }
    }
  }, { rootMargin: '-25% 0px -55% 0px', threshold: 0 });

  document.querySelectorAll('.note-entry').forEach((el) => mercuryObserver.observe(el));
}

function renderVernierRail(filtered) {
  const rail = $('vernierRail');
  const label = $('vernierLabel');
  if (!rail || !label) return;
  if (!filtered.length || state.monographMode) {
    rail.innerHTML = '';
    label.classList.remove('visible');
    if (mercuryObserver) mercuryObserver.disconnect();
    return;
  }

  // Scale guardrail: aggregate by YYYY.MM when > 15 notes so rail never becomes a dense barcode
  let railItems = [];
  if (filtered.length > 15) {
    const groups = new Map();
    filtered.forEach((n) => {
      const ym = formatDate(n.created_at).slice(0, 7) || '未知';
      if (!groups.has(ym)) groups.set(ym, { label: ym, firstNum: n.number, count: 0 });
      groups.get(ym).count += 1;
    });
    railItems = Array.from(groups.values()).map((g) => ({
      num: g.firstNum,
      text: `${g.label} · ${g.count} 篇`
    }));
  } else {
    railItems = filtered.map((n) => ({
      num: n.number,
      text: `${formatDate(n.created_at)} · ${analyzeNote(n).displayTitle}`
    }));
  }

  rail.innerHTML = railItems.map((it, idx) =>
    `<button class="vernier-tick" data-vernier-idx="${idx}" data-vernier-num="${it.num}" aria-label="${escapeHtml(it.text)}"></button>`
  ).join('');

  const ticks = Array.from(rail.querySelectorAll('.vernier-tick'));
  let cachedY = [];

  rail.onmouseenter = () => {
    cachedY = ticks.map((t) => { const r = t.getBoundingClientRect(); return r.top + r.height / 2; });
  };

  rail.onmousemove = (e) => {
    if (!cachedY.length) rail.onmouseenter();
    let closestIdx = 0;
    let closestDist = Infinity;
    for (let i = 0; i < ticks.length; i++) {
      const d = Math.abs(e.clientY - cachedY[i]);
      if (d < closestDist) { closestDist = d; closestIdx = i; }
      const inf = Math.max(0, 1 - d / 58);
      ticks[i].style.width = `${(10 + inf * inf * 22).toFixed(1)}px`;
      ticks[i].classList.toggle('active', d < 8);
    }
    if (closestIdx !== lastVernierIdx) {
      lastVernierIdx = closestIdx;
      playVernierPluck(ticks.length > 1 ? closestIdx / (ticks.length - 1) : 0.5);
    }
    const activeItem = railItems[closestIdx];
    if (activeItem) {
      label.textContent = activeItem.text;
      label.style.top = `${cachedY[closestIdx]}px`;
      label.classList.add('visible');
    }
  };

  rail.onmouseleave = () => {
    lastVernierIdx = -1;
    cachedY = [];
    ticks.forEach((t) => { t.style.width = ''; t.classList.remove('active'); });
    label.classList.remove('visible');
  };

  rail.onclick = (e) => {
    const tick = e.target.closest('.vernier-tick');
    if (!tick) return;
    const num = Number(tick.getAttribute('data-vernier-num'));
    const row = $(`feed-entry-${num}`);
    if (row) {
      row.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => glideHoverPlate($('streamWrap'), $('hoverPlate'), row), 220);
      playTick(1700, 0.025);
    }
  };
}

const MATURITY_LABELS = { all: '全部', spark: '碎片', growing: '生长中', essay: '成型' };

function renderContextStrip() {
  const hasExtra = Boolean(state.activeTag || state.searchQuery.trim());
  $('activeContext').classList.toggle('visible', hasExtra);
  if (hasExtra) {
    const parts = [];
    if (state.maturityFilter !== 'all') parts.push(MATURITY_LABELS[state.maturityFilter]);
    if (state.activeTag) parts.push(`#${state.activeTag}`);
    if (state.searchQuery.trim()) parts.push(`「${state.searchQuery.trim()}」`);
    $('activeFilterText').textContent = parts.join(' × ');
    $('inlineMonographBtn').textContent = state.monographMode ? '返回索引' : '合集通读';
  }
}

export function renderFeed(flipNewNoteNum = null) {
  hideHoverPlate($('hoverPlate'));
  const filtered = getFilteredNotes();
  document.body.classList.toggle('sparse-feed', filtered.length > 0 && filtered.length <= 4 && !state.monographMode);
  renderVernierRail(filtered);
  const feed = $('mainFeed');
  if (!filtered.length) {
    feed.innerHTML = `<div class="empty-state">当前条件下没有匹配的笔记。</div>`;
    return;
  }

  if (state.monographMode) {
    feed.innerHTML = `
      <div class="monograph-head">
        <span style="font-size:13px;color:var(--ink-soft);">${state.activeTag ? '#' + escapeHtml(state.activeTag) : '筛选'} · 合集通读（${filtered.length} 条）</span>
        <div style="display:flex;gap:14px;">
          <button class="text-btn" id="copyMonoBtn">复制全部 Markdown</button>
          <button class="text-btn" id="exitMonoBtn">退出通读</button>
        </div>
      </div>
      ${filtered.slice().reverse().map((note) => {
        const info = analyzeNote(note);
        return `
          <article class="monograph-item">
            <div style="font-family:var(--font-mono);font-size:11px;color:var(--ink-muted);margin-bottom:8px;">${formatDate(note.created_at)} · #${note.number}</div>
            ${!info.isTitleless ? `<h2 style="font-size:17px;font-weight:600;margin:0 0 10px;">${escapeHtml(note.title)}</h2>` : ''}
            <div class="md">${renderMarkdown(note.body, state.notes)}</div>
          </article>
        `;
      }).join('')}
    `;
    $('copyMonoBtn').addEventListener('click', (e) => {
      playStamp();
      bus.copyBundle(filtered, true);
      morphButtonText(e.currentTarget, '已复制');
    });
    $('exitMonoBtn').addEventListener('click', () => { playTick(1400); state.monographMode = false; renderAll(true); });
    return;
  }

  const q = state.searchQuery.trim();
  const distinctMonths = new Set(filtered.map((n) => formatDate(n.created_at).slice(0, 7)));
  const showMonths = distinctMonths.size > 1;
  let lastYM = '';

  feed.innerHTML = `<div class="stream" id="noteStream">${filtered.map((note) => {
    const info = analyzeNote(note);
    const visibleTags = info.labels.filter((l) => l !== 'featured');
    const hitHtml = q ? buildHitSnippet(info.plain, q) : '';
    const freshDot = info.freshInk ? `<span class="fresh-ink-dot" title="24小时内更新"></span>` : '';
    const appendBadge = note.comments ? `<span class="append-indicator" title="${note.comments} 条追记">↳ ${note.comments}</span>` : '';
    const matCode = info.maturity === 'essay' ? '03·ESY' : info.maturity === 'growing' ? '02·GRW' : '01·SPK';
    const byteLen = new Blob([note.body || '']).size;
    const byteStr = byteLen >= 1024 ? `${(byteLen / 1024).toFixed(1)}KB` : `${byteLen}B`;
    const dateMeta = `${freshDot}<span class="entry-care-code">${matCode}</span>${formatDate(note.created_at)}${appendBadge}`;
    const ym = formatDate(note.created_at).slice(0, 7);
    let monthHeader = '';
    if (showMonths && ym && ym !== lastYM) {
      lastYM = ym;
      monthHeader = `<div class="month-divider">${ym.replace('.', ' · ')}</div>`;
    }
    const pencil = state.sessionReadNotes.has(note.number) ? `<span class="pencil-mark" title="本次会话已读"></span>` : '';
    const cjkHang = (s) => (/^[「『“《（]/.test(String(s || '').trim()) ? ' cjk-hang' : '');

    // V19 Dia Studio Book-Page Paragraphs (zero gap + 30px p+p first-line indent)
    const rawParas = (note.body || '')
      .replace(/```[\s\S]*?```/g, '')
      .split(/\n\s*\n+/)
      .map((seg) => seg.replace(/^>\s?/gm, '').replace(/[#*_`~]/g, '').replace(/\s+/g, ' ').trim())
      .filter(Boolean)
      .slice(0, 3);
    const bodyParas = rawParas.length ? rawParas : [info.plain];
    const headingLabel = !info.isTitleless
      ? note.title
      : (info.maturity === 'growing' ? '摘录与思辨' : '即时切片');

    const parasHtml = q
      ? `<p>${hitHtml || escapeHtml(info.plain.slice(0, 160))}</p>`
      : bodyParas.map((p, pi) => {
          const clipped = p.length > 150 ? p.slice(0, 150) + '…' : p;
          const cls = (info.isTitleless && info.firstQuote && pi === 0) ? ' class="dia-quote-p"' : '';
          return `<p${cls}>${escapeHtml(clipped)}</p>`;
        }).join('');

    const innerHtml = `
      <div class="dia-heading">
        <h2 class="dia-heading-title">${freshDot}${escapeHtml(headingLabel)}</h2>
        <span class="dia-heading-num">No.${String(note.number).padStart(2, '0')}</span>
      </div>
      <div class="dia-body">${parasHtml}</div>
    `;

    const linkInfo = findNoteLinks(note, state.notes.filter((x) => !x._virtual));
    const totalLinks = linkInfo.outbound.length + linkInfo.backlinks.length;
    const noteWeight = Math.max(0.1, Math.min(1, (byteLen / 900) * 0.48 + (note.comments || 0) * 0.16 + totalLinks * 0.14 + (info.maturity === 'essay' ? 0.25 : info.maturity === 'growing' ? 0.1 : 0)));
    const patina = getPatinaScore(note.number);
    const glyphSvg = buildNoteTopologyGlyph(note, info, totalLinks);
    const patinaBadge = patina.visits >= 2 ? `<span class="patina-badge" title="累计翻阅 ${patina.visits} 次 · 停留 ${patina.dwell}s">PATINA·${patina.visits}×</span>` : '';

    const createdH = new Date(note.created_at).getHours();
    const isNocturne = createdH >= 23 || createdH <= 5;
    const hourTrack = isNocturne ? '-0.015em' : (createdH >= 9 && createdH <= 17 ? '0.002em' : '-0.005em');
    const gravity = Math.min(1, totalLinks / 4);
    const ageDays = Math.max(0, (Date.now() - new Date(note.created_at).getTime()) / 86400000);
    const agePatina = Math.min(1, ageDays / 90);

    return `${monthHeader}
      <article class="note-entry" id="feed-entry-${note.number}" data-open-stack="${note.number}" style="--note-weight:${noteWeight.toFixed(3)};--patina:${patina.score};--hour-track:${hourTrack};--gravity:${gravity.toFixed(3)};--age-patina:${agePatina.toFixed(3)};">
        ${pencil}${innerHtml}
        <div class="dia-index">
          <div class="dia-index-head">${formatDate(note.created_at)}${note.comments ? ` · 追记 ${note.comments}` : ''}</div>
          <div class="dia-index-row">
            ${visibleTags.map((t) => `<button class="entry-tag-btn" data-tag="${escapeHtml(t)}">${escapeHtml(t)}</button>`).join('')}
            <span class="dia-index-meta">${glyphSvg}${matCode} · ${byteStr}${patina.visits >= 2 ? ` · ${patina.visits}×` : ''}</span>
          </div>
        </div>
      </article>
    `;
  }).join('')}</div>`;

  const stream = $('noteStream');
  if (stream && flipNewNoteNum !== null) animateListFlipInsert(stream, `feed-entry-${flipNewNoteNum}`);
  setupMercuryObserver();
  requestAnimationFrame(renderPatinaTrails);
}

export function renderAll(animateSwitch = false, flipNewNoteNum = null) {
  syncMaisonMatrix();
  renderContextStrip();
  // V15 Cold Authority: 0ms Hard Cut on filter/view switches
  renderFeed(flipNewNoteNum);
}

export function pulseOpenPaneIfPresent(targetNum) {
  const ws = $('stackWorkspace');
  if (!ws) return;
  const targetPane = ws.querySelector(`.pane[data-note-num="${targetNum}"]`);
  if (!targetPane) return;
  targetPane.classList.remove('pane-pulse');
  void targetPane.offsetWidth;
  targetPane.classList.add('pane-pulse');
  setTimeout(() => targetPane.classList.remove('pane-pulse'), 450);
}

// Event-Delegated Wiring on #mainFeed
export function setupFeedDelegation() {
  const feed = $('mainFeed');
  let lastHoveredRow = null;

  feed.addEventListener('mouseover', (e) => {
    const row = e.target.closest('.note-entry');
    if (row && row !== lastHoveredRow) {
      lastHoveredRow = row;
      glideHoverPlate($('streamWrap'), $('hoverPlate'), row);
      playTick(2100, 0.012);
    }
    const ref = e.target.closest('[data-ref-note]');
    if (ref) {
      const num = Number(ref.getAttribute('data-ref-note'));
      const note = state.notes.find((n) => n.number === num);
      if (!note) return;
      const info = analyzeNote(note);
      $('hoverPopTitle').textContent = info.displayTitle;
      $('hoverPopBody').textContent = info.plain.slice(0, 170);
      showInertialPopover($('hoverPopover'), e);
      pulseOpenPaneIfPresent(num);
      playTick(2200, 0.014);
    }
  });

  feed.addEventListener('mousemove', (e) => {
    if (e.target.closest('[data-ref-note]')) moveInertialPopover($('hoverPopover'), e);
  });

  feed.addEventListener('mouseout', (e) => {
    if (e.target.closest('[data-ref-note]') && (!e.relatedTarget || !e.relatedTarget.closest('[data-ref-note]'))) {
      scheduleHidePopover($('hoverPopover'), 140);
    }
  });

  feed.addEventListener('mouseleave', () => {
    lastHoveredRow = null;
    hideHoverPlate($('hoverPlate'));
  });

  feed.addEventListener('click', (e) => {
    const tagBtn = e.target.closest('[data-tag]');
    if (tagBtn) {
      e.stopPropagation();
      playTick(1600);
      state.activeTag = tagBtn.getAttribute('data-tag');
      bus.closeStack(true);
      renderAll(true);
      return;
    }
    const refBtn = e.target.closest('[data-ref-note]');
    if (refBtn) {
      e.stopPropagation();
      hideInertialPopoverNow($('hoverPopover'));
      bus.openNoteInStack(Number(refBtn.getAttribute('data-ref-note')), -1, null);
      return;
    }
    const entry = e.target.closest('[data-open-stack]');
    if (entry) {
      bus.openNoteInStack(Number(entry.getAttribute('data-open-stack')), -1, entry.getBoundingClientRect());
    }
  });
}


export function setLiftedRow(noteNum) {
  document.querySelectorAll('.note-entry.lifted').forEach((el) => el.classList.remove('lifted'));
  state.liftedNoteNum = noteNum;
  if (noteNum !== null) {
    const row = $(`feed-entry-${noteNum}`);
    if (row) row.classList.add('lifted');
  }
}

export function triggerReturnPulse(noteNum) {
  if (noteNum === null) return;
  const row = $(`feed-entry-${noteNum}`);
  if (!row) return;
  row.classList.remove('return-pulse');
  void row.offsetWidth;
  row.classList.add('return-pulse');
  setTimeout(() => row.classList.remove('return-pulse'), 900);
}

// Path Breadcrumb (#3 → #2 → #1)
// Main Application Orchestrator — V9 Editorial Sanctuary, Digital Patina, Letterpress Cards & Reliable Keyboard/Clipboard
import {
  CONFIG,
  FALLBACK_NOTES,
  VISUAL_WORKS,
  escapeHtml,
  formatDate,
  formatDateTime,
  formatElapsedSpan,
  analyzeNote,
  renderMarkdown,
  buildHitSnippet,
  findNoteLinks
} from './config.js';
import {
  isSoundEnabled,
  setSoundEnabled,
  playTick,
  playVernierPluck,
  playSegmentDetent,
  playRatchetStep,
  playStamp,
  playRatchetClick,
  playShuffleRiffle,
  playKeystroke,
  playPaperLift,
  playPaperSettle,
  playZenChime,
  playResonanceChime,
  playGenerativeNoteSound
} from './sound.js';
import {
  registerRapidAction,
  isFastCadence,
  initPenSpotlight,
  moveSegIndicator,
  glideHoverPlate,
  hideHoverPlate,
  initDockPhysics,
  flipOpenPane,
  flipClosePane,
  animateListFlipInsert,
  updateOcclusionShadows,
  attachFlickToDismiss,
  initPopoverSafeTriangle,
  showInertialPopover,
  moveInertialPopover,
  scheduleHidePopover,
  hideInertialPopoverNow,
  transitionThemeFromPoint,
  morphButtonText,
  flashKeycapHUD,
  renderQuoteCardAsset
} from './physics.js';
import {
  storageGet,
  storageSet,
  storageRemove,
  loadRepoAndIssues,
  loadIssueComments,
  createNoteIssue,
  updateNoteIssue,
  addIssueComment,
  updateRepoDescription,
  uploadImageToRepo,
  verifyGithubToken
} from './github.js';
import {
  createHeroSculpture,
  createSculptureSpace,
  createDomainWarpStudy,
  createComposerInkShader,
  renderWebGLPosterLayer
} from './webgl.js';

function loadSessionReadSet() {
  try {
    const raw = sessionStorage.getItem('notes_session_read');
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function saveSessionReadSet(set) {
  try { sessionStorage.setItem('notes_session_read', JSON.stringify(Array.from(set))); } catch {}
}

const state = {
  notes: [],
  commentsCache: new Map(),
  maturityFilter: 'all',
  activeTag: null,
  searchQuery: '',
  monographMode: false,
  paneStack: [],
  focusedPaneIdx: 0,
  sessionReadNotes: loadSessionReadSet(),
  shuffleBag: [],
  liftedNoteNum: null,
  liftedOriginRect: null,
  editingNoteNumber: null,
  selectedQuoteText: '',
  selectedQuoteSourceNum: null,
  activeQuoteStock: 'cream',
  activeQuoteBlob: null,
  activeQuoteBlobUrl: '',
  token: ''
};

const $ = (id) => document.getElementById(id);
let curlWork = null;
let sculptureSpace = null;
let warpWork = null;
let activeWorkKey = 'curl';
let composerShader = null;

let toastTimer = null;
function spawnZenRipple(x, y, amber = false, deep = false) {
  const count = deep ? 2 : 1;
  for (let i = 0; i < count; i++) {
    const r = document.createElement('span');
    r.className = `zen-ripple${i === 1 ? ' secondary' : ''}${amber ? ' amber' : ''}`;
    r.style.left = `${x}px`;
    r.style.top = `${y}px`;
    document.body.appendChild(r);
    setTimeout(() => r.remove(), 1180);
  }
}

function shortNoteHash(note) {
  const seed = `${note.number}:${note.updated_at || note.created_at || ''}`;
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16).slice(0, 4).toUpperCase();
}

function syncMaisonMatrix() {
  const mat = $('maisonMatrix');
  if (!mat) return;
  mat.querySelectorAll('.matrix-num').forEach((b) => {
    b.classList.toggle('active', b.getAttribute('data-matrix-maturity') === state.maturityFilter);
  });
}

function showToast(msg, htmlMode = false) {
  const el = $('toast');
  if (htmlMode) el.innerHTML = msg; else el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), htmlMode ? 4200 : 2000);
}

// Rock-solid Clipboard Copy with textarea + execCommand fallback for restricted iframes/browsers
async function copyText(text, label = '已复制', silent = false) {
  let ok = false;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      ok = true;
    }
  } catch {}

  if (!ok) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.left = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length);
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    document.body.removeChild(ta);
  }
  if (!silent) showToast(ok ? label : '复制受限，请手动复制');
  return ok;
}

function cacheComments(noteNum, comments) {
  if (state.commentsCache.size >= 20) {
    const firstKey = state.commentsCache.keys().next().value;
    state.commentsCache.delete(firstKey);
  }
  state.commentsCache.set(noteNum, comments);
}

function revokeQuoteBlob() {
  if (state.activeQuoteBlobUrl && state.activeQuoteBlobUrl.startsWith('blob:')) {
    try { URL.revokeObjectURL(state.activeQuoteBlobUrl); } catch {}
  }
  state.activeQuoteBlobUrl = '';
  state.activeQuoteBlob = null;
  const img = $('quoteCardImg');
  const dl = $('downloadQuoteCardBtn');
  if (img) img.removeAttribute('src');
  if (dl) dl.removeAttribute('href');
}

// V16 Continuous Solar-Angle Mathematical Mapping (Real-time Hour -> Paper Warmth & Skylight Azimuth)
function applyContinuousSolarLight() {
  const now = new Date();
  const h = now.getHours() + now.getMinutes() / 60;
  // Solar elevation curve: -1 at midnight, +1 at noon
  const elev = Math.sin(((h - 6) / 24) * Math.PI * 2);
  // Warmth rises gently at dawn/dusk/evening, crisper near midday
  const warmth = Math.max(0, Math.min(1, 0.5 - elev * 0.45 + (h > 15 ? 0.18 : 0)));
  const r = Math.round(247 + warmth * 4);
  const g = Math.round(246 - warmth * 1.5);
  const b = Math.round(243 - warmth * 6.5);
  const solarX = Math.max(18, Math.min(82, 18 + (h / 24) * 64));
  const root = document.documentElement;
  if (root.getAttribute('data-theme') !== 'dark') {
    root.style.setProperty('--bg', `rgb(${r}, ${g}, ${b})`);
  } else {
    root.style.removeProperty('--bg');
  }
  root.style.setProperty('--solar-x', `${solarX.toFixed(1)}%`);
  state.solarTag = `SOL ${h.toFixed(1)}H`;
}

// V16 Persistent Digital Patina (Cumulative Visits + Dwell Time with Natural Decay)
const PATINA_KEY = 'notes_patina_v1';
function loadPatinaStore() {
  try { return JSON.parse(storageGet(PATINA_KEY, '{}')) || {}; } catch { return {}; }
}
function savePatinaStore(store) {
  try { storageSet(PATINA_KEY, JSON.stringify(store)); } catch {}
}
function recordPatinaVisit(noteNum, addDwellSec = 0) {
  if (!noteNum || noteNum < 0) return;
  const store = loadPatinaStore();
  const key = String(noteNum);
  const cur = store[key] || { visits: 0, dwell: 0, lastAt: Date.now() };
  if (addDwellSec > 0) cur.dwell = Math.min(3600, (cur.dwell || 0) + addDwellSec);
  else cur.visits = (cur.visits || 0) + 1;
  cur.lastAt = Date.now();
  store[key] = cur;
  savePatinaStore(store);
}
function getPatinaScore(noteNum) {
  const store = loadPatinaStore();
  const rec = store[String(noteNum)];
  if (!rec) return { score: 0, visits: 0, dwell: 0 };
  const daysAgo = Math.max(0, (Date.now() - (rec.lastAt || Date.now())) / 86400000);
  const decay = Math.exp(-daysAgo / 45); // 45-day half-life natural archival fade
  const raw = Math.min(1, ((rec.visits || 0) * 0.22 + (rec.dwell || 0) / 140));
  return { score: +(raw * decay).toFixed(3), visits: rec.visits || 0, dwell: Math.round(rec.dwell || 0) };
}


// V17 Persistent Reading Trail (Irreversible Historical Trace across Sessions)
const TRAIL_KEY = 'notes_trail_v1';
function loadTrailEdges() {
  try { return JSON.parse(storageGet(TRAIL_KEY, '[]')) || []; } catch { return []; }
}
function recordTrailEdge(fromNum, toNum) {
  if (!fromNum || !toNum || fromNum === toNum || fromNum < 0 || toNum < 0) return;
  const edges = loadTrailEdges();
  edges.push({ from: fromNum, to: toNum, at: Date.now() });
  storageSet(TRAIL_KEY, JSON.stringify(edges.slice(-18)));
  renderPatinaTrails();
}
function renderPatinaTrails() {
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

function collectCitationPairs() {
  const valid = state.notes.filter((n) => !n._virtual);
  const pairs = [];
  valid.forEach((n) => {
    const lks = findNoteLinks(n, valid);
    lks.outbound.forEach((t) => pairs.push([n.number, t.number]));
  });
  return pairs;
}

const workThumbCache = new Map();
let currentWorksList = [];
let activeWorkIdx = -1;

function getAllVisualWorks() {
  const list = [...VISUAL_WORKS];
  // Automatically pull any GitHub Issue labeled `work` or `visual` that contains an image
  state.notes.filter((n) => !n._virtual).forEach((note) => {
    const labels = (note.labels || []).map((l) => (typeof l === 'string' ? l : l.name).toLowerCase());
    if (!labels.includes('work') && !labels.includes('visual')) return;
    const imgMatch = (note.body || '').match(/!\[[^\]]*\]\((https?:\/\/[^\s)]+)\)/);
    if (!imgMatch) return;
    const info = analyzeNote(note);
    list.push({
      id: `issue-${note.number}`,
      num: String(list.length + 1).padStart(2, '0'),
      title: info.displayTitle,
      year: formatDate(note.created_at).slice(0, 4),
      medium: labels.filter((x) => x !== 'work' && x !== 'visual').join(' · ') || 'Visual Archive',
      type: 'image',
      src: imgMatch[1],
      summary: info.plain.slice(0, 90),
      detail: info.plain
    });
  });
  return list;
}

function getOrCreateWorkThumb(work) {
  if (work.type === 'image') return work.src;
  const themeKey = `${work.id}:${document.documentElement.getAttribute('data-theme') || 'light'}`;
  if (workThumbCache.has(themeKey)) return workThumbCache.get(themeKey);
  const stock = document.documentElement.getAttribute('data-theme') === 'dark' ? 'charcoal' : 'cream';
  const glLayer = renderWebGLPosterLayer(720, 450, `${work.id}:${work.title}:${work.summary}`, Number(work.num) || 1, stock);
  if (glLayer && glLayer.canvas) {
    const url = glLayer.canvas.toDataURL('image/png');
    glLayer.canvas.width = 0; glLayer.canvas.height = 0;
    workThumbCache.set(themeKey, url);
    return url;
  }
  return '';
}

function stopAllExhibitionWorks() {
  if (curlWork) curlWork.setFrozen(true);
  if (sculptureSpace) sculptureSpace.close();
  if (warpWork) warpWork.stop();
}

function renderWorksGrid() {
  const grid = $('worksGrid');
  if (!grid) return;
  currentWorksList = getAllVisualWorks();
  grid.innerHTML = currentWorksList.map((w, idx) => {
    const thumb = getOrCreateWorkThumb(w);
    return `
      <button type="button" class="work-tile" data-open-work="${idx}">
        <div class="work-tile-frame">
          ${thumb ? `<img class="work-tile-img" src="${thumb}" alt="${escapeHtml(w.title)}" loading="lazy" />` : ''}
        </div>
        <div class="work-tile-meta">
          <span>${escapeHtml(w.title)}</span>
          <span class="dia-heading-num">${escapeHtml(w.num)} · ${escapeHtml(w.year)}</span>
        </div>
        <div class="work-tile-sub">${escapeHtml(w.medium)}</div>
      </button>
    `;
  }).join('');
}

function showWorksIndex() {
  stopAllExhibitionWorks();
  activeWorkIdx = -1;
  const ov = $('sculptureOverlay');
  if (ov) ov.classList.remove('in-detail');
  $('worksBackBtn').textContent = 'Visual Works';
  $('worksSubLabel').textContent = `INDEX (${String(currentWorksList.length).padStart(2, '0')}) · CLICK ANY WORK TO ENTER`;
}

function openWorkDetail(idx) {
  if (!currentWorksList.length) currentWorksList = getAllVisualWorks();
  activeWorkIdx = ((idx % currentWorksList.length) + currentWorksList.length) % currentWorksList.length;
  const work = currentWorksList[activeWorkIdx];
  if (!work) return;

  stopAllExhibitionWorks();
  const ov = $('sculptureOverlay');
  if (ov) ov.classList.add('in-detail');
  $('worksBackBtn').textContent = '← 返回全部作品';
  $('worksSubLabel').textContent = `${work.num} / ${String(currentWorksList.length).padStart(2, '0')} · ${work.title}`;

  $('placardTitle').textContent = work.title;
  $('placardCode').textContent = `${work.num} · ${work.year}`;
  $('placardExcerpt').textContent = work.detail || work.summary;
  $('placardMetaHead').textContent = 'Medium';
  $('placardMetaRow').textContent = work.medium;

  const canvasMap = { curl: $('workCanvasCurl'), nebula: $('workCanvasNebula'), warp: $('workCanvasWarp') };
  Object.values(canvasMap).forEach((el) => { if (el) el.classList.remove('active'); });
  const detailImg = $('workDetailImg');
  if (detailImg) { detailImg.classList.remove('active'); detailImg.removeAttribute('src'); }

  if (work.type === 'image' && detailImg) {
    activeWorkKey = 'image';
    detailImg.src = work.src;
    detailImg.alt = work.title;
    detailImg.classList.add('active');
    return;
  }

  activeWorkKey = work.webglKey || 'curl';
  if (canvasMap[activeWorkKey]) canvasMap[activeWorkKey].classList.add('active');
  const pairs = collectCitationPairs();
  requestAnimationFrame(() => {
    if (activeWorkKey === 'curl' && curlWork) {
      curlWork.setNotes(state.notes, pairs);
      curlWork.setFrozen(false);
    } else if (activeWorkKey === 'nebula' && sculptureSpace) {
      sculptureSpace.open(state.notes, pairs);
    } else if (activeWorkKey === 'warp' && warpWork) {
      warpWork.start((state.notes.length + activeWorkIdx + 1) * 1.37);
    }
  });
}

function openSculptureOverlay() {
  const ov = $('sculptureOverlay');
  if (!ov) return;
  closeStack(true);
  renderWorksGrid();
  showWorksIndex();
  ov.classList.add('open');
  ov.setAttribute('aria-hidden', 'false');
}

function closeSculptureOverlay() {
  const ov = $('sculptureOverlay');
  if (!ov) return;
  ov.classList.remove('open', 'in-detail');
  ov.setAttribute('aria-hidden', 'true');
  stopAllExhibitionWorks();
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

function getFilteredNotes() {
  const q = state.searchQuery.trim().toLowerCase();
  return state.notes.filter((note) => {
    if (note._virtual) return false;
    const info = analyzeNote(note);
    if (state.maturityFilter !== 'all' && info.maturity !== state.maturityFilter) return false;
    if (state.activeTag && !info.labels.includes(state.activeTag)) return false;
    if (!q) return true;
    return `${note.title || ''} ${note.body || ''} ${info.labels.join(' ')}`.toLowerCase().includes(q);
  });
}

/* ============================================
   VERNIER CALIPER + INTERSECTION OBSERVER MERCURY
   ============================================ */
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

function renderFeed(flipNewNoteNum = null) {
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
      copyBundle(filtered, true);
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

function renderAll(animateSwitch = false, flipNewNoteNum = null) {
  syncMaisonMatrix();
  renderContextStrip();
  // V15 Cold Authority: 0ms Hard Cut on filter/view switches
  renderFeed(flipNewNoteNum);
}

function pulseOpenPaneIfPresent(targetNum) {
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
function setupFeedDelegation() {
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
      closeStack(true);
      renderAll(true);
      return;
    }
    const refBtn = e.target.closest('[data-ref-note]');
    if (refBtn) {
      e.stopPropagation();
      hideInertialPopoverNow($('hoverPopover'));
      openNoteInStack(Number(refBtn.getAttribute('data-ref-note')), -1, null);
      return;
    }
    const entry = e.target.closest('[data-open-stack]');
    if (entry) {
      openNoteInStack(Number(entry.getAttribute('data-open-stack')), -1, entry.getBoundingClientRect());
    }
  });
}

function findRelatedNotes(note) {
  const info = analyzeNote(note);
  const myTags = info.labels.filter((l) => l !== 'featured');
  return state.notes
    .filter((o) => o.number !== note.number)
    .map((o) => {
      const oi = analyzeNote(o);
      const shared = oi.labels.filter((l) => myTags.includes(l)).length;
      const mentions = (note.body || '').includes(`#${o.number}`) || (o.body || '').includes(`#${note.number}`) ? 3 : 0;
      return { note: o, score: shared + mentions };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.note);
}

function getNextNoteInStream(noteNum) {
  const list = getFilteredNotes();
  const idx = list.findIndex((n) => n.number === noteNum);
  if (idx === -1 || list.length <= 1) return null;
  return list[(idx + 1) % list.length];
}

function setLiftedRow(noteNum) {
  document.querySelectorAll('.note-entry.lifted').forEach((el) => el.classList.remove('lifted'));
  state.liftedNoteNum = noteNum;
  if (noteNum !== null) {
    const row = $(`feed-entry-${noteNum}`);
    if (row) row.classList.add('lifted');
  }
}

function triggerReturnPulse(noteNum) {
  if (noteNum === null) return;
  const row = $(`feed-entry-${noteNum}`);
  if (!row) return;
  row.classList.remove('return-pulse');
  void row.offsetWidth;
  row.classList.add('return-pulse');
  setTimeout(() => row.classList.remove('return-pulse'), 900);
}

// Path Breadcrumb (#3 → #2 → #1)
function renderPathTrail() {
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

function focusStackedPane(idx) {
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

function openAboutCard() {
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

function openNoteInStack(noteNum, fromPaneIdx, originRect = null) {
  if (!state.notes.some((n) => n.number === noteNum)) return;
  hideSelectionChip();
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

function closeStack(instant = false) {
  if (!state.paneStack.length) return;
  hideSelectionChip();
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

function updateStackProgress(ws) {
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

function renderStack(flipOriginRect = null) {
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

function setupStackDelegation() {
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
      if (n) openComposer(n);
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
      renderAll(true);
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

function runRandomShuffleRitual() {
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

function hideSelectionChip() { const chip = $('selectionChip'); if (chip) chip.classList.remove('visible'); }

function handleTextSelection() {
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed) { hideSelectionChip(); return; }
  const text = sel.toString().trim();
  if (text.length <= 6) { hideSelectionChip(); return; }

  const anchorEl = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement);
  const article = anchorEl ? anchorEl.closest('[data-selectable-note]') : null;
  if (!article) { hideSelectionChip(); return; }

  const rect = sel.getRangeAt(0).getBoundingClientRect();
  if (!rect.width && !rect.height) { hideSelectionChip(); return; }

  state.selectedQuoteText = text;
  state.selectedQuoteSourceNum = Number(article.getAttribute('data-selectable-note'));

  const chip = $('selectionChip');
  chip.style.left = `${Math.min(window.innerWidth - 110, Math.max(110, rect.left + rect.width / 2))}px`;
  chip.style.top = `${Math.max(54, rect.top)}px`;
  chip.classList.add('visible');
}

async function generateAndShowQuoteCard(stock) {
  state.activeQuoteStock = stock;
  $('paperDots').querySelectorAll('.paper-dot').forEach((d) => d.classList.toggle('active', d.getAttribute('data-stock') === stock));
  revokeQuoteBlob();
  const srcNote = state.notes.find((n) => n.number === state.selectedQuoteSourceNum);
  const dateStr = srcNote ? formatDate(srcNote.created_at) : formatDate(new Date().toISOString());
  const { blob, url } = await renderQuoteCardAsset(state.selectedQuoteText, state.selectedQuoteSourceNum, dateStr, stock);
  state.activeQuoteBlob = blob;
  state.activeQuoteBlobUrl = url;

  const img = $('quoteCardImg');
  img.classList.remove('developing');
  void img.offsetWidth;
  img.src = url;
  img.classList.add('developing');

  $('downloadQuoteCardBtn').href = url;
  $('downloadQuoteCardBtn').download = `note-${String(state.selectedQuoteSourceNum || 1).padStart(2, '0')}-${stock}.png`;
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
    renderStack(null); renderAll(false); showToast('已归档');
  } catch { showToast('归档失败'); }
}

function openCmdk() { playTick(1750); $('cmdkOverlay').classList.add('open'); $('cmdkInput').value = state.searchQuery; renderCmdkBody(); setTimeout(() => $('cmdkInput').focus(), 40); }
function closeCmdk() { $('cmdkOverlay').classList.remove('open'); }

function renderCmdkBody() {
  const q = $('cmdkInput').value.trim();
  const tagCounts = {};
  state.notes.forEach((n) => (n.labels || []).forEach((l) => { const name = typeof l === 'string' ? l : l.name; if (name !== 'featured') tagCounts[name] = (tagCounts[name] || 0) + 1; }));
  const tags = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]);
  const ql = q.toLowerCase();
  const matched = state.notes
    .filter((n) => !n._virtual)
    .map((n) => {
      if (!ql) return { n, score: 1, snippet: analyzeNote(n).plain.slice(0, 72) };
      const info = analyzeNote(n);
      const titleHit = !info.isTitleless && (n.title || '').toLowerCase().includes(ql);
      const cachedComments = state.commentsCache.get(n.number) || n._fallbackComments || [];
      const commentHit = cachedComments.find((c) => (c.body || '').toLowerCase().includes(ql));
      const bodyHit = `${n.body || ''} ${info.labels.join(' ')}`.toLowerCase().includes(ql);
      const score = titleHit ? 3 : commentHit ? 2 : bodyHit ? 1 : 0;
      const snippet = commentHit
        ? `追记：${buildHitSnippet(commentHit.body, q)}`
        : buildHitSnippet(info.plain, q) || escapeHtml(info.plain.slice(0, 72));
      return { n, score, snippet };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);

  let html = '';
  if (q) html += `<button class="cmdk-item" id="cmdkApplyFilter"><div style="display:flex;justify-content:space-between;font-size:13.5px;"><span>在首页筛选 「${escapeHtml(q)}」</span><span style="color:var(--ink-muted);">${matched.length} 条</span></div></button>`;
  if (tags.length && !q) html += `<div class="cmdk-label">标签</div><div style="display:flex;gap:12px;flex-wrap:wrap;padding:4px 10px 10px;">${tags.map(([t, c]) => `<button class="text-btn" data-cmdk-tag="${escapeHtml(t)}">#${escapeHtml(t)} (${c})</button>`).join('')}</div>`;
  html += `<div class="cmdk-label">${q ? '匹配笔记' : '最近'}</div>`;
  html += matched.length ? matched.map(({ n, snippet }) => {
    const info = analyzeNote(n);
    return `<button class="cmdk-item" data-cmdk-open="${n.number}"><div style="display:flex;justify-content:space-between;font-size:13.5px;font-weight:500;"><span>${escapeHtml(info.displayTitle)}</span><span style="font-family:var(--font-mono);font-size:11px;color:var(--ink-muted);">${formatDate(n.created_at)}</span></div><div style="font-size:12.5px;color:var(--ink-muted);">${snippet}</div></button>`;
  }).join('') : `<div style="padding:22px 16px;text-align:center;font-size:13px;color:var(--ink-muted);"><div>没有找到包含 「${escapeHtml(q)}」 的笔记</div><button class="btn cmdk-empty-cta" id="cmdkRandomBtn">去随机漫步一篇 →</button></div>`;

  const body = $('cmdkBody');
  body.innerHTML = html;
  const randBtn = $('cmdkRandomBtn');
  if (randBtn) randBtn.addEventListener('click', () => { closeCmdk(); runRandomShuffleRitual(); });
  const applyBtn = $('cmdkApplyFilter');
  if (applyBtn) applyBtn.addEventListener('click', () => { state.searchQuery = q; closeCmdk(); closeStack(true); renderAll(true); });
  body.querySelectorAll('[data-cmdk-tag]').forEach((b) => b.addEventListener('click', () => { playTick(1600); state.activeTag = b.getAttribute('data-cmdk-tag'); state.searchQuery = ''; closeCmdk(); closeStack(true); renderAll(true); }));
  body.querySelectorAll('[data-cmdk-open]').forEach((b) => b.addEventListener('click', () => { closeCmdk(); openNoteInStack(Number(b.getAttribute('data-cmdk-open')), -1, null); }));
}

function copyBundle(list, silent = false) {
  const md = list.map((n) => { const info = analyzeNote(n); return `## ${info.isTitleless ? formatDate(n.created_at) : n.title}\n\n${n.body}`; }).join('\n\n---\n\n');
  copyText(md, `已复制 ${list.length} 条 Markdown`, silent);
}

function openComposer(noteToEdit = null, prefillBody = null) {
  if (!state.token) { if (prefillBody) storageSet('draft_body', prefillBody); openAuthModal(); return; }
  playPaperLift();
  state.editingNoteNumber = noteToEdit ? noteToEdit.number : null;
  if (noteToEdit) {
    const info = analyzeNote(noteToEdit);
    $('composerModeLabel').textContent = `编辑 #${noteToEdit.number}`;
    $('composerTitle').value = info.isTitleless ? '' : noteToEdit.title;
    $('composerContent').value = noteToEdit.body || '';
    $('composerTags').value = info.labels.filter((l) => l !== 'featured').join(', ');
    $('composerFeatured').checked = info.isFeatured;
    $('publishNoteBtn').textContent = '保存 · ⌘↵';
  } else {
    $('composerModeLabel').textContent = '新笔记';
    $('composerTitle').value = prefillBody ? '' : storageGet('draft_title', '');
    $('composerContent').value = prefillBody || storageGet('draft_body', '');
    $('composerTags').value = prefillBody ? 'quote' : storageGet('draft_tags', '');
    $('composerFeatured').checked = false;
    $('publishNoteBtn').textContent = '发布 · ⌘↵';
    if (prefillBody) saveDraftLocally();
  }
  $('composerDrawer').classList.add('open');
  if (composerShader) composerShader.start((editingNum || Date.now() % 97) * 0.17);
  $('composerDrawer').setAttribute('aria-hidden', 'false');
  document.body.classList.add('composer-open');
  setTimeout(() => { const ta = $('composerContent'); ta.focus(); ta.selectionStart = ta.selectionEnd = ta.value.length; }, 140);
}

function closeComposer() { $('composerDrawer').classList.remove('open'); $('composerDrawer').setAttribute('aria-hidden', 'true'); document.body.classList.remove('composer-open'); }
function saveDraftLocally() { if (state.editingNoteNumber) return; storageSet('draft_title', $('composerTitle').value); storageSet('draft_body', $('composerContent').value); storageSet('draft_tags', $('composerTags').value); $('draftStatus').textContent = '草稿已保存'; }

async function publishNote() {
  const body = $('composerContent').value.trim();
  if (!body) { showToast('先写点内容'); return; }
  const title = $('composerTitle').value.trim() || CONFIG.titlelessMarker;
  const labels = $('composerTags').value.split(/[,，\s]+/).map((s) => s.replace(/^#/, '').trim()).filter(Boolean);
  if ($('composerFeatured').checked && !labels.includes('featured')) labels.push('featured');
  const btn = $('publishNoteBtn'); const prev = btn.textContent;
  btn.disabled = true; btn.textContent = '同步中…';
  try {
    if (state.editingNoteNumber) {
      const updated = await updateNoteIssue(state.editingNoteNumber, { title, body, labels }, state.token);
      const i = state.notes.findIndex((n) => n.number === updated.number);
      if (i !== -1) state.notes[i] = updated;
      playStamp(); showToast('已同步');
      if (state.paneStack.includes(updated.number)) renderStack(null);
      renderAll(false);
    } else {
      const created = await createNoteIssue({ title, body, labels }, state.token);
      state.notes.unshift(created);
      storageRemove('draft_title'); storageRemove('draft_body'); storageRemove('draft_tags');
      playStamp(); showToast('已发布');
      renderAll(false, created.number);
    }
    closeComposer();
  } catch { showToast('同步失败'); }
  finally { btn.disabled = false; btn.textContent = prev; }
}

async function handleImageUpload(file) {
  if (!state.token || !file) return;
  showToast('上传图片中…');
  try {
    const rawUrl = await uploadImageToRepo(file, state.token);
    const ta = $('composerContent'); const pos = ta.selectionStart || ta.value.length;
    ta.value = ta.value.slice(0, pos) + `\n![image](${rawUrl})\n` + ta.value.slice(pos);
    saveDraftLocally(); playStamp(); showToast('图片已插入');
  } catch { showToast('上传失败'); }
}

function applyWriterMode(token, animateUnlock = false) {
  state.token = token || '';
  const active = Boolean(state.token);
  document.body.classList.toggle('writer-mode', active);
  $('dockWriteBtn').style.display = active ? 'inline-flex' : 'none';
  $('dockAuthTip').textContent = active ? '作者已解锁' : '作者解锁 (Shift+W)';
  $('clearTokenBtn').style.display = active ? 'inline-flex' : 'none';
  if (active && animateUnlock) {
    const authBtn = $('dockAuthBtn');
    authBtn.classList.remove('unlock-pop'); void authBtn.offsetWidth; authBtn.classList.add('unlock-pop');
    setTimeout(() => authBtn.classList.remove('unlock-pop'), 450);
  }
}

function openAuthModal() { $('tokenInput').value = state.token || ''; $('authModal').classList.add('open'); setTimeout(() => $('tokenInput').focus(), 50); }

async function handleVerifyToken() {
  const val = $('tokenInput').value.trim();
  if (!val) { showToast('请填入 Token'); return; }
  const btn = $('saveTokenBtn'); btn.disabled = true; btn.textContent = '验证中…';
  try {
    await verifyGithubToken(val);
    storageSet('gh_writer_token', val); applyWriterMode(val, true);
    $('authModal').classList.remove('open'); playRatchetClick(); showToast('已解锁直写');
  } catch { showToast('Token 无效'); }
  finally { btn.disabled = false; btn.textContent = '解锁'; }
}

async function handleSaveNow() {
  const text = $('nowInput').value.trim();
  if (!text || !state.token) return;
  const btn = $('saveNowBtn'); btn.disabled = true; btn.textContent = '保存中…';
  try {
    await updateRepoDescription(text, state.token);
    $('nowStatusText').textContent = text; $('nowModal').classList.remove('open'); playStamp(); showToast('状态已更新');
  } catch { showToast('更新失败'); }
  finally { btn.disabled = false; btn.textContent = '保存'; }
}

function handleHashDeepLink() {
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

function closeQuoteModal() {
  $('quoteCardModal').classList.remove('open');
  setTimeout(revokeQuoteBlob, 220);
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
    if (composerShader) composerShader.pulse(e.key === 'Backspace' ? 0.9 : 0.55, $('composerContent').value.length, e.key === 'Backspace');
    if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.length === 1) playKeystroke(e.key.charCodeAt(0));
  });
  $('composerTitle').addEventListener('keydown', (e) => { if (composerShader) composerShader.pulse(e.key === 'Backspace' ? 0.9 : 0.55, $('composerContent').value.length, e.key === 'Backspace');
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
const curlCanvas = $('workCanvasCurl');
const nebulaCanvas = $('workCanvasNebula');
const warpCanvas = $('workCanvasWarp');
curlWork = createHeroSculpture(curlCanvas);
sculptureSpace = createSculptureSpace(
  nebulaCanvas,
  (note) => {
    if (activeWorkKey !== 'nebula') return;
    if (!note) {
      const w = currentWorksList[activeWorkIdx];
      if (w) { $('placardCode').textContent = `${w.num} · ${w.year}`; $('placardTitle').textContent = w.title; $('placardExcerpt').textContent = w.detail || w.summary; }
      return;
    }
    const info = analyzeNote(note);
    $('placardCode').textContent = `No.${String(note.number).padStart(2, '0')} · ${formatDate(note.created_at)}`;
    $('placardTitle').textContent = info.displayTitle;
    $('placardExcerpt').textContent = info.plain.slice(0, 120);
  },
  (note) => {
    if (activeWorkKey !== 'nebula') return;
    closeSculptureOverlay();
    openStackWith(note.number, null);
  }
);
warpWork = createDomainWarpStudy(warpCanvas);
if (warpCanvas) {
  warpCanvas.addEventListener('click', () => {
    if (activeWorkKey === 'warp' && warpWork) { playTick(1520, 0.02); warpWork.mutate(); }
  });
}
const worksGridEl = $('worksGrid');
if (worksGridEl) {
  worksGridEl.addEventListener('click', (e) => {
    const tile = e.target.closest('[data-open-work]');
    if (!tile) return;
    playPaperLift();
    openWorkDetail(Number(tile.getAttribute('data-open-work')));
  });
}
const worksBackBtn = $('worksBackBtn');
if (worksBackBtn) {
  worksBackBtn.addEventListener('click', () => {
    if ($('sculptureOverlay').classList.contains('in-detail')) { playPaperSettle(); showWorksIndex(); }
  });
}
const prevWorkBtn = $('workPrevBtn');
if (prevWorkBtn) prevWorkBtn.addEventListener('click', () => { playTick(1480, 0.02); openWorkDetail(activeWorkIdx - 1); });
const nextWorkBtn = $('workNextBtn');
if (nextWorkBtn) nextWorkBtn.addEventListener('click', () => { playTick(1680, 0.02); openWorkDetail(activeWorkIdx + 1); });
composerShader = createComposerInkShader($('composerShaderCanvas'));
const closeSc = $('closeSculptureBtn');
if (closeSc) closeSc.addEventListener('click', closeSculptureOverlay);
const jumpSc = $('sculptureRandomJumpBtn');
if (jumpSc) jumpSc.addEventListener('click', () => { closeSculptureOverlay(); runRandomShuffleRitual(); });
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

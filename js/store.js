// Centralized Application State, Persistence, Digital Patina, Solar Light & Shared Helpers
import { analyzeNote, findNoteLinks } from './config.js';
import { storageGet, storageSet } from './github.js';

export const bus = {
  renderAll: () => {},
  renderPatinaTrails: () => {},
  openNoteInStack: () => {},
  openAboutCard: () => {},
  closeStack: () => {},
  openComposer: () => {},
  openAuthModal: () => {},
  closeQuoteModal: () => {},
  hideSelectionChip: () => {},
  openSculptureOverlay: () => {},
  closeSculptureOverlay: () => {},
  runRandomShuffleRitual: () => {},
  generateAndShowQuoteCard: async () => {},
  applyTheme: () => {}
};

export function loadSessionReadSet() {
  try {
    const raw = sessionStorage.getItem('notes_session_read');
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

export function saveSessionReadSet(set) {
  try { sessionStorage.setItem('notes_session_read', JSON.stringify(Array.from(set))); } catch {}
}

export const state = {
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

export const $ = (id) => document.getElementById(id);

let toastTimer = null;
export function spawnZenRipple(x, y, amber = false, deep = false) {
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

export function shortNoteHash(note) {
  const seed = `${note.number}:${note.updated_at || note.created_at || ''}`;
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16).slice(0, 4).toUpperCase();
}

export function syncMaisonMatrix() {
  const mat = $('maisonMatrix');
  if (!mat) return;
  mat.querySelectorAll('.matrix-num').forEach((b) => {
    b.classList.toggle('active', b.getAttribute('data-matrix-maturity') === state.maturityFilter);
  });
}

export function showToast(msg, htmlMode = false) {
  const el = $('toast');
  if (htmlMode) el.innerHTML = msg; else el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), htmlMode ? 4200 : 2000);
}

// Rock-solid Clipboard Copy with textarea + execCommand fallback for restricted iframes/browsers
export async function copyText(text, label = '已复制', silent = false) {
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

export function cacheComments(noteNum, comments) {
  if (state.commentsCache.size >= 20) {
    const firstKey = state.commentsCache.keys().next().value;
    state.commentsCache.delete(firstKey);
  }
  state.commentsCache.set(noteNum, comments);
}

export function revokeQuoteBlob() {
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
export function applyContinuousSolarLight() {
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
export function loadPatinaStore() {
  try { return JSON.parse(storageGet(PATINA_KEY, '{}')) || {}; } catch { return {}; }
}
export function savePatinaStore(store) {
  try { storageSet(PATINA_KEY, JSON.stringify(store)); } catch {}
}
export function recordPatinaVisit(noteNum, addDwellSec = 0) {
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
export function getPatinaScore(noteNum) {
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
export function loadTrailEdges() {
  try { return JSON.parse(storageGet(TRAIL_KEY, '[]')) || []; } catch { return []; }
}
export function recordTrailEdge(fromNum, toNum) {
  if (!fromNum || !toNum || fromNum === toNum || fromNum < 0 || toNum < 0) return;
  const edges = loadTrailEdges();
  edges.push({ from: fromNum, to: toNum, at: Date.now() });
  storageSet(TRAIL_KEY, JSON.stringify(edges.slice(-18)));
  bus.renderPatinaTrails();
}

export function collectCitationPairs() {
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


export function getFilteredNotes() {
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


export function findRelatedNotes(note) {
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

export function getNextNoteInStream(noteNum) {
  const list = getFilteredNotes();
  const idx = list.findIndex((n) => n.number === noteNum);
  if (idx === -1 || list.length <= 1) return null;
  return list[(idx + 1) % list.length];
}

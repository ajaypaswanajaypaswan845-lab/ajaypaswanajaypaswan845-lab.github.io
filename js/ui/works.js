// dia.studio Two-Stage Visual Works Exhibition Controller (Index Grid -> Full-Bleed Detail Stage)
import { VISUAL_WORKS, escapeHtml, formatDate, analyzeNote } from '../config.js';
import { playTick, playPaperLift, playPaperSettle } from '../sound.js';
import { createHeroSculpture, createSculptureSpace, createDomainWarpStudy } from '../webgl/works-engines.js';
import { renderWebGLPosterLayer } from '../poster.js';
import { state, $, collectCitationPairs, bus } from '../store.js';

let curlWork = null;
let sculptureSpace = null;
let warpWork = null;
let activeWorkKey = 'curl';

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

export function renderWorksGrid() {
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

export function openSculptureOverlay() {
  const ov = $('sculptureOverlay');
  if (!ov) return;
  bus.closeStack(true);
  renderWorksGrid();
  showWorksIndex();
  ov.classList.add('open');
  ov.setAttribute('aria-hidden', 'false');
}

export function closeSculptureOverlay() {
  const ov = $('sculptureOverlay');
  if (!ov) return;
  ov.classList.remove('open', 'in-detail');
  ov.setAttribute('aria-hidden', 'true');
  stopAllExhibitionWorks();
}


export function initWorksGallery() {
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
        if (w) {
          $('placardCode').textContent = `${w.num} · ${w.year}`;
          $('placardTitle').textContent = w.title;
          $('placardExcerpt').textContent = w.detail || w.summary;
        }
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
      bus.openNoteInStack(note.number, -1, null);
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
  const closeSc = $('closeSculptureBtn');
  if (closeSc) closeSc.addEventListener('click', closeSculptureOverlay);
  const jumpSc = $('sculptureRandomJumpBtn');
  if (jumpSc) jumpSc.addEventListener('click', () => { closeSculptureOverlay(); bus.runRandomShuffleRitual(); });
}

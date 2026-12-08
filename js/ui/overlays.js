// Overlays — Cmd+K Palette, Side Composer Drawer, Quote Card Modal, Selection Chip, Auth & Now Modals
import { CONFIG, escapeHtml, formatDate, analyzeNote } from '../config.js';
import { playTick, playStamp, playRatchetClick, playPaperLift } from '../sound.js';
import { renderQuoteCardAsset } from '../poster.js';
import { createComposerInkShader } from '../webgl/works-engines.js';
import {
  storageGet, storageSet, storageRemove,
  createNoteIssue, updateNoteIssue, updateRepoDescription, uploadImageToRepo, verifyGithubToken
} from '../github.js';
import { state, $, showToast, copyText, revokeQuoteBlob, bus } from '../store.js';

let composerShader = null;
export function initComposerShader() {
  composerShader = createComposerInkShader($('composerShaderCanvas'));
}
export function pulseComposerShader(vel, len, isDel) {
  if (composerShader) composerShader.pulse(vel, len, isDel);
}

export function hideSelectionChip() { const chip = $('selectionChip'); if (chip) chip.classList.remove('visible'); }

export function handleTextSelection() {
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

export async function generateAndShowQuoteCard(stock) {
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


export function openCmdk() { playTick(1750); $('cmdkOverlay').classList.add('open'); $('cmdkInput').value = state.searchQuery; renderCmdkBody(); setTimeout(() => $('cmdkInput').focus(), 40); }
export function closeCmdk() { $('cmdkOverlay').classList.remove('open'); }

export function renderCmdkBody() {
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
  if (randBtn) randBtn.addEventListener('click', () => { closeCmdk(); bus.runRandomShuffleRitual(); });
  const applyBtn = $('cmdkApplyFilter');
  if (applyBtn) applyBtn.addEventListener('click', () => { state.searchQuery = q; closeCmdk(); bus.closeStack(true); bus.renderAll(true); });
  body.querySelectorAll('[data-cmdk-tag]').forEach((b) => b.addEventListener('click', () => { playTick(1600); state.activeTag = b.getAttribute('data-cmdk-tag'); state.searchQuery = ''; closeCmdk(); bus.closeStack(true); bus.renderAll(true); }));
  body.querySelectorAll('[data-cmdk-open]').forEach((b) => b.addEventListener('click', () => { closeCmdk(); bus.openNoteInStack(Number(b.getAttribute('data-cmdk-open')), -1, null); }));
}

export function copyBundle(list, silent = false) {
  const md = list.map((n) => { const info = analyzeNote(n); return `## ${info.isTitleless ? formatDate(n.created_at) : n.title}\n\n${n.body}`; }).join('\n\n---\n\n');
  copyText(md, `已复制 ${list.length} 条 Markdown`, silent);
}

export function openComposer(noteToEdit = null, prefillBody = null) {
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

export function closeComposer() { $('composerDrawer').classList.remove('open'); $('composerDrawer').setAttribute('aria-hidden', 'true'); document.body.classList.remove('composer-open'); }
export function saveDraftLocally() { if (state.editingNoteNumber) return; storageSet('draft_title', $('composerTitle').value); storageSet('draft_body', $('composerContent').value); storageSet('draft_tags', $('composerTags').value); $('draftStatus').textContent = '草稿已保存'; }

export async function publishNote() {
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
      bus.renderAll(false);
    } else {
      const created = await createNoteIssue({ title, body, labels }, state.token);
      state.notes.unshift(created);
      storageRemove('draft_title'); storageRemove('draft_body'); storageRemove('draft_tags');
      playStamp(); showToast('已发布');
      bus.renderAll(false, created.number);
    }
    closeComposer();
  } catch { showToast('同步失败'); }
  finally { btn.disabled = false; btn.textContent = prev; }
}

export async function handleImageUpload(file) {
  if (!state.token || !file) return;
  showToast('上传图片中…');
  try {
    const rawUrl = await uploadImageToRepo(file, state.token);
    const ta = $('composerContent'); const pos = ta.selectionStart || ta.value.length;
    ta.value = ta.value.slice(0, pos) + `\n![image](${rawUrl})\n` + ta.value.slice(pos);
    saveDraftLocally(); playStamp(); showToast('图片已插入');
  } catch { showToast('上传失败'); }
}

export function applyWriterMode(token, animateUnlock = false) {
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

export function openAuthModal() { $('tokenInput').value = state.token || ''; $('authModal').classList.add('open'); setTimeout(() => $('tokenInput').focus(), 50); }

export async function handleVerifyToken() {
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

export async function handleSaveNow() {
  const text = $('nowInput').value.trim();
  if (!text || !state.token) return;
  const btn = $('saveNowBtn'); btn.disabled = true; btn.textContent = '保存中…';
  try {
    await updateRepoDescription(text, state.token);
    $('nowStatusText').textContent = text; $('nowModal').classList.remove('open'); playStamp(); showToast('状态已更新');
  } catch { showToast('更新失败'); }
  finally { btn.disabled = false; btn.textContent = '保存'; }
}


export function closeQuoteModal() {
  $('quoteCardModal').classList.remove('open');
  setTimeout(revokeQuoteBlob, 220);
}

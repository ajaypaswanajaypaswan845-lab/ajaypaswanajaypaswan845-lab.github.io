// Domain config, fallback sample notes, time-patina formatters & Markdown renderer
export const CONFIG = {
  owner: 'ajaypaswanajaypaswan845-lab',
  repo: 'ajaypaswanajaypaswan845-lab.github.io',
  titlelessMarker: '·'
};

export const FALLBACK_NOTES = [
  {
    number: 3,
    title: '为什么我建了这个极简思考空间',
    body: '大多数笔记工具最后都变成了「只进不出的档案馆」，而传统博客又太端着，导致 90% 的真实想法死在草稿箱里。\n\n## 这个页面的三个原则\n\n- **零起手阻力**：有标题就是成型长文，没标题就是随手一条碎片（见 #1）。\n- **允许想法活着生长**：不追求一次写完美，过两周有新认知，直接在底部补一条「追记」。\n- **日常沉淀，顺便吸引同频的人**：把真实的思考切片摊开，见 #2 的判断。\n\n## 横向叠层阅读\n\n点击正文里的 #1 或 #2，新笔记会在右侧像桌上的卡片一样横向叠开，悬停就能先预览。',
    labels: [{ name: 'featured' }, { name: 'thinking' }],
    created_at: '2026-12-08T05:30:00Z',
    updated_at: '2026-12-08T05:40:00Z',
    comments: 1,
    _fallbackComments: [
      {
        id: 101,
        body: '追记：以后读旧笔记有了新想法，不用重写原文，直接在这里补一条带时间的追记，把思考演变的过程留下来。',
        created_at: '2026-12-08T05:40:00Z'
      }
    ]
  },
  {
    number: 2,
    title: '·',
    body: '> 真正稀缺的不是信息，而是一个活生生的大脑在具体问题面前怎么下判断。\n\n在 AI 两秒就能吐出工整总结的时代，公开笔记唯一不可替代的价值，是带着现场感的踩坑过程、经过过滤的审美，以及敢下结论的锐度。延伸思考见 #3。',
    labels: [{ name: 'quote' }, { name: 'thinking' }],
    created_at: '2026-12-08T05:15:00Z',
    updated_at: '2026-12-08T05:15:00Z',
    comments: 0
  },
  {
    number: 1,
    title: '·',
    body: '今天最大的体会：好工具不应该逼你先想清楚分类和标题，应该让你在灵感还滚烫的那十秒里先落下来，结构是回头整理时自然浮现的。',
    labels: [{ name: 'log' }],
    created_at: '2026-12-08T04:50:00Z',
    updated_at: '2026-12-08T04:50:00Z',
    comments: 0
  }
];

export function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function formatDate(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
}

export function formatDateTime(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return `${formatDate(iso)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

// Digital Patina: check if updated within 24h ("fresh ink")
export function isFreshInk(iso) {
  const t = new Date(iso).getTime();
  if (isNaN(t)) return false;
  const diff = Date.now() - t;
  return diff >= -3600000 && diff <= 24 * 3600 * 1000;
}

// Digital Patina: human-readable elapsed span between original note and 追记
export function formatElapsedSpan(fromIso, toIso) {
  const a = new Date(fromIso).getTime();
  const b = new Date(toIso).getTime();
  if (isNaN(a) || isNaN(b) || b <= a) return '';
  const mins = Math.floor((b - a) / 60000);
  if (mins < 60) return `+${Math.max(1, mins)} 分钟后`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `+${hrs} 小时后`;
  const days = Math.floor(hrs / 24);
  if (days < 14) return `+${days} 天后`;
  const weeks = Math.floor(days / 7);
  if (weeks < 8) return `+${weeks} 周后`;
  const months = Math.floor(days / 30);
  return `+${months} 个月后`;
}

export function analyzeNote(note) {
  const body = (note.body || '').trim();
  const rawTitle = (note.title || '').trim();
  const isTitleless = !rawTitle || rawTitle === CONFIG.titlelessMarker;
  const quoteLines = body
    .split('\n')
    .filter((l) => l.trim().startsWith('>'))
    .map((l) => l.replace(/^>\s?/, '').trim());
  const firstQuote = quoteLines.length ? quoteLines.join(' ') : '';
  const nonQuoteText = body
    .split('\n')
    .filter((l) => !l.trim().startsWith('>'))
    .join('\n')
    .trim();
  const labels = (note.labels || []).map((l) => (typeof l === 'string' ? l : l.name));
  const isFeatured = labels.includes('featured');
  const plain = body
    .replace(/```[\s\S]*?```/g, '')
    .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#>*`~_-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  let maturity = 'spark';
  if (isFeatured || (!isTitleless && (plain.length > 180 || /^#{1,3}\s/m.test(body)))) {
    maturity = 'essay';
  } else if (firstQuote || (note.comments && note.comments > 0) || plain.length > 130 || !isTitleless) {
    maturity = 'growing';
  }
  const displayTitle = isTitleless ? plain.slice(0, 32) + (plain.length > 32 ? '…' : '') : rawTitle;
  const freshInk = isFreshInk(note.updated_at || note.created_at);
  return { isTitleless, maturity, plain, firstQuote, nonQuoteText, labels, isFeatured, displayTitle, freshInk };
}

export function renderMarkdown(md, allNotes = []) {
  if (!md) return '';
  const codeBlocks = [];
  let text = md.replace(/\r\n/g, '\n');
  text = text.replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) => {
    const idx = codeBlocks.length;
    codeBlocks.push(`<pre><code>${escapeHtml(code.trimEnd())}</code></pre>`);
    return `@@CODEBLOCK_${idx}@@`;
  });

  const lines = text.split('\n');
  let html = [], inUl = false, inOl = false, inQuote = false, quoteBuf = [];
  function flushLists() {
    if (inUl) { html.push('</ul>'); inUl = false; }
    if (inOl) { html.push('</ol>'); inOl = false; }
  }
  function flushQuote() {
    if (inQuote) {
      html.push(`<blockquote>${quoteBuf.map(inlineFormat).join('<br />')}</blockquote>`);
      quoteBuf = [];
      inQuote = false;
    }
  }
  function inlineFormat(s) {
    let out = escapeHtml(s);
    out = out.replace(/!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)/g, '<img src="$2" alt="$1" loading="lazy" />');
    out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
    out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    out = out.replace(/~~([^~]+)~~/g, '<del>$1</del>');
    out = out.replace(/(?:\[\[#(\d+)\]\]|(?<![A-Za-z0-9&])#(\d+)\b)/g, (m, g1, g2) => {
      const num = g1 || g2;
      if (!allNotes.some((n) => String(n.number) === String(num))) return m;
      return `<button type="button" class="note-ref" data-ref-note="${num}">#${num}</button>`;
    });
    return out;
  }

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (!trimmed) { flushLists(); flushQuote(); continue; }
    if (/^@@CODEBLOCK_(\d+)@@$/.test(trimmed)) {
      flushLists(); flushQuote();
      html.push(codeBlocks[Number(trimmed.match(/^@@CODEBLOCK_(\d+)@@$/)[1])]);
      continue;
    }
    if (/^---+$/.test(trimmed)) { flushLists(); flushQuote(); html.push('<hr />'); continue; }
    const hMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (hMatch) { flushLists(); flushQuote(); html.push(`<h${hMatch[1].length}>${inlineFormat(hMatch[2])}</h${hMatch[1].length}>`); continue; }
    const qMatch = trimmed.match(/^>\s?(.*)$/);
    if (qMatch) { flushLists(); inQuote = true; quoteBuf.push(qMatch[1]); continue; }
    else { flushQuote(); }
    const ulMatch = trimmed.match(/^[-*]\s+(.+)$/);
    if (ulMatch) { if (inOl) { html.push('</ol>'); inOl = false; } if (!inUl) { html.push('<ul>'); inUl = true; } html.push(`<li>${inlineFormat(ulMatch[1])}</li>`); continue; }
    const olMatch = trimmed.match(/^\d+\.\s+(.+)$/);
    if (olMatch) { if (inUl) { html.push('</ul>'); inUl = false; } if (!inOl) { html.push('<ol>'); inOl = true; } html.push(`<li>${inlineFormat(olMatch[1])}</li>`); continue; }
    flushLists();
    html.push(`<p>${inlineFormat(trimmed)}</p>`);
  }
  flushLists(); flushQuote();
  return html.join('\n');
}

export function buildHitSnippet(text, query) {
  if (!query) return '';
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return '';
  const start = Math.max(0, idx - 32);
  const end = Math.min(text.length, idx + query.length + 52);
  const slice = (start > 0 ? '…' : '') + text.slice(start, end) + (end < text.length ? '…' : '');
  const re = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  return escapeHtml(slice).replace(re, '<mark class="hit">$1</mark>');
}

// Information Architecture: Extract exact context sentence mentioning #targetNum
export function extractMentionContext(body, targetNum) {
  if (!body) return '';
  const re = new RegExp(`(?:\\[\\[#${targetNum}\\]\\]|(?<![A-Za-z0-9&])#${targetNum}\\b)`);
  const segments = body.split(/\n+|(?<=[。！？.!?])\s*/);
  const hit = segments.find((s) => re.test(s)) || '';
  const clean = hit.replace(/[#>*`~_-]/g, '').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  return clean.length > 76 ? clean.slice(0, 76) + '…' : clean;
}

// Split links into Outbound (explicit #N mentions), Backlinks (with context sentence), and Shared-Tag neighbors
export function findNoteLinks(note, allNotes) {
  const body = note.body || '';
  const outNums = new Set();
  const outRe = /(?:\[\[#(\d+)\]\]|(?<![A-Za-z0-9&])#(\d+)\b)/g;
  let m;
  while ((m = outRe.exec(body)) !== null) {
    const n = Number(m[1] || m[2]);
    if (n !== note.number) outNums.add(n);
  }

  const outbound = allNotes.filter((o) => outNums.has(o.number));

  const mentionRe = new RegExp(`(?:\\[\\[#${note.number}\\]\\]|(?<![A-Za-z0-9&])#${note.number}\\b)`);
  const backlinks = allNotes
    .filter((o) => o.number !== note.number && mentionRe.test(o.body || ''))
    .map((o) => ({ note: o, context: extractMentionContext(o.body, note.number) }));

  const seen = new Set([note.number, ...outbound.map((o) => o.number), ...backlinks.map((b) => b.note.number)]);
  const myTags = (note.labels || []).map((l) => (typeof l === 'string' ? l : l.name)).filter((l) => l !== 'featured');

  const sharedTagNotes = allNotes
    .filter((o) => !seen.has(o.number))
    .map((o) => {
      const oTags = (o.labels || []).map((l) => (typeof l === 'string' ? l : l.name));
      const score = oTags.filter((t) => myTags.includes(t)).length;
      return { note: o, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.note);

  return { outbound, backlinks, sharedTagNotes };
}


// V21 Visual Works Catalog (dia.studio index -> detail structure)
// Add your own images/videos anytime by appending { id, num, title, year, medium, type: 'image', src: 'https://...', summary, note }
// Or simply publish a GitHub Issue with label `work` or `visual` containing an image!
export const VISUAL_WORKS = [
  {
    id: 'curl',
    num: '01',
    title: 'Curl-Noise 粒子雕塑',
    year: '2026',
    medium: 'WebGL · GPU Curl Noise',
    type: 'webgl',
    webglKey: 'curl',
    summary: '9,600 颗松烟墨与琥珀金粒子按实时笔记引力场流动，互引关系化作光弧。',
    detail: '基于三维旋度噪声（Curl Noise）与笔记引文拓扑实时驱动的分子云雕塑。移动光标可轻柔扰动空间流场。'
  },
  {
    id: 'nebula',
    num: '02',
    title: '360° 思维星云',
    year: '2026',
    medium: 'WebGL · 3D Interactive Space',
    type: 'webgl',
    webglKey: 'nebula',
    summary: '可 360° 拖拽旋转与缩放的立体思维星云，悬停预览，点击直达阅读。',
    detail: '所有公开笔记按黄金角螺旋展开为立体粒子星云，彼此引用的条目以细丝相连。拖拽旋转，滚轮缩放，点击任意星云即可切入正文。'
  },
  {
    id: 'warp',
    num: '03',
    title: '域翘曲水墨等高线',
    year: '2026',
    medium: 'GLSL · Domain Warping',
    type: 'webgl',
    webglKey: 'warp',
    summary: '多层 Domain Warping 实时演算的流动水墨与地形等高线研究。',
    detail: '以当前笔记数量与文本熵为数学种子，实时生成不断缓慢演化的宣纸水墨与等高线。点击画布即可切换下一组随机种子。'
  }
];

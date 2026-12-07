// Lớp quản lý dữ liệu & tiến độ trích lục sách + sản xuất video (zero-dependency).
import fs from 'node:fs';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { fileURLToPath } from 'node:url';
import {
  analyzeCatalog,
  PILLARS,
  PILLAR_MAP,
  BOOK_STATUSES,
  EPISODE_STATUSES,
  CHECKLIST_ITEMS,
  VIDEO_FORMULAS,
} from './analyzer.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_BOOKS_DIR = HERE;

export const bus = new EventEmitter();

export function getBooksDir() {
  return process.env.BOOKS_DATA_DIR ? path.resolve(process.env.BOOKS_DATA_DIR) : DEFAULT_BOOKS_DIR;
}

function pathsFor(baseDir = getBooksDir()) {
  return {
    baseDir,
    catalogPath: path.join(baseDir, 'catalog.json'),
    trackerPath: path.join(baseDir, 'tracker.json'),
    dossiersDir: path.join(baseDir, 'dossiers'),
    exportsDir: path.join(baseDir, 'exports'),
  };
}

function ensureDirs(p) {
  fs.mkdirSync(p.baseDir, { recursive: true });
  fs.mkdirSync(p.dossiersDir, { recursive: true });
  fs.mkdirSync(p.exportsDir, { recursive: true });
}

function writeJsonAtomic(filePath, data) {
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, filePath);
}

function defaultChecklist() {
  const c = {};
  for (const item of CHECKLIST_ITEMS) c[item.key] = false;
  return c;
}

function defaultTracker() {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    projectGoal: {
      name: 'Trích Lục 150 Sách Hay → Video Ngắn',
      channelId: 'sach-hay',
      channelName: 'Mỗi Ngày 1 Trang Sách',
      targetDurationS: 40,
      platforms: ['TikTok VN', 'Facebook Reels', 'YouTube Shorts'],
    },
    books: {},
    updates: [],
  };
}

export function loadRawCatalog(baseDir = getBooksDir()) {
  const { catalogPath } = pathsFor(baseDir);
  if (!fs.existsSync(catalogPath)) return { books: [], syncedAt: null };
  const raw = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
  return {
    books: Array.isArray(raw.books) ? raw.books : [],
    syncedAt: raw.syncedAt || fs.statSync(catalogPath).mtime.toISOString(),
  };
}

export function loadTracker(baseDir = getBooksDir()) {
  const p = pathsFor(baseDir);
  ensureDirs(p);
  if (!fs.existsSync(p.trackerPath)) {
    const t = defaultTracker();
    writeJsonAtomic(p.trackerPath, t);
    return t;
  }
  const raw = JSON.parse(fs.readFileSync(p.trackerPath, 'utf8'));
  return {
    ...defaultTracker(),
    ...raw,
    books: raw.books || {},
    updates: Array.isArray(raw.updates) ? raw.updates : [],
  };
}

export function saveTracker(tracker, baseDir = getBooksDir()) {
  const p = pathsFor(baseDir);
  ensureDirs(p);
  tracker.updatedAt = new Date().toISOString();
  writeJsonAtomic(p.trackerPath, tracker);
  bus.emit('change', { at: tracker.updatedAt });
  return tracker;
}

function sanitizeBookId(bookId) {
  if (!bookId || !/^[a-z0-9-]+$/i.test(bookId)) {
    throw new Error('Mã sách không hợp lệ');
  }
  return bookId;
}

export function dossierPathFor(bookId, baseDir = getBooksDir()) {
  const safeId = sanitizeBookId(bookId);
  return path.join(pathsFor(baseDir).dossiersDir, `${safeId}.md`);
}

export function hasDossier(bookId, baseDir = getBooksDir()) {
  try {
    return fs.existsSync(dossierPathFor(bookId, baseDir));
  } catch {
    return false;
  }
}

export function readDossier(bookId, baseDir = getBooksDir()) {
  const file = dossierPathFor(bookId, baseDir);
  if (!fs.existsSync(file)) return null;
  return fs.readFileSync(file, 'utf8');
}

function mergeBookRecord(analyzedBook, trackerEntry, baseDir) {
  const entry = trackerEntry || {};
  const checklist = { ...defaultChecklist(), ...(entry.checklist || {}) };
  const dossierExists = hasDossier(analyzedBook.id, baseDir);
  if (dossierExists && !checklist.dossierWritten) {
    checklist.dossierWritten = true;
  }
  const episodes = (Array.isArray(entry.episodes) ? entry.episodes : []).map((ep) => {
    const rDir = path.join(baseDir, 'renders', analyzedBook.id, ep.id);
    return {
      ...ep,
      music: ep.music || (analyzedBook.pillarId === 'su-viet' ? 'epic' : analyzedBook.pillarId === 'dan-gian' ? 'playful' : 'chill'),
      visualCombo: ep.visualCombo || 'auto-smart',
      layoutMode: ep.layoutMode || 'visual-focus',
      visualStyle: ep.visualStyle || 'ink-watercolor',
      visuals: ep.visuals && typeof ep.visuals === 'object' ? ep.visuals : {},
      timelineOverrides: ep.timelineOverrides && typeof ep.timelineOverrides === 'object' ? ep.timelineOverrides : null,
      captionLayout: ep.captionLayout && typeof ep.captionLayout === 'object' ? ep.captionLayout : null,
      hasScene: fs.existsSync(path.join(rDir, 'scene', 'index.html')),
      hasAudioPreview: fs.existsSync(path.join(rDir, 'preview-audio.wav')),
      hasMp4: fs.existsSync(path.join(rDir, 'out.mp4')),
      hasPreview: fs.existsSync(path.join(rDir, 'preview.jpg')),
    };
  });
  const status = entry.status || 'todo';
  const phase = entry.phase || analyzedBook.recommendedPhase;
  const targetVideos = Number.isFinite(entry.targetVideos) ? entry.targetVideos : analyzedBook.targetVideos;
  const checklistDone = Object.values(checklist).filter(Boolean).length;
  const checklistTotal = CHECKLIST_ITEMS.length;

  return {
    ...analyzedBook,
    phase,
    status,
    targetVideos,
    template: entry.template || analyzedBook.recommendedTemplate,
    voice: entry.voice || analyzedBook.recommendedVoice,
    notes: entry.notes || '',
    checklist,
    checklistDone,
    checklistTotal,
    progressPct: Math.round((checklistDone / checklistTotal) * 100),
    hasDossier: dossierExists,
    episodes,
    episodeStats: {
      total: episodes.length,
      idea: episodes.filter((e) => e.status === 'idea').length,
      scripted: episodes.filter((e) => e.status === 'scripted').length,
      exported: episodes.filter((e) => e.status === 'exported').length,
      rendered: episodes.filter((e) => e.status === 'rendered').length,
      published: episodes.filter((e) => e.status === 'published').length,
    },
    updatedAt: entry.updatedAt || null,
  };
}

export function getAllBooks(baseDir = getBooksDir()) {
  const { books: rawBooks } = loadRawCatalog(baseDir);
  const analyzed = analyzeCatalog(rawBooks);
  const tracker = loadTracker(baseDir);
  return analyzed.map((b) => mergeBookRecord(b, tracker.books[b.id], baseDir));
}

export function listBooks(filters = {}, baseDir = getBooksDir()) {
  let list = getAllBooks(baseDir);
  const q = (filters.q || '').trim().toLowerCase();
  if (q) {
    list = list.filter((b) =>
      (b.title || '').toLowerCase().includes(q) ||
      (b.author || '').toLowerCase().includes(q) ||
      (b.id || '').toLowerCase().includes(q) ||
      (b.description || '').toLowerCase().includes(q)
    );
  }
  if (filters.pillar && filters.pillar !== 'all') {
    list = list.filter((b) => b.pillarId === filters.pillar);
  }
  if (filters.phase && filters.phase !== 'all') {
    list = list.filter((b) => b.phase === filters.phase);
  }
  if (filters.status && filters.status !== 'all') {
    list = list.filter((b) => b.status === filters.status);
  }
  if (filters.rightsTier && filters.rightsTier !== 'all') {
    list = list.filter((b) => b.rightsTier === filters.rightsTier);
  }

  const sort = filters.sort || 'priority';
  if (sort === 'priority') {
    list.sort((a, b) => a.priorityRank - b.priorityRank);
  } else if (sort === 'score') {
    list.sort((a, b) => b.score - a.score || (b.downloads || 0) - (a.downloads || 0));
  } else if (sort === 'downloads') {
    list.sort((a, b) => (b.downloads || 0) - (a.downloads || 0));
  } else if (sort === 'progress') {
    list.sort((a, b) => b.progressPct - a.progressPct || a.priorityRank - b.priorityRank);
  } else if (sort === 'chapters') {
    list.sort((a, b) => (b.chapters || 0) - (a.chapters || 0));
  } else if (sort === 'title') {
    list.sort((a, b) => (a.title || '').localeCompare(b.title || '', 'vi'));
  }

  return list;
}

export function getBookDetail(bookId, baseDir = getBooksDir()) {
  const safeId = sanitizeBookId(bookId);
  const all = getAllBooks(baseDir);
  const book = all.find((b) => b.id === safeId);
  if (!book) return null;
  return {
    ...book,
    dossier: readDossier(safeId, baseDir) || '',
  };
}

function appendUpdate(tracker, { type, message, bookId = null, bookTitle = null, episodeId = null }) {
  const item = {
    id: `upd-${Date.now().toString(36)}-${Math.random().toString(16).slice(2, 6)}`,
    at: new Date().toISOString(),
    type: type || 'note',
    message,
    bookId,
    bookTitle,
    episodeId,
  };
  tracker.updates.unshift(item);
  if (tracker.updates.length > 300) tracker.updates.length = 300;
  return item;
}

export function updateBook(bookId, patch = {}, baseDir = getBooksDir()) {
  const safeId = sanitizeBookId(bookId);
  const all = getAllBooks(baseDir);
  const existing = all.find((b) => b.id === safeId);
  if (!existing) return null;

  const tracker = loadTracker(baseDir);
  const prev = tracker.books[safeId] || {
    status: 'todo',
    checklist: defaultChecklist(),
    episodes: [],
    notes: '',
  };

  const validStatuses = new Set(BOOK_STATUSES.map((s) => s.id));
  const next = { ...prev, checklist: { ...defaultChecklist(), ...(prev.checklist || {}) } };
  const changes = [];

  if (patch.status && validStatuses.has(patch.status) && patch.status !== prev.status) {
    next.status = patch.status;
    const lbl = BOOK_STATUSES.find((s) => s.id === patch.status)?.label || patch.status;
    changes.push(`trạng thái → ${lbl}`);
  }
  if (patch.phase && ['phase-1', 'phase-2', 'phase-3'].includes(patch.phase) && patch.phase !== existing.phase) {
    next.phase = patch.phase;
    changes.push(`chuyển sang ${patch.phase.toUpperCase()}`);
  }
  if (typeof patch.targetVideos === 'number' && patch.targetVideos >= 1 && patch.targetVideos <= 30) {
    next.targetVideos = Math.round(patch.targetVideos);
  }
  if (typeof patch.template === 'string' && patch.template.trim()) {
    next.template = patch.template.trim();
  }
  if (typeof patch.voice === 'string' && patch.voice.trim()) {
    next.voice = patch.voice.trim();
  }
  if (typeof patch.notes === 'string') {
    next.notes = patch.notes;
  }
  if (patch.checklist && typeof patch.checklist === 'object') {
    for (const item of CHECKLIST_ITEMS) {
      if (typeof patch.checklist[item.key] === 'boolean') {
        next.checklist[item.key] = patch.checklist[item.key];
      }
    }
    changes.push('cập nhật checklist');
  }

  next.updatedAt = new Date().toISOString();
  tracker.books[safeId] = next;

  if (changes.length > 0 || patch.logMessage) {
    appendUpdate(tracker, {
      type: 'book',
      bookId: safeId,
      bookTitle: existing.title,
      message: patch.logMessage || `Cập nhật "${existing.title}": ${changes.join(', ')}.`,
    });
  }

  saveTracker(tracker, baseDir);
  return getBookDetail(safeId, baseDir);
}

export function generateDossierTemplate(book) {
  return `# Hồ sơ trích lục: ${book.title}

- **Tác giả:** ${book.author || 'Chưa rõ'}
- **Thể loại:** ${(book.genres || []).join(', ')}
- **Trụ cột nội dung:** ${book.pillarName}
- **Bản quyền:** ${book.rightsLabel} — ${book.rightsGuidance}
- **Định hướng sản xuất:** Mẫu LumReels \`${book.template || book.recommendedTemplate}\` · Giọng VieNeu \`${book.voice || book.recommendedVoice}\` · Mục tiêu **${book.targetVideos} video** (${book.recommendedDurationS}s/clip)

## 1. Một câu định vị ("Vì sao cuốn này đáng đọc?")
> ${book.description || 'Tóm gọn giá trị cốt lõi của cuốn sách trong 1–2 câu dễ nhớ.'}

## 2. Cấu trúc nội dung chính (${book.chapters || '?'} chương)
- Cụm 1: ...
- Cụm 2: ...
- Cụm 3: ...

## 3. Danh sách "Hạt nhân cái hay" (Nuggets để làm video)

### Hạt nhân #1 — ${book.suggestedAngles?.[0] || 'Điểm hay mở màn'}
- **Bối cảnh / Trích dẫn ngắn:** ...
- **Cái hay nằm ở đâu:** ...
- **Liên hệ hôm nay:** ...

### Hạt nhân #2 — ${book.suggestedAngles?.[1] || 'Chi tiết đắt giá'}
- **Bối cảnh / Trích dẫn ngắn:** ...
- **Cái hay nằm ở đâu:** ...
- **Liên hệ hôm nay:** ...

### Hạt nhân #3 — ${book.suggestedAngles?.[2] || 'Bài học chốt'}
- **Bối cảnh / Trích dẫn ngắn:** ...
- **Cái hay nằm ở đâu:** ...
- **Liên hệ hôm nay:** ...

## 4. Từ khoá & Câu hỏi kích bình luận
- ...
`;
}

export function saveDossier(bookId, content, baseDir = getBooksDir()) {
  const safeId = sanitizeBookId(bookId);
  const existing = getBookDetail(safeId, baseDir);
  if (!existing) return null;

  const p = pathsFor(baseDir);
  ensureDirs(p);
  const file = dossierPathFor(safeId, baseDir);
  fs.writeFileSync(file, String(content || ''), 'utf8');

  const tracker = loadTracker(baseDir);
  const entry = tracker.books[safeId] || { status: 'todo', checklist: defaultChecklist(), episodes: [], notes: '' };
  entry.checklist = { ...defaultChecklist(), ...(entry.checklist || {}), catalogChecked: true, dossierWritten: true };
  if (entry.status === 'todo' || entry.status === 'researching') {
    entry.status = 'extracted';
  }
  entry.updatedAt = new Date().toISOString();
  tracker.books[safeId] = entry;

  appendUpdate(tracker, {
    type: 'dossier',
    bookId: safeId,
    bookTitle: existing.title,
    message: `Đã lưu Hồ sơ trích lục cho "${existing.title}" (${String(content || '').length} ký tự).`,
  });

  saveTracker(tracker, baseDir);
  return getBookDetail(safeId, baseDir);
}

export function addEpisode(bookId, epInput = {}, baseDir = getBooksDir()) {
  const safeId = sanitizeBookId(bookId);
  const existing = getBookDetail(safeId, baseDir);
  if (!existing) return null;

  const title = String(epInput.title || '').trim();
  if (!title) throw new Error('Thiếu tiêu đề tập video');

  const tracker = loadTracker(baseDir);
  const entry = tracker.books[safeId] || { status: 'todo', checklist: defaultChecklist(), episodes: [], notes: '' };
  entry.episodes = Array.isArray(entry.episodes) ? entry.episodes : [];

  const epNum = entry.episodes.length + 1;
  const formula = VIDEO_FORMULAS[epInput.formula] ? epInput.formula : 'A';
  const validEpStatus = new Set(EPISODE_STATUSES.map((s) => s.id));
  const status = validEpStatus.has(epInput.status) ? epInput.status : (epInput.script ? 'scripted' : 'idea');

  const episode = {
    id: `ep-${String(epNum).padStart(2, '0')}-${Date.now().toString(36).slice(-4)}`,
    number: epNum,
    title,
    formula,
    durationS: Number(epInput.durationS) || VIDEO_FORMULAS[formula].durationS,
    template: epInput.template || existing.template,
    voice: epInput.voice || existing.voice,
    music: epInput.music || (existing.pillarId === 'su-viet' ? 'epic' : existing.pillarId === 'dan-gian' ? 'playful' : 'chill'),
    visualCombo: epInput.visualCombo || 'auto-smart',
    layoutMode: epInput.layoutMode || 'visual-focus',
    visualStyle: epInput.visualStyle || 'ink-watercolor',
    visuals: epInput.visuals && typeof epInput.visuals === 'object' ? epInput.visuals : {},
    storyboard: Array.isArray(epInput.storyboard) ? epInput.storyboard : null,
    timelineOverrides: epInput.timelineOverrides && typeof epInput.timelineOverrides === 'object' ? epInput.timelineOverrides : null,
    captionLayout: epInput.captionLayout && typeof epInput.captionLayout === 'object' ? epInput.captionLayout : null,
    hook: String(epInput.hook || '').trim(),
    script: String(epInput.script || '').trim(),
    quoteCard: String(epInput.quoteCard || '').trim(),
    cta: String(epInput.cta || '').trim(),
    status,
    lumreelsJobId: String(epInput.lumreelsJobId || '').trim(),
    exportPath: '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  entry.episodes.push(episode);
  entry.checklist = { ...defaultChecklist(), ...(entry.checklist || {}) };
  if (entry.episodes.length >= 3) entry.checklist.nuggetsSelected = true;
  if (entry.episodes.some((e) => ['scripted', 'exported', 'rendered', 'published'].includes(e.status))) {
    entry.checklist.scriptsReady = true;
    if (['todo', 'researching', 'extracted'].includes(entry.status || 'todo')) {
      entry.status = 'scripted';
    }
  }
  entry.updatedAt = new Date().toISOString();
  tracker.books[safeId] = entry;

  appendUpdate(tracker, {
    type: 'episode',
    bookId: safeId,
    bookTitle: existing.title,
    episodeId: episode.id,
    message: `Thêm Tập #${epNum} cho "${existing.title}": ${title}`,
  });

  saveTracker(tracker, baseDir);
  return episode;
}

export function updateEpisode(bookId, epId, patch = {}, baseDir = getBooksDir()) {
  const safeId = sanitizeBookId(bookId);
  const existing = getBookDetail(safeId, baseDir);
  if (!existing) return null;

  const tracker = loadTracker(baseDir);
  const entry = tracker.books[safeId];
  if (!entry || !Array.isArray(entry.episodes)) return null;
  const idx = entry.episodes.findIndex((e) => e.id === epId);
  if (idx === -1) return null;

  const validEpStatus = new Set(EPISODE_STATUSES.map((s) => s.id));
  const ep = { ...entry.episodes[idx] };
  const prevStatus = ep.status;

  const prevHook = ep.hook;
  const prevQuote = ep.quoteCard;
  const prevCta = ep.cta;
  for (const field of ['title', 'hook', 'script', 'quoteCard', 'cta', 'template', 'voice', 'music', 'visualCombo', 'layoutMode', 'visualStyle', 'lumreelsJobId', 'exportPath']) {
    if (typeof patch[field] === 'string') ep[field] = patch[field];
  }
  if ('storyboard' in patch) {
    ep.storyboard = Array.isArray(patch.storyboard) ? patch.storyboard : null;
  } else if (Array.isArray(ep.storyboard) && ep.storyboard.length) {
    // Đồng bộ 2 chiều: khi người dùng sửa Hook / Quote / CTA trên Web UI thì tự cập nhật beat tương ứng trong storyboard
    ep.storyboard = ep.storyboard.map((b) => {
      if (b.slot === 'hook' && typeof patch.hook === 'string' && patch.hook !== prevHook) {
        const { say, ...rest } = b;
        return { ...rest, text: patch.hook };
      }
      if (b.slot === 'quote' && typeof patch.quoteCard === 'string' && patch.quoteCard !== prevQuote) {
        const { say, ...rest } = b;
        const nextVisual =
          rest.visual?.kind === 'book-highlight'
            ? { ...rest.visual, payload: { ...(rest.visual.payload || {}), quote: patch.quoteCard, highlights: [] } }
            : rest.visual;
        return { ...rest, text: patch.quoteCard, visual: nextVisual };
      }
      if (b.slot === 'cta' && typeof patch.cta === 'string' && patch.cta !== prevCta) {
        const { say, ...rest } = b;
        return { ...rest, text: patch.cta };
      }
      return b;
    });
    if (typeof patch.quoteCard === 'string' && patch.quoteCard !== prevQuote && ep.visuals?.quote?.kind === 'book-highlight') {
      ep.visuals = {
        ...ep.visuals,
        quote: {
          ...ep.visuals.quote,
          payload: { ...(ep.visuals.quote.payload || {}), quote: patch.quoteCard, highlights: [] },
        },
      };
    }
  }
  if (patch.visuals && typeof patch.visuals === 'object') {
    const mergedVisuals = { ...(ep.visuals || {}) };
    for (const [slotKey, val] of Object.entries(patch.visuals)) {
      if (val === null) {
        delete mergedVisuals[slotKey];
      } else if (val && typeof val === 'object') {
        const prevSlot = mergedVisuals[slotKey] && typeof mergedVisuals[slotKey] === 'object' ? mergedVisuals[slotKey] : {};
        mergedVisuals[slotKey] = val.kind ? { ...val, crop: val.crop ?? prevSlot.crop } : { ...prevSlot, ...val };
      }
    }
    ep.visuals = mergedVisuals;
  }
  if ('timelineOverrides' in patch) {
    ep.timelineOverrides = patch.timelineOverrides && typeof patch.timelineOverrides === 'object' ? patch.timelineOverrides : null;
  }
  if ('captionLayout' in patch) {
    ep.captionLayout = patch.captionLayout && typeof patch.captionLayout === 'object' ? patch.captionLayout : null;
  }
  if (patch.formula && VIDEO_FORMULAS[patch.formula]) ep.formula = patch.formula;
  if (Number.isFinite(patch.durationS) && patch.durationS >= 10 && patch.durationS <= 300) {
    ep.durationS = Math.round(patch.durationS);
  }
  if (patch.status && validEpStatus.has(patch.status)) ep.status = patch.status;
  ep.updatedAt = new Date().toISOString();
  entry.episodes[idx] = ep;

  // Đồng bộ checklist & trạng thái sách khi tập tiến triển
  entry.checklist = { ...defaultChecklist(), ...(entry.checklist || {}) };
  if (entry.episodes.some((e) => e.status === 'exported' || e.status === 'rendered' || e.status === 'published')) {
    entry.checklist.lumreelsExported = true;
  }
  if (entry.episodes.some((e) => e.status === 'rendered' || e.status === 'published')) {
    entry.checklist.renderedMp4 = true;
    if (entry.status !== 'published') entry.status = 'rendered';
  }
  if (entry.episodes.length > 0 && entry.episodes.every((e) => e.status === 'published')) {
    entry.checklist.published = true;
    entry.status = 'published';
  }

  entry.updatedAt = new Date().toISOString();
  tracker.books[safeId] = entry;

  if (prevStatus !== ep.status) {
    const lbl = EPISODE_STATUSES.find((s) => s.id === ep.status)?.label || ep.status;
    appendUpdate(tracker, {
      type: 'episode',
      bookId: safeId,
      bookTitle: existing.title,
      episodeId: ep.id,
      message: `Tập "${ep.title}" (${existing.title}) → ${lbl}.`,
    });
  }

  saveTracker(tracker, baseDir);
  return ep;
}

export function deleteEpisode(bookId, epId, baseDir = getBooksDir()) {
  const safeId = sanitizeBookId(bookId);
  const existing = getBookDetail(safeId, baseDir);
  if (!existing) return false;

  const tracker = loadTracker(baseDir);
  const entry = tracker.books[safeId];
  if (!entry || !Array.isArray(entry.episodes)) return false;
  const idx = entry.episodes.findIndex((e) => e.id === epId);
  if (idx === -1) return false;

  const [removed] = entry.episodes.splice(idx, 1);
  entry.episodes.forEach((e, i) => { e.number = i + 1; });
  entry.updatedAt = new Date().toISOString();
  tracker.books[safeId] = entry;

  appendUpdate(tracker, {
    type: 'episode',
    bookId: safeId,
    bookTitle: existing.title,
    message: `Đã xoá tập "${removed.title}" khỏi "${existing.title}".`,
  });

  saveTracker(tracker, baseDir);
  return true;
}

export function exportEpisodeToLumReels(bookId, epId, baseDir = getBooksDir()) {
  const detail = getBookDetail(bookId, baseDir);
  if (!detail) return null;
  const ep = detail.episodes.find((e) => e.id === epId);
  if (!ep) return null;

  const p = pathsFor(baseDir);
  ensureDirs(p);
  const fileName = `${detail.id}-ep${String(ep.number).padStart(2, '0')}.txt`;
  const fullPath = path.join(p.exportsDir, fileName);
  const relPath = `books/exports/${fileName}`;

  const content = [
    `# ${ep.title}`,
    `Sách: ${detail.title} — ${detail.author || 'Khuyết danh'}`,
    `Trụ cột: ${detail.pillarName} | Công thức: ${ep.formula} | Mẫu LumReels: ${ep.template} | Giọng VieNeu: ${ep.voice} | Thời lượng: ${ep.durationS}s`,
    '',
    '## HOOK (0–3s)',
    ep.hook || ep.title,
    '',
    '## NỘI DUNG CHÍNH',
    ep.script || '(Chưa nhập nội dung kịch bản)',
    '',
    '## QUOTE CARD / ĐIỂM NHẤN',
    ep.quoteCard || `"${detail.title}" — ${detail.author || ''}`,
    '',
    '## ĐOẠN KẾT & CTA',
    ep.cta || `Lưu lại để nhớ! Theo dõi kênh để khám phá thêm nhiều cuốn sách hay nhé.`,
    '',
    '## LỆNH LUMREELS GỢI Ý',
    `node lumreels/cli.mjs make --template ${ep.template} --content ${relPath} --duration ${ep.durationS} --mode manual --music auto --voice none --json`,
    '',
  ].join('\n');

  fs.writeFileSync(fullPath, content, 'utf8');

  const nextStatus = ep.status === 'idea' || ep.status === 'scripted' ? 'exported' : ep.status;
  const updatedEp = updateEpisode(detail.id, ep.id, { status: nextStatus, exportPath: relPath }, baseDir);

  return {
    episode: updatedEp,
    fileName,
    relPath,
    fullPath,
    command: `node lumreels/cli.mjs make --template ${ep.template} --content ${relPath} --duration ${ep.durationS} --mode manual --music auto --voice none --json`,
  };
}

export function listEpisodes(filters = {}, baseDir = getBooksDir()) {
  const books = getAllBooks(baseDir);
  let eps = [];
  for (const b of books) {
    for (const e of b.episodes) {
      eps.push({
        ...e,
        bookId: b.id,
        bookTitle: b.title,
        bookAuthor: b.author,
        pillarId: b.pillarId,
        pillarShort: b.pillarShort,
        phase: b.phase,
      });
    }
  }
  if (filters.status && filters.status !== 'all') {
    eps = eps.filter((e) => e.status === filters.status);
  }
  if (filters.pillar && filters.pillar !== 'all') {
    eps = eps.filter((e) => e.pillarId === filters.pillar);
  }
  if (filters.q) {
    const q = filters.q.toLowerCase();
    eps = eps.filter((e) =>
      (e.title || '').toLowerCase().includes(q) ||
      (e.bookTitle || '').toLowerCase().includes(q) ||
      (e.hook || '').toLowerCase().includes(q)
    );
  }
  eps.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  return eps;
}

export function listUpdates(baseDir = getBooksDir()) {
  return loadTracker(baseDir).updates;
}

export function addUpdate({ type = 'milestone', message, bookId = null }, baseDir = getBooksDir()) {
  const msg = String(message || '').trim();
  if (!msg) throw new Error('Nội dung cập nhật không được để trống');
  const tracker = loadTracker(baseDir);
  let bookTitle = null;
  if (bookId) {
    const found = getAllBooks(baseDir).find((b) => b.id === bookId);
    if (found) bookTitle = found.title;
  }
  const item = appendUpdate(tracker, { type, message: msg, bookId, bookTitle });
  saveTracker(tracker, baseDir);
  return item;
}

export function getPlan(baseDir = getBooksDir()) {
  const books = getAllBooks(baseDir);
  const phasesDef = [
    {
      id: 'phase-1',
      name: 'Pha 1 · 10 cuốn "Mỏ vàng" mở màn',
      timeline: 'Tuần 1 – Tuần 8',
      goal: 'Hoàn thiện 10 hồ sơ trích lục + 40 video ngắn (35–45s) để kiểm chứng chủ đề thắng lớn & tối ưu template LumReels.',
    },
    {
      id: 'phase-2',
      name: 'Pha 2 · 20 cuốn mở rộng chiều sâu',
      timeline: 'Tháng 3 – Tháng 4',
      goal: 'Nhân rộng sang 20 cuốn điểm tiềm năng cao kế tiếp (~70–80 video), đẩy mạnh nhóm trụ cột có tỉ lệ giữ chân tốt nhất.',
    },
    {
      id: 'phase-3',
      name: 'Pha 3 · 120 cuốn quy mô hoá toàn kho',
      timeline: 'Tháng 5 trở đi',
      goal: 'Sản xuất cuốn chiếu 2 cuốn/tuần (~6–8 video/tuần) với quy trình batch & render VieNeu tự động trên Windows.',
    },
  ];

  const phases = phasesDef.map((pd) => {
    const items = books.filter((b) => b.phase === pd.id).sort((a, b) => a.priorityRank - b.priorityRank);
    const extracted = items.filter((b) => b.hasDossier).length;
    const scripted = items.filter((b) => ['scripted', 'rendered', 'published'].includes(b.status)).length;
    const rendered = items.filter((b) => ['rendered', 'published'].includes(b.status)).length;
    const published = items.filter((b) => b.status === 'published').length;
    const episodesTotal = items.reduce((s, b) => s + b.episodes.length, 0);
    const targetVideos = items.reduce((s, b) => s + b.targetVideos, 0);
    const avgProgress = items.length ? Math.round(items.reduce((s, b) => s + b.progressPct, 0) / items.length) : 0;

    return {
      ...pd,
      totalBooks: items.length,
      extracted,
      scripted,
      rendered,
      published,
      episodesTotal,
      targetVideos,
      progressPct: avgProgress,
      books: items.map((b) => ({
        id: b.id,
        title: b.title,
        author: b.author,
        pillarId: b.pillarId,
        pillarShort: b.pillarShort,
        score: b.score,
        downloads: b.downloads,
        status: b.status,
        hasDossier: b.hasDossier,
        episodesCount: b.episodes.length,
        targetVideos: b.targetVideos,
        progressPct: b.progressPct,
        rightsTier: b.rightsTier,
        rightsLabel: b.rightsLabel,
      })),
    };
  });

  // Gợi ý 5 hành động tiếp theo quan trọng nhất ("Chưa làm gì → làm ngay việc này")
  const p1Books = books.filter((b) => b.phase === 'phase-1').sort((a, b) => a.priorityRank - b.priorityRank);
  const nextActions = [];
  for (const b of p1Books) {
    if (!b.hasDossier) {
      nextActions.push({
        priority: 'high',
        bookId: b.id,
        bookTitle: b.title,
        action: `Viết Hồ sơ trích lục (dossier.md) cho "${b.title}" (Pha 1 · #${b.priorityRank})`,
      });
    } else if (b.episodes.length < b.targetVideos) {
      nextActions.push({
        priority: 'medium',
        bookId: b.id,
        bookTitle: b.title,
        action: `Viết thêm ${b.targetVideos - b.episodes.length} kịch bản cho "${b.title}" (${b.episodes.length}/${b.targetVideos} tập)`,
      });
    } else if (!b.checklist.renderedMp4) {
      nextActions.push({
        priority: 'high',
        bookId: b.id,
        bookTitle: b.title,
        action: `Xuất brief LumReels & render MP4 cho "${b.title}" (${b.episodes.length} tập đã có kịch bản)`,
      });
    }
    if (nextActions.length >= 6) break;
  }

  return { phases, nextActions };
}

export function getOverview(baseDir = getBooksDir()) {
  const { syncedAt } = loadRawCatalog(baseDir);
  const tracker = loadTracker(baseDir);
  const books = getAllBooks(baseDir);
  const allEpisodes = listEpisodes({}, baseDir);
  const plan = getPlan(baseDir);

  const byStatus = Object.fromEntries(BOOK_STATUSES.map((s) => [s.id, 0]));
  const byRights = { 'public-domain': 0, 'verify-needed': 0, 'review-only': 0 };
  const byPillar = PILLARS.map((p) => ({
    ...p,
    total: 0,
    extracted: 0,
    scripted: 0,
    published: 0,
    episodes: 0,
    downloads: 0,
  }));
  const pillarIdx = Object.fromEntries(byPillar.map((p, i) => [p.id, i]));

  let totalTargetVideos = 0;
  let totalProgress = 0;

  for (const b of books) {
    byStatus[b.status] = (byStatus[b.status] || 0) + 1;
    byRights[b.rightsTier] = (byRights[b.rightsTier] || 0) + 1;
    totalTargetVideos += b.targetVideos;
    totalProgress += b.progressPct;

    const pRow = byPillar[pillarIdx[b.pillarId]];
    if (pRow) {
      pRow.total++;
      if (b.hasDossier) pRow.extracted++;
      if (['scripted', 'rendered', 'published'].includes(b.status)) pRow.scripted++;
      if (b.status === 'published') pRow.published++;
      pRow.episodes += b.episodes.length;
      pRow.downloads += b.downloads || 0;
    }
  }

  const epByStatus = Object.fromEntries(EPISODE_STATUSES.map((s) => [s.id, 0]));
  for (const e of allEpisodes) epByStatus[e.status] = (epByStatus[e.status] || 0) + 1;

  const doneItems = books
    .filter((b) => b.hasDossier || b.episodes.length > 0 || b.status !== 'todo')
    .sort((a, b) => b.progressPct - a.progressPct || a.priorityRank - b.priorityRank)
    .map((b) => ({
      id: b.id,
      title: b.title,
      phase: b.phase,
      status: b.status,
      hasDossier: b.hasDossier,
      episodesCount: b.episodes.length,
      targetVideos: b.targetVideos,
      progressPct: b.progressPct,
    }));

  const topPotential = [...books]
    .sort((a, b) => b.score - a.score || (b.downloads || 0) - (a.downloads || 0))
    .slice(0, 10)
    .map((b) => ({
      id: b.id,
      title: b.title,
      author: b.author,
      pillarShort: b.pillarShort,
      score: b.score,
      downloads: b.downloads,
      rightsLabel: b.rightsLabel,
      status: b.status,
      phase: b.phase,
    }));

  return {
    projectGoal: tracker.projectGoal,
    syncedAt,
    updatedAt: tracker.updatedAt,
    kpis: {
      totalBooks: books.length,
      dossiersDone: books.filter((b) => b.hasDossier).length,
      booksStarted: books.filter((b) => b.status !== 'todo').length,
      booksScripted: books.filter((b) => ['scripted', 'rendered', 'published'].includes(b.status)).length,
      booksRendered: books.filter((b) => ['rendered', 'published'].includes(b.status)).length,
      booksPublished: books.filter((b) => b.status === 'published').length,
      totalTargetVideos,
      episodesCreated: allEpisodes.length,
      episodesScripted: allEpisodes.filter((e) => ['scripted', 'exported', 'rendered', 'published'].includes(e.status)).length,
      episodesExported: allEpisodes.filter((e) => ['exported', 'rendered', 'published'].includes(e.status)).length,
      episodesRendered: allEpisodes.filter((e) => ['rendered', 'published'].includes(e.status)).length,
      episodesPublished: allEpisodes.filter((e) => e.status === 'published').length,
      overallProgressPct: books.length ? Math.round(totalProgress / books.length) : 0,
      phase1ProgressPct: plan.phases[0]?.progressPct || 0,
    },
    byStatus,
    byRights,
    byPillar,
    epByStatus,
    phases: plan.phases.map(({ books: _b, ...summary }) => summary),
    doneItems,
    nextActions: plan.nextActions,
    topPotential,
    recentUpdates: tracker.updates.slice(0, 12),
    meta: {
      pillars: PILLARS,
      bookStatuses: BOOK_STATUSES,
      episodeStatuses: EPISODE_STATUSES,
      checklistItems: CHECKLIST_ITEMS,
      videoFormulas: VIDEO_FORMULAS,
    },
  };
}

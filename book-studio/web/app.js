// Book Studio Web UI — Màn hình Studio Tạo & Preview Video 9:16 trực tiếp (0 dependency).
import { createTimelineAndDirectEdit } from './timeline-editor.js';
import { createChannelsAndCapCut } from './channels-capcut.js';
import { createRealVideoWorkspace } from './real-video.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const state = {
  tab: 'studio',
  workspace: 'books', // 'books' | 'basa3d' | 'real' | 'channels'
  pmode: 'live',
  options: null,
  overview: null,
  plan: null,
  allBooks: [],
  catalogBooks: [],
  updates: [],
  studioScope: 'phase-1',
  studioSearch: '',
  selectedBookId: null,
  selectedBook: null,
  selectedEpId: null,
  timeline: null,
  slots: [],
  mediaFiles: [],
  hasStoryboard: false,
  audioMeta: null,
  // Channels & BASA3D workspace state
  channels: [],
  channelClips: [],
  selectedClipId: null,
  selectedClip: null,
  // Real-Video workspace state
  selectedRealId: null,
  selectedReal: null,
  activeVisualSlot: null,
  vpTab: 'sketch',
  vpLastItems: [],
  drawerBook: null,
  catalogFilters: { q: '', pillar: 'all', phase: 'all', status: 'all', sort: 'priority' },
  // Live player state
  playing: false,
  currentTime: 0,
  duration: 40,
  rafId: null,
  lastTick: 0,
  audioReady: false,
  audioLoading: false,
  audioDirty: false,
  audioMuted: false,
};

let timelineUI = null;
let channelsUI = null;
let realVideoUI = null;

const isClipWorkspace = () => state.workspace === 'basa3d' || state.workspace === 'channels';

function esc(s) {
  return String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function fmtNum(n) {
  return Number(n || 0).toLocaleString('vi-VN');
}

function fmtDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('vi-VN', { hour12: false, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  } catch {
    return iso;
  }
}

let toastTimer;
function showToast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 3200);
}

async function api(method, url, body) {
  const res = await fetch(url, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

function phaseLabel(p) {
  return p === 'phase-1' ? 'Pha 1' : p === 'phase-2' ? 'Pha 2' : 'Pha 3';
}
function statusLabel(id) {
  return state.overview?.meta?.bookStatuses?.find((s) => s.id === id)?.label || id;
}
function epStatusLabel(id) {
  return state.overview?.meta?.episodeStatuses?.find((s) => s.id === id)?.label || id;
}
function rightsBadge(tier, label) {
  const cls = tier === 'public-domain' ? 'badge-pd' : tier === 'verify-needed' ? 'badge-verify' : 'badge-review';
  return `<span class="badge ${cls}">${esc(label)}</span>`;
}

// ---------- THEME & SSE ----------
function initTheme() {
  const saved = localStorage.getItem('book-studio-theme') || 'light';
  document.documentElement.dataset.theme = saved;
  $('#btnTheme').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('book-studio-theme', next);
  });
}

function initSSE() {
  const conn = $('#conn');
  const es = new EventSource('/api/events');
  es.onopen = () => {
    conn.classList.add('on');
    conn.textContent = '● Live';
  };
  es.onerror = () => {
    conn.classList.remove('on');
    conn.textContent = '○ Reconnecting';
  };
  es.addEventListener('change', () => {
    refreshBackground().catch(() => {});
  });
  es.addEventListener('render', (ev) => {
    try {
      const job = JSON.parse(ev.data);
      if (state.workspace === 'books' && job.epId === state.selectedEpId) {
        applyRenderJobUI(job);
        if (job.state === 'done') {
          showToast('🎬 Render xong MP4! Đã bật sẵn video để bạn xem.');
          refreshStudioSelection({ autoSwitchToMp4: true }).catch(() => {});
        } else if (job.state === 'error') {
          showToast(`❌ Lỗi render: ${job.error}`);
        }
      } else if (isClipWorkspace() && job.epId === `clip:${state.selectedClipId}`) {
        applyRenderJobUI(job);
        if (job.state === 'done') {
          showToast('🎬 Render xong MP4 clip! Đã bật sẵn video để bạn xem.');
          channelsUI?.selectClip(state.selectedClipId, { autoSwitchToMp4: true }).catch(() => {});
        } else if (job.state === 'error') {
          showToast(`❌ Lỗi render clip: ${job.error}`);
        }
      } else if (state.workspace === 'real' && job.epId === `real:${state.selectedRealId}`) {
        applyRenderJobUI(job);
        if (job.state === 'done') {
          showToast('🎬 Dựng xong Video Thật MP4! Đã bật sẵn video & lưới 8 khung.');
          realVideoUI?.loadRealVideos({ preserveSelection: true }).catch(() => {});
        } else if (job.state === 'error') {
          showToast(`❌ Lỗi dựng Video Thật: ${job.error}`);
        }
      }
    } catch {}
  });
}

// ---------- DATA LOADING ----------
async function bootstrap() {
  const [options, overview, plan, allRes, updRes] = await Promise.all([
    api('GET', '/api/studio/options'),
    api('GET', '/api/overview'),
    api('GET', '/api/plan'),
    api('GET', '/api/books?sort=priority'),
    api('GET', '/api/updates'),
  ]);
  state.options = options;
  state.overview = overview;
  state.plan = plan;
  state.allBooks = allRes.books;
  state.catalogBooks = allRes.books;
  state.updates = updRes.updates;

  fillSelectOptionsOnce();
  renderProgressTab();
  renderCatalogTab();
  renderStudioBookList();

  // Tự chọn sẵn cuốn đầu tiên có kịch bản (Việt Nam Phong Tục) để mở trang là thấy Live Preview ngay!
  const firstWithEp = state.allBooks.find((b) => b.episodes.length > 0) || state.allBooks[0];
  if (firstWithEp) {
    await selectBookInStudio(firstWithEp.id);
  }
}

async function refreshBackground() {
  const q = new URLSearchParams(state.catalogFilters).toString();
  const [overview, plan, allRes, catRes, updRes] = await Promise.all([
    api('GET', '/api/overview'),
    api('GET', '/api/plan'),
    api('GET', '/api/books?sort=priority'),
    api('GET', `/api/books?${q}`),
    api('GET', '/api/updates'),
  ]);
  state.overview = overview;
  state.plan = plan;
  state.allBooks = allRes.books;
  state.catalogBooks = catRes.books;
  state.updates = updRes.updates;

  renderProgressTab();
  renderCatalogTab();
  renderStudioBookList();
}

let optionsFilled = false;
function fillSelectOptionsOnce() {
  if (optionsFilled || !state.options || !state.overview) return;
  optionsFilled = true;

  $('#stTemplate').innerHTML = state.options.templates
    .map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`)
    .join('');
  $('#stVoice').innerHTML = state.options.voices
    .map((v) => `<option value="${esc(v.id)}">${esc(v.name)}</option>`)
    .join('');
  $('#stMusic').innerHTML = state.options.music
    .map((m) => `<option value="${esc(m.id)}">${esc(m.name)}</option>`)
    .join('');
  $('#stStatus').innerHTML = state.overview.meta.episodeStatuses
    .map((s) => `<option value="${esc(s.id)}">${esc(s.label)}</option>`)
    .join('');

  if (state.options.visualCombos) {
    $('#stVisualCombo').innerHTML = state.options.visualCombos
      .map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`)
      .join('');
  }
  if (state.options.layoutModes) {
    $('#stLayoutMode').innerHTML = state.options.layoutModes
      .map((m) => `<option value="${esc(m.id)}">${esc(m.name)}</option>`)
      .join('');
  }
  if (state.options.visualStyles) {
    const optsHtml = state.options.visualStyles
      .map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`)
      .join('');
    $('#stVisualStyle').innerHTML = optsHtml;
    $('#vpAiStyle').innerHTML = optsHtml;
  }
  if (state.options.wikimediaPresets) {
    $('#vpWmPresets').innerHTML = state.options.wikimediaPresets
      .map((pr) => `<button class="btn btn-sm" data-wm-cat="${esc(pr.category)}" type="button">${esc(pr.label)}</button>`)
      .join('');
  }

  for (const p of state.overview.meta.pillars) {
    $('#filterPillar').insertAdjacentHTML('beforeend', `<option value="${esc(p.id)}">${esc(p.name)}</option>`);
  }
  for (const s of state.overview.meta.bookStatuses) {
    $('#filterStatus').insertAdjacentHTML('beforeend', `<option value="${esc(s.id)}">${esc(s.label)}</option>`);
  }
}

// ---------- STUDIO: CỘT 1 (CHỌN SÁCH & TẬP) ----------
function renderStudioBookList() {
  $('#navBookCount').textContent = state.allBooks.length;
  let list = state.allBooks;
  if (state.studioScope === 'phase-1') list = list.filter((b) => b.phase === 'phase-1');
  else if (state.studioScope === 'has-ep') list = list.filter((b) => b.episodes.length > 0);

  const q = state.studioSearch.trim().toLowerCase();
  if (q) {
    list = list.filter((b) => b.title.toLowerCase().includes(q) || (b.author || '').toLowerCase().includes(q));
  }

  $('#studioBookList').innerHTML = list.length
    ? list
        .slice(0, 60)
        .map(
          (b) => `
        <div class="mini-item ${b.id === state.selectedBookId ? 'active' : ''}" data-studio-book="${esc(b.id)}">
          <div class="mini-title">${esc(b.title)}</div>
          <div class="mini-meta">
            <span>${esc(b.pillarShort)} · ${b.episodes.length} tập</span>
            <span>${b.episodes.some((e) => e.hasMp4) ? '🎬 Có MP4' : b.episodes.length ? '📝 Sẵn sàng' : '⬜ Mới'}</span>
          </div>
        </div>`,
        )
        .join('')
    : '<p class="muted" style="padding:8px">Không tìm thấy cuốn sách phù hợp.</p>';
}

function renderStudioEpList() {
  const b = state.selectedBook;
  if (!b) {
    $('#studioEpList').innerHTML = '';
    return;
  }
  if (!b.episodes.length) {
    $('#studioEpList').innerHTML = '<p class="muted" style="padding:6px">Cuốn này chưa có tập nào — bấm <strong>+ Tập mới</strong> để tạo ngay!</p>';
    return;
  }
  $('#studioEpList').innerHTML = b.episodes
    .map(
      (ep) => `
      <div class="mini-item ${ep.id === state.selectedEpId ? 'active' : ''}" data-studio-ep="${esc(ep.id)}">
        <div class="mini-title">Tập #${ep.number}: ${esc(ep.title)}</div>
        <div class="mini-meta">
          <span>${ep.durationS}s · Mẫu ${esc(ep.template)}</span>
          <span>${ep.hasMp4 ? '✅ Có MP4' : esc(epStatusLabel(ep.status))}</span>
        </div>
      </div>`,
    )
    .join('');
}

async function selectBookInStudio(bookId, { preferredEpId = null } = {}) {
  const detail = await api('GET', `/api/books/${encodeURIComponent(bookId)}`);
  state.selectedBookId = detail.id;
  state.selectedBook = detail;

  // Nếu sách chưa có tập nào thì giữ selectedEpId = null (người dùng bấm + Tập mới là tạo tức thì)
  const targetEp =
    (preferredEpId && detail.episodes.find((e) => e.id === preferredEpId)) ||
    detail.episodes[0] ||
    null;
  state.selectedEpId = targetEp ? targetEp.id : null;

  renderStudioBookList();
  renderStudioEpList();
  await loadSelectedEpisodeIntoEditor();
}

async function refreshStudioSelection({ autoSwitchToMp4 = false } = {}) {
  if (!state.selectedBookId) return;
  const detail = await api('GET', `/api/books/${encodeURIComponent(state.selectedBookId)}`);
  state.selectedBook = detail;
  renderStudioEpList();
  const ep = detail.episodes.find((e) => e.id === state.selectedEpId);
  if (ep) {
    updateMediaTabsForEpisode(detail.id, ep, { autoSwitchToMp4 });
  }
}

// ---------- STUDIO: CỘT 2 (EDITOR) & CỘT 3 (9:16 PREVIEW) ----------
function setEditorDisabled(disabled) {
  for (const el of $$('#studioForm input, #studioForm textarea, #studioForm select, #studioForm button, #btnPreviewNow, #btnGenMp4, #btnDeleteCurrentEp')) {
    el.disabled = disabled;
  }
}

async function loadSelectedEpisodeIntoEditor() {
  stopLivePlayback();
  const book = state.selectedBook;
  if (!book) return;

  $('#studioBookKicker').textContent = `${book.title} · ${book.author || 'Khuyết danh'} · ${book.rightsLabel}`;
  const ep = book.episodes.find((e) => e.id === state.selectedEpId);

  if (!ep) {
    $('#studioEpHeading').textContent = 'Chưa có tập video — bấm "+ Tập mới" bên trái để tạo!';
    setEditorDisabled(true);
    $('#studioForm').reset();
    $('#livePreviewFrame').src = 'about:blank';
    updateMediaTabsForEpisode(book.id, null);
    return;
  }

  setEditorDisabled(false);
  $('#studioEpHeading').textContent = `Tập #${ep.number}: ${ep.title}`;
  $('#stTitle').value = ep.title || '';
  $('#stHook').value = ep.hook || '';
  $('#stScript').value = ep.script || '';
  $('#stQuote').value = ep.quoteCard || '';
  $('#stCta').value = ep.cta || '';
  $('#stDuration').value = ep.durationS || 40;

  ensureSelectValue('#stTemplate', ep.template || book.template || '011');
  ensureSelectValue('#stVoice', ep.voice || 'Thiện Minh');
  ensureSelectValue('#stMusic', ep.music || 'chill');
  ensureSelectValue('#stStatus', ep.status || 'scripted');
  ensureSelectValue('#stVisualCombo', ep.visualCombo || 'auto-smart');
  ensureSelectValue('#stLayoutMode', ep.layoutMode || 'visual-focus');
  ensureSelectValue('#stVisualStyle', ep.visualStyle || 'ink-watercolor');

  // Nạp trạng thái render hiện tại (nếu đang chạy hoặc vừa xong)
  const rJob = await api('GET', `/api/render-jobs/${encodeURIComponent(ep.id)}`);
  applyRenderJobUI(rJob);

  // Nạp trạng thái media & audio trước khi tải iframe để tránh race-condition ghi đè state.audioDirty nếu người dùng sửa ngay
  updateMediaTabsForEpisode(book.id, ep, { autoSwitchToMp4: false });
  resetAudioStateForEpisode(book.id, ep);

  // Tự động sinh & nạp Live Preview 9:16 ngay lập tức!
  await generateAndLoadLivePreview({ saveFirst: false });
}

function resetAudioStateForEpisode(bookId, ep) {
  const audioEl = $('#previewAudio');
  audioEl.pause();
  state.audioDirty = false;
  $('#audioWarningsBox').classList.add('hidden');
  $('#audioWarningsBox').innerHTML = '';

  if (ep && ep.hasAudioPreview) {
    audioEl.src = `/api/books/${encodeURIComponent(bookId)}/episodes/${encodeURIComponent(ep.id)}/media/audio.wav?v=${Date.now()}`;
    audioEl.load();
    state.audioReady = true;
    $('#audioStatusText').textContent = '🔊 Đã có tiếng preview — bấm ▶ Phát để nghe ngay!';
  } else {
    audioEl.removeAttribute('src');
    state.audioReady = false;
    $('#audioStatusText').textContent = '🔊 Bấm "▶ Phát" hoặc "⚡ Xem trước (có tiếng)" để tạo & nghe tiếng';
  }
}

async function ensurePreviewAudio({ saveFirst = false, force = false } = {}) {
  if (isClipWorkspace()) {
    return channelsUI ? channelsUI.ensureClipAudioPreview({ saveFirst, force }) : false;
  }
  const book = state.selectedBook;
  if (!book || !state.selectedEpId) return false;
  if (state.audioReady && !state.audioDirty && !force) return true;
  if (state.audioLoading) return false;

  state.audioLoading = true;
  $('#btnBuildAudio').disabled = true;
  $('#audioStatusText').textContent = '⏳ Đang trộn giọng đọc tiếng Việt + nhạc nền + SFX (~3 giây)...';
  try {
    const payload = saveFirst ? { ...readEditorPayload(), force } : { force };
    const res = await api(
      'POST',
      `/api/books/${encodeURIComponent(book.id)}/episodes/${encodeURIComponent(state.selectedEpId)}/audio-preview`,
      payload,
    );
    const audioEl = $('#previewAudio');
    audioEl.src = res.audioUrl;
    audioEl.muted = state.audioMuted;
    audioEl.load();
    state.audioReady = true;
    state.audioDirty = false;
    state.audioMeta = { voice: res.voice || [], warnings: res.warnings || [] };
    timelineUI?.renderTimelineDock();
    $('#audioStatusText').textContent = `🔊 Sẵn sàng tiếng (${res.speaker} · nhạc ${res.music}${res.cached ? ' · cache' : ''})`;

    if (res.warnings?.length) {
      $('#audioWarningsBox').innerHTML = `<strong>⚠️ Lưu ý nhịp đọc:</strong><br>${res.warnings.map(esc).join('<br>')}`;
      $('#audioWarningsBox').classList.remove('hidden');
    } else {
      $('#audioWarningsBox').classList.add('hidden');
      $('#audioWarningsBox').innerHTML = '';
    }
    return true;
  } catch (err) {
    state.audioReady = false;
    $('#audioStatusText').textContent = `❌ Chưa tạo được tiếng: ${err.message}`;
    showToast(`❌ ${err.message}`);
    return false;
  } finally {
    state.audioLoading = false;
    $('#btnBuildAudio').disabled = false;
  }
}

function ensureSelectValue(sel, val) {
  const el = $(sel);
  if (!el) return;
  if ([...el.options].some((o) => o.value === val)) {
    el.value = val;
  } else if (val) {
    el.insertAdjacentHTML('beforeend', `<option value="${esc(val)}">${esc(val)}</option>`);
    el.value = val;
  }
}

function readEditorPayload() {
  return {
    title: $('#stTitle').value.trim(),
    hook: $('#stHook').value.trim(),
    script: $('#stScript').value.trim(),
    quoteCard: $('#stQuote').value.trim(),
    cta: $('#stCta').value.trim(),
    template: $('#stTemplate').value,
    voice: $('#stVoice').value,
    music: $('#stMusic').value,
    visualCombo: $('#stVisualCombo')?.value || 'auto-smart',
    layoutMode: $('#stLayoutMode')?.value || 'visual-focus',
    visualStyle: $('#stVisualStyle')?.value || 'ink-watercolor',
    durationS: Math.max(15, Math.min(90, Number($('#stDuration').value) || 40)),
    status: $('#stStatus').value,
  };
}

function renderStoryboard() {
  const grid = $('#storyboardGrid');
  if (!grid) return;
  const book = state.selectedBook;
  if (!book || !state.selectedEpId || !state.slots.length) {
    grid.innerHTML = '<p class="muted">Chọn 1 tập video để xem các cảnh Storyboard.</p>';
    return;
  }
  const sourceLabels = {
    wikimedia: '🏛️ Wikimedia',
    cocomaterial: '✏️ Coco SVG',
    'ai-pollinations': '✨ AI Sketch',
    'ai-gemini': '✨ Gemini AI',
    'ai-hybrid': '🎨 Tranh Hybrid',
    'editorial-hybrid': '🧩 Hybrid',
    upload: '📁 Tải lên',
    builtin: '✏️ Phác thảo',
  };
  const kindLabels = {
    'story-illustration': '🎨 Tranh Editorial',
    'split-compare': '⚖️ So sánh 2 vế',
    'collage-reveal': '🗂️ Polaroid',
    'timeline-bridge': '⏳ Cầu nối thời gian',
    'book-highlight': '📖 Trang trích dẫn',
    'book-anchor-cta': '📕 Bìa 3D & CTA',
  };
  const mediaUrl = (localPath) => {
    const file = String(localPath || '').replace(/^\.\/media\//, '');
    return `/api/books/${encodeURIComponent(book.id)}/episodes/${encodeURIComponent(state.selectedEpId)}/scene/media/${encodeURIComponent(file)}?v=${Date.now()}`;
  };
  $('#btnResetStoryboard')?.classList.toggle('hidden', !state.hasStoryboard);
  grid.innerHTML = state.slots
    .map((s) => {
      const v = s.visual;
      let thumb = `<div class="sb-thumb-badge">✏️ Phác thảo tự động</div>`;
      if (v && (v.kind === 'image' || v.kind === 'story-illustration') && v.localPath) {
        thumb = `<img src="${mediaUrl(v.localPath)}" alt="${esc(v.caption || s.label)}" />`;
      } else if (v && v.kind === 'split-compare') {
        const pl = v.payload || {};
        thumb = `<div class="sb-mini-hybrid">
          <div class="sb-mini-row sb-mini-good">✓ ${esc(pl.left?.heading || pl.left?.badge || 'Vế giữ')}</div>
          <div class="sb-mini-row sb-mini-bad">✕ ${esc(pl.right?.heading || pl.right?.badge || 'Vế bỏ')}</div>
        </div>`;
      } else if (v && v.kind === 'collage-reveal') {
        const items = (v.payload?.items || []).slice(0, 4);
        thumb = `<div class="sb-mini-hybrid"><div class="sb-mini-grid">${items
          .map((it) => `<div class="sb-mini-cell">${it.localPath ? `<img src="${mediaUrl(it.localPath)}" alt="" />` : esc(it.label || '')}</div>`)
          .join('')}</div></div>`;
      } else if (v && v.kind === 'timeline-bridge') {
        const pl = v.payload || {};
        thumb = `<div class="sb-mini-hybrid sb-mini-tl">
          <div>${esc(pl.from?.year || 'Xưa')}</div>
          <div class="sb-mini-pill">${esc(pl.bridgeLabel || '→')}</div>
          <div>${esc(pl.to?.year || 'Hôm nay')}</div>
        </div>`;
      } else if (v && v.kind === 'book-highlight') {
        const pl = v.payload || {};
        thumb = `<div class="sb-mini-hybrid"><div class="sb-mini-hl"><mark>${esc((pl.quote || s.text).slice(0, 48))}</mark></div></div>`;
      } else if (v && v.kind === 'book-anchor-cta') {
        const pl = v.payload || {};
        thumb = `<div class="sb-mini-hybrid"><div class="sb-mini-book">${esc(pl.bookTitle || book.title)}</div></div>`;
      } else if (v && (v.kind === 'svg-sketch' || v.kind === 'builtin-sketch')) {
        thumb = `<div class="sb-thumb-badge">✏️ ${esc(v.caption || v.svgId || 'Nét vẽ tay')}</div>`;
      }
      const srcTag = v ? (kindLabels[v.kind] || sourceLabels[v.source] || v.source) : '✏️ Mặc định';
      return `
      <div class="sb-card" data-sb-slot="${esc(s.slot)}" data-sb-time="${s.t0}">
        <div class="sb-head">
          <span>${esc(s.label)}</span>
          <span class="muted">${s.t0.toFixed(1)}s</span>
        </div>
        <div class="sb-thumb">${thumb}</div>
        <div class="sb-text" title="${esc(s.text)}">${esc(s.text)}</div>
        <div class="sb-footer">
          <span class="muted" style="font-size:11px">${esc(srcTag)}</span>
          <button class="btn btn-sm btn-pick-visual" data-pick-slot="${esc(s.slot)}" type="button">🎨 Đổi hình</button>
        </div>
      </div>`;
    })
    .join('');
}

async function generateAndLoadLivePreview({ saveFirst = true, extraPayload = null, preserveTime = null, silentToast = false } = {}) {
  const book = state.selectedBook;
  if (!book || !state.selectedEpId) return;
  const payload = { ...(saveFirst ? readEditorPayload() : {}), ...(extraPayload || {}) };
  const res = await api(
    'POST',
    `/api/books/${encodeURIComponent(book.id)}/episodes/${encodeURIComponent(state.selectedEpId)}/scene`,
    payload,
  );
  state.timeline = res.timeline;
  state.slots = res.slots || [];
  state.mediaFiles = res.mediaFiles || state.mediaFiles || [];
  state.hasStoryboard = Boolean(res.hasStoryboard);
  state.audioMeta = res.audioMeta || state.audioMeta;
  state.duration = res.timeline.durationS;
  const targetT = Number.isFinite(preserveTime) ? Math.min(state.duration - 0.1, Math.max(0, preserveTime)) : 0.9;
  state.currentTime = targetT;
  timelineUI?.setCaptionLayoutState(res.captionLayout);

  $('#liveScrubber').max = String(state.duration);
  $('#liveScrubber').value = targetT.toFixed(1);
  $('#liveTimeText').textContent = `${targetT.toFixed(1)}s`;
  renderStoryboard();
  timelineUI?.renderTimelineDock();

  const frame = $('#livePreviewFrame');
  await new Promise((resolve) => {
    frame.onload = () => {
      seekLiveFrame(targetT);
      resolve();
    };
    frame.src = res.sceneUrl;
  });

  if (saveFirst) {
    if (!silentToast) showToast('⚡ Đã cập nhật Live Preview 9:16!');
    await refreshBackground();
    const detail = await api('GET', `/api/books/${encodeURIComponent(book.id)}`);
    state.selectedBook = detail;
    renderStudioEpList();
  }
}

function seekLiveFrame(t, { syncAudio = true } = {}) {
  const clamped = Math.max(0, Math.min(state.duration, Number(t) || 0));
  state.currentTime = clamped;
  $('#liveScrubber').value = clamped.toFixed(1);
  $('#liveTimeText').textContent = `${clamped.toFixed(1)}s`;
  timelineUI?.updatePlayhead(clamped);
  try {
    const win = $('#livePreviewFrame').contentWindow;
    if (win && win.__scene && typeof win.__scene.seek === 'function') {
      win.__scene.seek(clamped);
    }
  } catch {}
  timelineUI?.syncDirectEditStateFromFrame();
  if (syncAudio && state.audioReady) {
    const audioEl = $('#previewAudio');
    if (audioEl && Number.isFinite(audioEl.duration) && Math.abs(audioEl.currentTime - clamped) > 0.12) {
      try { audioEl.currentTime = Math.min(clamped, audioEl.duration); } catch {}
    }
  }
}

async function startLivePlayback({ autoBuildAudio = true } = {}) {
  if (autoBuildAudio && (!state.audioReady || state.audioDirty)) {
    await ensurePreviewAudio({ saveFirst: state.audioDirty, force: false });
  }
  if (state.currentTime >= state.duration - 0.1) state.currentTime = 0;

  const audioEl = $('#previewAudio');
  let usingAudioClock = false;
  if (state.audioReady && audioEl.src) {
    try {
      audioEl.muted = state.audioMuted;
      audioEl.currentTime = state.currentTime;
      await audioEl.play();
      usingAudioClock = true;
    } catch {
      usingAudioClock = false;
    }
  }

  state.playing = true;
  $('#btnPlayPause').textContent = '⏸ Dừng';
  state.lastTick = performance.now();

  const step = (now) => {
    if (!state.playing) return;
    let next;
    if (usingAudioClock && !audioEl.paused && !audioEl.ended) {
      next = audioEl.currentTime;
    } else if (usingAudioClock && audioEl.ended) {
      seekLiveFrame(state.duration, { syncAudio: false });
      stopLivePlayback();
      return;
    } else {
      const dt = (now - state.lastTick) / 1000;
      next = state.currentTime + dt;
    }
    state.lastTick = now;
    if (next >= state.duration) {
      seekLiveFrame(state.duration, { syncAudio: false });
      stopLivePlayback();
      return;
    }
    seekLiveFrame(next, { syncAudio: false });
    state.rafId = requestAnimationFrame(step);
  };
  state.rafId = requestAnimationFrame(step);
}

function toggleLivePlayback() {
  if (state.playing) {
    stopLivePlayback();
  } else {
    startLivePlayback({ autoBuildAudio: true });
  }
}

function stopLivePlayback() {
  state.playing = false;
  if (state.rafId) cancelAnimationFrame(state.rafId);
  state.rafId = null;
  const audioEl = $('#previewAudio');
  if (audioEl) {
    try { audioEl.pause(); } catch {}
  }
  const btn = $('#btnPlayPause');
  if (btn) btn.textContent = '▶ Phát';
}

function switchPreviewMode(mode) {
  state.pmode = mode;
  $$('#previewModeTabs .seg-btn').forEach((b) => b.classList.toggle('active', b.dataset.pmode === mode));
  $$('.pmode-panel').forEach((p) => p.classList.toggle('active', p.id === `pmode-${mode}`));
  $('#liveControls').classList.toggle('hidden', mode !== 'live');
  if (mode !== 'live') stopLivePlayback();
  renderSafeZoneOverlay(mode);
}

const SAFE_ZONE_SPECS = {
  tiktok: {
    label: 'TikTok Safe (Căn giữa)',
    topPct: (220 / 1920) * 100,
    bottomPct: (450 / 1920) * 100,
    leftPct: (119 / 1080) * 100,
    rightPct: (167 / 1080) * 100,
    topText: 'Đang follow · Dành cho bạn · 🔍',
    icons: ['🐟', '❤️', '💬', '🔖', '↗️', '💿'],
    cap: ['@basa3d', 'Caption + #in3d #basa3d · 🎵 Âm thanh'],
  },
  reels: {
    label: 'Reels Safe (Căn giữa)',
    topPct: (260 / 1920) * 100,
    bottomPct: (455 / 1920) * 100,
    leftPct: (130 / 1080) * 100,
    rightPct: (175 / 1080) * 100,
    topText: 'Reels · 📷',
    icons: ['👍', '💬', '↗️', '⋯'],
    cap: ['BASA IN3D · Theo dõi', 'Caption FB/IG Reels · 🎵 Âm thanh'],
  },
  shorts: {
    label: 'YT Shorts Safe (Căn giữa)',
    topPct: (278 / 1920) * 100,
    bottomPct: (470 / 1920) * 100,
    leftPct: (140 / 1080) * 100,
    rightPct: (192 / 1080) * 100,
    topText: 'Shorts · 🔍 ⋮',
    icons: ['👍', '👎', '💬', '↗️', '🔁'],
    cap: ['@BASA3D  [Đăng ký]', 'Tiêu đề YouTube Shorts #Shorts'],
  },
  universal: {
    label: 'Universal 4 kênh (Căn giữa)',
    topPct: (262 / 1920) * 100,
    bottomPct: (470 / 1920) * 100,
    leftPct: (135 / 1080) * 100,
    rightPct: (182 / 1080) * 100,
    topText: 'Top 262px (4 kênh)',
    icons: ['❤️', '💬', '🔖', '↗️'],
    cap: ['Vùng Caption / CTA chung', 'An toàn TikTok · Reels · Shorts'],
  },
};

function renderSafeZoneOverlay(activeMode = null) {
  const ov = $('#safeZoneOverlay');
  const sel = $('#safeZoneSelect');
  if (!ov || !sel) return;
  const mode = activeMode || $('.seg-btn.active[data-pmode]')?.dataset.pmode || 'live';
  const preset = sel.value || 'off';
  if (preset === 'off' || mode === 'sheet' || !SAFE_ZONE_SPECS[preset]) {
    ov.classList.add('hidden');
    ov.innerHTML = '';
    return;
  }
  const s = SAFE_ZONE_SPECS[preset];
  ov.classList.remove('hidden');
  ov.innerHTML = `
    <div class="sz-mask sz-top" style="height:${s.topPct.toFixed(2)}%">${esc(s.topText)}</div>
    <div class="sz-mask sz-bottom" style="height:${s.bottomPct.toFixed(2)}%">
      ${s.cap.map((c) => `<span class="sz-cap-line">${esc(c)}</span>`).join('')}
    </div>
    <div class="sz-mask sz-right" style="top:${s.topPct.toFixed(2)}%;bottom:${s.bottomPct.toFixed(2)}%;width:${s.rightPct.toFixed(2)}%">
      ${s.icons.map((ic) => `<span class="sz-ico">${ic}</span>`).join('')}
    </div>
    <div class="sz-mask sz-left" style="top:${s.topPct.toFixed(2)}%;bottom:${s.bottomPct.toFixed(2)}%;width:${s.leftPct.toFixed(2)}%"></div>
    <div class="sz-safe-box" style="top:${s.topPct.toFixed(2)}%;bottom:${s.bottomPct.toFixed(2)}%;left:${s.leftPct.toFixed(2)}%;right:${s.rightPct.toFixed(2)}%">
      <span class="sz-safe-tag">✓ ${esc(s.label)}</span>
    </div>
  `;
}

function updateMediaTabsForEpisode(bookId, ep, { autoSwitchToMp4 = false } = {}) {
  const mp4El = $('#mp4Player');
  const mp4Empty = $('#mp4Empty');
  const mp4Actions = $('#mp4Actions');
  const dlBtn = $('#btnDownloadMp4');
  const sheetImg = $('#previewSheetImg');
  const sheetEmpty = $('#sheetEmpty');

  if (ep && ep.hasMp4) {
    const url = `/api/books/${encodeURIComponent(bookId)}/episodes/${encodeURIComponent(ep.id)}/media/mp4?v=${Date.now()}`;
    mp4El.src = url;
    mp4El.classList.remove('hidden');
    mp4Empty.classList.add('hidden');
    mp4Actions.classList.remove('hidden');
    dlBtn.href = `/api/books/${encodeURIComponent(bookId)}/episodes/${encodeURIComponent(ep.id)}/media/mp4?download=1`;
    $('#previewBadge').textContent = '✅ Đã có MP4';
    if ($('#btnGenMp4')) $('#btnGenMp4').textContent = '↻ Re-gen Video MP4';
    if (autoSwitchToMp4) switchPreviewMode('mp4');
  } else {
    mp4El.removeAttribute('src');
    mp4El.classList.add('hidden');
    mp4Empty.classList.remove('hidden');
    mp4Actions.classList.add('hidden');
    $('#previewBadge').textContent = 'Live 0s chờ';
    if ($('#btnGenMp4')) $('#btnGenMp4').textContent = '🎬 Gen Video MP4';
  }

  if (ep && ep.hasPreview) {
    sheetImg.src = `/api/books/${encodeURIComponent(bookId)}/episodes/${encodeURIComponent(ep.id)}/media/preview.jpg?v=${Date.now()}`;
    sheetImg.classList.remove('hidden');
    sheetEmpty.classList.add('hidden');
  } else {
    sheetImg.removeAttribute('src');
    sheetImg.classList.add('hidden');
    sheetEmpty.classList.remove('hidden');
  }
}

function applyRenderJobUI(job) {
  const stateMap = {
    idle: 'Sẵn sàng gen video',
    running: '⏳ Đang render MP4 bằng LumReels...',
    done: '✅ Đã render xong MP4!',
    error: '❌ Render gặp lỗi',
  };
  $('#renderStateText').textContent = stateMap[job.state] || job.state;
  $('#renderPctText').textContent = `${job.pct || 0}%`;
  $('#renderProgressFill').style.width = `${job.pct || 0}%`;
  $('#renderLogBox').textContent = job.logs?.length
    ? job.logs.slice(-6).join('\n')
    : 'Chọn tập rồi bấm "⚡ Xem trước ngay" hoặc "🎬 Gen Video MP4".';
  $('#btnGenMp4').disabled = job.state === 'running';
  if ($('#btnClipGenMp4')) $('#btnClipGenMp4').disabled = job.state === 'running';
  if ($('#btnRegenMp4')) $('#btnRegenMp4').disabled = job.state === 'running';
}

async function triggerRenderMp4() {
  if (!state.selectedBook || !state.selectedEpId) return;
  const payload = {
    ...readEditorPayload(),
    quality: $('#renderQuality').value,
  };
  try {
    const job = await api(
      'POST',
      `/api/books/${encodeURIComponent(state.selectedBook.id)}/episodes/${encodeURIComponent(state.selectedEpId)}/render`,
      payload,
    );
    applyRenderJobUI(job);
    showToast('🎬 Đã bắt đầu Gen Video MP4 bằng LumReels...');
  } catch (err) {
    showToast(`❌ ${err.message}`);
  }
}

// ---------- TAB 2: KẾ HOẠCH & TIẾN ĐỘ ----------
function renderProgressTab() {
  const ov = state.overview;
  if (!ov) return;
  const k = ov.kpis;

  const cards = [
    { label: 'Tổng kho sách', value: fmtNum(k.totalBooks), sub: `Mục tiêu ~${fmtNum(k.totalTargetVideos)} video ngắn` },
    { label: 'Hồ sơ trích lục', value: `${k.dossiersDone}/${k.totalBooks}`, sub: `Pha 1 hoàn thành ${k.phase1ProgressPct}%` },
    { label: 'Tập kịch bản', value: fmtNum(k.episodesCreated), sub: `${k.episodesScripted} tập sẵn sàng dựng` },
    { label: 'Video MP4 đã render', value: fmtNum(k.episodesRendered), sub: `${k.episodesPublished} tập đã đăng` },
  ];
  $('#kpiGrid').innerHTML = cards
    .map(
      (c) => `
      <div class="kpi-card">
        <div class="kpi-label">${esc(c.label)}</div>
        <div class="kpi-value">${esc(c.value)}</div>
        <div class="kpi-sub">${esc(c.sub)}</div>
      </div>`,
    )
    .join('');

  $('#doneSummary').textContent = `${ov.doneItems.length} cuốn đã triển khai`;
  $('#doneList').innerHTML = ov.doneItems.length
    ? ov.doneItems
        .map(
          (b) => `
        <div class="item-row" data-jump-studio="${esc(b.id)}">
          <div class="item-main">
            <div class="item-title">${esc(b.title)} <span class="badge badge-accent">${phaseLabel(b.phase)}</span></div>
            <div class="item-meta">${esc(statusLabel(b.status))} · ${b.episodesCount}/${b.targetVideos} tập video</div>
            <div class="progress-bar"><div class="progress-fill" style="width:${b.progressPct}%"></div></div>
          </div>
          <button class="btn btn-sm btn-primary" type="button">🎬 Studio</button>
        </div>`,
        )
        .join('')
    : '<p class="muted">Chưa có cuốn sách nào được bắt đầu.</p>';

  $('#nextActionsList').innerHTML = ov.nextActions.length
    ? ov.nextActions
        .map(
          (a) => `
        <div class="item-row" data-jump-studio="${esc(a.bookId)}">
          <div class="item-main">
            <div class="item-title">${esc(a.action)}</div>
            <div class="item-meta">${a.priority === 'high' ? '🔥 Ưu tiên cao' : '⚡ Tiếp theo'}</div>
          </div>
          <button class="btn btn-sm" type="button">Làm ngay →</button>
        </div>`,
        )
        .join('')
    : '<p class="muted">🎉 Đã xong toàn bộ Pha 1!</p>';

  const maxP = Math.max(1, ...ov.byPillar.map((p) => p.total));
  $('#pillarChart').innerHTML = ov.byPillar
    .map(
      (p) => `
      <div class="bar-row">
        <div class="bar-head">
          <strong>${esc(p.name)}</strong>
          <span class="muted">${p.total} cuốn · ${p.episodes} video</span>
        </div>
        <div class="bar-track"><div class="bar-fill" style="width:${Math.round((p.total / maxP) * 100)}%;background:${esc(p.color)}"></div></div>
      </div>`,
    )
    .join('');

  const total = Math.max(1, k.totalBooks);
  const pd = ov.byRights['public-domain'] || 0;
  const vf = ov.byRights['verify-needed'] || 0;
  const rv = ov.byRights['review-only'] || 0;
  $('#rightsChart').innerHTML = `
    <div class="stacked-bar">
      <div style="width:${(pd / total) * 100}%;background:var(--green)"></div>
      <div style="width:${(vf / total) * 100}%;background:var(--amber)"></div>
      <div style="width:${(rv / total) * 100}%;background:var(--rose)"></div>
    </div>
    <div class="legend-row">
      <span><span class="legend-dot" style="background:var(--green)"></span>Công cộng: <strong>${pd}</strong></span>
      <span><span class="legend-dot" style="background:var(--amber)"></span>Xác minh dịch: <strong>${vf}</strong></span>
      <span><span class="legend-dot" style="background:var(--rose)"></span>Chỉ review: <strong>${rv}</strong></span>
    </div>`;

  $('#updatesTimeline').innerHTML = state.updates.slice(0, 15)
    .map(
      (u) => `
      <div class="tl-item">
        <div class="tl-top"><span><strong>${esc(u.type.toUpperCase())}</strong> ${u.bookTitle ? `· ${esc(u.bookTitle)}` : ''}</span><span>${fmtDate(u.at)}</span></div>
        <div>${esc(u.message)}</div>
      </div>`,
    )
    .join('');

  if (state.plan) {
    $('#planPhasesView').innerHTML = state.plan.phases
      .map(
        (ph) => `
        <div class="phase-box">
          <div class="col-head" style="margin-bottom:4px">
            <strong>${esc(ph.name)}</strong>
            <span class="badge badge-accent">${ph.progressPct}%</span>
          </div>
          <div class="muted">${esc(ph.timeline)} · ${ph.totalBooks} cuốn · ${ph.episodesTotal}/${ph.targetVideos} video</div>
          <div class="progress-bar"><div class="progress-fill" style="width:${ph.progressPct}%"></div></div>
          <p class="muted" style="margin:8px 0 0">${esc(ph.goal)}</p>
        </div>`,
      )
      .join('');
  }
}

// ---------- TAB 3: KHO 150 SÁCH ----------
function renderCatalogTab() {
  $('#catalogCount').textContent = state.catalogBooks.length;
  $('#catalogTable tbody').innerHTML = state.catalogBooks
    .map(
      (b) => `
      <tr>
        <td>${b.priorityRank}</td>
        <td>
          <strong>${esc(b.title)}</strong>
          <div class="muted">${esc(b.author || 'Khuyết danh')} ${b.hasDossier ? '· 📝 Có hồ sơ' : ''}</div>
        </td>
        <td><span class="badge badge-neutral">${esc(b.pillarShort)}</span></td>
        <td><span class="badge badge-accent">${phaseLabel(b.phase)}</span></td>
        <td>${rightsBadge(b.rightsTier, b.rightsLabel)}</td>
        <td><strong>${b.score}</strong></td>
        <td>${b.episodes.length}/${b.targetVideos} tập</td>
        <td>
          <div class="row-actions">
            <button class="btn btn-sm btn-primary" data-jump-studio="${esc(b.id)}" type="button">🎬 Studio</button>
            <button class="btn btn-sm" data-open-dossier="${esc(b.id)}" type="button">📝 Hồ sơ</button>
          </div>
        </td>
      </tr>`,
    )
    .join('');
}

// ---------- DRAWER HỒ SƠ SÁCH ----------
async function openDossierDrawer(bookId) {
  const detail = await api('GET', `/api/books/${encodeURIComponent(bookId)}`);
  state.drawerBook = detail;
  $('#drawerKicker').textContent = `${phaseLabel(detail.phase)} · ${detail.pillarName}`;
  $('#drawerTitle').textContent = detail.title;
  $('#drawerAuthor').textContent = `${detail.author || 'Khuyết danh'} · ${fmtNum(detail.downloads)} lượt tải`;
  $('#drawerRightsBox').innerHTML = `${rightsBadge(detail.rightsTier, detail.rightsLabel)} &nbsp; ${esc(detail.rightsGuidance)}`;
  $('#dossierEditor').value = detail.dossier || '';
  $('#dossierMeta').textContent = detail.hasDossier ? `Đã lưu (${detail.dossier.length} ký tự)` : 'Chưa có file dossier.md';

  const items = state.overview.meta.checklistItems;
  $('#drawerChecklist').innerHTML = items
    .map((it) => {
      const checked = Boolean(detail.checklist[it.key]);
      return `
      <label class="check-item ${checked ? 'done' : ''}">
        <input type="checkbox" data-check-key="${esc(it.key)}" ${checked ? 'checked' : ''} />
        <span>${esc(it.label)}</span>
      </label>`;
    })
    .join('');

  $('#drawerBackdrop').classList.remove('hidden');
  $('#bookDrawer').classList.remove('hidden');
}

function closeDossierDrawer() {
  state.drawerBook = null;
  $('#drawerBackdrop').classList.add('hidden');
  $('#bookDrawer').classList.add('hidden');
}

async function refreshHubEmbed(tab) {
  try {
    const res = await fetch('/api/hub/services');
    const data = await res.json();
    const isRem = tab === 'remotion';
    const svc = isRem ? data.remotionStudio : data.trendRadar;
    const statusEl = $(isRem ? '#remotionStatus' : '#trendsStatus');
    const frameEl = $(isRem ? '#remotionFrame' : '#trendsFrame');
    const linkEl = $(isRem ? '#linkOpenRemotion' : '#linkOpenTrends');
    if (linkEl && svc?.url) linkEl.href = svc.url;
    if (statusEl) {
      statusEl.textContent = svc?.online ? '● Online' : '○ Chưa bật (chạy npm run hub)';
      statusEl.className = `hub-pill ${svc?.online ? 'online' : 'offline'}`;
    }
    if (frameEl && svc?.online && !frameEl.dataset.loaded) {
      frameEl.src = svc.url;
      frameEl.dataset.loaded = '1';
    }
  } catch {
    // ignore
  }
}

function switchTab(tab) {
  state.tab = tab;
  $$('.nav-tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  $$('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${tab}`));
  if (tab !== 'studio') stopLivePlayback();
  if (tab === 'remotion' || tab === 'trends') refreshHubEmbed(tab);
  if (tab === 'gallery' && typeof window.openVideoGalleryTab === 'function') window.openVideoGalleryTab();
}

// ---------- EVENTS ----------
function bindEvents() {
  // Main nav
  $('#mainNav').addEventListener('click', (e) => {
    const btn = e.target.closest('.nav-tab');
    if (btn) switchTab(btn.dataset.tab);
  });
  $('#btnReloadRemotion')?.addEventListener('click', () => {
    const f = $('#remotionFrame');
    if (f) { delete f.dataset.loaded; f.src = 'about:blank'; }
    refreshHubEmbed('remotion');
  });
  $('#btnReloadTrends')?.addEventListener('click', () => {
    const f = $('#trendsFrame');
    if (f) { delete f.dataset.loaded; f.src = 'about:blank'; }
    refreshHubEmbed('trends');
  });

  // Studio left sidebar
  $('#studioBookScope').addEventListener('change', (e) => {
    state.studioScope = e.target.value;
    renderStudioBookList();
  });
  $('#studioBookSearch').addEventListener('input', (e) => {
    state.studioSearch = e.target.value;
    renderStudioBookList();
  });

  $('#studioBookList').addEventListener('click', (e) => {
    const item = e.target.closest('[data-studio-book]');
    if (item) selectBookInStudio(item.dataset.studioBook).catch((err) => showToast(`❌ ${err.message}`));
  });
  $('#studioEpList').addEventListener('click', (e) => {
    const item = e.target.closest('[data-studio-ep]');
    if (item) {
      state.selectedEpId = item.dataset.studioEp;
      renderStudioEpList();
      loadSelectedEpisodeIntoEditor().catch((err) => showToast(`❌ ${err.message}`));
    }
  });

  // Tạo nhanh tập mới trong Studio
  $('#btnQuickNewEp').addEventListener('click', async () => {
    if (!state.selectedBook) return;
    const nextNum = state.selectedBook.episodes.length + 1;
    const angle = state.selectedBook.suggestedAngles?.[nextNum - 1] || `Điểm hay #${nextNum} trong ${state.selectedBook.title}`;
    try {
      const created = await api('POST', `/api/books/${encodeURIComponent(state.selectedBook.id)}/episodes`, {
        title: angle,
        formula: nextNum === 1 ? 'D' : 'A',
        durationS: state.selectedBook.recommendedDurationS || 40,
        hook: `Bạn đã biết điều cực hay này trong "${state.selectedBook.title}" chưa?`,
        script: state.selectedBook.description || `Tóm lược một điểm hay đáng đọc nhất của cuốn "${state.selectedBook.title}".`,
        quoteCard: `${state.selectedBook.title} — ${state.selectedBook.author || ''}`,
        cta: 'Lưu lại để tìm đọc và chia sẻ góc nhìn của bạn nhé!',
        status: 'scripted',
      });
      showToast(`✨ Đã tạo Tập #${created.number} — chỉnh kịch bản rồi bấm Xem trước ngay!`);
      await selectBookInStudio(state.selectedBook.id, { preferredEpId: created.id });
      await refreshBackground();
    } catch (err) {
      showToast(`❌ ${err.message}`);
    }
  });

  // Lưu kịch bản
  $('#studioForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.selectedBook || !state.selectedEpId) return;
    try {
      await api(
        'PATCH',
        `/api/books/${encodeURIComponent(state.selectedBook.id)}/episodes/${encodeURIComponent(state.selectedEpId)}`,
        readEditorPayload(),
      );
      showToast('💾 Đã lưu kịch bản');
      await generateAndLoadLivePreview({ saveFirst: false });
      await refreshBackground();
    } catch (err) {
      showToast(`❌ ${err.message}`);
    }
  });

  // Đánh dấu cần trộn lại tiếng khi người dùng sửa kịch bản / giọng / nhạc / thời lượng
  const markBookAudioDirty = (msg = '🔄 Đã đổi kịch bản/âm thanh — bấm ▶ Phát hoặc ⚡ Xem trước để trộn lại tiếng') => {
    state.audioDirty = true;
    state.audioReady = false;
    const statusEl = $('#audioStatusText');
    if (statusEl) statusEl.textContent = msg;
  };

  $('#studioForm').addEventListener('input', (e) => {
    if (['stTitle', 'stHook', 'stScript', 'stQuote', 'stCta', 'stDuration'].includes(e.target?.id)) {
      markBookAudioDirty();
    }
  });

  // Đổi nhanh các options trong form sách -> tự lưu & cập nhật Live Preview / Audio trạng thái ngay
  $('#stTemplate').addEventListener('change', async () => {
    if (!state.selectedBook || !state.selectedEpId) return;
    try {
      await generateAndLoadLivePreview({ saveFirst: true, preserveTime: state.currentTime, silentToast: true });
      showToast('🎨 Đã đổi phong cách video & cập nhật Live Preview!');
    } catch (err) {
      showToast(`❌ ${err.message}`);
    }
  });

  $('#stDuration').addEventListener('change', async () => {
    if (!state.selectedBook || !state.selectedEpId) return;
    markBookAudioDirty('🔄 Đã đổi thời lượng — bấm ▶ Phát hoặc ⚡ Xem trước để trộn lại tiếng');
    try {
      await generateAndLoadLivePreview({ saveFirst: true, preserveTime: state.currentTime, silentToast: true });
      showToast(`⏱️ Đã cập nhật thời lượng ${state.duration}s trên Live Preview & Timeline!`);
    } catch (err) {
      showToast(`❌ ${err.message}`);
    }
  });

  for (const selId of ['#stVoice', '#stMusic']) {
    $(selId).addEventListener('change', async () => {
      if (!state.selectedBook || !state.selectedEpId) return;
      markBookAudioDirty('🔄 Đã đổi giọng đọc / nhạc nền — bấm ▶ Phát hoặc ⚡ Xem trước để trộn lại tiếng');
      try {
        await api(
          'PATCH',
          `/api/books/${encodeURIComponent(state.selectedBook.id)}/episodes/${encodeURIComponent(state.selectedEpId)}`,
          { voice: $('#stVoice').value, music: $('#stMusic').value },
        );
        showToast('🎙️ Đã lưu tuỳ chọn giọng đọc / nhạc nền!');
      } catch (err) {
        showToast(`❌ ${err.message}`);
      }
    });
  }

  $('#stStatus').addEventListener('change', async () => {
    if (!state.selectedBook || !state.selectedEpId) return;
    try {
      await api(
        'PATCH',
        `/api/books/${encodeURIComponent(state.selectedBook.id)}/episodes/${encodeURIComponent(state.selectedEpId)}`,
        { status: $('#stStatus').value },
      );
      showToast('💾 Đã cập nhật trạng thái tập!');
      await refreshStudioSelection({ autoSwitchToMp4: false });
      await refreshBackground();
    } catch (err) {
      showToast(`❌ ${err.message}`);
    }
  });

  // Nút Xem trước (có tiếng) — 1 chạm: lưu + dựng hình + trộn tiếng + phát đồng bộ!
  $('#btnPreviewNow').addEventListener('click', async () => {
    switchPreviewMode('live');
    stopLivePlayback();
    try {
      await generateAndLoadLivePreview({ saveFirst: true });
      const ok = await ensurePreviewAudio({ saveFirst: false, force: false });
      state.currentTime = 0;
      await startLivePlayback({ autoBuildAudio: false });
      if (ok) showToast('🔊 Đang phát Live Preview có giọng đọc & nhạc nền!');
    } catch (err) {
      showToast(`❌ ${err.message}`);
    }
  });

  // Nút bật/tắt tiếng và trộn lại tiếng thủ công
  $('#btnMuteAudio').addEventListener('click', () => {
    state.audioMuted = !state.audioMuted;
    const audioEl = $('#previewAudio');
    if (audioEl) audioEl.muted = state.audioMuted;
    $('#btnMuteAudio').textContent = state.audioMuted ? '🔇' : '🔊';
  });
  $('#btnBuildAudio').addEventListener('click', async () => {
    stopLivePlayback();
    const ok = await ensurePreviewAudio({ saveFirst: true, force: true });
    if (ok) showToast('🔊 Đã trộn xong tiếng Preview — bấm ▶ Phát để nghe!');
  });

  // Safe Zone overlay & áp format đa nền tảng (TikTok / Reels / Shorts / Universal)
  const szSel = $('#safeZoneSelect');
  if (szSel) {
    const savedSz = localStorage.getItem('basa_safe_zone') || 'tiktok';
    if ([...szSel.options].some((o) => o.value === savedSz)) szSel.value = savedSz;
    renderSafeZoneOverlay();
    szSel.addEventListener('change', () => {
      localStorage.setItem('basa_safe_zone', szSel.value);
      renderSafeZoneOverlay();
    });
  }
  $('#btnApplySafeFormat')?.addEventListener('click', async () => {
    const preset = $('#safeZoneSelect')?.value || 'tiktok';
    const target = preset === 'off' ? 'full' : preset;
    if (state.workspace === 'real') {
      if (!state.selectedRealId) return showToast('📐 Chọn 1 tập Video Thật rồi bấm Áp format Safe Zone');
      try {
        await realVideoUI?.applySafeFormat(target);
      } catch (err) {
        showToast(`❌ ${err.message}`);
      }
      return;
    }
    if (!state.selectedClipId || (state.workspace !== 'channels' && state.workspace !== 'basa3d')) {
      return showToast('📐 Chọn 1 clip Kênh / BASA3D rồi bấm Áp format Safe Zone');
    }
    try {
      await api('PATCH', `/api/clips/${encodeURIComponent(state.selectedClipId)}/scene`, { safeZone: target });
      showToast(`📐 Đã áp format Safe Zone "${target}" cho clip — bấm Re-gen MP4 để xuất bản mới!`);
      await channelsUI?.selectClip(state.selectedClipId);
    } catch (err) {
      showToast(`❌ ${err.message}`);
    }
  });

  // Nút Gen / Re-gen Video MP4 (1 chạm)
  $('#btnGenMp4').addEventListener('click', triggerRenderMp4);
  const triggerActiveRenderMp4 = () => {
    if (state.workspace === 'real') realVideoUI?.triggerRender({ allFormats: false });
    else if (isClipWorkspace()) channelsUI?.triggerClipRender();
    else triggerRenderMp4();
  };
  $('#btnGenMp4FromEmpty').addEventListener('click', triggerActiveRenderMp4);
  $('#btnRegenMp4')?.addEventListener('click', triggerActiveRenderMp4);

  // Xoá tập hiện tại
  $('#btnDeleteCurrentEp').addEventListener('click', async () => {
    if (!state.selectedBook || !state.selectedEpId) return;
    try {
      await api('DELETE', `/api/books/${encodeURIComponent(state.selectedBook.id)}/episodes/${encodeURIComponent(state.selectedEpId)}`);
      showToast('🗑️ Đã xoá tập video');
      await selectBookInStudio(state.selectedBook.id);
      await refreshBackground();
    } catch (err) {
      showToast(`❌ ${err.message}`);
    }
  });

  // Mở hồ sơ từ Studio
  $('#btnOpenBookDossier').addEventListener('click', () => {
    if (state.selectedBookId) openDossierDrawer(state.selectedBookId).catch((err) => showToast(`❌ ${err.message}`));
  });

  // Preview mode switcher & Live controls
  $('#previewModeTabs').addEventListener('click', (e) => {
    const btn = e.target.closest('.seg-btn');
    if (btn) switchPreviewMode(btn.dataset.pmode);
  });
  $('#btnPlayPause').addEventListener('click', toggleLivePlayback);
  $('#liveScrubber').addEventListener('input', (e) => {
    stopLivePlayback();
    seekLiveFrame(Number(e.target.value));
  });
  $('#jumpBtns').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-jump]');
    if (!btn) return;
    stopLivePlayback();
    if (isClipWorkspace() && state.selectedClip?.timeline?.slots?.length) {
      const slots = state.selectedClip.timeline.slots;
      const idxMap = { hook: 0, body: Math.min(1, slots.length - 1), quote: Math.max(0, slots.length - 2), cta: slots.length - 1 };
      seekLiveFrame((slots[idxMap[btn.dataset.jump]]?.t0 || 0) + 0.3);
      return;
    }
    if (!state.timeline) return;
    const map = {
      hook: 0.8,
      body: (state.timeline.cards[0]?.t0 || 5) + 0.5,
      quote: state.timeline.quote.t0 + 0.6,
      cta: state.timeline.cta.t0 + 0.6,
    };
    seekLiveFrame(map[btn.dataset.jump] ?? 0);
  });

  // Global delegated jumps (Từ Tab 2 / Tab 3 nhảy thẳng vào Studio hoặc mở Hồ sơ)
  document.addEventListener('click', (e) => {
    const toStudio = e.target.closest('[data-jump-studio]');
    if (toStudio) {
      e.preventDefault();
      const id = toStudio.dataset.jumpStudio;
      state.studioScope = 'all';
      $('#studioBookScope').value = 'all';
      switchTab('studio');
      selectBookInStudio(id).catch((err) => showToast(`❌ ${err.message}`));
      return;
    }
    const openDos = e.target.closest('[data-open-dossier]');
    if (openDos) {
      e.preventDefault();
      openDossierDrawer(openDos.dataset.openDossier).catch((err) => showToast(`❌ ${err.message}`));
    }
  });

  // Catalog filters
  const reloadCat = async () => {
    const q = new URLSearchParams(state.catalogFilters).toString();
    const res = await api('GET', `/api/books?${q}`);
    state.catalogBooks = res.books;
    renderCatalogTab();
  };
  let sTimer;
  $('#searchBooks').addEventListener('input', (e) => {
    state.catalogFilters.q = e.target.value;
    clearTimeout(sTimer);
    sTimer = setTimeout(reloadCat, 150);
  });
  for (const [id, key] of [
    ['#filterPillar', 'pillar'],
    ['#filterPhase', 'phase'],
    ['#filterStatus', 'status'],
    ['#sortBooks', 'sort'],
  ]) {
    $(id).addEventListener('change', (e) => {
      state.catalogFilters[key] = e.target.value;
      reloadCat();
    });
  }

  // Quick update form
  $('#updateForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('POST', '/api/updates', { type: 'milestone', message: $('#updMessage').value });
      $('#updMessage').value = '';
      showToast('✍️ Đã lưu vào nhật ký');
      await refreshBackground();
    } catch (err) {
      showToast(`❌ ${err.message}`);
    }
  });

  // Dossier Drawer controls
  $('#btnCloseDrawer').addEventListener('click', closeDossierDrawer);
  $('#drawerBackdrop').addEventListener('click', closeDossierDrawer);
  $('#btnDrawerToStudio').addEventListener('click', () => {
    if (!state.drawerBook) return;
    const id = state.drawerBook.id;
    closeDossierDrawer();
    state.studioScope = 'all';
    $('#studioBookScope').value = 'all';
    switchTab('studio');
    selectBookInStudio(id).catch((err) => showToast(`❌ ${err.message}`));
  });
  $('#btnGenDossier').addEventListener('click', async () => {
    if (!state.drawerBook) return;
    const { template } = await api('POST', `/api/books/${encodeURIComponent(state.drawerBook.id)}/dossier/template`, {});
    $('#dossierEditor').value = template;
    showToast('✨ Đã tạo khung mẫu — bấm Lưu để ghi ra file');
  });
  $('#btnSaveDossier').addEventListener('click', async () => {
    if (!state.drawerBook) return;
    await api('PUT', `/api/books/${encodeURIComponent(state.drawerBook.id)}/dossier`, { content: $('#dossierEditor').value });
    $('#dossierMeta').textContent = `Đã lưu (${$('#dossierEditor').value.length} ký tự)`;
    showToast('💾 Đã lưu Hồ sơ trích lục (dossier.md)');
    await refreshBackground();
  });
  $('#drawerChecklist').addEventListener('change', async (e) => {
    const chk = e.target.closest('[data-check-key]');
    if (!chk || !state.drawerBook) return;
    await api('PATCH', `/api/books/${encodeURIComponent(state.drawerBook.id)}`, {
      checklist: { [chk.dataset.checkKey]: chk.checked },
    });
    chk.closest('.check-item')?.classList.toggle('done', chk.checked);
    await refreshBackground();
  });

  // Đổi nhanh Combo / Bố cục / Phong cách nét -> cập nhật Live Preview ngay lập tức (0.1s) và giữ nguyên mốc đang xem
  for (const selId of ['#stVisualCombo', '#stLayoutMode', '#stVisualStyle']) {
    $(selId).addEventListener('change', async () => {
      if (!state.selectedBook || !state.selectedEpId) return;
      try {
        await generateAndLoadLivePreview({
          saveFirst: true,
          preserveTime: state.currentTime,
          silentToast: selId === '#stVisualCombo',
        });
        if (selId === '#stVisualCombo') {
          showToast('🎨 Đã lưu Combo — bấm "✨ Tự ghép minh hoạ cả tập" nếu muốn đổi hình toàn bộ cảnh!');
        }
      } catch (err) {
        showToast(`❌ ${err.message}`);
      }
    });
  }

  // Nút 1 chạm: Tự dựng Hybrid cả tập (0 API key — chọn combo editorial-hybrid)
  const runAutoFillWithCombo = async (comboOverride = null) => {
    if (!state.selectedBook || !state.selectedEpId) return;
    if (comboOverride) $('#stVisualCombo').value = comboOverride;
    const btn = comboOverride === 'editorial-hybrid' ? $('#btnAutoHybrid') : $('#btnAutoFillVisuals');
    const otherBtn = comboOverride === 'editorial-hybrid' ? $('#btnAutoFillVisuals') : $('#btnAutoHybrid');
    btn.disabled = true;
    if (otherBtn) otherBtn.disabled = true;
    const orig = btn.textContent;
    btn.textContent = '⏳ Đang dựng...';
    try {
      const res = await api(
        'POST',
        `/api/books/${encodeURIComponent(state.selectedBook.id)}/episodes/${encodeURIComponent(state.selectedEpId)}/visuals/auto-fill`,
        {
          visualCombo: $('#stVisualCombo').value,
          layoutMode: $('#stLayoutMode').value,
          visualStyle: $('#stVisualStyle').value,
        },
      );
      state.slots = res.slots || [];
      state.mediaFiles = res.mediaFiles || state.mediaFiles || [];
      state.hasStoryboard = Boolean(res.hasStoryboard);
      renderStoryboard();
      timelineUI?.renderTimelineDock();
      const frame = $('#livePreviewFrame');
      await new Promise((resolve) => {
        frame.onload = () => { seekLiveFrame(0.9); resolve(); };
        frame.src = res.sceneUrl;
      });
      showToast(`✨ Đã dựng xong minh hoạ cho ${state.slots.length} cảnh (${$('#stVisualCombo').value})!`);
      await refreshBackground();
    } catch (err) {
      showToast(`❌ ${err.message}`);
    } finally {
      btn.disabled = false;
      if (otherBtn) otherBtn.disabled = false;
      btn.textContent = orig;
    }
  };

  $('#btnAutoFillVisuals').addEventListener('click', () => runAutoFillWithCombo(null));
  $('#btnAutoHybrid')?.addEventListener('click', () => runAutoFillWithCombo('editorial-hybrid'));

  $('#btnCopyHybridCmd')?.addEventListener('click', async () => {
    if (!state.selectedBook || !state.selectedEpId) return;
    const cmd = `Dùng skill book-hybrid-visuals vẽ bộ tranh đồng nhất và dựng Hybrid cho sách "${state.selectedBook.id}" tập "${state.selectedEpId}" (0 API key).`;
    try {
      await navigator.clipboard.writeText(cmd);
      showToast('📋 Đã chép lệnh vẽ tranh chuẩn! Dán vào Antigravity để vẽ bộ tranh đồng nhất 0 key.');
    } catch {
      window.prompt('Chép lệnh sau để dán vào Antigravity:', cmd);
    }
  });

  $('#btnResetStoryboard')?.addEventListener('click', async () => {
    if (!state.selectedBook || !state.selectedEpId) return;
    try {
      const res = await api(
        'POST',
        `/api/books/${encodeURIComponent(state.selectedBook.id)}/episodes/${encodeURIComponent(state.selectedEpId)}/storyboard/reset`,
        {},
      );
      state.slots = res.slots || [];
      state.hasStoryboard = false;
      renderStoryboard();
      timelineUI?.renderTimelineDock();
      const frame = $('#livePreviewFrame');
      await new Promise((resolve) => {
        frame.onload = () => { seekLiveFrame(0.9); resolve(); };
        frame.src = res.sceneUrl;
      });
      showToast('↺ Đã quay về chế độ tách câu mặc định');
    } catch (err) {
      showToast(`❌ ${err.message}`);
    }
  });

  // --- TRÌNH SOẠN FORM TRỰC QUAN CHO TAB KHUÔN HYBRID (5 INFOGRAPHIC + TRANH EDITORIAL) ---
  const HYBRID_KINDS = new Set(['split-compare', 'collage-reveal', 'timeline-bridge', 'book-highlight', 'book-anchor-cta', 'story-illustration']);

  const buildMediaOptionsHtml = (selectedPath = '') => {
    const files = state.mediaFiles || [];
    const opts = ['<option value="">— Không dùng ảnh (chỉ biểu tượng/chữ) —</option>'];
    for (const f of files) {
      const sel = f.localPath === selectedPath ? ' selected' : '';
      opts.push(`<option value="${esc(f.localPath)}"${sel}>${esc(f.file)}</option>`);
    }
    return opts.join('');
  };

  const renderHybridEditorFields = (kind, currentVisual, slotObj) => {
    const box = $('#vpHybridFields');
    if (!box) return;
    const book = state.selectedBook || {};
    const pl = currentVisual && currentVisual.kind === kind ? (currentVisual.payload || {}) : {};
    const slotText = slotObj?.text || '';

    if (kind === 'split-compare') {
      const L = pl.left || {};
      const R = pl.right || {};
      box.innerHTML = `
        <label>Tiêu đề bảng so sánh
          <input id="hfTitle" type="text" value="${esc(pl.title || 'Hai Mặt Cần Nhìn Rõ')}" />
        </label>
        <div class="form-row-2">
          <div class="hf-box">
            <div class="hf-box-head">✅ Vế 1 (Xanh · Cần giữ / Điểm mạnh)</div>
            <label>Nhãn nhỏ <input id="hfLBadge" type="text" value="${esc(L.badge || 'KHEN THẲNG · CẦN GIỮ')}" /></label>
            <label>Đầu đề <input id="hfLHead" type="text" value="${esc(L.heading || 'Nếp đẹp đáng giữ')}" /></label>
            <label>Chi tiết (mỗi dòng 1 ý) <textarea id="hfLItems" rows="2">${esc((L.items || [slotText.slice(0, 60)]).join('\n'))}</textarea></label>
          </div>
          <div class="hf-box">
            <div class="hf-box-head">❌ Vế 2 (Đỏ · Cần bỏ / Mặt trái)</div>
            <label>Nhãn nhỏ <input id="hfRBadge" type="text" value="${esc(R.badge || 'CHÊ THẲNG · CẦN BỎ')}" /></label>
            <label>Đầu đề <input id="hfRHead" type="text" value="${esc(R.heading || 'Thói quen cần bỏ')}" /></label>
            <label>Chi tiết (mỗi dòng 1 ý) <textarea id="hfRItems" rows="2">${esc((R.items || ['Lối cũ rườm rà, kém hiệu quả']).join('\n'))}</textarea></label>
            <div class="form-row-2">
              <label style="display:flex;align-items:center;gap:6px;flex-direction:row"><input id="hfRStrike" type="checkbox" ${R.strike !== false ? 'checked' : ''} /> Gạch chéo đỏ</label>
              <label>Con dấu <input id="hfRStamp" type="text" value="${esc(R.stamp ?? 'NÊN BỎ')}" /></label>
            </div>
          </div>
        </div>
        <label>Thời điểm bật Vế 2 (0.2 = sớm · 0.5 = giữa cảnh): <strong id="hfRevVal">${Number(pl.revealAt ?? 0.48).toFixed(2)}</strong>
          <input id="hfRevealAt" type="range" min="0.15" max="0.75" step="0.02" value="${Number(pl.revealAt ?? 0.48)}" />
        </label>`;
      $('#hfRevealAt')?.addEventListener('input', (e) => { $('#hfRevVal').textContent = Number(e.target.value).toFixed(2); });
      return;
    }

    if (kind === 'collage-reveal') {
      const defaults = [
        { label: 'Điểm 1', sub: 'Chi tiết mở đầu', localPath: state.mediaFiles[0]?.localPath || '', at: 0.0 },
        { label: 'Điểm 2', sub: 'Chi tiết tiếp theo', localPath: state.mediaFiles[1]?.localPath || '', at: 0.16 },
        { label: 'Điểm 3', sub: 'Chi tiết thứ ba', localPath: state.mediaFiles[2]?.localPath || '', at: 0.34 },
        { label: 'Điểm 4', sub: 'Chi tiết chốt', localPath: state.mediaFiles[3]?.localPath || '', at: 0.52 },
      ];
      const items = Array.isArray(pl.items) && pl.items.length ? pl.items : defaults;
      const rows = [0, 1, 2, 3]
        .map((i) => {
          const it = items[i] || { label: '', sub: '', localPath: '', at: i * 0.18 };
          return `<div class="hf-box">
            <div class="hf-box-head">Thẻ Polaroid #${i + 1} (để trống Nhãn nếu chỉ muốn dùng 3 thẻ)</div>
            <div class="form-row-2">
              <label>Nhãn chính <input class="hf-col-label" data-idx="${i}" type="text" value="${esc(it.label || '')}" /></label>
              <label>Phụ đề ngắn <input class="hf-col-sub" data-idx="${i}" type="text" value="${esc(it.sub || '')}" /></label>
            </div>
            <div class="form-row-2">
              <label>Ảnh trong thẻ <select class="hf-col-img" data-idx="${i}">${buildMediaOptionsHtml(it.localPath || '')}</select></label>
              <label>Mốc bật (0..0.8) <input class="hf-col-at" data-idx="${i}" type="number" min="0" max="0.85" step="0.02" value="${Number(it.at ?? i * 0.16)}" /></label>
            </div>
          </div>`;
        })
        .join('');
      box.innerHTML = `<label>Tiêu đề bảng Polaroid <input id="hfTitle" type="text" value="${esc(pl.title || 'Những Điểm Nổi Bật')}" /></label>${rows}`;
      return;
    }

    if (kind === 'timeline-bridge') {
      const F = pl.from || {};
      const T = pl.to || {};
      box.innerHTML = `
        <div class="form-row-2">
          <label>Tiêu đề chung <input id="hfTitle" type="text" value="${esc(pl.title || 'Vẫn Còn Nguyên Giá Trị')}" /></label>
          <label>Nhãn cầu nối giữa <input id="hfBridge" type="text" value="${esc(pl.bridgeLabel || 'HƠN 100 NĂM VẪN ĐÚNG')}" /></label>
        </div>
        <div class="form-row-2">
          <div class="hf-box">
            <div class="hf-box-head">🕰️ Mốc đầu (Quá khứ / Bước 1)</div>
            <label>Năm / Mốc <input id="hfFYear" type="text" value="${esc(F.year || '1915')}" /></label>
            <label>Tiêu đề <input id="hfFTitle" type="text" value="${esc(F.title || book.title || '')}" /></label>
            <label>Phụ đề <input id="hfFSub" type="text" value="${esc(F.sub || slotText.slice(0, 65))}" /></label>
            <label>Ảnh thumbnail <select id="hfFImg">${buildMediaOptionsHtml(F.localPath || '')}</select></label>
          </div>
          <div class="hf-box">
            <div class="hf-box-head">⚡ Mốc sau (Hôm nay / Kết quả)</div>
            <label>Năm / Mốc <input id="hfTYear" type="text" value="${esc(T.year || 'HÔM NAY')}" /></label>
            <label>Tiêu đề <input id="hfTTitle" type="text" value="${esc(T.title || 'Chuyện ta đang bàn hôm nay')}" /></label>
            <label>Phụ đề <input id="hfTSub" type="text" value="${esc(T.sub || 'Ứng dụng trực tiếp vào đời sống hiện đại')}" /></label>
            <label>Ảnh thumbnail <select id="hfTImg">${buildMediaOptionsHtml(T.localPath || '')}</select></label>
          </div>
        </div>`;
      return;
    }

    if (kind === 'book-highlight') {
      box.innerHTML = `
        <div class="form-row-2">
          <label>Tiêu đề chương / sách <input id="hfChapter" type="text" value="${esc(pl.chapter || (book.title || '').toUpperCase())}" /></label>
          <label>Nhãn góc trang <input id="hfPageLbl" type="text" value="${esc(pl.pageLabel || 'TRÍCH DẪN')}" /></label>
        </div>
        <label>Câu trích dẫn chính <textarea id="hfQuote" rows="2">${esc(pl.quote || slotText)}</textarea></label>
        <label>Cụm từ tô bút dạ quang vàng (ngăn cách bằng dấu |)
          <input id="hfHighlights" type="text" value="${esc((pl.highlights || []).join(' | '))}" placeholder="vd: Hiểu nếp xưa | giữ điều hay | bỏ điều dở" />
        </label>
        <div class="form-row-2">
          <label>Dòng nguồn cuối trang <input id="hfSource" type="text" value="${esc(pl.source || `${book.title || ''} · ${book.author || ''}`)}" /></label>
          <label>Chữ trong dấu tròn <input id="hfSeal" type="text" value="${esc(pl.sealText || 'SÁCH')}" /></label>
        </div>`;
      return;
    }

    if (kind === 'book-anchor-cta') {
      box.innerHTML = `
        <div class="form-row-2">
          <label>Tên trên bìa sách 3D <input id="hfBookTitle" type="text" value="${esc(pl.bookTitle || book.title || '')}" /></label>
          <label>Tác giả trên bìa <input id="hfBookAuthor" type="text" value="${esc(pl.bookAuthor || book.author || '')}" /></label>
        </div>
        <label>Ảnh minh hoạ mặt bìa sách <select id="hfCoverImg">${buildMediaOptionsHtml(pl.coverImage || state.mediaFiles[0]?.localPath || '')}</select></label>
        <label>Câu hỏi kích bình luận <input id="hfQuestion" type="text" value="${esc(pl.question || slotText)}" /></label>
        <label>Chữ trên nút hành động <input id="hfAction" type="text" value="${esc(pl.actionLabel || 'LƯU LẠI & BÌNH LUẬN')}" /></label>`;
      return;
    }

    // story-illustration: chọn ảnh sẵn trong thư mục scene/media/ của tập + nhãn callout
    const curPath = currentVisual?.localPath || state.mediaFiles[0]?.localPath || '';
    const strip = (state.mediaFiles || []).length
      ? `<div class="hf-media-strip">${state.mediaFiles
          .map(
            (f) => `<div class="hf-media-opt${f.localPath === curPath ? ' selected' : ''}" data-hf-media="${esc(f.localPath)}">
              <img src="${esc(f.url)}?v=${Date.now()}" alt="${esc(f.file)}" />
              <span>${esc(f.file)}</span>
            </div>`,
          )
          .join('')}</div>`
      : '<p class="muted">Chưa có ảnh cục bộ trong tập này — bạn hãy dùng tab <strong>✨ AI Vẽ</strong>, <strong>📁 Tải ảnh</strong>, hoặc bấm <strong>📋 Lệnh vẽ tranh</strong>.</p>';
    box.innerHTML = `
      <label>Chọn ảnh đã có trong tập này
        <input id="hfImgPath" type="hidden" value="${esc(curPath)}" />
      </label>
      ${strip}
      <div class="form-row-2">
        <label>Nhãn góc ảnh (Callout — tuỳ chọn)
          <input id="hfCallout" type="text" value="${esc(currentVisual?.callout || '')}" placeholder="vd: 1915 · Phan Kế Bính" />
        </label>
        <label style="display:flex;align-items:center;gap:8px;flex-direction:row;margin-top:20px">
          <input id="hfPaperFilter" type="checkbox" ${currentVisual?.paperFilter !== false ? 'checked' : ''} /> Hòa màu giấy dó ấm
        </label>
      </div>`;
    box.querySelectorAll('[data-hf-media]').forEach((el) => {
      el.addEventListener('click', () => {
        box.querySelectorAll('[data-hf-media]').forEach((x) => x.classList.remove('selected'));
        el.classList.add('selected');
        $('#hfImgPath').value = el.dataset.hfMedia;
      });
    });
  };

  const readHybridAssetFromForm = () => {
    const kind = $('#vpHybridKind').value;
    const badgeLabel = $('#vpHybridBadge').value.trim();

    if (kind === 'split-compare') {
      const splitLines = (v) => String(v || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      return {
        kind,
        source: 'editorial-hybrid',
        badgeLabel: badgeLabel || undefined,
        caption: `So sánh: ${$('#hfTitle')?.value?.trim() || '2 vế'}`,
        payload: {
          title: $('#hfTitle')?.value?.trim() || '',
          revealAt: Number($('#hfRevealAt')?.value) || 0.48,
          left: {
            tone: 'good',
            badge: $('#hfLBadge')?.value?.trim() || '',
            heading: $('#hfLHead')?.value?.trim() || '',
            items: splitLines($('#hfLItems')?.value),
          },
          right: {
            tone: 'bad',
            badge: $('#hfRBadge')?.value?.trim() || '',
            heading: $('#hfRHead')?.value?.trim() || '',
            items: splitLines($('#hfRItems')?.value),
            strike: Boolean($('#hfRStrike')?.checked),
            stamp: $('#hfRStamp')?.value?.trim() || '',
          },
        },
      };
    }

    if (kind === 'collage-reveal') {
      const rots = [-2.4, 2.0, -1.8, 2.2];
      const icons = ['wedding', 'altar', 'village', 'betel'];
      const items = [0, 1, 2, 3]
        .map((i) => ({
          label: $(`.hf-col-label[data-idx="${i}"]`)?.value?.trim() || '',
          sub: $(`.hf-col-sub[data-idx="${i}"]`)?.value?.trim() || '',
          localPath: $(`.hf-col-img[data-idx="${i}"]`)?.value || '',
          icon: icons[i],
          rotate: rots[i],
          at: Number($(`.hf-col-at[data-idx="${i}"]`)?.value) || 0,
        }))
        .filter((it) => it.label);
      return {
        kind,
        source: 'editorial-hybrid',
        badgeLabel: badgeLabel || undefined,
        caption: `Bảng dán ${items.length} Polaroid`,
        payload: { title: $('#hfTitle')?.value?.trim() || '', items },
      };
    }

    if (kind === 'timeline-bridge') {
      return {
        kind,
        source: 'editorial-hybrid',
        badgeLabel: badgeLabel || undefined,
        caption: `${$('#hfFYear')?.value?.trim() || 'Xưa'} → ${$('#hfTYear')?.value?.trim() || 'Nay'}`,
        payload: {
          title: $('#hfTitle')?.value?.trim() || '',
          bridgeLabel: $('#hfBridge')?.value?.trim() || '',
          from: {
            year: $('#hfFYear')?.value?.trim() || '',
            title: $('#hfFTitle')?.value?.trim() || '',
            sub: $('#hfFSub')?.value?.trim() || '',
            localPath: $('#hfFImg')?.value || '',
          },
          to: {
            year: $('#hfTYear')?.value?.trim() || '',
            title: $('#hfTTitle')?.value?.trim() || '',
            sub: $('#hfTSub')?.value?.trim() || '',
            localPath: $('#hfTImg')?.value || '',
          },
        },
      };
    }

    if (kind === 'book-highlight') {
      const highlights = String($('#hfHighlights')?.value || '')
        .split('|')
        .map((s) => s.trim())
        .filter(Boolean);
      return {
        kind,
        source: 'editorial-hybrid',
        badgeLabel: badgeLabel || undefined,
        caption: 'Trang sách tô dạ quang',
        payload: {
          chapter: $('#hfChapter')?.value?.trim() || '',
          pageLabel: $('#hfPageLbl')?.value?.trim() || '',
          quote: $('#hfQuote')?.value?.trim() || '',
          highlights,
          source: $('#hfSource')?.value?.trim() || '',
          sealText: $('#hfSeal')?.value?.trim() || 'SÁCH',
        },
      };
    }

    if (kind === 'book-anchor-cta') {
      return {
        kind,
        source: 'editorial-hybrid',
        badgeLabel: badgeLabel || undefined,
        caption: `Bìa 3D ${$('#hfBookTitle')?.value?.trim() || ''}`,
        payload: {
          coverImage: $('#hfCoverImg')?.value || '',
          bookTitle: $('#hfBookTitle')?.value?.trim() || '',
          bookAuthor: $('#hfBookAuthor')?.value?.trim() || '',
          question: $('#hfQuestion')?.value?.trim() || '',
          actionLabel: $('#hfAction')?.value?.trim() || 'LƯU LẠI & BÌNH LUẬN',
        },
      };
    }

    const localPath = $('#hfImgPath')?.value?.trim() || '';
    if (!localPath) throw new Error('Hãy chọn 1 ảnh có sẵn trong tập (hoặc dùng tab AI Vẽ / Tải ảnh).');
    return {
      kind: 'story-illustration',
      source: 'ai-hybrid',
      localPath,
      badgeLabel: badgeLabel || undefined,
      caption: $('#hfCallout')?.value?.trim() || 'Tranh minh hoạ Editorial',
      callout: $('#hfCallout')?.value?.trim() || '',
      paperFilter: Boolean($('#hfPaperFilter')?.checked),
      showSource: false,
    };
  };

  $('#vpHybridKind')?.addEventListener('change', () => {
    renderHybridEditorFields($('#vpHybridKind').value, state.activeVisualSlot?.visual, state.activeVisualSlot);
  });

  $('#btnApplyHybrid')?.addEventListener('click', async () => {
    try {
      const asset = readHybridAssetFromForm();
      await applyVisualFromModal(asset);
    } catch (err) {
      showToast(`❌ ${err.message}`);
    }
  });

  // Bấm thẻ Storyboard (tua preview) hoặc bấm nút "🎨 Đổi hình" (mở Modal 4 tab)
  const switchVpTab = (tab) => {
    state.vpTab = tab;
    $$('#vpTabs .vp-tab').forEach((b) => b.classList.toggle('active', b.dataset.vptab === tab));
    $$('#visualModal .vpanel').forEach((p) => p.classList.toggle('active', p.id === `vpanel-${tab}`));
    if (tab === 'sketch') loadSketchResults();
    if (tab === 'wikimedia' && !$('#vpWmGrid').children.length) loadWmResults({ category: state.options?.wikimediaPresets?.[0]?.category || '' });
  };

  const renderVpItems = (containerSel, items) => {
    state.vpLastItems = items;
    const el = $(containerSel);
    if (!items.length) {
      el.innerHTML = '<p class="muted">Không tìm thấy hình phù hợp — thử từ khoá khác nhé!</p>';
      return;
    }
    el.innerHTML = items
      .map(
        (it, idx) => `
        <div class="vp-item" data-vp-pick="${idx}">
          <div class="vp-item-preview">
            ${it.svgContent ? it.svgContent : `<img src="${esc(it.thumbUrl || it.fullUrl)}" alt="${esc(it.title)}" loading="lazy" />`}
          </div>
          <div class="vp-item-title">${esc(it.title)}</div>
          <div class="muted" style="font-size:11px">${esc(it.license || it.source)}</div>
        </div>`,
      )
      .join('');
  };

  const loadSketchResults = async () => {
    const source = $('#vpSketchSource').value;
    const q = $('#vpSketchQuery').value.trim();
    $('#vpSketchGrid').innerHTML = '<p class="muted">Đang tải phác thảo vẽ tay...</p>';
    try {
      const params = new URLSearchParams({ source, q, pillar: state.selectedBook?.pillarId || '', limit: '14' });
      const res = await api('GET', `/api/visuals/search?${params.toString()}`);
      renderVpItems('#vpSketchGrid', res.items || []);
    } catch (err) {
      $('#vpSketchGrid').innerHTML = `<p class="muted">❌ ${esc(err.message)}</p>`;
    }
  };

  const loadWmResults = async ({ query = '', category = '' } = {}) => {
    $('#vpWmGrid').innerHTML = '<p class="muted">Đang tìm tranh cổ trên Wikimedia Commons...</p>';
    try {
      const params = new URLSearchParams({ source: 'wikimedia', q: query, category, limit: '12' });
      const res = await api('GET', `/api/visuals/search?${params.toString()}`);
      renderVpItems('#vpWmGrid', res.items || []);
    } catch (err) {
      $('#vpWmGrid').innerHTML = `<p class="muted">❌ ${esc(err.message)}</p>`;
    }
  };

  const applyVisualFromModal = async (asset) => {
    if (!state.selectedBook || !state.selectedEpId || !state.activeVisualSlot) return;
    try {
      const res = await api(
        'POST',
        `/api/books/${encodeURIComponent(state.selectedBook.id)}/episodes/${encodeURIComponent(state.selectedEpId)}/visuals/select`,
        { slot: state.activeVisualSlot.slot, asset, badgeLabel: asset?.badgeLabel },
      );
      state.slots = res.slots || [];
      state.mediaFiles = res.mediaFiles || state.mediaFiles || [];
      renderStoryboard();
      const targetTime = (state.activeVisualSlot.t0 || 0) + 0.9;
      closeVisualModal();
      const frame = $('#livePreviewFrame');
      await new Promise((resolve) => {
        frame.onload = () => { seekLiveFrame(targetTime); resolve(); };
        frame.src = res.sceneUrl;
      });
      showToast(`✅ Đã gắn minh hoạ cho cảnh "${state.activeVisualSlot.label}"!`);
    } catch (err) {
      showToast(`❌ ${err.message}`);
    }
  };

  const openVisualModal = (slotId) => {
    const slotObj = state.slots.find((s) => s.slot === slotId);
    if (!slotObj) return;
    state.activeVisualSlot = slotObj;
    $('#vpSlotKicker').textContent = `Cảnh ${slotObj.label} (${slotObj.t0.toFixed(1)}s – ${slotObj.t1.toFixed(1)}s)`;
    $('#vpSlotTitle').textContent = `Chọn hình minh hoạ cho: ${slotObj.label}`;
    $('#vpSlotText').textContent = slotObj.text;
    $('#vpAiPrompt').value = slotObj.suggestedPrompt || '';
    $('#vpAiStyle').value = $('#stVisualStyle').value || 'ink-watercolor';
    if ($('#vpAiCallout')) $('#vpAiCallout').value = slotObj.visual?.callout || '';
    $('#vpSketchQuery').value = '';
    $('#vpWmQuery').value = '';

    // Đổ dữ liệu sẵn vào Tab Khuôn Hybrid
    const curKind = slotObj.visual?.kind;
    const defaultKind = HYBRID_KINDS.has(curKind)
      ? curKind
      : slotObj.slot === 'quote'
        ? 'book-highlight'
        : slotObj.slot === 'cta'
          ? 'book-anchor-cta'
          : slotObj.slot === 'hook' && state.mediaFiles?.length
            ? 'story-illustration'
            : 'split-compare';
    if ($('#vpHybridKind')) $('#vpHybridKind').value = defaultKind;
    if ($('#vpHybridBadge')) $('#vpHybridBadge').value = slotObj.badgeLabel || slotObj.visual?.badgeLabel || '';
    renderHybridEditorFields(defaultKind, slotObj.visual, slotObj);

    $('#visualModalBackdrop').classList.remove('hidden');
    $('#visualModal').classList.remove('hidden');
    switchVpTab(HYBRID_KINDS.has(curKind) || $('#stVisualCombo')?.value === 'editorial-hybrid' ? 'hybrid' : 'sketch');
  };

  const closeVisualModal = () => {
    $('#visualModalBackdrop').classList.add('hidden');
    $('#visualModal').classList.add('hidden');
  };

  $('#storyboardGrid').addEventListener('click', (e) => {
    const pickBtn = e.target.closest('.btn-pick-visual');
    if (pickBtn) {
      e.stopPropagation();
      openVisualModal(pickBtn.dataset.pickSlot);
      return;
    }
    const card = e.target.closest('.sb-card');
    if (card) {
      stopLivePlayback();
      switchPreviewMode('live');
      seekLiveFrame(Number(card.dataset.sbTime) + 0.9);
    }
  });

  $('#btnCloseVisualModal').addEventListener('click', closeVisualModal);
  $('#visualModalBackdrop').addEventListener('click', closeVisualModal);
  $('#vpTabs').addEventListener('click', (e) => {
    const btn = e.target.closest('.vp-tab');
    if (btn) switchVpTab(btn.dataset.vptab);
  });
  $('#vpSketchSource').addEventListener('change', loadSketchResults);
  $('#btnSearchSketch').addEventListener('click', loadSketchResults);
  $('#vpSketchQuery').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); loadSketchResults(); } });
  $('#btnSearchWm').addEventListener('click', () => loadWmResults({ query: $('#vpWmQuery').value.trim() }));
  $('#vpWmQuery').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); loadWmResults({ query: $('#vpWmQuery').value.trim() }); } });
  $('#vpWmPresets').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-wm-cat]');
    if (btn) loadWmResults({ category: btn.dataset.wmCat });
  });
  $('#visualModal').addEventListener('click', (e) => {
    const item = e.target.closest('[data-vp-pick]');
    if (!item) return;
    const picked = state.vpLastItems[Number(item.dataset.vpPick)];
    if (picked) applyVisualFromModal(picked);
  });

  // Tab AI Sketch trong Modal
  $('#btnRunAiSketch').addEventListener('click', async () => {
    if (!state.selectedBook || !state.selectedEpId || !state.activeVisualSlot) return;
    const btn = $('#btnRunAiSketch');
    btn.disabled = true;
    $('#vpAiStatus').textContent = '⏳ Đang vẽ tranh phác thảo AI và lưu cục bộ...';
    try {
      const res = await api(
        'POST',
        `/api/books/${encodeURIComponent(state.selectedBook.id)}/episodes/${encodeURIComponent(state.selectedEpId)}/visuals/generate-ai`,
        {
          slot: state.activeVisualSlot.slot,
          prompt: $('#vpAiPrompt').value.trim(),
          provider: $('#vpAiProvider').value,
          style: $('#vpAiStyle').value,
          callout: $('#vpAiCallout')?.value?.trim() || '',
        },
      );
      state.slots = res.slots || [];
      state.mediaFiles = res.mediaFiles || state.mediaFiles || [];
      renderStoryboard();
      const targetTime = (state.activeVisualSlot.t0 || 0) + 0.9;
      closeVisualModal();
      const frame = $('#livePreviewFrame');
      await new Promise((resolve) => {
        frame.onload = () => { seekLiveFrame(targetTime); resolve(); };
        frame.src = res.sceneUrl;
      });
      showToast('✨ Đã vẽ & áp dụng tranh phác thảo AI!');
    } catch (err) {
      $('#vpAiStatus').textContent = `❌ ${err.message}`;
      showToast(`❌ ${err.message}`);
    } finally {
      btn.disabled = false;
    }
  });

  // Tab Upload ảnh từ máy
  $('#vpUploadInput').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      applyVisualFromModal({ dataUrl: reader.result, title: file.name });
      e.target.value = '';
    };
    reader.readAsDataURL(file);
  });

  // Modal Cài đặt Giọng đọc (VieNeu / ElevenLabs / Gemini TTS)
  const openVoiceModal = async () => {
    try {
      const vs = await api('GET', '/api/voice-settings');
      $('#vieneuStatusBanner').innerHTML = vs.vieneuInstalled
        ? '<span class="badge badge-pd">✅ Đã sẵn sàng</span> &nbsp; <strong>VieNeu-TTS v3 Turbo (Local · 0 đồng)</strong> đã cài xong trên máy — chọn trực tiếp 13 giọng Bắc/Trung/Nam trong menu Giọng đọc!'
        : '<span class="badge badge-verify">Chưa cài</span> &nbsp; Chưa tìm thấy <code>.venv-tts</code> (VieNeu Local).';
      $('#elKeyBadge').textContent = vs.hasElevenlabsKey ? '✅ Đã lưu' : 'Chưa đặt';
      $('#elKeyBadge').className = `badge ${vs.hasElevenlabsKey ? 'badge-pd' : 'badge-neutral'}`;
      $('#gmKeyBadge').textContent = vs.hasGeminiKey ? '✅ Đã lưu' : 'Chưa đặt';
      $('#gmKeyBadge').className = `badge ${vs.hasGeminiKey ? 'badge-pd' : 'badge-neutral'}`;
      $('#vsElKey').value = '';
      $('#vsGmKey').value = '';
      $('#vsElVoice').value = vs.elevenlabsVoiceId || '';
      $('#vsGmPrompt').value = vs.geminiStylePrompt || '';
      if ($('#vsBasaHost')) $('#vsBasaHost').value = vs.basattsHostUrl || 'http://localhost:7860';
      if ($('#vsVoicePreset')) $('#vsVoicePreset').value = vs.voicePreset || 'expressive';
      if ($('#vsVoiceSpeed')) {
        const sp = Number(vs.voiceSpeed) || 1.02;
        $('#vsVoiceSpeed').value = String(sp);
        if ($('#vsVoiceSpeedVal')) $('#vsVoiceSpeedVal').textContent = `${sp.toFixed(2)}x`;
      }
      if ($('#basaHostBadge')) {
        $('#basaHostBadge').textContent = 'Chưa kiểm tra';
        $('#basaHostBadge').className = 'badge badge-neutral';
      }
      $('#voiceModalBackdrop').classList.remove('hidden');
      $('#voiceModal').classList.remove('hidden');
    } catch (err) {
      showToast(`❌ ${err.message}`);
    }
  };
  const closeVoiceModal = () => {
    $('#voiceModalBackdrop').classList.add('hidden');
    $('#voiceModal').classList.add('hidden');
  };
  $('#btnVoiceSettings').addEventListener('click', openVoiceModal);
  $('#btnCloseVoiceModal').addEventListener('click', closeVoiceModal);
  $('#btnCloseVoiceModal2').addEventListener('click', closeVoiceModal);
  $('#voiceModalBackdrop').addEventListener('click', closeVoiceModal);
  $('#vsVoiceSpeed')?.addEventListener('input', (e) => {
    if ($('#vsVoiceSpeedVal')) $('#vsVoiceSpeedVal').textContent = `${Number(e.target.value).toFixed(2)}x`;
  });
  $('#btnCheckBasaHost')?.addEventListener('click', async () => {
    const host = ($('#vsBasaHost')?.value || '').trim();
    const badge = $('#basaHostBadge');
    if (badge) { badge.textContent = 'Đang kiểm tra...'; badge.className = 'badge badge-neutral'; }
    try {
      const r = await api('GET', `/api/voice-settings/basatts-health?host=${encodeURIComponent(host)}`);
      if (r.online) {
        if (badge) { badge.textContent = `✅ Online (${r.voices?.length || 0} giọng)`; badge.className = 'badge badge-pd'; }
        showToast(`✅ Kết nối BaSaTTS PC Host thành công (${r.voices?.length || 0} giọng sẵn sàng)`);
      } else {
        if (badge) { badge.textContent = 'Offline (dùng VieNeu Local)'; badge.className = 'badge badge-verify'; }
        showToast('⚠️ PC Host BaSaTTS đang Offline — hệ thống sẽ tự dùng VieNeu Local trên máy');
      }
    } catch (err) {
      if (badge) { badge.textContent = 'Offline'; badge.className = 'badge badge-verify'; }
      showToast(`⚠️ ${err.message}`);
    }
  });
  $('#voiceSettingsForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('PUT', '/api/voice-settings', {
        basattsHostUrl: $('#vsBasaHost')?.value || 'http://localhost:7860',
        voicePreset: $('#vsVoicePreset')?.value || 'expressive',
        voiceSpeed: Number($('#vsVoiceSpeed')?.value || 1.02),
        elevenlabsApiKey: $('#vsElKey').value,
        elevenlabsVoiceId: $('#vsElVoice').value,
        geminiApiKey: $('#vsGmKey').value,
        geminiStylePrompt: $('#vsGmPrompt').value,
      });
      state.audioDirty = true;
      showToast('💾 Đã lưu cấu hình Engine Giọng đọc!');
      closeVoiceModal();
    } catch (err) {
      showToast(`❌ ${err.message}`);
    }
  });

  // Sync catalog
  $('#btnSync').addEventListener('click', async () => {
    $('#btnSync').disabled = true;
    try {
      const r = await api('POST', '/api/catalog/sync', {});
      showToast(`🔄 Đã đồng bộ ${r.total} đầu sách`);
      await refreshBackground();
    } catch (err) {
      showToast(`❌ ${err.message}`);
    } finally {
      $('#btnSync').disabled = false;
    }
  });
}

// ---------- KHỞI TẠO MODULE TIMELINE, SỬA TRỰC TIẾP 9:16, ĐA KÊNH & CAPCUT ----------
function initExtendedModules() {
  realVideoUI = createRealVideoWorkspace({
    state,
    api,
    showToast,
    stopLivePlayback,
    switchPreviewMode,
    applyRenderJobUI,
    onDirectEditDisable: () => timelineUI?.setDirectEditMode(false),
  });

  channelsUI = createChannelsAndCapCut({
    state,
    api,
    showToast,
    seekLiveFrame,
    stopLivePlayback,
    startLivePlayback,
    switchPreviewMode,
    applyRenderJobUI,
    onTimelineRefresh: () => timelineUI?.renderTimelineDock(),
    onDirectEditDisable: () => timelineUI?.setDirectEditMode(false),
    onBackToBooks: async () => {
      if (state.selectedBookId) {
        await loadSelectedEpisodeIntoEditor();
      }
    },
    onEnterReal: async () => {
      await realVideoUI?.enterWorkspace();
    },
  });

  timelineUI = createTimelineAndDirectEdit({
    state,
    api,
    showToast,
    seekLiveFrame,
    stopLivePlayback,
    switchPreviewMode,
    onBookTimelineCommitted: async (timelineOverrides) => {
      try {
        state.audioDirty = true;
        await generateAndLoadLivePreview({
          saveFirst: false,
          extraPayload: { timelineOverrides },
          preserveTime: state.currentTime,
        });
        showToast('🎞️ Đã cập nhật nhịp Timeline!');
      } catch (err) {
        showToast(`❌ ${err.message}`);
      }
    },
    onBookAutoFit: async () => {
      if (!state.selectedBook || !state.selectedEpId) return;
      try {
        const res = await api(
          'POST',
          `/api/books/${encodeURIComponent(state.selectedBook.id)}/episodes/${encodeURIComponent(state.selectedEpId)}/timeline/autofit`,
          { voiceMeta: state.audioMeta?.voice || [] },
        );
        state.timeline = res.timeline;
        state.slots = res.slots || [];
        state.duration = res.timeline.durationS;
        state.audioDirty = true;
        $('#stDuration').value = res.timeline.durationS;
        $('#liveScrubber').max = String(state.duration);
        renderStoryboard();
        timelineUI.renderTimelineDock();
        const frame = $('#livePreviewFrame');
        await new Promise((resolve) => {
          frame.onload = () => { seekLiveFrame(0.8); resolve(); };
          frame.src = res.sceneUrl;
        });
        showToast(`⚡ Đã tự giãn Timeline (${res.timeline.durationS}s) chống chồng câu!`);
      } catch (err) {
        showToast(`❌ ${err.message}`);
      }
    },
    onBookResetTimeline: async () => {
      try {
        state.audioDirty = true;
        await generateAndLoadLivePreview({
          saveFirst: false,
          extraPayload: { timelineOverrides: null },
          preserveTime: state.currentTime,
        });
        showToast('↺ Đã đặt lại Timeline về nhịp chia mặc định');
      } catch (err) {
        showToast(`❌ ${err.message}`);
      }
    },
    onBookInlineTextSaved: async (slotId, nextText) => {
      if (slotId === 'hook') {
        $('#stHook').value = nextText;
      } else if (slotId === 'quote') {
        $('#stQuote').value = nextText;
      } else if (slotId === 'cta') {
        $('#stCta').value = nextText;
      } else if (slotId.startsWith('card-') && state.timeline?.cards?.length) {
        const cardIdx = Number(slotId.replace('card-', '')) - 1;
        const lines = state.timeline.cards.map((c, i) => (i === cardIdx ? nextText : c.text));
        $('#stScript').value = lines.join(' ');
      }
      state.audioDirty = true;
      try {
        await generateAndLoadLivePreview({ saveFirst: true, preserveTime: state.currentTime });
        showToast('✏️ Đã lưu chữ sửa trực tiếp trên khung 9:16!');
      } catch (err) {
        showToast(`❌ ${err.message}`);
      }
    },
    onBookCropCommitted: async (slotId, crop, captionLayout) => {
      if (!state.selectedBook || !state.selectedEpId) return;
      try {
        await api(
          'PATCH',
          `/api/books/${encodeURIComponent(state.selectedBook.id)}/episodes/${encodeURIComponent(state.selectedEpId)}/visuals/${encodeURIComponent(slotId)}/crop`,
          { crop, ...(captionLayout ? { captionLayout } : {}) },
        );
      } catch (err) {
        showToast(`❌ Không lưu được crop: ${err.message}`);
      }
    },
    onClipVoiceLineMoved: (idx, newT) => channelsUI?.onVoiceLineMoved(idx, newT),
    onClipAutoFit: () => channelsUI?.onAutoFit(),
  });
}

// ---------- BOOT ----------
initTheme();
initExtendedModules();
bindEvents();
initSSE();
bootstrap().catch((err) => showToast(`❌ Lỗi tải dữ liệu: ${err.message}`));

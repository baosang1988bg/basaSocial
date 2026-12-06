// Book Studio Web UI — Màn hình Studio Tạo & Preview Video 9:16 trực tiếp (0 dependency).
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const state = {
  tab: 'studio',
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
      if (job.epId === state.selectedEpId) {
        applyRenderJobUI(job);
        if (job.state === 'done') {
          showToast('🎬 Render xong MP4! Đã bật sẵn video để bạn xem.');
          refreshStudioSelection({ autoSwitchToMp4: true }).catch(() => {});
        } else if (job.state === 'error') {
          showToast(`❌ Lỗi render: ${job.error}`);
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

  // Tự động sinh & nạp Live Preview 9:16 ngay lập tức!
  await generateAndLoadLivePreview({ saveFirst: false });
  updateMediaTabsForEpisode(book.id, ep, { autoSwitchToMp4: false });
  resetAudioStateForEpisode(book.id, ep);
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
    upload: '📁 Tải lên',
    builtin: '✏️ Phác thảo',
  };
  grid.innerHTML = state.slots
    .map((s) => {
      const v = s.visual;
      let thumb = `<div class="sb-thumb-badge">✏️ Phác thảo tự động</div>`;
      if (v && v.kind === 'image' && v.localPath) {
        const file = v.localPath.replace(/^\.\/media\//, '');
        const imgSrc = `/api/books/${encodeURIComponent(book.id)}/episodes/${encodeURIComponent(state.selectedEpId)}/scene/media/${encodeURIComponent(file)}?v=${Date.now()}`;
        thumb = `<img src="${imgSrc}" alt="${esc(v.caption || s.label)}" />`;
      } else if (v && (v.kind === 'svg-sketch' || v.kind === 'builtin-sketch')) {
        thumb = `<div class="sb-thumb-badge">✏️ ${esc(v.caption || v.svgId || 'Nét vẽ tay')}</div>`;
      }
      const srcTag = v ? (sourceLabels[v.source] || v.source) : '✏️ Mặc định';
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

async function generateAndLoadLivePreview({ saveFirst = true } = {}) {
  const book = state.selectedBook;
  if (!book || !state.selectedEpId) return;
  const payload = saveFirst ? readEditorPayload() : {};
  const res = await api(
    'POST',
    `/api/books/${encodeURIComponent(book.id)}/episodes/${encodeURIComponent(state.selectedEpId)}/scene`,
    payload,
  );
  state.timeline = res.timeline;
  state.slots = res.slots || [];
  state.duration = res.timeline.durationS;
  state.currentTime = 0;

  $('#liveScrubber').max = String(state.duration);
  $('#liveScrubber').value = '0';
  $('#liveTimeText').textContent = '0.0s';
  renderStoryboard();

  const frame = $('#livePreviewFrame');
  await new Promise((resolve) => {
    frame.onload = () => {
      seekLiveFrame(0.9);
      resolve();
    };
    frame.src = res.sceneUrl;
  });

  if (saveFirst) {
    showToast('⚡ Đã cập nhật Live Preview 9:16!');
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
  try {
    const win = $('#livePreviewFrame').contentWindow;
    if (win && win.__scene && typeof win.__scene.seek === 'function') {
      win.__scene.seek(clamped);
    }
  } catch {}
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
    if (autoSwitchToMp4) switchPreviewMode('mp4');
  } else {
    mp4El.removeAttribute('src');
    mp4El.classList.add('hidden');
    mp4Empty.classList.remove('hidden');
    mp4Actions.classList.add('hidden');
    $('#previewBadge').textContent = 'Live 0s chờ';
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

function switchTab(tab) {
  state.tab = tab;
  $$('.nav-tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  $$('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${tab}`));
  if (tab !== 'studio') stopLivePlayback();
}

// ---------- EVENTS ----------
function bindEvents() {
  // Main nav
  $('#mainNav').addEventListener('click', (e) => {
    const btn = e.target.closest('.nav-tab');
    if (btn) switchTab(btn.dataset.tab);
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
  $('#studioForm').addEventListener('input', () => {
    state.audioDirty = true;
  });
  $('#studioForm').addEventListener('change', () => {
    state.audioDirty = true;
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

  // Nút Gen Video MP4 (1 chạm)
  $('#btnGenMp4').addEventListener('click', triggerRenderMp4);
  $('#btnGenMp4FromEmpty').addEventListener('click', triggerRenderMp4);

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
    if (!btn || !state.timeline) return;
    stopLivePlayback();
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

  // Đổi nhanh Combo / Bố cục / Phong cách nét -> cập nhật Live Preview ngay lập tức (0.1s)
  for (const selId of ['#stVisualCombo', '#stLayoutMode', '#stVisualStyle']) {
    $(selId).addEventListener('change', async () => {
      if (!state.selectedBook || !state.selectedEpId) return;
      try {
        await generateAndLoadLivePreview({ saveFirst: true });
      } catch (err) {
        showToast(`❌ ${err.message}`);
      }
    });
  }

  // Nút 1 chạm: Tự ghép minh hoạ cho toàn bộ các cảnh theo Combo đang chọn
  $('#btnAutoFillVisuals').addEventListener('click', async () => {
    if (!state.selectedBook || !state.selectedEpId) return;
    const btn = $('#btnAutoFillVisuals');
    btn.disabled = true;
    const orig = btn.textContent;
    btn.textContent = '⏳ Đang ghép hình...';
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
      renderStoryboard();
      const frame = $('#livePreviewFrame');
      await new Promise((resolve) => {
        frame.onload = () => { seekLiveFrame(0.9); resolve(); };
        frame.src = res.sceneUrl;
      });
      showToast(`✨ Đã tự ghép minh hoạ cho ${state.slots.length} cảnh theo combo đã chọn!`);
      await refreshBackground();
    } catch (err) {
      showToast(`❌ ${err.message}`);
    } finally {
      btn.disabled = false;
      btn.textContent = orig;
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
        { slot: state.activeVisualSlot.slot, asset },
      );
      state.slots = res.slots || [];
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
    $('#vpSketchQuery').value = '';
    $('#vpWmQuery').value = '';
    $('#visualModalBackdrop').classList.remove('hidden');
    $('#visualModal').classList.remove('hidden');
    switchVpTab('sketch');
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
        },
      );
      state.slots = res.slots || [];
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
  $('#voiceSettingsForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('PUT', '/api/voice-settings', {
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

// ---------- BOOT ----------
initTheme();
bindEvents();
initSSE();
bootstrap().catch((err) => showToast(`❌ Lỗi tải dữ liệu: ${err.message}`));

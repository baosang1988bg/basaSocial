// Module Workspace Đa Kênh & BASA3D + Modal Xuất Draft sang CapCut Desktop.
// Zero-dependency browser ES module.

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

function esc(s) {
  return String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

export function createChannelsAndCapCut({
  state,
  api,
  showToast,
  seekLiveFrame,
  stopLivePlayback,
  startLivePlayback,
  switchPreviewMode,
  applyRenderJobUI,
  onTimelineRefresh,
  onDirectEditDisable,
  onBackToBooks,
  onEnterReal,
}) {
  let channelFilter = 'all';
  let statusFilter = 'all';
  let formatFilter = 'all';
  let hidePublished = false;
  let channelSearch = '';
  let allWorkspaceClips = [];
  let audioUnsaved = false;
  let pendingAudioSave = null;

  const isClipWs = () => state.workspace === 'basa3d' || state.workspace === 'channels';

  const PLATFORMS = [
    { id: 'tiktok', short: 'TT', label: 'TikTok' },
    { id: 'facebook', short: 'FB', label: 'FB Reels' },
    { id: 'youtube', short: 'YT', label: 'YT Shorts' },
    { id: 'instagram', short: 'IG', label: 'IG Reels' },
  ];

  function fmtShortDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    return `${dd}/${mm}`;
  }

  function fmtDateTime(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mi = String(d.getMinutes()).padStart(2, '0');
    return `${dd}/${mm}/${d.getFullYear()} ${hh}:${mi}`;
  }

  function getFormatScopedClips() {
    if (state.workspace !== 'basa3d' || formatFilter === 'all') return allWorkspaceClips;
    if (formatFilter === '011-story-v2') {
      return allWorkspaceClips.filter((c) => c.format === '011-story-v2');
    }
    return allWorkspaceClips.filter((c) => c.format !== '011-story-v2');
  }

  const STATUS_META = {
    unpublished: { label: 'Chưa đăng', badge: 'badge-neutral' },
    'pending-check': { label: 'Chờ check', badge: 'badge-warn' },
    approved: { label: 'Đã duyệt', badge: 'badge-verify' },
    published: { label: 'Đã đăng', badge: 'badge-pd' },
  };

  function statusInfo(id) {
    return STATUS_META[id] || STATUS_META.unpublished;
  }

  // ==================== 1. WORKSPACE SWITCHER ====================
  async function switchWorkspace(ws) {
    const nextWs = ws === 'basa3d' ? 'basa3d' : ws === 'channels' ? 'channels' : ws === 'real' ? 'real' : 'books';
    const prevWs = state.workspace;
    state.workspace = nextWs;
    stopLivePlayback();
    $$('#workspaceSwitcher .seg-btn').forEach((b) => b.classList.toggle('active', b.dataset.ws === state.workspace));
    const inBooks = nextWs === 'books';
    const inClip = isClipWs();
    const inReal = nextWs === 'real';
    $('#wsSidebarBooks')?.classList.toggle('hidden', !inBooks);
    $('#wsEditorBooks')?.classList.toggle('hidden', !inBooks);
    $('#wsSidebarChannels')?.classList.toggle('hidden', !inClip);
    $('#wsEditorChannels')?.classList.toggle('hidden', !inClip);
    $('#wsSidebarReal')?.classList.toggle('hidden', !inReal);
    $('#wsEditorReal')?.classList.toggle('hidden', !inReal);

    if (inReal) {
      onDirectEditDisable();
      onTimelineRefresh();
      await onEnterReal?.();
      return;
    }

    if (inClip) {
      onDirectEditDisable();
      fillClipVoiceAndMusicOptions();
      if (prevWs !== nextWs) {
        statusFilter = 'all';
        formatFilter = 'all';
        hidePublished = false;
        channelFilter = 'all';
        channelSearch = '';
        if ($('#chClipSearch')) $('#chClipSearch').value = '';
        if ($('#chHidePublished')) $('#chHidePublished').checked = false;
        if ($('#chFormatFilter')) $('#chFormatFilter').value = 'all';
      }
      const isBasa = state.workspace === 'basa3d';
      if ($('#chSidebarHeading')) {
        $('#chSidebarHeading').textContent = isBasa ? '1. Video BASA3D' : '1. Kênh Faceless khác';
      }
      $('#chFilterSelect')?.classList.toggle('hidden', isBasa);
      $('#chFormatFilter')?.classList.toggle('hidden', !isBasa);
      await loadChannelsAndClips({ preserveSelection: prevWs === nextWs });
    } else {
      await onBackToBooks();
    }
  }

  function fillClipVoiceAndMusicOptions() {
    const vSel = $('#clipVoiceSpeaker');
    const mSel = $('#clipMusicStyle');
    if (vSel && !vSel.options.length && state.options?.voices) {
      vSel.innerHTML = state.options.voices.map((v) => `<option value="${esc(v.id)}">${esc(v.name)}</option>`).join('');
    }
    if (mSel && !mSel.options.length && state.options?.music) {
      mSel.innerHTML = state.options.music.map((m) => `<option value="${esc(m.id)}">${esc(m.name)}</option>`).join('');
    }
  }

  function ensureSel(sel, val) {
    const el = $(sel);
    if (!el || !val) return;
    if (![...el.options].some((o) => o.value === val)) {
      el.insertAdjacentHTML('beforeend', `<option value="${esc(val)}">${esc(val)}</option>`);
    }
    el.value = val;
  }

  function renderPublishSummary(scopedClips) {
    const total = scopedClips.length;
    const pub = scopedClips.filter((c) => c.publishStatus === 'published').length;
    const pct = total ? Math.round((pub / total) * 100) : 0;
    const statsEl = $('#chPublishStats');
    const pctEl = $('#chPublishPct');
    const fillEl = $('#chPublishBarFill');
    if (statsEl) statsEl.innerHTML = `Đã đăng: <strong>${pub} / ${total}</strong>`;
    if (pctEl) pctEl.textContent = `${pct}%`;
    if (fillEl) fillEl.style.width = `${pct}%`;
  }

  function renderStatusFilterPills() {
    const scoped = getFormatScopedClips();
    renderPublishSummary(scoped);
    const counts = { all: scoped.length, unpublished: 0, 'pending-check': 0, approved: 0, published: 0 };
    for (const c of scoped) {
      const k = c.publishStatus || 'unpublished';
      if (k in counts) counts[k]++;
    }
    const labels = {
      all: 'Tất cả',
      unpublished: 'Chưa đăng',
      'pending-check': 'Chờ check',
      approved: 'Đã duyệt',
      published: 'Đã đăng',
    };
    $$('#chStatusFilters .status-pill').forEach((btn) => {
      const k = btn.dataset.pstatus;
      btn.classList.toggle('active', k === statusFilter);
      btn.textContent = `${labels[k] || k} (${counts[k] ?? 0})`;
    });
  }

  function applyStatusFilterAndRender({ preserveSelection = true } = {}) {
    renderStatusFilterPills();
    const scoped = getFormatScopedClips();
    let list = statusFilter === 'all'
      ? [...scoped]
      : scoped.filter((c) => (c.publishStatus || 'unpublished') === statusFilter);
    if (hidePublished && statusFilter !== 'published') {
      list = list.filter((c) => c.publishStatus !== 'published');
    }
    state.channelClips = list;
    renderClipList();

    const targetId =
      (preserveSelection && state.selectedClipId && state.channelClips.some((c) => c.id === state.selectedClipId) && state.selectedClipId) ||
      state.channelClips[0]?.id ||
      null;
    if (targetId) {
      return selectClip(targetId);
    }
    state.selectedClipId = null;
    state.selectedClip = null;
    $('#clipHeading').textContent = 'Không có clip nào trong bộ lọc này';
    onTimelineRefresh();
    return Promise.resolve();
  }

  async function loadChannelsAndClips({ preserveSelection = true } = {}) {
    const isBasa = state.workspace === 'basa3d';
    const queryUrl = isBasa
      ? `/api/channels/clips?channel=basa3d&q=${encodeURIComponent(channelSearch)}`
      : `/api/channels/clips?excludeChannel=basa3d&channel=${encodeURIComponent(channelFilter)}&q=${encodeURIComponent(channelSearch)}`;

    const [chRes, clipsRes] = await Promise.all([
      api('GET', '/api/channels'),
      api('GET', queryUrl),
    ]);
    state.channels = chRes.channels || [];
    allWorkspaceClips = clipsRes.clips || [];

    const fSel = $('#chFilterSelect');
    if (fSel && !isBasa) {
      const otherChannels = state.channels.filter((c) => c.id !== 'basa3d');
      const otherTotal = otherChannels.reduce((acc, c) => acc + (c.clipCount || 0), 0);
      const prev = channelFilter;
      fSel.innerHTML =
        `<option value="all">Tất cả kênh khác (${otherTotal} clip)</option>` +
        otherChannels.map((c) => `<option value="${esc(c.id)}">${esc(c.name)} (${c.clipCount})</option>`).join('');
      fSel.value = [...fSel.options].some((o) => o.value === prev) ? prev : 'all';
    }

    await applyStatusFilterAndRender({ preserveSelection });
  }

  function renderClipList() {
    const el = $('#chClipList');
    if (!el) return;
    if (!state.channelClips?.length) {
      el.innerHTML = '<p class="muted" style="padding:8px">Chưa có clip nào khớp bộ lọc.</p>';
      return;
    }
    el.innerHTML = state.channelClips
      .map((c) => {
        const syncIcon = c.syncStatus === 'OK' ? '✓' : c.syncStatus === 'DIFF' ? '⚠️' : c.syncStatus === 'ONLY_CLIPS' ? '📦' : '💻';
        const st = statusInfo(c.publishStatus);
        const isPub = c.publishStatus === 'published';
        const musicIcon = c.musicStyle === 'none' ? '🔇' : '🎵';
        const v2Badge = c.format === '011-story-v2' ? ' <span class="badge badge-v2 badge-xs">v2</span>' : '';
        const plats = c.publishedPlatforms || {};
        const platTags = PLATFORMS.filter((p) => plats[p.id])
          .map((p) => `<span class="mini-plat">${p.short}</span>`)
          .join('');
        const pubDate = isPub && c.publishedAt ? `<span class="mini-pub-date">${esc(fmtShortDate(c.publishedAt))}</span>` : '';
        return `
        <div class="mini-item ${c.id === state.selectedClipId ? 'active' : ''} ${isPub ? 'is-published' : ''}" data-clip-id="${esc(c.id)}">
          <div class="mini-item-head">
            <div class="mini-title">${esc(c.title)}</div>
            <button
              type="button"
              class="btn-quick-pub ${isPub ? 'published' : ''}"
              data-toggle-pub="${esc(c.id)}"
              title="${isPub ? 'Đã đăng — bấm để bỏ đánh dấu' : 'Bấm để đánh dấu ĐÃ ĐĂNG'}"
              aria-label="${isPub ? 'Bỏ đánh dấu đã đăng' : 'Đánh dấu đã đăng'}"
            >${isPub ? '✓' : ''}</button>
          </div>
          <div class="mini-meta">
            <span><span class="badge ${st.badge} badge-xs">${esc(st.label)}</span>${v2Badge} · ${c.durationS}s · ${musicIcon}</span>
            <span class="mini-meta-right">${platTags}${pubDate}<span>${c.hasMp4 ? '🎬' : '📝'} ${syncIcon}</span></span>
          </div>
        </div>`;
      })
      .join('');
  }

  async function selectClip(jobId, { autoSwitchToMp4 = false } = {}) {
    stopLivePlayback();
    const detail = await api('GET', `/api/clips/${encodeURIComponent(jobId)}`);
    state.selectedClipId = detail.id;
    state.selectedClip = detail;
    state.duration = detail.durationS;
    state.currentTime = 0;

    renderClipList();
    renderClipEditor(detail);

    $('#liveScrubber').max = String(detail.durationS);
    $('#liveScrubber').value = '0';
    $('#liveTimeText').textContent = '0.0s';

    // Cập nhật MP4 / 16 khung / Audio preview trước khi tải iframe để tránh race-condition nếu người dùng đổi option ngay
    updateClipMediaTabs(detail, { autoSwitchToMp4 });
    resetClipAudioState(detail);

    // Cập nhật Live Preview iframe trực tiếp từ scene/index.html viết tay!
    const frame = $('#livePreviewFrame');
    await new Promise((resolve) => {
      frame.onload = () => {
        seekLiveFrame(0.8, { syncAudio: false });
        resolve();
      };
      frame.src = detail.sceneUrl;
    });

    const rJob = await api('GET', `/api/render-jobs/${encodeURIComponent(`clip:${detail.id}`)}`);
    applyRenderJobUI(rJob);
    onTimelineRefresh();
  }

  function updateClipMediaTabs(detail, { autoSwitchToMp4 = false } = {}) {
    const mp4El = $('#mp4Player');
    const mp4Empty = $('#mp4Empty');
    const mp4Actions = $('#mp4Actions');
    const dlBtn = $('#btnDownloadMp4');
    const sheetImg = $('#previewSheetImg');
    const sheetEmpty = $('#sheetEmpty');

    if (detail.hasMp4 && detail.mp4Url) {
      mp4El.src = detail.mp4Url;
      mp4El.classList.remove('hidden');
      mp4Empty.classList.add('hidden');
      mp4Actions.classList.remove('hidden');
      dlBtn.href = `/api/clips/${encodeURIComponent(detail.id)}/media/mp4?download=1`;
      $('#previewBadge').textContent = '✅ Đã có MP4';
      if ($('#btnClipGenMp4')) $('#btnClipGenMp4').textContent = '↻ Re-gen Video MP4';
      if (autoSwitchToMp4) switchPreviewMode('mp4');
    } else {
      mp4El.removeAttribute('src');
      mp4El.classList.add('hidden');
      mp4Empty.classList.remove('hidden');
      mp4Actions.classList.add('hidden');
      $('#previewBadge').textContent = `Live ${detail.durationS}s`;
      if ($('#btnClipGenMp4')) $('#btnClipGenMp4').textContent = '🎬 Gen Video MP4';
    }

    if (detail.hasPreview && detail.previewUrl) {
      sheetImg.src = detail.previewUrl;
      sheetImg.classList.remove('hidden');
      sheetEmpty.classList.add('hidden');
    } else {
      sheetImg.removeAttribute('src');
      sheetImg.classList.add('hidden');
      sheetEmpty.classList.remove('hidden');
    }
  }

  function resetClipAudioState(detail) {
    const audioEl = $('#previewAudio');
    audioEl.pause();
    state.audioDirty = false;
    audioUnsaved = false;
    $('#audioWarningsBox').classList.add('hidden');
    $('#audioWarningsBox').innerHTML = '';

    if (detail.hasAudioPreview && detail.audioUrl) {
      audioEl.src = detail.audioUrl;
      audioEl.load();
      state.audioReady = true;
      $('#audioStatusText').textContent = '🔊 Clip đã có tiếng preview — bấm ▶ Phát để nghe!';
    } else {
      audioEl.removeAttribute('src');
      state.audioReady = false;
      $('#audioStatusText').textContent = '🔊 Bấm "▶ Phát" hoặc "⚡ Xem trước (có tiếng)" để trộn tiếng clip';
    }
  }

  function renderClipEditor(detail) {
    $('#clipKicker').textContent = `${detail.channelName} · Mẫu ${detail.templateId} · ${detail.id}`;
    $('#clipHeading').textContent = detail.title;

    const badge = $('#clipSyncBadge');
    const syncMap = {
      OK: ['badge-pd', '✓ Sync OK'],
      DIFF: ['badge-warn', `⚠️ Khác (${detail.syncDiffs?.length || 1} file)`],
      ONLY_CLIPS: ['badge-neutral', '📦 Chỉ ở clips/'],
      ONLY_JOBS: ['badge-verify', '💻 Chỉ ở jobs/'],
    };
    const [cls, txt] = syncMap[detail.syncStatus] || ['badge-neutral', detail.syncStatus];
    badge.className = `badge ${cls}`;
    badge.textContent = txt;

    if ($('#clipPublishStatus')) {
      $('#clipPublishStatus').value = detail.publishStatus || 'unpublished';
    }
    renderClipPublishTracker(detail);

    ensureSel('#clipVoiceSpeaker', detail.audio?.voice?.speaker || 'none');
    ensureSel('#clipMusicStyle', detail.audio?.music?.style || 'none');
    $('#clipDuration').value = detail.durationS || 25;

    renderClipVoiceLines(detail.audio?.voice?.lines || []);
    renderClipSceneTexts(detail.textItems || []);
    $('#clipRawHtml').value = detail.sceneHtml || '';

    const hasBak = Boolean(detail.hasSceneBackup);
    $('#btnClipRestoreBak').disabled = !hasBak;
    $('#btnClipRestoreBak2').disabled = !hasBak;
  }

  function renderClipPublishTracker(detail) {
    const isPub = detail?.publishStatus === 'published';
    const quickBtn = $('#btnClipQuickPublish');
    if (quickBtn) {
      quickBtn.classList.toggle('is-published', isPub);
      quickBtn.textContent = isPub ? '✅ Đã đăng (bấm để bỏ)' : '○ Đánh dấu ĐÃ ĐĂNG';
    }
    const plats = detail?.publishedPlatforms || {};
    $$('#clipPlatformChips .plat-chip').forEach((chip) => {
      const pid = chip.dataset.platform;
      chip.classList.toggle('active', Boolean(plats[pid]));
      chip.setAttribute('aria-pressed', plats[pid] ? 'true' : 'false');
    });
    const dateEl = $('#clipPublishedAtText');
    if (dateEl) {
      dateEl.textContent = detail?.publishedAt ? `🕒 ${fmtDateTime(detail.publishedAt)}` : 'Chưa ghi ngày đăng';
    }
    const noteEl = $('#clipPublishedNote');
    if (noteEl && document.activeElement !== noteEl) {
      noteEl.value = detail?.publishedNote || '';
    }
  }

  async function patchClipPublish(jobId, payload, toastMessage = '') {
    const res = await api('PATCH', `/api/clips/${encodeURIComponent(jobId)}/status`, payload);
    const updated = res.clip;
    for (const list of [allWorkspaceClips, state.channelClips]) {
      const item = Array.isArray(list) ? list.find((c) => c.id === updated.id) : null;
      if (item) {
        item.publishStatus = updated.publishStatus;
        item.publishedPlatforms = updated.publishedPlatforms;
        item.publishedAt = updated.publishedAt;
        item.publishedNote = updated.publishedNote;
      }
    }
    if (state.selectedClipId === updated.id) {
      state.selectedClip = updated;
      if ($('#clipPublishStatus')) $('#clipPublishStatus').value = updated.publishStatus;
      renderClipPublishTracker(updated);
    }
    // Áp dụng lại lọc nếu đang bật "Ẩn đã đăng" hoặc đang lọc theo 1 trạng thái cụ thể
    const needRefilter = hidePublished || statusFilter !== 'all';
    if (needRefilter) {
      await applyStatusFilterAndRender({ preserveSelection: true });
    } else {
      renderStatusFilterPills();
      renderClipList();
    }
    if (toastMessage) showToast(toastMessage);
    return updated;
  }

  function renderClipVoiceLines(lines) {
    const wrap = $('#clipVoiceLinesList');
    if (!wrap) return;
    if (!lines.length) {
      wrap.innerHTML = '<p class="muted">Clip này chưa có câu lời đọc — bấm "+ Thêm câu" nếu muốn thêm.</p>';
      return;
    }
    wrap.innerHTML = lines
      .map(
        (l, idx) => `
        <div class="clip-line-row" data-vline-idx="${idx}">
          <div class="clip-line-top">
            <span class="badge badge-neutral">#${idx + 1}</span>
            <input type="number" step="0.1" min="0" max="120" class="cv-t" value="${Number(l.t) || 0}" title="Mốc bắt đầu (giây)" />
            <input type="text" class="cv-text" value="${esc(l.text || '')}" placeholder="Nội dung lời đọc..." />
            <button type="button" class="btn btn-sm btn-ghost btn-cv-jump" data-jump-t="${Number(l.t) || 0}" title="Tua tới mốc này">▶</button>
            <button type="button" class="btn btn-sm btn-danger btn-cv-del" data-del-idx="${idx}" title="Xoá câu">×</button>
          </div>
          <input type="text" class="cv-say clip-line-say" value="${esc(l.say || '')}" placeholder="Cách phát âm TTS (tùy chọn, vd: Ba Sa Ba Đê)..." />
        </div>`,
      )
      .join('');
  }

  function readClipVoiceLinesFromForm() {
    return $$('#clipVoiceLinesList .clip-line-row').map((row) => {
      const t = Number(row.querySelector('.cv-t')?.value) || 0;
      const text = row.querySelector('.cv-text')?.value.trim() || '';
      const say = row.querySelector('.cv-say')?.value.trim() || '';
      return say && say !== text ? { t, text, say } : { t, text };
    }).filter((x) => x.text);
  }

  function renderClipSceneTexts(items) {
    const wrap = $('#clipSceneTextsList');
    if (!wrap) return;
    if (!items.length) {
      wrap.innerHTML = '<p class="muted">Không tìm thấy thẻ chữ tĩnh — bạn có thể chỉnh ở tab "&lt;/&gt; HTML cảnh".</p>';
      return;
    }
    wrap.innerHTML = items
      .map(
        (it) => `
        <div class="clip-line-row" data-orig-text="${esc(it.text)}">
          <div class="muted" style="font-size:11px">${esc(it.source)}</div>
          <input type="text" class="ct-val" value="${esc(it.text)}" />
        </div>`,
      )
      .join('');
  }

  function getPendingSceneTextReplacements() {
    return $$('#clipSceneTextsList .clip-line-row')
      .map((row) => ({
        from: row.dataset.origText,
        to: row.querySelector('.ct-val')?.value ?? '',
      }))
      .filter((r) => r.from && r.from !== r.to);
  }

  async function flushPendingSceneTexts({ reload = true } = {}) {
    if (!state.selectedClipId) return false;
    const replacements = getPendingSceneTextReplacements();
    if (!replacements.length) return false;
    const res = await api('PATCH', `/api/clips/${encodeURIComponent(state.selectedClipId)}/scene`, { replacements });
    if (res.clip) {
      state.selectedClip = res.clip;
      renderClipSceneTexts(res.clip.textItems || []);
      $('#clipRawHtml').value = res.clip.sceneHtml || '';
    }
    if (reload && res.sceneUrl) {
      const frame = $('#livePreviewFrame');
      await new Promise((resolve) => {
        frame.onload = () => {
          seekLiveFrame(state.currentTime || 0.8, { syncAudio: false });
          resolve();
        };
        frame.src = res.sceneUrl;
      });
    }
    return true;
  }

  async function saveClipAudio(overrideLines = null, { silent = false } = {}) {
    if (!state.selectedClipId) return;
    if (pendingAudioSave) {
      try { await pendingAudioSave; } catch {}
    }
    const run = (async () => {
      const lines = overrideLines || readClipVoiceLinesFromForm();
      const res = await api('PATCH', `/api/clips/${encodeURIComponent(state.selectedClipId)}/audio`, {
        voice: {
          speaker: $('#clipVoiceSpeaker').value,
          lines,
        },
        music: $('#clipMusicStyle').value,
        durationS: Number($('#clipDuration').value) || 25,
      });
      state.selectedClip = res.clip;
      state.duration = res.clip.durationS;
      $('#liveScrubber').max = String(state.duration);
      audioUnsaved = false;
      state.audioDirty = true;
      state.audioReady = false;
      $('#audioStatusText').textContent = '🔄 Đã lưu cấu hình tiếng — bấm ▶ Phát hoặc ⚡ Xem trước để trộn lại';
      for (const list of [allWorkspaceClips, state.channelClips]) {
        const item = Array.isArray(list) ? list.find((c) => c.id === res.clip.id) : null;
        if (item) {
          item.durationS = res.clip.durationS;
          item.voiceSpeaker = res.clip.audio?.voice?.speaker || 'none';
          item.musicStyle = res.clip.audio?.music?.style || 'none';
        }
      }
      renderClipList();
      renderClipVoiceLines(res.clip.audio?.voice?.lines || []);
      onTimelineRefresh();
      if (!silent) showToast('💾 Đã lưu audio.json (có sao lưu .bak)!');
    })();
    pendingAudioSave = run;
    try {
      await run;
    } finally {
      if (pendingAudioSave === run) pendingAudioSave = null;
    }
  }

  async function ensureClipAudioPreview({ saveFirst = false, force = false } = {}) {
    if (!state.selectedClipId) return false;
    if (pendingAudioSave) {
      try { await pendingAudioSave; } catch {}
    }
    if (audioUnsaved || (saveFirst && audioUnsaved)) {
      await saveClipAudio(null, { silent: true });
    }
    if (state.audioReady && !state.audioDirty && !force) return true;
    if (state.audioLoading) return false;

    state.audioLoading = true;
    $('#btnBuildAudio').disabled = true;
    $('#audioStatusText').textContent = '⏳ Đang trộn giọng đọc + nhạc nền + SFX cho clip...';
    try {
      const res = await api('POST', `/api/clips/${encodeURIComponent(state.selectedClipId)}/audio-preview`, { force });
      const audioEl = $('#previewAudio');
      audioEl.src = res.audioUrl;
      audioEl.muted = state.audioMuted;
      audioEl.load();
      state.audioReady = true;
      state.audioDirty = false;
      if (state.selectedClip) {
        state.selectedClip.audioMeta = { voice: res.voice || [], warnings: res.warnings || [] };
      }
      $('#audioStatusText').textContent = `🔊 Sẵn sàng tiếng clip (${res.speaker} · nhạc ${res.music}${res.cached ? ' · cache' : ''})`;
      if (res.warnings?.length) {
        $('#audioWarningsBox').innerHTML = `<strong>⚠️ Lưu ý nhịp đọc:</strong><br>${res.warnings.map(esc).join('<br>')}`;
        $('#audioWarningsBox').classList.remove('hidden');
      } else {
        $('#audioWarningsBox').classList.add('hidden');
      }
      onTimelineRefresh();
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

  async function triggerClipRender() {
    if (!state.selectedClipId) return;
    try {
      // Luôn áp dụng chữ trên cảnh chưa lưu & lưu cấu hình âm thanh trước khi render MP4
      await flushPendingSceneTexts({ reload: false });
      await saveClipAudio(null, { silent: true });
      const job = await api('POST', `/api/clips/${encodeURIComponent(state.selectedClipId)}/render`, {
        quality: $('#clipRenderQuality').value,
      });
      applyRenderJobUI(job);
      showToast('🎬 Đã lưu tuỳ chọn & bắt đầu render MP4 clip bằng LumReels...');
    } catch (err) {
      showToast(`❌ ${err.message}`);
    }
  }

  // ==================== 2. MODAL XUẤT CAPCUT DESKTOP ====================
  async function openCapCutModal() {
    const isClip = isClipWs();
    if (isClip && !state.selectedClip) return showToast('Hãy chọn 1 clip trước khi xuất CapCut');
    if (!isClip && (!state.selectedBook || !state.selectedEpId)) return showToast('Hãy chọn 1 tập sách trước khi xuất CapCut');

    $('#capcutModalBackdrop').classList.remove('hidden');
    $('#capcutModal').classList.remove('hidden');
    $('#ccResultBox').classList.add('hidden');
    $('#ccStatusBox').textContent = '⏳ Đang kiểm tra CapCut Desktop Drafts...';

    const defaultName = isClip
      ? `${state.selectedClip.channelId}-${state.selectedClip.id}`
      : `${state.selectedBook.id}-${state.selectedEpId}`;
    $('#ccDraftName').value = defaultName.slice(0, 44);
    $('#ccMode').value = isClip ? 'hybrid' : 'multitrack';

    try {
      const st = await api('GET', '/api/capcut/status');
      renderCapCutStatus(st);
    } catch (err) {
      $('#ccStatusBox').innerHTML = `❌ Không kiểm tra được CapCut: ${esc(err.message)}`;
    }
  }

  function renderCapCutStatus(st) {
    $('#ccDraftsDir').value = st.draftsDir || '';
    const baseSel = $('#ccBaseDraft');
    baseSel.innerHTML =
      '<option value="">— Tự chọn draft mẫu —</option>' +
      (st.drafts || [])
        .map(
          (d) =>
            `<option value="${esc(d.name)}">${esc(d.name)} (${d.durationSec ?? 0}s${d.hasTextTemplate ? ' · có Text' : ''}${d.locked ? ' · 🔒 đang mở' : ''})</option>`,
        )
        .join('');
    if (st.baseDraft) baseSel.value = st.baseDraft;

    const lines = [];
    if (st.dirExists) {
      lines.push(`<span class="badge badge-pd">✅ Đã thấy thư mục CapCut</span> &nbsp;Tìm thấy <strong>${st.drafts.length}</strong> draft mẫu.`);
    } else {
      lines.push(`<span class="badge badge-warn">Chưa thấy thư mục CapCut</span> &nbsp;Bạn vẫn có thể xuất bằng chế độ <strong>📁 Gói thư mục Bundle (.srt + media)</strong> hoặc dán đường dẫn CapCut Drafts ở dưới.`);
    }
    if (st.capcutRunning) {
      lines.push('<br><strong style="color:#b91c1c">⚠️ CapCut Desktop đang mở!</strong> Hãy đóng CapCut trước khi xuất Draft trực tiếp để tránh bị autosave ghi đè.');
    }
    $('#ccStatusBox').innerHTML = lines.join('');
  }

  function closeCapCutModal() {
    $('#capcutModalBackdrop').classList.add('hidden');
    $('#capcutModal').classList.add('hidden');
  }

  // ==================== 3. BIND EVENTS ====================
  function bindEvents() {
    $('#workspaceSwitcher')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-ws]');
      if (btn) switchWorkspace(btn.dataset.ws).catch((err) => showToast(`❌ ${err.message}`));
    });

    $('#chFilterSelect')?.addEventListener('change', (e) => {
      channelFilter = e.target.value;
      loadChannelsAndClips({ preserveSelection: false }).catch((err) => showToast(`❌ ${err.message}`));
    });

    $('#chStatusFilters')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pstatus]');
      if (!btn) return;
      statusFilter = btn.dataset.pstatus;
      applyStatusFilterAndRender({ preserveSelection: true }).catch((err) => showToast(`❌ ${err.message}`));
    });

    $('#chHidePublished')?.addEventListener('change', (e) => {
      hidePublished = Boolean(e.target.checked);
      applyStatusFilterAndRender({ preserveSelection: true }).catch((err) => showToast(`❌ ${err.message}`));
    });

    $('#chFormatFilter')?.addEventListener('change', (e) => {
      formatFilter = e.target.value || 'all';
      applyStatusFilterAndRender({ preserveSelection: true }).catch((err) => showToast(`❌ ${err.message}`));
    });

    $('#clipPublishStatus')?.addEventListener('change', async (e) => {
      if (!state.selectedClipId) return;
      const nextStatus = e.target.value;
      try {
        const updated = await patchClipPublish(
          state.selectedClipId,
          { publishStatus: nextStatus },
          `✅ Đã chuyển trạng thái sang "${statusInfo(nextStatus).label}"!`,
        );
        if (updated) renderClipPublishTracker(updated);
      } catch (err) {
        showToast(`❌ ${err.message}`);
      }
    });

    $('#btnClipQuickPublish')?.addEventListener('click', async () => {
      if (!state.selectedClipId || !state.selectedClip) return;
      const isPub = state.selectedClip.publishStatus === 'published';
      const payload = isPub
        ? { publishStatus: 'unpublished', clearPlatforms: true, publishedAt: null }
        : { publishStatus: 'published' };
      try {
        await patchClipPublish(
          state.selectedClipId,
          payload,
          isPub ? '↩️ Đã chuyển lại về "Chưa đăng"' : '✅ Đã đánh dấu ĐÃ ĐĂNG!',
        );
      } catch (err) {
        showToast(`❌ ${err.message}`);
      }
    });

    $('#clipPlatformChips')?.addEventListener('click', async (e) => {
      const chip = e.target.closest('[data-platform]');
      if (!chip || !state.selectedClipId || !state.selectedClip) return;
      const pid = chip.dataset.platform;
      const cur = Boolean(state.selectedClip.publishedPlatforms?.[pid]);
      const nextVal = !cur;
      const label = PLATFORMS.find((p) => p.id === pid)?.label || pid;
      try {
        await patchClipPublish(
          state.selectedClipId,
          { publishedPlatforms: { [pid]: nextVal } },
          nextVal ? `✅ Đã tick đăng trên ${label}` : `Bỏ đánh dấu ${label}`,
        );
      } catch (err) {
        showToast(`❌ ${err.message}`);
      }
    });

    const savePubNote = async () => {
      if (!state.selectedClipId) return;
      const note = $('#clipPublishedNote')?.value ?? '';
      try {
        await patchClipPublish(state.selectedClipId, { publishedNote: note }, '💾 Đã lưu ghi chú đăng tải!');
      } catch (err) {
        showToast(`❌ ${err.message}`);
      }
    };
    $('#btnClipSavePubNote')?.addEventListener('click', savePubNote);
    $('#clipPublishedNote')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        savePubNote();
      }
    });

    let chSearchTimer;
    $('#chClipSearch')?.addEventListener('input', (e) => {
      channelSearch = e.target.value;
      clearTimeout(chSearchTimer);
      chSearchTimer = setTimeout(() => loadChannelsAndClips({ preserveSelection: false }).catch(() => {}), 180);
    });

    $('#btnReloadChannels')?.addEventListener('click', () => {
      loadChannelsAndClips({ preserveSelection: true }).then(() => showToast('↻ Đã tải lại danh sách clip')).catch((err) => showToast(`❌ ${err.message}`));
    });

    $('#chClipList')?.addEventListener('click', (e) => {
      const pubBtn = e.target.closest('[data-toggle-pub]');
      if (pubBtn) {
        e.stopPropagation();
        const cid = pubBtn.dataset.togglePub;
        const found = allWorkspaceClips.find((c) => c.id === cid);
        const isPub = found?.publishStatus === 'published';
        const payload = isPub
          ? { publishStatus: 'unpublished', clearPlatforms: true, publishedAt: null }
          : { publishStatus: 'published' };
        patchClipPublish(
          cid,
          payload,
          isPub ? '↩️ Đã bỏ đánh dấu đã đăng' : '✅ Đã đánh dấu ĐÃ ĐĂNG!',
        ).catch((err) => showToast(`❌ ${err.message}`));
        return;
      }
      const item = e.target.closest('[data-clip-id]');
      if (item) selectClip(item.dataset.clipId).catch((err) => showToast(`❌ ${err.message}`));
    });

    // Sub-tabs trong Clip Editor
    $('#clipEditorTabs')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-ctab]');
      if (!btn) return;
      const tab = btn.dataset.ctab;
      $$('#clipEditorTabs .seg-btn').forEach((b) => b.classList.toggle('active', b.dataset.ctab === tab));
      $$('#wsEditorChannels .cpanel').forEach((p) => p.classList.toggle('active', p.id === `cpanel-${tab}`));
    });

    const markClipAudioDirty = (msg = '🔄 Đã chỉnh lời đọc/âm thanh — bấm ▶ Phát hoặc ⚡ Xem trước để trộn lại') => {
      audioUnsaved = true;
      state.audioDirty = true;
      state.audioReady = false;
      const statusEl = $('#audioStatusText');
      if (statusEl) statusEl.textContent = msg;
    };
    const quickSaveClipOption = async (label) => {
      markClipAudioDirty(`🔄 Đã đổi ${label} — đang lưu...`);
      try {
        await saveClipAudio(null, { silent: true });
        showToast(`💾 Đã lưu nhanh ${label} cho clip!`);
      } catch (err) {
        showToast(`❌ ${err.message}`);
      }
    };
    $('#clipVoiceSpeaker')?.addEventListener('change', () => quickSaveClipOption('giọng đọc'));
    let lastFocusedVoiceInput = null;
    $('#clipVoiceLinesList')?.addEventListener('focusin', (e) => {
      if (e.target.matches('.cv-say, .cv-text')) lastFocusedVoiceInput = e.target;
    });
    $$('.btn-clip-cue').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cue = btn.dataset.cue || '';
        const target = lastFocusedVoiceInput && document.body.contains(lastFocusedVoiceInput)
          ? lastFocusedVoiceInput
          : $('#clipVoiceLinesList .cv-say') || $('#clipVoiceLinesList .cv-text');
        if (!target || !cue) return;
        const pos = target.selectionStart ?? target.value.length;
        const before = target.value.slice(0, pos);
        const after = target.value.slice(target.selectionEnd ?? pos);
        const sepL = before && !before.endsWith(' ') ? ' ' : '';
        const sepR = after && !after.startsWith(' ') ? ' ' : '';
        target.value = `${before}${sepL}${cue}${sepR}${after}`;
        target.focus();
        markClipAudioDirty();
        showToast(`Đã chèn cảm xúc ${cue}`);
      });
    });
    $('#clipMusicStyle')?.addEventListener('change', () => quickSaveClipOption('nhạc nền'));
    $('#clipDuration')?.addEventListener('change', () => quickSaveClipOption('thời lượng'));
    $('#clipVoiceLinesList')?.addEventListener('input', () => markClipAudioDirty());

    $('#btnClipAddVoiceLine')?.addEventListener('click', () => {
      const cur = readClipVoiceLinesFromForm();
      const lastT = cur.length ? cur[cur.length - 1].t + 2.5 : 0.3;
      cur.push({ t: Number(lastT.toFixed(1)), text: 'Câu đọc mới...' });
      renderClipVoiceLines(cur);
      markClipAudioDirty();
    });

    $('#clipVoiceLinesList')?.addEventListener('click', (e) => {
      const jump = e.target.closest('.btn-cv-jump');
      if (jump) {
        stopLivePlayback();
        switchPreviewMode('live');
        seekLiveFrame(Number(jump.dataset.jumpT) || 0);
        return;
      }
      const del = e.target.closest('.btn-cv-del');
      if (del) {
        const idx = Number(del.dataset.delIdx);
        const cur = readClipVoiceLinesFromForm();
        cur.splice(idx, 1);
        renderClipVoiceLines(cur);
        markClipAudioDirty();
      }
    });

    $('#btnClipSaveAudio')?.addEventListener('click', () => saveClipAudio().catch((err) => showToast(`❌ ${err.message}`)));

    $('#btnClipSaveTexts')?.addEventListener('click', async () => {
      if (!state.selectedClipId) return;
      const replacements = $$('#clipSceneTextsList .clip-line-row').map((row) => ({
        from: row.dataset.origText,
        to: row.querySelector('.ct-val')?.value ?? '',
      })).filter((r) => r.from && r.from !== r.to);
      if (!replacements.length) return showToast('Chưa có chữ nào thay đổi');
      try {
        const res = await api('PATCH', `/api/clips/${encodeURIComponent(state.selectedClipId)}/scene`, { replacements });
        showToast(`✅ Đã cập nhật ${res.replacedCount} chuỗi chữ (đã sao lưu .bak)!`);
        await selectClip(state.selectedClipId);
      } catch (err) {
        showToast(`❌ ${err.message}`);
      }
    });

    $('#btnClipSaveHtml')?.addEventListener('click', async () => {
      if (!state.selectedClipId) return;
      try {
        await api('PATCH', `/api/clips/${encodeURIComponent(state.selectedClipId)}/scene`, { rawHtml: $('#clipRawHtml').value });
        showToast('💾 Đã lưu HTML cảnh (có sao lưu .bak)!');
        await selectClip(state.selectedClipId);
      } catch (err) {
        showToast(`❌ ${err.message}`);
      }
    });

    const restoreBak = async () => {
      if (!state.selectedClipId) return;
      try {
        await api('PATCH', `/api/clips/${encodeURIComponent(state.selectedClipId)}/scene`, { restoreBackup: true });
        showToast('↺ Đã khôi phục bản sao lưu scene/index.html.bak!');
        await selectClip(state.selectedClipId);
      } catch (err) {
        showToast(`❌ ${err.message}`);
      }
    };
    $('#btnClipRestoreBak')?.addEventListener('click', restoreBak);
    $('#btnClipRestoreBak2')?.addEventListener('click', restoreBak);

    $('#btnClipSyncExport')?.addEventListener('click', async () => {
      if (!state.selectedClipId) return;
      try {
        const r = await api('POST', `/api/clips/${encodeURIComponent(state.selectedClipId)}/sync`, { direction: 'export' });
        showToast(`⬆️ Đã đồng bộ ${r.copied} file sang clips/!`);
        await selectClip(state.selectedClipId);
      } catch (err) {
        showToast(`❌ ${err.message}`);
      }
    });

    $('#btnClipSyncImport')?.addEventListener('click', async () => {
      if (!state.selectedClipId) return;
      try {
        const r = await api('POST', `/api/clips/${encodeURIComponent(state.selectedClipId)}/sync`, { direction: 'import' });
        showToast(`⬇️ Đã nhập ${r.copied} file sang lumreels/jobs/!`);
        await selectClip(state.selectedClipId);
      } catch (err) {
        showToast(`❌ ${err.message}`);
      }
    });

    $('#btnClipPreviewNow')?.addEventListener('click', async () => {
      switchPreviewMode('live');
      stopLivePlayback();
      try {
        await flushPendingSceneTexts({ reload: true });
        const ok = await ensureClipAudioPreview({ saveFirst: audioUnsaved, force: false });
        state.currentTime = 0;
        await startLivePlayback({ autoBuildAudio: false });
        if (ok) showToast('🔊 Đang phát Live Preview clip có tiếng!');
      } catch (err) {
        showToast(`❌ ${err.message}`);
      }
    });

    $('#btnClipGenMp4')?.addEventListener('click', triggerClipRender);

    // CapCut Modal events
    $('#btnExportCapCut')?.addEventListener('click', openCapCutModal);
    $('#btnClipExportCapCut')?.addEventListener('click', openCapCutModal);
    $('#btnCloseCapCutModal')?.addEventListener('click', closeCapCutModal);
    $('#btnCloseCapCutModal2')?.addEventListener('click', closeCapCutModal);
    $('#capcutModalBackdrop')?.addEventListener('click', closeCapCutModal);

    $('#btnCcSaveSettings')?.addEventListener('click', async () => {
      try {
        const res = await api('PUT', '/api/capcut/settings', {
          draftsDir: $('#ccDraftsDir').value.trim(),
          baseDraft: $('#ccBaseDraft').value.trim(),
        });
        renderCapCutStatus(res.status);
        showToast('💾 Đã lưu đường dẫn CapCut Drafts!');
      } catch (err) {
        showToast(`❌ ${err.message}`);
      }
    });

    $('#btnCcRunExport')?.addEventListener('click', async () => {
      const btn = $('#btnCcRunExport');
      btn.disabled = true;
      const orig = btn.textContent;
      btn.textContent = '⏳ Đang xuất sang CapCut...';
      try {
        const isClip = isClipWs();
        const res = await api('POST', '/api/capcut/export', {
          sourceType: isClip ? 'clip' : 'book',
          bookId: state.selectedBook?.id,
          epId: state.selectedEpId,
          jobId: state.selectedClipId,
          mode: $('#ccMode').value,
          draftName: $('#ccDraftName').value.trim(),
          baseDraft: $('#ccBaseDraft').value.trim(),
          draftsDir: $('#ccDraftsDir').value.trim(),
        });
        const box = $('#ccResultBox');
        const targetPath = res.draftDir || res.bundleDir;
        const warnHtml = res.warnings?.length
          ? `<div style="margin-top:6px;color:#b45309">⚠️ ${res.warnings.map(esc).join('<br>⚠️ ')}</div>`
          : '';
        box.innerHTML =
          `<strong>✅ Xuất CapCut thành công (${esc(res.mode)})!</strong><br>` +
          `📂 Đường dẫn: <code>${esc(targetPath)}</code><br>` +
          `📝 Phụ đề SRT: <code>${esc(res.srtPath)}</code>${warnHtml}`;
        box.classList.remove('hidden');
        showToast('✅ Đã xuất dự án sang CapCut!');
      } catch (err) {
        const box = $('#ccResultBox');
        box.innerHTML = `<strong>❌ Không xuất được:</strong> ${esc(err.message)}`;
        box.classList.remove('hidden');
        showToast(`❌ ${err.message}`);
      } finally {
        btn.disabled = false;
        btn.textContent = orig;
      }
    });
  }

  bindEvents();

  return {
    switchWorkspace,
    selectClip,
    ensureClipAudioPreview,
    triggerClipRender,
    openCapCutModal,
    async onVoiceLineMoved(idx, newT) {
      if (!state.selectedClip?.audio?.voice?.lines?.[idx]) return;
      const lines = state.selectedClip.audio.voice.lines.map((l, i) => (i === idx ? { ...l, t: newT } : l));
      await saveClipAudio(lines);
    },
    async onAutoFit() {
      if (!state.selectedClipId) return;
      try {
        const res = await api('POST', `/api/clips/${encodeURIComponent(state.selectedClipId)}/audio/autofit`, {});
        state.selectedClip = res.clip;
        state.duration = res.clip.durationS;
        $('#liveScrubber').max = String(state.duration);
        audioUnsaved = false;
        state.audioDirty = true;
        state.audioReady = false;
        $('#audioStatusText').textContent = '🔄 Đã tự giãn mốc đọc — bấm ▶ Phát hoặc ⚡ Xem trước để trộn lại';
        renderClipEditor(res.clip);
        onTimelineRefresh();
        showToast('⚡ Đã tự giãn mốc đọc clip chống chồng câu!');
      } catch (err) {
        showToast(`❌ ${err.message}`);
      }
    },
  };
}

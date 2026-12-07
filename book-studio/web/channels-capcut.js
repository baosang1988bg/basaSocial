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
}) {
  let channelFilter = 'all';
  let channelSearch = '';
  let channelsLoaded = false;

  // ==================== 1. WORKSPACE SWITCHER ====================
  async function switchWorkspace(ws) {
    state.workspace = ws === 'channels' ? 'channels' : 'books';
    stopLivePlayback();
    $$('#workspaceSwitcher .seg-btn').forEach((b) => b.classList.toggle('active', b.dataset.ws === state.workspace));
    $('#wsSidebarBooks')?.classList.toggle('hidden', state.workspace !== 'books');
    $('#wsEditorBooks')?.classList.toggle('hidden', state.workspace !== 'books');
    $('#wsSidebarChannels')?.classList.toggle('hidden', state.workspace !== 'channels');
    $('#wsEditorChannels')?.classList.toggle('hidden', state.workspace !== 'channels');

    if (state.workspace === 'channels') {
      onDirectEditDisable();
      fillClipVoiceAndMusicOptions();
      if (!channelsLoaded) {
        await loadChannelsAndClips();
      } else if (state.selectedClipId) {
        await selectClip(state.selectedClipId);
      }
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

  async function loadChannelsAndClips({ preserveSelection = true } = {}) {
    const [chRes, clipsRes] = await Promise.all([
      api('GET', '/api/channels'),
      api('GET', `/api/channels/clips?channel=${encodeURIComponent(channelFilter)}&q=${encodeURIComponent(channelSearch)}`),
    ]);
    channelsLoaded = true;
    state.channels = chRes.channels || [];
    state.channelClips = clipsRes.clips || [];

    const fSel = $('#chFilterSelect');
    if (fSel) {
      const prev = channelFilter;
      fSel.innerHTML =
        `<option value="all">Tất cả kênh (${chRes.totalClips || 0} clip)</option>` +
        state.channels.map((c) => `<option value="${esc(c.id)}">${esc(c.name)} (${c.clipCount})</option>`).join('');
      fSel.value = [...fSel.options].some((o) => o.value === prev) ? prev : 'all';
    }

    renderClipList();

    const targetId =
      (preserveSelection && state.selectedClipId && state.channelClips.some((c) => c.id === state.selectedClipId) && state.selectedClipId) ||
      state.channelClips[0]?.id ||
      null;
    if (targetId) {
      await selectClip(targetId);
    } else {
      state.selectedClipId = null;
      state.selectedClip = null;
      $('#clipHeading').textContent = 'Không có clip nào trong bộ lọc này';
      onTimelineRefresh();
    }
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
        return `
        <div class="mini-item ${c.id === state.selectedClipId ? 'active' : ''}" data-clip-id="${esc(c.id)}">
          <div class="mini-title">${esc(c.title)}</div>
          <div class="mini-meta">
            <span>${esc(c.channelId)} · mẫu ${esc(c.templateId)} · ${c.durationS}s</span>
            <span>${c.hasMp4 ? '🎬' : '📝'} ${syncIcon}</span>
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

    // Cập nhật Live Preview iframe trực tiếp từ scene/index.html viết tay!
    const frame = $('#livePreviewFrame');
    await new Promise((resolve) => {
      frame.onload = () => {
        seekLiveFrame(0.8, { syncAudio: false });
        resolve();
      };
      frame.src = detail.sceneUrl;
    });

    // Cập nhật MP4 / 16 khung / Audio preview
    updateClipMediaTabs(detail, { autoSwitchToMp4 });
    resetClipAudioState(detail);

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
      if (autoSwitchToMp4) switchPreviewMode('mp4');
    } else {
      mp4El.removeAttribute('src');
      mp4El.classList.add('hidden');
      mp4Empty.classList.remove('hidden');
      mp4Actions.classList.add('hidden');
      $('#previewBadge').textContent = `Live ${detail.durationS}s`;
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

  async function saveClipAudio(overrideLines = null) {
    if (!state.selectedClipId) return;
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
    state.audioDirty = true;
    renderClipVoiceLines(res.clip.audio?.voice?.lines || []);
    onTimelineRefresh();
    showToast('💾 Đã lưu audio.json (có sao lưu .bak)!');
  }

  async function ensureClipAudioPreview({ force = false } = {}) {
    if (!state.selectedClipId) return false;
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
      const job = await api('POST', `/api/clips/${encodeURIComponent(state.selectedClipId)}/render`, {
        quality: $('#clipRenderQuality').value,
      });
      applyRenderJobUI(job);
      showToast('🎬 Đã bắt đầu render MP4 clip bằng LumReels...');
    } catch (err) {
      showToast(`❌ ${err.message}`);
    }
  }

  // ==================== 2. MODAL XUẤT CAPCUT DESKTOP ====================
  async function openCapCutModal() {
    const isClip = state.workspace === 'channels';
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

    $('#btnClipAddVoiceLine')?.addEventListener('click', () => {
      const cur = readClipVoiceLinesFromForm();
      const lastT = cur.length ? cur[cur.length - 1].t + 2.5 : 0.3;
      cur.push({ t: Number(lastT.toFixed(1)), text: 'Câu đọc mới...' });
      renderClipVoiceLines(cur);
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
        if (state.audioDirty) await saveClipAudio();
        const ok = await ensureClipAudioPreview({ force: false });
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
        const isClip = state.workspace === 'channels';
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
        state.audioDirty = true;
        renderClipEditor(res.clip);
        onTimelineRefresh();
        showToast('⚡ Đã tự giãn mốc đọc clip chống chồng câu!');
      } catch (err) {
        showToast(`❌ ${err.message}`);
      }
    },
  };
}

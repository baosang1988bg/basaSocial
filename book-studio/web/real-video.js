// Module Workspace Video Thật Tự Quay BASA3D (projects/basa3d-real/) trong Book Studio Web Local.
// Zero-dependency browser ES module.

const $ = (sel, root = document) => root.querySelector(sel);

function esc(s) {
  return String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function fmtSize(bytes) {
  const n = Number(bytes || 0);
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  if (n >= 1024) return `${Math.round(n / 1024)} KB`;
  return `${n} B`;
}

const STATUS_META = {
  unpublished: { label: 'Chưa đăng', badge: 'badge-neutral' },
  'pending-check': { label: 'Chờ check', badge: 'badge-warn' },
  approved: { label: 'Đã duyệt', badge: 'badge-verify' },
  published: { label: 'Đã đăng', badge: 'badge-pd' },
};

const QUICK_SLOTS = [
  { key: '01_fail.mp4', label: '01 · Tay bản lỗi', hint: 'Nhựa màu nóng (hồng/đỏ)', accept: 'video/*,image/*' },
  { key: '02_slicer.mp4', label: '02 · Bambu Studio', hint: 'Quay màn hình 16:9 hoặc PNG', accept: 'video/*,image/*' },
  { key: '03_pass.mp4', label: '03 · Tay bản mượt', hint: 'Nhựa màu mát + ASMR', accept: 'video/*,image/*' },
  { key: 'voiceover.m4a', label: '04 · Giọng thu thật', hint: 'Tùy chọn (.m4a/.wav/.mp3)', accept: 'audio/*' },
];

export function createRealVideoWorkspace({
  state,
  api,
  showToast,
  stopLivePlayback,
  switchPreviewMode,
  applyRenderJobUI,
  onDirectEditDisable,
}) {
  let allProjects = [];
  let presets = [];
  let searchQuery = '';
  let currentDraft = null; // deep copy of config đang biên tập
  let pendingUploadSlot = null;

  function statusInfo(id) {
    return STATUS_META[id] || STATUS_META.unpublished;
  }

  async function enterWorkspace() {
    stopLivePlayback();
    onDirectEditDisable?.();
    await loadRealVideos({ preserveSelection: true });
  }

  async function loadRealVideos({ preserveSelection = true } = {}) {
    const res = await api('GET', '/api/real-videos');
    allProjects = res.projects || [];
    presets = res.presets || [];
    renderPresetSelect();
    renderProjectList();

    const filtered = getFilteredProjects();
    const targetId =
      (preserveSelection && state.selectedRealId && allProjects.some((p) => p.id === state.selectedRealId) && state.selectedRealId) ||
      filtered[0]?.id ||
      allProjects[0]?.id ||
      null;

    if (targetId) {
      await selectProject(targetId);
    } else {
      state.selectedRealId = null;
      state.selectedReal = null;
      currentDraft = null;
      renderEmptyEditor();
    }
  }

  function getFilteredProjects() {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allProjects;
    return allProjects.filter(
      (p) => p.title.toLowerCase().includes(q) || p.id.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q)
    );
  }

  function renderPresetSelect() {
    const sel = $('#realPresetSelect');
    if (!sel) return;
    const prev = sel.value;
    sel.innerHTML =
      presets
        .map(
          (p) =>
            `<option value="${esc(p.presetId)}">${p.exists ? '✓ ' : ''}${esc(p.episode)} · ${esc(p.title.slice(0, 42))}</option>`
        )
        .join('') + `<option value="__blank__">+ Tập trống tùy chỉnh...</option>`;
    if ([...sel.options].some((o) => o.value === prev)) sel.value = prev;
  }

  function renderProjectList() {
    const el = $('#realProjectList');
    if (!el) return;
    const items = getFilteredProjects();
    if (!items.length) {
      el.innerHTML = '<p class="muted" style="padding:8px">Chưa có tập Video Thật nào. Chọn preset ở trên rồi bấm + Tạo tập.</p>';
      return;
    }
    el.innerHTML = items
      .map((p) => {
        const st = statusInfo(p.publishStatus);
        const readyBadge = p.readyToRender
          ? '<span class="badge badge-pd badge-xs">Đủ clip</span>'
          : `<span class="badge badge-warn badge-xs">Thiếu ${p.missingFiles.length}</span>`;
        return `
        <div class="mini-item ${p.id === state.selectedRealId ? 'active' : ''}" data-real-id="${esc(p.id)}">
          <div class="mini-title">${esc(p.title)}</div>
          <div class="mini-meta">
            <span><span class="badge ${st.badge} badge-xs">${esc(st.label)}</span> ${readyBadge} · ${p.durationS}s</span>
            <span>${p.hasMp4 ? '🎬' : '🎥'}</span>
          </div>
        </div>`;
      })
      .join('');
  }

  function renderEmptyEditor() {
    if ($('#realKicker')) $('#realKicker').textContent = 'projects/basa3d-real/';
    if ($('#realHeading')) $('#realHeading').textContent = 'Chọn hoặc tạo 1 tập Video Thật';
    if ($('#realBeatsList')) $('#realBeatsList').innerHTML = '<p class="muted">Chưa có dự án nào được chọn.</p>';
    if ($('#realRawSlots')) $('#realRawSlots').innerHTML = '';
  }

  async function selectProject(id, { autoSwitchToMp4 = false } = {}) {
    const detail = await api('GET', `/api/real-videos/${encodeURIComponent(id)}`);
    state.selectedRealId = detail.id;
    state.selectedReal = detail;
    currentDraft = JSON.parse(JSON.stringify(detail.config || {}));
    if (!Array.isArray(currentDraft.beats)) currentDraft.beats = [];
    if (!currentDraft.audio) currentDraft.audio = { voiceMode: 'tts', engine: 'vieneu', voice: 'Hải Đăng', speed: 1.08, keepClipAudio: true, clipAudioGain: 0.65, loudnorm: true };

    renderProjectList();
    renderEditor(detail);
    updatePreviewPane(detail, { autoSwitchToMp4 });

    try {
      const rJob = await api('GET', `/api/render-jobs/${encodeURIComponent(`real:${detail.id}`)}`);
      applyRenderJobUI(rJob);
    } catch {}
  }

  function renderEditor(detail) {
    const cfg = currentDraft;
    $('#realKicker').textContent = `${detail.projectDir} · ${detail.beatCount} nhịp · ~${detail.durationS}s`;
    $('#realHeading').textContent = detail.title;
    $('#realTitleInput').value = cfg.title || '';
    $('#realPropsHint').textContent = detail.propsHint
      ? `💡 Đạo cụ 2 màu: ${detail.propsHint}`
      : '💡 Quay tay trước tường xám + bàn tối; màu nóng = lỗi, màu mát = chuẩn.';
    $('#realPublishStatus').value = detail.publishStatus || 'unpublished';
    $('#realFormatSelect').value = cfg.safeZone || 'tiktok';
    $('#realVoiceMode').value = cfg.audio?.voiceMode || 'tts';
    $('#realTtsVoice').value = cfg.audio?.voice || 'Hải Đăng';
    $('#realVoiceSpeed').value = String(cfg.audio?.speed ?? 1.08);
    $('#realKeepAsmr').checked = cfg.audio?.keepClipAudio !== false;
    $('#realAsmrGain').value = String(cfg.audio?.clipAudioGain ?? 0.65);

    renderRawSlots(detail);
    renderBeatsList(detail);
  }

  function renderRawSlots(detail) {
    const wrap = $('#realRawSlots');
    if (!wrap) return;
    const rawFiles = detail.rawFiles || [];
    const byName = new Map(rawFiles.map((f) => [f.name, f]));

    const slotsHtml = QUICK_SLOTS.map((slot) => {
      const basePrefix = slot.key.replace(/\.[^.]+$/, '');
      const matched =
        byName.get(slot.key) ||
        rawFiles.find((f) => f.name.toLowerCase().startsWith(basePrefix.toLowerCase() + '.'));
      const ok = Boolean(matched);
      return `
      <div class="real-slot-card ${ok ? 'ok' : ''}">
        <div class="real-slot-top">
          <strong>${esc(slot.label)}</strong>
          <span class="badge ${ok ? 'badge-pd' : 'badge-neutral'} badge-xs">${ok ? `✓ ${fmtSize(matched.size)}` : 'Chưa có'}</span>
        </div>
        <div class="muted" style="font-size:11px;margin:2px 0 6px">${esc(ok ? matched.name : slot.hint)}</div>
        <div style="display:flex;gap:4px">
          <button type="button" class="btn btn-sm ${ok ? 'btn-ghost' : 'btn-primary'} btn-real-upload-slot" data-slot="${esc(slot.key)}" data-accept="${esc(slot.accept)}">${ok ? '↻ Đổi file' : '⬆️ Tải lên'}</button>
          ${ok ? `<button type="button" class="btn btn-sm btn-ghost btn-real-del-raw" data-raw="${esc(matched.name)}" title="Xoá file thô">🗑️</button>` : ''}
        </div>
      </div>`;
    }).join('');

    const extras = rawFiles.filter(
      (f) => !QUICK_SLOTS.some((s) => f.name.toLowerCase().startsWith(s.key.replace(/\.[^.]+$/, '').toLowerCase() + '.'))
    );
    const extrasHtml = extras.length
      ? `<div class="real-extra-files"><span class="muted">File khác trong raw/:</span> ${extras
          .map(
            (f) =>
              `<span class="badge badge-neutral">${esc(f.name)} (${fmtSize(f.size)}) <button type="button" class="btn-real-del-raw" data-raw="${esc(f.name)}" style="border:none;background:none;cursor:pointer;padding:0 2px">✕</button></span>`
          )
          .join(' ')}</div>`
      : '';

    wrap.innerHTML = `<div class="real-slots-grid">${slotsHtml}</div>${extrasHtml}`;
  }

  function renderBeatsList(detail) {
    const wrap = $('#realBeatsList');
    if (!wrap) return;
    const rawOpts = (detail.rawFiles || []).map((f) => f.relPath);
    const defaultOpts = ['raw/01_fail.mp4', 'raw/02_slicer.mp4', 'raw/03_pass.mp4'];
    const allSrcOpts = [...new Set([...defaultOpts, ...rawOpts])];

    const srcSelectHtml = (cls, val) => {
      const list = val && !allSrcOpts.includes(val) ? [val, ...allSrcOpts] : allSrcOpts;
      return `<select class="${cls}">${list.map((s) => `<option value="${esc(s)}" ${s === val ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select>`;
    };

    wrap.innerHTML = (currentDraft.beats || [])
      .map((b, idx) => {
        const isSlicer = b.type === 'slicer-split';
        const isCompare = b.type === 'compare-split';
        const z = b.zoomCrop || { x: 0, y: 0.28, w: 0.275, h: 0.39 };
        const hb = b.highlightBox || null;
        return `
        <div class="real-beat-card" data-bidx="${idx}">
          <div class="real-beat-head">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <span class="badge badge-accent">#${idx + 1}</span>
              <select class="rb-type" aria-label="Loại nhịp">
                <option value="real" ${b.type === 'real' ? 'selected' : ''}>🎥 Quay tay (real)</option>
                <option value="slicer-split" ${isSlicer ? 'selected' : ''}>🖥️ Slicer 2 tầng (slicer-split)</option>
                <option value="compare-split" ${isCompare ? 'selected' : ''}>⚖️ So sánh 2 bên (compare-split)</option>
              </select>
              <label class="inline-mini">Bắt đầu(s) <input type="number" step="0.1" min="0" class="rb-start" value="${Number(b.start ?? b.leftStart ?? 0)}" /></label>
              <label class="inline-mini">Dài(s) <input type="number" step="0.1" min="0.5" max="15" class="rb-dur" value="${Number(b.duration ?? 2.5)}" /></label>
              ${b.type === 'real' ? `<label class="inline-mini">ASMR <input type="number" step="0.05" min="0" max="2" class="rb-asmr" value="${Number(b.asmrGain ?? 0.8)}" /></label>` : ''}
            </div>
            <div style="display:flex;gap:4px">
              <button type="button" class="btn btn-sm btn-ghost rb-up" title="Lên">↑</button>
              <button type="button" class="btn btn-sm btn-ghost rb-down" title="Xuống">↓</button>
              <button type="button" class="btn btn-sm btn-ghost rb-del" title="Xoá nhịp">✕</button>
            </div>
          </div>

          <div class="real-beat-grid">
            ${
              isCompare
                ? `<label>Clip trái (Lỗi) ${srcSelectHtml('rb-left-src', b.leftSrc || 'raw/01_fail.mp4')}</label>
                   <label>Clip phải (Chuẩn) ${srcSelectHtml('rb-right-src', b.rightSrc || 'raw/03_pass.mp4')}</label>
                   <label>Nhãn trái <input type="text" class="rb-left-lbl" value="${esc(b.leftLabel || 'TRƯỚC · LỖI')}" /></label>
                   <label>Nhãn phải <input type="text" class="rb-right-lbl" value="${esc(b.rightLabel || 'SAU · MƯỢT')}" /></label>`
                : `<label>File nguồn ${srcSelectHtml('rb-src', b.src || 'raw/01_fail.mp4')}</label>
                   <label>Tiêu đề vàng trên (Header) <input type="text" class="rb-header" value="${esc(b.header || '')}" placeholder="VD: 01. X-Y HOLE: +0,1 MM" /></label>`
            }
            ${
              isCompare
                ? `<label>Tiêu đề vàng trên (Header) <input type="text" class="rb-header" value="${esc(b.header || '')}" /></label>
                   <label>Nhãn kết cuối (Pill xanh) <input type="text" class="rb-badge" value="${esc(b.outroBadge || '')}" placeholder="LƯU NGAY · THEO DÕI BASA3D" /></label>`
                : `<label>Dòng phụ nền tối (tùy chọn) <input type="text" class="rb-sub" value="${esc(b.subHeader || '')}" placeholder="VD: NỚI LỖ ĐAI ỐC BÊN TRONG" /></label>
                   <label>Lời đọc &amp; phụ đề nhảy chữ <input type="text" class="rb-voice" value="${esc(b.voiceText || '')}" placeholder="Câu thoại ngắn 1 nhịp..." /></label>`
            }
          </div>

          ${
            isSlicer
              ? `<div class="real-slicer-box">
                  <div class="real-slicer-row">
                    <span class="muted">🔍 Zoom Panel (0..1):</span>
                    <label>x <input type="number" step="0.01" min="0" max="1" class="rb-zx" value="${z.x}" /></label>
                    <label>y <input type="number" step="0.01" min="0" max="1" class="rb-zy" value="${z.y}" /></label>
                    <label>w <input type="number" step="0.01" min="0.05" max="1" class="rb-zw" value="${z.w}" /></label>
                    <label>h <input type="number" step="0.01" min="0.05" max="1" class="rb-zh" value="${z.h}" /></label>
                  </div>
                  <div class="real-slicer-row">
                    <label style="display:inline-flex;align-items:center;gap:4px"><input type="checkbox" class="rb-hb-on" ${hb ? 'checked' : ''} /> 🟧 Khung cam:</label>
                    <label>rx <input type="number" step="0.01" min="0" max="1" class="rb-hx" value="${hb ? hb.rx : 0.03}" /></label>
                    <label>ry <input type="number" step="0.01" min="0" max="1" class="rb-hy" value="${hb ? hb.ry : 0.49}" /></label>
                    <label>rw <input type="number" step="0.01" min="0.05" max="1" class="rb-hw" value="${hb ? hb.rw : 0.93}" /></label>
                    <label>rh <input type="number" step="0.01" min="0.03" max="1" class="rb-hh" value="${hb ? hb.rh : 0.14}" /></label>
                  </div>
                </div>`
              : ''
          }
        </div>`;
      })
      .join('');
  }

  function collectDraftFromDom() {
    if (!currentDraft) return null;
    currentDraft.title = ($('#realTitleInput')?.value || '').trim() || currentDraft.title;
    currentDraft.safeZone = $('#realFormatSelect')?.value || 'tiktok';
    currentDraft.publishStatus = $('#realPublishStatus')?.value || 'unpublished';
    currentDraft.audio = {
      ...(currentDraft.audio || {}),
      voiceMode: $('#realVoiceMode')?.value || 'tts',
      voice: $('#realTtsVoice')?.value || 'Hải Đăng',
      speed: Number($('#realVoiceSpeed')?.value || 1.08),
      keepClipAudio: Boolean($('#realKeepAsmr')?.checked),
      clipAudioGain: Number($('#realAsmrGain')?.value || 0.65),
      loudnorm: true,
    };

    const cards = [...document.querySelectorAll('#realBeatsList .real-beat-card')];
    currentDraft.beats = cards.map((card, i) => {
      const prev = currentDraft.beats[i] || {};
      const type = card.querySelector('.rb-type')?.value || 'real';
      const duration = Math.max(0.5, Number(card.querySelector('.rb-dur')?.value || 2.5));
      const header = (card.querySelector('.rb-header')?.value || '').trim();
      const base = { type, duration, header };

      if (type === 'compare-split') {
        base.leftSrc = card.querySelector('.rb-left-src')?.value || 'raw/01_fail.mp4';
        base.leftStart = Number(card.querySelector('.rb-start')?.value || 0.5);
        base.rightSrc = card.querySelector('.rb-right-src')?.value || 'raw/03_pass.mp4';
        base.rightStart = Number(card.querySelector('.rb-start')?.value || 0.5);
        base.leftLabel = (card.querySelector('.rb-left-lbl')?.value || 'TRƯỚC · LỖI').trim();
        base.rightLabel = (card.querySelector('.rb-right-lbl')?.value || 'SAU · MƯỢT').trim();
        base.showCaptions = false;
        const badge = (card.querySelector('.rb-badge')?.value || '').trim();
        if (badge) base.outroBadge = badge;
      } else {
        base.src = card.querySelector('.rb-src')?.value || 'raw/01_fail.mp4';
        base.start = Math.max(0, Number(card.querySelector('.rb-start')?.value || 0));
        const sub = (card.querySelector('.rb-sub')?.value || '').trim();
        const voiceText = (card.querySelector('.rb-voice')?.value || '').trim();
        if (sub) base.subHeader = sub;
        if (voiceText) base.voiceText = voiceText;
        if (type === 'real') {
          base.asmrGain = Number(card.querySelector('.rb-asmr')?.value ?? prev.asmrGain ?? 0.8);
        }
        if (type === 'slicer-split') {
          base.zoomCrop = {
            x: Number(card.querySelector('.rb-zx')?.value ?? 0),
            y: Number(card.querySelector('.rb-zy')?.value ?? 0.28),
            w: Number(card.querySelector('.rb-zw')?.value ?? 0.275),
            h: Number(card.querySelector('.rb-zh')?.value ?? 0.39),
          };
          if (card.querySelector('.rb-hb-on')?.checked) {
            base.highlightBox = {
              rx: Number(card.querySelector('.rb-hx')?.value ?? 0.03),
              ry: Number(card.querySelector('.rb-hy')?.value ?? 0.49),
              rw: Number(card.querySelector('.rb-hw')?.value ?? 0.93),
              rh: Number(card.querySelector('.rb-hh')?.value ?? 0.14),
            };
          }
        }
      }
      return base;
    });
    return currentDraft;
  }

  function updatePreviewPane(detail, { autoSwitchToMp4 = false } = {}) {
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
      dlBtn.href = `/api/real-videos/${encodeURIComponent(detail.id)}/media/mp4?format=${encodeURIComponent(detail.activeFormat || detail.safeZone || 'tiktok')}&download=1`;
      $('#previewBadge').textContent = `🎥 MP4 (${detail.activeFormat || detail.safeZone})`;
      switchPreviewMode('mp4');
    } else {
      mp4El.removeAttribute('src');
      mp4El.classList.add('hidden');
      mp4Empty.classList.remove('hidden');
      mp4Actions.classList.add('hidden');
      $('#previewBadge').textContent = `🎥 ${detail.durationS}s · Chưa dựng`;
      if (autoSwitchToMp4 || state.previewMode === 'live') switchPreviewMode('mp4');
    }

    if (detail.previewUrl) {
      sheetImg.src = detail.previewUrl;
      sheetImg.classList.remove('hidden');
      sheetEmpty.classList.add('hidden');
    } else {
      sheetImg.removeAttribute('src');
      sheetImg.classList.add('hidden');
      sheetEmpty.classList.remove('hidden');
    }
  }

  async function saveCurrentProject({ silent = false } = {}) {
    if (!state.selectedRealId || !currentDraft) return null;
    const payload = collectDraftFromDom();
    const updated = await api('PUT', `/api/real-videos/${encodeURIComponent(state.selectedRealId)}`, payload);
    state.selectedReal = updated;
    currentDraft = JSON.parse(JSON.stringify(updated.config));
    const idx = allProjects.findIndex((p) => p.id === updated.id);
    if (idx >= 0) allProjects[idx] = updated;
    renderProjectList();
    renderEditor(updated);
    if (!silent) showToast('💾 Đã lưu cấu hình reel.json!');
    return updated;
  }

  async function triggerRender({ allFormats = false } = {}) {
    if (!state.selectedRealId) return showToast('Chọn 1 tập Video Thật trước');
    try {
      const updated = await saveCurrentProject({ silent: true });
      if (!updated?.readyToRender) {
        return showToast(`⚠️ Thiếu file clip thô: ${(updated?.missingFiles || []).join(', ')}. Hãy tải clip lên hoặc bấm "Nạp clip mẫu".`);
      }
      const format = $('#realFormatSelect')?.value || 'tiktok';
      const voiceMode = $('#realVoiceMode')?.value || 'tts';
      const safeGuide = Boolean($('#realSafeGuide')?.checked);
      const job = await api('POST', `/api/real-videos/${encodeURIComponent(state.selectedRealId)}/render`, {
        format,
        voiceMode,
        safeGuide,
        allFormats,
      });
      applyRenderJobUI(job);
      showToast(allFormats ? '🌐 Đang xuất đồng thời 4 nền tảng...' : `🎬 Đang dựng Video Thật (${format})...`);
    } catch (err) {
      showToast(`❌ ${err.message}`);
    }
  }

  async function uploadRawFile(file, slotFilename) {
    if (!state.selectedRealId || !file) return;
    // Nếu slot là 02_slicer.mp4 mà người dùng chọn ảnh PNG/JPG thì giữ nguyên đuôi ảnh
    let targetName = slotFilename || file.name;
    const origExt = (file.name.match(/\.[^.]+$/) || [''])[0].toLowerCase();
    if (slotFilename && slotFilename.startsWith('02_slicer') && ['.png', '.jpg', '.jpeg', '.webp'].includes(origExt)) {
      targetName = `02_slicer${origExt}`;
    } else if (slotFilename && slotFilename.startsWith('voiceover') && ['.wav', '.mp3', '.m4a'].includes(origExt)) {
      targetName = `voiceover${origExt}`;
    }

    showToast(`⬆️ Đang tải ${targetName} (${fmtSize(file.size)})...`);
    const res = await fetch(
      `/api/real-videos/${encodeURIComponent(state.selectedRealId)}/upload?filename=${encodeURIComponent(targetName)}`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/octet-stream' },
        body: file,
      }
    );
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

    // Nếu người dùng tải voiceover.* thì tự động gán audio.voiceFile
    if (targetName.startsWith('voiceover.')) {
      currentDraft.audio = { ...(currentDraft.audio || {}), voiceFile: `raw/${targetName}` };
      await api('PUT', `/api/real-videos/${encodeURIComponent(state.selectedRealId)}`, { audio: currentDraft.audio });
    }
    showToast(`✅ Đã tải lên raw/${targetName}`);
    await loadRealVideos({ preserveSelection: true });
  }

  function bindEvents() {
    $('#btnReloadReal')?.addEventListener('click', () => {
      loadRealVideos({ preserveSelection: true }).catch((err) => showToast(`❌ ${err.message}`));
    });

    $('#realSearch')?.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      renderProjectList();
    });

    $('#realProjectList')?.addEventListener('click', (e) => {
      const item = e.target.closest('[data-real-id]');
      if (item) selectProject(item.dataset.realId).catch((err) => showToast(`❌ ${err.message}`));
    });

    $('#btnCreateRealProject')?.addEventListener('click', async () => {
      const presetId = $('#realPresetSelect')?.value;
      try {
        let body = {};
        if (presetId === '__blank__') {
          const customTitle = prompt('Nhập tiêu đề tập Video Thật mới:', 'Mẹo in 3D thực chiến BASA3D');
          if (!customTitle) return;
          body = { title: customTitle };
        } else {
          body = { presetId };
        }
        const created = await api('POST', '/api/real-videos', body);
        showToast(`✅ Đã tạo tập "${created.title}"`);
        state.selectedRealId = created.id;
        await loadRealVideos({ preserveSelection: true });
      } catch (err) {
        showToast(`❌ ${err.message}`);
      }
    });

    $('#btnSaveReal')?.addEventListener('click', () => {
      saveCurrentProject().catch((err) => showToast(`❌ ${err.message}`));
    });

    $('#btnRenderReal')?.addEventListener('click', () => triggerRender({ allFormats: false }));
    $('#btnRenderRealAll')?.addEventListener('click', () => triggerRender({ allFormats: true }));

    $('#btnFillDemoReal')?.addEventListener('click', async () => {
      if (!state.selectedRealId) return;
      try {
        showToast('🧪 Đang nạp 3 clip mẫu giả lập vào raw/...');
        await api('POST', `/api/real-videos/${encodeURIComponent(state.selectedRealId)}/fill-demo`, {});
        showToast('✅ Đã nạp đủ 3 clip mẫu! Bấm "🎬 Dựng Video MP4" để xem thử.');
        await loadRealVideos({ preserveSelection: true });
      } catch (err) {
        showToast(`❌ ${err.message}`);
      }
    });

    $('#btnDeleteReal')?.addEventListener('click', async () => {
      if (!state.selectedRealId) return;
      if (!confirm(`Xoá dự án Video Thật "${state.selectedReal?.title}"?`)) return;
      try {
        await api('DELETE', `/api/real-videos/${encodeURIComponent(state.selectedRealId)}`);
        state.selectedRealId = null;
        showToast('🗑️ Đã xoá dự án Video Thật');
        await loadRealVideos({ preserveSelection: false });
      } catch (err) {
        showToast(`❌ ${err.message}`);
      }
    });

    $('#realPublishStatus')?.addEventListener('change', () => {
      saveCurrentProject().catch((err) => showToast(`❌ ${err.message}`));
    });

    const fileInput = $('#realFileInput');
    $('#realRawSlots')?.addEventListener('click', (e) => {
      const upBtn = e.target.closest('.btn-real-upload-slot');
      if (upBtn && fileInput) {
        pendingUploadSlot = upBtn.dataset.slot || null;
        fileInput.accept = upBtn.dataset.accept || '*/*';
        fileInput.value = '';
        fileInput.click();
        return;
      }
      const delBtn = e.target.closest('.btn-real-del-raw');
      if (delBtn && state.selectedRealId) {
        const fname = delBtn.dataset.raw;
        api('DELETE', `/api/real-videos/${encodeURIComponent(state.selectedRealId)}/raw/${encodeURIComponent(fname)}`)
          .then(() => {
            showToast(`🗑️ Đã xoá raw/${fname}`);
            return loadRealVideos({ preserveSelection: true });
          })
          .catch((err) => showToast(`❌ ${err.message}`));
      }
    });

    $('#btnUploadExtraRaw')?.addEventListener('click', () => {
      if (!fileInput || !state.selectedRealId) return;
      pendingUploadSlot = null;
      fileInput.accept = 'video/*,image/*,audio/*';
      fileInput.value = '';
      fileInput.click();
    });

    fileInput?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) {
        uploadRawFile(file, pendingUploadSlot).catch((err) => showToast(`❌ ${err.message}`));
      }
    });

    $('#btnAddRealBeat')?.addEventListener('click', () => {
      if (!currentDraft) return;
      collectDraftFromDom();
      currentDraft.beats.push({
        type: 'real',
        src: 'raw/03_pass.mp4',
        start: 0,
        duration: 2.5,
        asmrGain: 0.9,
        header: 'BƯỚC TIẾP THEO',
        voiceText: 'Mô tả ngắn cho nhịp này.',
      });
      renderBeatsList(state.selectedReal);
    });

    $('#realBeatsList')?.addEventListener('change', (e) => {
      if (e.target.classList.contains('rb-type')) {
        collectDraftFromDom();
        renderBeatsList(state.selectedReal);
      }
    });

    $('#realBeatsList')?.addEventListener('click', (e) => {
      const card = e.target.closest('.real-beat-card');
      if (!card || !currentDraft) return;
      const idx = Number(card.dataset.bidx);
      if (e.target.closest('.rb-del')) {
        collectDraftFromDom();
        currentDraft.beats.splice(idx, 1);
        renderBeatsList(state.selectedReal);
      } else if (e.target.closest('.rb-up') && idx > 0) {
        collectDraftFromDom();
        const tmp = currentDraft.beats[idx - 1];
        currentDraft.beats[idx - 1] = currentDraft.beats[idx];
        currentDraft.beats[idx] = tmp;
        renderBeatsList(state.selectedReal);
      } else if (e.target.closest('.rb-down') && idx < currentDraft.beats.length - 1) {
        collectDraftFromDom();
        const tmp = currentDraft.beats[idx + 1];
        currentDraft.beats[idx + 1] = currentDraft.beats[idx];
        currentDraft.beats[idx] = tmp;
        renderBeatsList(state.selectedReal);
      }
    });
  }

  bindEvents();

  return {
    enterWorkspace,
    loadRealVideos,
    selectProject,
    saveCurrentProject,
    triggerRender,
    applySafeFormat: async (preset) => {
      if (!state.selectedRealId || !currentDraft) return;
      $('#realFormatSelect').value = preset;
      await saveCurrentProject({ silent: true });
      showToast(`📐 Đã áp format Safe Zone "${preset}" cho Video Thật — bấm Dựng Video MP4 để xuất!`);
    },
  };
}

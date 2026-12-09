// Module Timeline Dock (2 track: Cảnh hình + Lời đọc) & Sửa trực tiếp 9:16 (Pan/Zoom Crop + Sửa text inline).
// Zero-dependency browser ES module.

const $ = (sel, root = document) => root.querySelector(sel);

function esc(s) {
  return String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function createTimelineAndDirectEdit({
  state,
  api,
  showToast,
  seekLiveFrame,
  stopLivePlayback,
  switchPreviewMode,
  onBookTimelineCommitted,
  onBookAutoFit,
  onBookResetTimeline,
  onBookInlineTextSaved,
  onBookCropCommitted,
  onClipVoiceLineMoved,
  onClipAutoFit,
}) {
  let tlZoom = 1;
  let directEditOn = false;
  let activeSlotId = null;
  let activeCrop = { x: 50, y: 50, zoom: 1, motion: 'ken-burns' };
  let captionLayout = { offsetY: 0, scale: 1 };
  let dragSaveTimer = null;

  const isClipWs = () => state.workspace === 'basa3d' || state.workspace === 'channels';

  // ==================== 1. TIMELINE DOCK (2 TRACKS) ====================
  function getActiveTimelineModel() {
    if (isClipWs() && state.selectedClip) {
      const c = state.selectedClip;
      const dur = Math.max(5, Number(c.durationS) || 25);
      const slots = (c.timeline?.slots || []).map((s, i) => ({
        slot: s.slot || `scene-${i + 1}`,
        label: s.label || `Cảnh ${i + 1}`,
        text: s.text || '',
        t0: Number(s.t0) || 0,
        t1: Number(s.t1) || dur,
        resizable: false,
      }));
      const voiceMeta = c.audioMeta?.voice || [];
      const voiceLines = (c.audio?.voice?.lines || []).map((l, i) => ({
        index: i,
        t: Number(l.t) || 0,
        text: l.text || '',
        say: l.say || '',
        dur: Number(voiceMeta[i]?.dur) || Math.max(1.2, Math.min(6.5, (String(l.text || '').length / 15) + 0.35)),
        isRealDur: Number.isFinite(Number(voiceMeta[i]?.dur)),
      }));
      return { mode: 'clip', durationS: dur, slots, voiceLines };
    }

    if (state.timeline && state.slots?.length) {
      const dur = Math.max(10, Number(state.timeline.durationS) || 35);
      const slots = state.slots.map((s, idx) => ({
        slot: s.slot,
        label: s.label,
        text: s.text,
        t0: Number(s.t0) || 0,
        t1: Number(s.t1) || dur,
        resizable: idx < state.slots.length - 1,
      }));
      const voiceMeta = state.audioMeta?.voice || [];
      const voiceLines = (state.timeline.voiceLines || []).map((l, i) => ({
        index: i,
        t: Number(l.t) || 0,
        text: l.text || '',
        say: l.say || '',
        dur: Number(voiceMeta[i]?.dur) || Math.max(1.2, Math.min(7.5, (String(l.text || '').length / 15) + 0.35)),
        isRealDur: Number.isFinite(Number(voiceMeta[i]?.dur)),
      }));
      return { mode: 'book', durationS: dur, slots, voiceLines };
    }

    return null;
  }

  function updatePlayhead(t) {
    const ph = $('#tlPlayhead');
    if (!ph) return;
    const dur = Math.max(1, state.duration || 40);
    const pct = clamp((Number(t) || 0) / dur, 0, 1) * 100;
    ph.style.left = `${pct.toFixed(3)}%`;
  }

  function sceneClass(slot) {
    if (slot === 'hook') return 'tl-scene-hook';
    if (slot === 'quote') return 'tl-scene-quote';
    if (slot === 'cta') return 'tl-scene-cta';
    return 'tl-scene-card';
  }

  function renderTimelineDock() {
    const canvas = $('#tlCanvas');
    const ruler = $('#tlRuler');
    const scenesTrack = $('#tlTrackScenes');
    const voiceTrack = $('#tlTrackVoice');
    const badge = $('#tlOverlapBadge');
    if (!canvas || !ruler || !scenesTrack || !voiceTrack) return;

    const model = getActiveTimelineModel();
    if (!model) {
      ruler.innerHTML = '';
      scenesTrack.innerHTML = '<div class="muted" style="padding:12px">Chọn tập sách hoặc clip kênh để chỉnh Timeline.</div>';
      voiceTrack.innerHTML = '';
      badge?.classList.add('hidden');
      return;
    }

    const dur = model.durationS;
    canvas.style.width = `${Math.round(tlZoom * 100)}%`;

    // 1. Ruler ticks
    const step = dur <= 25 ? 2 : dur <= 50 ? 5 : 10;
    let rulerHtml = '';
    for (let s = 0; s <= dur; s += step) {
      const left = (s / dur) * 100;
      rulerHtml += `<div class="tl-tick" style="left:${left.toFixed(2)}%">${s}s</div>`;
    }
    ruler.innerHTML = rulerHtml;

    // 2. Scene blocks
    scenesTrack.innerHTML = model.slots
      .map((s, idx) => {
        const left = (s.t0 / dur) * 100;
        const width = Math.max(2, ((s.t1 - s.t0) / dur) * 100);
        const span = (s.t1 - s.t0).toFixed(1);
        return `
          <div class="tl-block ${sceneClass(s.slot)}" data-tl-slot-idx="${idx}" data-tl-slot="${esc(s.slot)}"
               style="left:${left.toFixed(3)}%;width:${width.toFixed(3)}%"
               title="${esc(s.label)} (${s.t0.toFixed(1)}s → ${s.t1.toFixed(1)}s · ${span}s): ${esc(s.text)}">
            <span>${esc(s.label)}</span>
            <span class="tl-block-sub">${s.t0.toFixed(1)}s · ${span}s</span>
            ${s.resizable ? `<div class="tl-handle" data-tl-resize="${idx}" title="Kéo để chỉnh thời lượng giữa ${esc(s.label)} và cảnh tiếp theo"></div>` : ''}
          </div>`;
      })
      .join('');

    // 3. Voice blocks + overlap detection
    let overlaps = 0;
    voiceTrack.innerHTML = model.voiceLines
      .map((vl, idx) => {
        const end = vl.t + vl.dur;
        const nextT = idx + 1 < model.voiceLines.length ? model.voiceLines[idx + 1].t : dur;
        const isOverlap = end > nextT + 0.12;
        if (isOverlap) overlaps++;
        const left = clamp((vl.t / dur) * 100, 0, 98);
        const width = Math.max(3, Math.min(100 - left, (vl.dur / dur) * 100));
        return `
          <div class="tl-block tl-voice-block ${isOverlap ? 'overlap' : ''}" data-tl-voice="${idx}"
               style="left:${left.toFixed(3)}%;width:${width.toFixed(3)}%"
               title="Câu ${idx + 1} @ ${vl.t.toFixed(2)}s (~${vl.dur.toFixed(1)}s${vl.isRealDur ? ' thật' : ' ước lượng'}): ${esc(vl.text)}">
            <span>#${idx + 1} ${esc(vl.text.slice(0, 26))}</span>
            <span class="tl-block-sub">${vl.t.toFixed(1)}s → ${end.toFixed(1)}s</span>
          </div>`;
      })
      .join('');

    if (badge) {
      badge.classList.remove('hidden');
      if (overlaps > 0) {
        badge.className = 'badge badge-err';
        badge.textContent = `⚠️ ${overlaps} câu chồng nhịp`;
      } else {
        badge.className = 'badge badge-pd';
        badge.textContent = '✓ Nhịp đọc thoáng';
      }
    }

    const resetBtn = $('#btnTlReset');
    if (resetBtn) resetBtn.classList.toggle('hidden', model.mode !== 'book');
    updatePlayhead(state.currentTime);
  }

  function pointerToTime(clientX) {
    const canvas = $('#tlCanvas');
    const rect = canvas.getBoundingClientRect();
    const dur = Math.max(1, state.duration || 40);
    const ratio = clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 1);
    return Number((ratio * dur).toFixed(2));
  }

  function bindTimelineInteractions() {
    const ruler = $('#tlRuler');
    const scenesTrack = $('#tlTrackScenes');
    const voiceTrack = $('#tlTrackVoice');

    // Scrub playhead on ruler
    ruler?.addEventListener('pointerdown', (e) => {
      stopLivePlayback();
      switchPreviewMode('live');
      const move = (ev) => seekLiveFrame(pointerToTime(ev.clientX));
      move(e);
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    });

    // Click scene block to seek OR drag handle to resize boundary
    scenesTrack?.addEventListener('pointerdown', (e) => {
      const handle = e.target.closest('[data-tl-resize]');
      const model = getActiveTimelineModel();
      if (!model) return;

      if (handle && model.mode === 'book') {
        e.preventDefault();
        e.stopPropagation();
        stopLivePlayback();
        const idx = Number(handle.dataset.tlResize);
        const leftSlot = model.slots[idx];
        const rightSlot = model.slots[idx + 1];
        if (!leftSlot || !rightSlot) return;

        const minT = leftSlot.t0 + 1.0;
        const maxT = rightSlot.t1 - 1.0;
        let currentBoundary = leftSlot.t1;

        const onMove = (ev) => {
          currentBoundary = Number(clamp(pointerToTime(ev.clientX), minT, maxT).toFixed(1));
          state.slots[idx].t1 = currentBoundary;
          state.slots[idx + 1].t0 = currentBoundary;
          renderTimelineDock();
          seekLiveFrame(Math.max(0, currentBoundary - 0.15));
        };
        const onUp = () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          const slotsOv = {};
          for (const s of state.slots) {
            slotsOv[s.slot] = { t0: Number(s.t0.toFixed(2)), t1: Number(s.t1.toFixed(2)) };
          }
          const voiceOv = (state.timeline?.voiceLines || []).map((vl, i) => ({
            index: i,
            t: Number(vl.t),
            ...(vl.say ? { say: vl.say } : {}),
          }));
          onBookTimelineCommitted({ slots: slotsOv, voiceLines: voiceOv });
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        return;
      }

      const block = e.target.closest('[data-tl-slot-idx]');
      if (block) {
        const idx = Number(block.dataset.tlSlotIdx);
        const s = model.slots[idx];
        if (s) {
          stopLivePlayback();
          switchPreviewMode('live');
          seekLiveFrame(Math.min(model.durationS - 0.1, s.t0 + 0.5));
        }
      }
    });

    // Drag voice block horizontally to shift start time t
    voiceTrack?.addEventListener('pointerdown', (e) => {
      const block = e.target.closest('[data-tl-voice]');
      const model = getActiveTimelineModel();
      if (!block || !model) return;
      e.preventDefault();
      stopLivePlayback();

      const idx = Number(block.dataset.tlVoice);
      const startX = e.clientX;
      const origT = model.voiceLines[idx]?.t || 0;
      const canvasRect = $('#tlCanvas').getBoundingClientRect();
      let newT = origT;
      let moved = false;

      const onMove = (ev) => {
        const dx = ev.clientX - startX;
        if (Math.abs(dx) > 3) moved = true;
        const dt = (dx / Math.max(1, canvasRect.width)) * model.durationS;
        newT = Number(clamp(origT + dt, 0, model.durationS - 0.3).toFixed(1));
        if (model.mode === 'book' && state.timeline?.voiceLines?.[idx]) {
          state.timeline.voiceLines[idx].t = newT;
        } else if (model.mode === 'clip' && state.selectedClip?.audio?.voice?.lines?.[idx]) {
          state.selectedClip.audio.voice.lines[idx].t = newT;
        }
        renderTimelineDock();
      };

      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        if (!moved) {
          seekLiveFrame(origT);
          return;
        }
        if (model.mode === 'book') {
          const slotsOv = {};
          for (const s of state.slots) {
            slotsOv[s.slot] = { t0: Number(s.t0.toFixed(2)), t1: Number(s.t1.toFixed(2)) };
          }
          const voiceOv = (state.timeline?.voiceLines || []).map((vl, i) => ({
            index: i,
            t: Number(vl.t),
            ...(vl.say ? { say: vl.say } : {}),
          }));
          onBookTimelineCommitted({ slots: slotsOv, voiceLines: voiceOv });
        } else {
          onClipVoiceLineMoved(idx, newT);
        }
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });

    $('#tlZoomSelect')?.addEventListener('change', (e) => {
      tlZoom = Number(e.target.value) || 1;
      renderTimelineDock();
    });

    $('#btnTlToggle')?.addEventListener('click', () => {
      const body = $('#tlBody');
      if (!body) return;
      const collapsed = body.classList.toggle('collapsed');
      $('#btnTlToggle').textContent = collapsed ? '▸ Mở Timeline' : '▾ Thu gọn';
    });

    $('#btnTlAutoFit')?.addEventListener('click', () => {
      if (isClipWs()) onClipAutoFit();
      else onBookAutoFit();
    });

    $('#btnTlReset')?.addEventListener('click', () => {
      if (state.workspace === 'books') onBookResetTimeline();
    });
  }

  // ==================== 2. DIRECT EDIT TRÊN KHUNG PREVIEW 9:16 ====================
  function getIframeStudio() {
    try {
      const win = $('#livePreviewFrame')?.contentWindow;
      return win && win.__sceneStudio ? win.__sceneStudio : null;
    } catch {
      return null;
    }
  }

  function syncDirectEditStateFromFrame() {
    if (!directEditOn || state.workspace !== 'books') return;
    const studio = getIframeStudio();
    const layer = studio?.getActiveLayer?.(state.currentTime);
    if (!layer) return;

    activeSlotId = layer.slot;
    activeCrop = {
      x: Number(layer.crop?.x ?? 50),
      y: Number(layer.crop?.y ?? 50),
      zoom: Number(layer.crop?.zoom ?? 1),
      motion: layer.crop?.motion || 'ken-burns',
    };

    const slotMeta = state.slots.find((s) => s.slot === activeSlotId);
    $('#deActiveSlotLabel').textContent = `Cảnh: ${slotMeta?.label || activeSlotId}`;
    $('#deCropCoords').textContent = `${activeCrop.x.toFixed(0)}%, ${activeCrop.y.toFixed(0)}% · ${activeCrop.zoom.toFixed(2)}x`;
    $('#deZoomRange').value = String(activeCrop.zoom);
    $('#deMotionSelect').value = ['ken-burns', 'zoom-out', 'static'].includes(activeCrop.motion) ? activeCrop.motion : 'ken-burns';

    const ch = $('#deCrosshair');
    if (ch) {
      ch.style.left = `${activeCrop.x}%`;
      ch.style.top = `${activeCrop.y}%`;
    }
  }

  function setDirectEditMode(enabled) {
    directEditOn = Boolean(enabled) && state.workspace === 'books';
    $('#btnDirectEditToggle')?.classList.toggle('active', directEditOn);
    $('#directEditOverlay')?.classList.toggle('hidden', !directEditOn);
    $('#directEditBar')?.classList.toggle('hidden', !directEditOn);
    $('#deInlineEditor')?.classList.add('hidden');
    if (directEditOn) {
      stopLivePlayback();
      switchPreviewMode('live');
      syncDirectEditStateFromFrame();
    }
  }

  function applyLiveCropAndScheduleSave(nextCrop) {
    activeCrop = { ...activeCrop, ...nextCrop };
    const studio = getIframeStudio();
    if (studio && activeSlotId) {
      studio.setSlotCrop(activeSlotId, activeCrop);
    }
    const ch = $('#deCrosshair');
    if (ch) {
      ch.style.left = `${activeCrop.x}%`;
      ch.style.top = `${activeCrop.y}%`;
    }
    $('#deCropCoords').textContent = `${activeCrop.x.toFixed(0)}%, ${activeCrop.y.toFixed(0)}% · ${activeCrop.zoom.toFixed(2)}x`;
    $('#deZoomRange').value = String(activeCrop.zoom);

    clearTimeout(dragSaveTimer);
    const slotToSave = activeSlotId;
    const cropToSave = { ...activeCrop };
    dragSaveTimer = setTimeout(() => {
      if (slotToSave) onBookCropCommitted(slotToSave, cropToSave, null);
    }, 280);
  }

  function applyLiveCaptionLayout(patch) {
    captionLayout = {
      offsetY: clamp((captionLayout.offsetY || 0) + (patch.dY || 0), -320, 220),
      scale: Number(clamp((captionLayout.scale || 1) + (patch.dScale || 0), 0.72, 1.38).toFixed(2)),
    };
    if (patch.reset) captionLayout = { offsetY: 0, scale: 1 };
    const studio = getIframeStudio();
    studio?.setCaptionLayout?.(captionLayout);
    clearTimeout(dragSaveTimer);
    const slotToSave = activeSlotId || 'hook';
    dragSaveTimer = setTimeout(() => {
      onBookCropCommitted(slotToSave, activeCrop, captionLayout);
    }, 250);
  }

  function bindDirectEditInteractions() {
    $('#btnDirectEditToggle')?.addEventListener('click', () => {
      if (state.workspace !== 'books') {
        showToast('💡 Với clip Kênh & BASA3D, hãy sửa chữ ở tab "📝 Chữ trên cảnh" để giữ nguyên SVG viết tay.');
        return;
      }
      setDirectEditMode(!directEditOn);
    });

    // Pan focal point by dragging inside visual zone
    const vz = $('#deVisualZone');
    vz?.addEventListener('pointerdown', (e) => {
      if (!directEditOn) return;
      e.preventDefault();
      syncDirectEditStateFromFrame();
      vz.classList.add('dragging');
      const rect = vz.getBoundingClientRect();

      const updateFromPointer = (ev) => {
        const x = Number(clamp(((ev.clientX - rect.left) / Math.max(1, rect.width)) * 100, 0, 100).toFixed(1));
        const y = Number(clamp(((ev.clientY - rect.top) / Math.max(1, rect.height)) * 100, 0, 100).toFixed(1));
        applyLiveCropAndScheduleSave({ x, y });
      };
      updateFromPointer(e);

      const onUp = () => {
        vz.classList.remove('dragging');
        window.removeEventListener('pointermove', updateFromPointer);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', updateFromPointer);
      window.addEventListener('pointerup', onUp);
    });

    // Wheel zoom on visual zone
    vz?.addEventListener('wheel', (e) => {
      if (!directEditOn) return;
      e.preventDefault();
      syncDirectEditStateFromFrame();
      const delta = e.deltaY < 0 ? 0.08 : -0.08;
      const zoom = Number(clamp((activeCrop.zoom || 1) + delta, 1, 2.2).toFixed(2));
      applyLiveCropAndScheduleSave({ zoom });
    }, { passive: false });

    $('#deZoomRange')?.addEventListener('input', (e) => {
      syncDirectEditStateFromFrame();
      applyLiveCropAndScheduleSave({ zoom: Number(e.target.value) });
    });

    $('#deMotionSelect')?.addEventListener('change', (e) => {
      syncDirectEditStateFromFrame();
      applyLiveCropAndScheduleSave({ motion: e.target.value });
    });

    $('#btnDeResetCrop')?.addEventListener('click', () => {
      syncDirectEditStateFromFrame();
      applyLiveCropAndScheduleSave({ x: 50, y: 50, zoom: 1, motion: 'ken-burns' });
      showToast('↺ Đã đặt lại khung lấy nét về mặc định');
    });

    // Caption position & scale controls
    $('#btnCapUp')?.addEventListener('click', () => applyLiveCaptionLayout({ dY: -24 }));
    $('#btnCapDown')?.addEventListener('click', () => applyLiveCaptionLayout({ dY: 24 }));
    $('#btnCapSmaller')?.addEventListener('click', () => applyLiveCaptionLayout({ dScale: -0.06 }));
    $('#btnCapBigger')?.addEventListener('click', () => applyLiveCaptionLayout({ dScale: 0.06 }));
    $('#btnCapReset')?.addEventListener('click', () => applyLiveCaptionLayout({ reset: true }));

    // Click caption zone -> open inline text editor directly on 9:16 preview
    $('#deCaptionZone')?.addEventListener('click', () => {
      if (!directEditOn) return;
      syncDirectEditStateFromFrame();
      const studio = getIframeStudio();
      const layer = studio?.getActiveLayer?.(state.currentTime);
      const text = layer?.text || state.slots.find((s) => s.slot === activeSlotId)?.text || '';
      $('#deInlineInput').value = text;
      $('#deInlineEditor').classList.remove('hidden');
      $('#deInlineInput').focus();
    });

    const closeInline = () => $('#deInlineEditor')?.classList.add('hidden');
    const commitInline = async () => {
      const nextText = $('#deInlineInput').value.trim();
      if (!nextText || !activeSlotId) return closeInline();
      const studio = getIframeStudio();
      studio?.setSlotText?.(activeSlotId, nextText);
      closeInline();
      await onBookInlineTextSaved(activeSlotId, nextText);
    };

    $('#btnDeCancelText')?.addEventListener('click', closeInline);
    $('#btnDeSaveText')?.addEventListener('click', commitInline);
    $('#deInlineInput')?.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeInline();
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        commitInline();
      }
    });
  }

  bindTimelineInteractions();
  bindDirectEditInteractions();

  return {
    renderTimelineDock,
    updatePlayhead,
    setDirectEditMode,
    syncDirectEditStateFromFrame,
    setCaptionLayoutState(layout) {
      if (layout) captionLayout = { offsetY: Number(layout.offsetY) || 0, scale: Number(layout.scale) || 1 };
    },
  };
}

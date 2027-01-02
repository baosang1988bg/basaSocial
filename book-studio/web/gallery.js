// Video Gallery module for BaSaSocial Hub (embedded directly in http://127.0.0.1:7799)
(() => {
  const $ = (sel) => document.querySelector(sel);
  let allVideos = [];
  let stateMap = {};
  let currentFilter = 'basa3d-ready';
  let showSuperseded = false;
  let searchQuery = '';
  let filtered = [];
  let modalIdx = -1;
  let initialized = false;

  function escapeHtml(s) {
    return String(s || '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  }
  function escapeAttr(s) {
    return escapeHtml(s).replace(/'/g, '&#39;');
  }

  function getState(v) {
    const saved = stateMap[v.id] || {};
    return {
      approved: saved.approved !== undefined ? saved.approved : Boolean(v.defaultApproved),
      posted: Boolean(saved.posted),
      note: saved.note || '',
    };
  }

  async function savePatch(id, patch) {
    stateMap[id] = { ...(stateMap[id] || {}), ...patch };
    render();
    if (modalIdx >= 0 && filtered[modalIdx]?.id === id) renderModal(false);
    try {
      await fetch('/api/gallery/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, patch }),
      });
    } catch {
      // ignore
    }
  }

  function pauseOthers(activeEl) {
    document.querySelectorAll('#view-gallery video, #galModalVideo').forEach((v) => {
      if (v !== activeEl && !v.paused) v.pause();
    });
  }

  function copyCaption(text, btn) {
    if (!text) return;
    navigator.clipboard.writeText(text).then(() => {
      const prev = btn.textContent;
      btn.textContent = '✓ Đã copy';
      btn.classList.add('gal-copy-ok');
      setTimeout(() => {
        btn.textContent = prev;
        btn.classList.remove('gal-copy-ok');
      }, 1400);
    });
  }

  function renderStats() {
    const basaReady = allVideos.filter((v) => v.channel === 'basa3d' && !v.superseded);
    const otherCount = allVideos.filter((v) => v.channel !== 'basa3d').length;
    const approvedCount = basaReady.filter((v) => getState(v).approved).length;
    const postedCount = basaReady.filter((v) => getState(v).posted).length;
    const el = $('#galStats');
    if (!el) return;
    el.innerHTML = `
      <span class="hub-pill online">BASA3D sẵn đăng: <strong>${basaReady.length}</strong></span>
      <span class="hub-pill">Kênh khác: <strong>${otherCount}</strong></span>
      <span class="hub-pill">Đã duyệt: <strong>${approvedCount}/${basaReady.length}</strong></span>
      <span class="hub-pill">Đã đăng: <strong>${postedCount}/${basaReady.length}</strong></span>
    `;
  }

  function computeFiltered() {
    const q = searchQuery.trim().toLowerCase();
    return allVideos.filter((v) => {
      if (v.superseded && !showSuperseded) return false;
      const st = getState(v);
      if (currentFilter === 'basa3d-ready' && v.channel !== 'basa3d') return false;
      if (currentFilter === 'hero' && v.group !== 'hero') return false;
      if (currentFilter === 'v2' && v.group !== 'v2') return false;
      if (currentFilter === 'tiktok' && v.group !== 'tiktok') return false;
      if (currentFilter === 'other' && v.channel === 'basa3d') return false;
      if (currentFilter === 'approved' && !st.approved) return false;
      if (currentFilter === 'posted' && !st.posted) return false;
      if (q) {
        const hay = `${v.ep} ${v.title} ${v.channel} ${v.group} ${v.file} ${v.caption || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function render() {
    renderStats();
    filtered = computeFiltered();
    const grid = $('#galGrid');
    const empty = $('#galEmpty');
    if (!grid || !empty) return;
    if (filtered.length === 0) {
      grid.innerHTML = '';
      empty.style.display = 'block';
      return;
    }
    empty.style.display = 'none';

    grid.innerHTML = filtered
      .map((v, idx) => {
        const st = getState(v);
        const badgeCls =
          v.group === 'hero'
            ? 'hero'
            : v.group === 'v2'
            ? 'v2'
            : v.group === 'tiktok'
            ? 'tk'
            : 'other';
        const badgeText =
          v.group === 'hero'
            ? '★ Hero 3D'
            : v.group === 'v2'
            ? 'v2 · 48s'
            : v.group === 'tiktok'
            ? 'TikTok · 25s'
            : v.channel;
        return `
          <article class="gal-card card ${st.approved ? 'is-approved' : ''} ${st.posted ? 'is-posted' : ''}">
            <div class="gal-video-wrap">
              <video controls preload="metadata" playsinline src="${v.videoUrl}"></video>
              <div class="gal-badges">
                <div>
                  <span class="gal-badge">#${escapeHtml(v.ep)}</span>
                  <span class="gal-badge ${badgeCls}">${escapeHtml(badgeText)}</span>
                  ${v.superseded ? '<span class="gal-badge sup">Trùng v2</span>' : ''}
                </div>
                <button type="button" class="gal-expand" data-expand="${idx}">⤢ Xem lớn</button>
              </div>
            </div>
            <div class="gal-body">
              <div class="gal-title">${escapeHtml(v.title)}</div>
              <div class="gal-meta">
                <span>📦 ${v.sizeMB} MB</span>
                <span title="${escapeAttr(v.relPath)}">📄 ${escapeHtml(v.file.split('/').pop())}</span>
              </div>
              ${v.caption ? `<div class="gal-caption">${escapeHtml(v.caption)}</div>` : ''}
              <div class="gal-actions">
                ${v.caption ? `<button type="button" class="btn btn-ghost btn-sm" data-copy="${escapeAttr(v.id)}">📋 Copy</button>` : ''}
                <button type="button" class="btn btn-sm ${st.approved ? 'gal-approved-on' : 'btn-ghost'}" data-approve="${escapeAttr(v.id)}">
                  ${st.approved ? '✓ Đã duyệt' : 'Duyệt'}
                </button>
                <button type="button" class="btn btn-sm ${st.posted ? 'gal-posted-on' : 'btn-ghost'}" data-post="${escapeAttr(v.id)}">
                  ${st.posted ? '🚀 Đã đăng' : 'Đã đăng'}
                </button>
              </div>
              <input class="gal-note" data-note="${escapeAttr(v.id)}" value="${escapeAttr(st.note)}" placeholder="Ghi chú nhanh..." />
            </div>
          </article>
        `;
      })
      .join('');

    grid.querySelectorAll('video').forEach((el) => {
      el.addEventListener('play', () => pauseOthers(el));
    });
    grid.querySelectorAll('[data-copy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const v = allVideos.find((x) => x.id === btn.dataset.copy);
        if (v) copyCaption(v.caption, btn);
      });
    });
    grid.querySelectorAll('[data-approve]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const v = allVideos.find((x) => x.id === btn.dataset.approve);
        if (v) savePatch(v.id, { approved: !getState(v).approved });
      });
    });
    grid.querySelectorAll('[data-post]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const v = allVideos.find((x) => x.id === btn.dataset.post);
        if (v) savePatch(v.id, { posted: !getState(v).posted });
      });
    });
    grid.querySelectorAll('[data-note]').forEach((inp) => {
      let timer;
      inp.addEventListener('input', () => {
        clearTimeout(timer);
        timer = setTimeout(() => savePatch(inp.dataset.note, { note: inp.value }), 400);
      });
    });
    grid.querySelectorAll('[data-expand]').forEach((btn) => {
      btn.addEventListener('click', () => openModal(Number(btn.dataset.expand)));
    });
  }

  function openModal(idx) {
    if (idx < 0 || idx >= filtered.length) return;
    modalIdx = idx;
    pauseOthers(null);
    $('#galModalBackdrop')?.classList.add('open');
    renderModal(true);
  }

  function renderModal(reloadVideo) {
    const v = filtered[modalIdx];
    if (!v) return;
    const st = getState(v);
    const vid = $('#galModalVideo');
    if (reloadVideo && vid) {
      vid.src = v.videoUrl;
      vid.play().catch(() => {});
    }
    $('#galModalTitle').textContent = `#${v.ep} · ${v.title}`;
    $('#galModalMeta').textContent = `${v.relPath} · ${v.sizeMB} MB`;
    $('#galModalCaption').textContent = v.caption || '(Chưa có caption)';
    const act = $('#galModalActions');
    act.innerHTML = `
      ${v.caption ? '<button type="button" class="btn btn-ghost btn-sm" id="gmCopy">📋 Copy caption</button>' : ''}
      <button type="button" class="btn btn-sm ${st.approved ? 'gal-approved-on' : 'btn-ghost'}" id="gmApprove">${st.approved ? '✓ Đã duyệt' : 'Duyệt'}</button>
      <button type="button" class="btn btn-sm ${st.posted ? 'gal-posted-on' : 'btn-ghost'}" id="gmPost">${st.posted ? '🚀 Đã đăng' : 'Đã đăng'}</button>
    `;
    const copyBtn = $('#gmCopy');
    if (copyBtn) copyBtn.onclick = () => copyCaption(v.caption, copyBtn);
    $('#gmApprove').onclick = () => savePatch(v.id, { approved: !st.approved });
    $('#gmPost').onclick = () => savePatch(v.id, { posted: !st.posted });
  }

  function closeModal() {
    const vid = $('#galModalVideo');
    if (vid) {
      vid.pause();
      vid.removeAttribute('src');
      vid.load();
    }
    $('#galModalBackdrop')?.classList.remove('open');
    modalIdx = -1;
  }

  async function loadGallery() {
    try {
      const res = await fetch('/api/gallery/videos');
      const data = await res.json();
      allVideos = data.videos || [];
      stateMap = data.state || {};
      render();
    } catch {
      // ignore
    }
  }

  function bindOnce() {
    if (initialized) return;
    initialized = true;
    $('#galFilters')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-gfilter]');
      if (!btn) return;
      document.querySelectorAll('[data-gfilter]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.gfilter;
      render();
    });
    $('#galShowSuperseded')?.addEventListener('change', (e) => {
      showSuperseded = e.target.checked;
      render();
    });
    $('#galSearch')?.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      render();
    });
    $('#btnRefreshGallery')?.addEventListener('click', loadGallery);
    $('#galModalClose')?.addEventListener('click', closeModal);
    $('#galModalBackdrop')?.addEventListener('click', (e) => {
      if (e.target.id === 'galModalBackdrop') closeModal();
    });
    $('#galPrev')?.addEventListener('click', () => { if (modalIdx > 0) openModal(modalIdx - 1); });
    $('#galNext')?.addEventListener('click', () => { if (modalIdx < filtered.length - 1) openModal(modalIdx + 1); });
    document.addEventListener('keydown', (e) => {
      if (modalIdx < 0) return;
      if (e.key === 'Escape') closeModal();
      if (e.key === 'ArrowLeft' && modalIdx > 0) openModal(modalIdx - 1);
      if (e.key === 'ArrowRight' && modalIdx < filtered.length - 1) openModal(modalIdx + 1);
    });
  }

  window.openVideoGalleryTab = function () {
    bindOnce();
    loadGallery();
  };
})();

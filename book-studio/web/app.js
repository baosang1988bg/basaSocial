// Book Studio Web UI — Quản lý trích lục 150 sách & sản xuất series video ngắn (0 dependency).
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const state = {
  tab: 'overview',
  planMode: 'phases',
  overview: null,
  plan: null,
  books: [],
  episodes: [],
  updates: [],
  activeBook: null,
  activeDTab: 'info',
  filters: {
    q: '',
    pillar: 'all',
    phase: 'all',
    status: 'all',
    rightsTier: 'all',
    sort: 'priority',
  },
  epFilters: {
    q: '',
    status: 'all',
    pillar: 'all',
  },
  kanbanPhase: 'phase-1',
};

function esc(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function fmtDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('vi-VN', {
      hour12: false,
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function fmtNum(n) {
  return Number(n || 0).toLocaleString('vi-VN');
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

function phaseLabel(p) {
  return p === 'phase-1' ? 'Pha 1' : p === 'phase-2' ? 'Pha 2' : 'Pha 3';
}

// ---------- THEME ----------
function initTheme() {
  const saved = localStorage.getItem('book-studio-theme') || 'light';
  document.documentElement.dataset.theme = saved;
  $('#btnTheme').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('book-studio-theme', next);
  });
}

// ---------- SSE ----------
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
    refreshAll({ quiet: true });
  });
}

// ---------- DATA LOADING ----------
async function refreshAll({ quiet = false } = {}) {
  const q = new URLSearchParams(state.filters).toString();
  const eq = new URLSearchParams(state.epFilters).toString();
  const [overview, plan, booksRes, epsRes, updRes] = await Promise.all([
    api('GET', '/api/overview'),
    api('GET', '/api/plan'),
    api('GET', `/api/books?${q}`),
    api('GET', `/api/episodes?${eq}`),
    api('GET', '/api/updates'),
  ]);
  state.overview = overview;
  state.plan = plan;
  state.books = booksRes.books;
  state.episodes = epsRes.episodes;
  state.updates = updRes.updates;

  populateSelectsOnce();
  renderOverview();
  renderPlan();
  renderCatalog();
  renderEpisodes();
  renderUpdates();

  if (state.activeBook && !quiet) {
    await openBookDrawer(state.activeBook.id, { keepTab: true });
  }
}

let selectsFilled = false;
function populateSelectsOnce() {
  if (selectsFilled || !state.overview) return;
  selectsFilled = true;
  const { pillars, bookStatuses, episodeStatuses } = state.overview.meta;

  for (const p of pillars) {
    $('#filterPillar').insertAdjacentHTML('beforeend', `<option value="${esc(p.id)}">${esc(p.name)}</option>`);
    $('#filterEpPillar').insertAdjacentHTML('beforeend', `<option value="${esc(p.id)}">${esc(p.name)}</option>`);
  }
  for (const s of bookStatuses) {
    $('#filterStatus').insertAdjacentHTML('beforeend', `<option value="${esc(s.id)}">${esc(s.label)}</option>`);
    $('#editStatus').insertAdjacentHTML('beforeend', `<option value="${esc(s.id)}">${esc(s.label)}</option>`);
  }
  for (const s of episodeStatuses) {
    $('#filterEpStatus').insertAdjacentHTML('beforeend', `<option value="${esc(s.id)}">${esc(s.label)}</option>`);
  }
  // Danh sách sách trong form nhật ký
  const updBook = $('#updBook');
  for (const b of state.books) {
    updBook.insertAdjacentHTML('beforeend', `<option value="${esc(b.id)}">[${phaseLabel(b.phase)}] ${esc(b.title)}</option>`);
  }
}

// ---------- RENDER: OVERVIEW ----------
function renderOverview() {
  const ov = state.overview;
  if (!ov) return;
  const k = ov.kpis;
  $('#navEpCount').textContent = k.episodesCreated;

  const kpis = [
    { label: 'Tổng kho sách', value: fmtNum(k.totalBooks), sub: `Mục tiêu ~${fmtNum(k.totalTargetVideos)} video ngắn` },
    { label: 'Đã viết Hồ sơ trích lục', value: `${k.dossiersDone}/${k.totalBooks}`, sub: `Pha 1 hoàn thành ${k.phase1ProgressPct}%` },
    { label: 'Tập kịch bản đã tạo', value: fmtNum(k.episodesCreated), sub: `${k.episodesScripted} tập có kịch bản hoàn chỉnh` },
    { label: 'Đã xuất brief LumReels', value: fmtNum(k.episodesExported), sub: 'Sẵn sàng dựng scene 9:16' },
    { label: 'Đã render / đăng MP4', value: `${k.episodesRendered} / ${k.episodesPublished}`, sub: `${k.booksPublished} cuốn đã đăng trọn bộ` },
    { label: 'Tiến độ toàn kho', value: `${k.overallProgressPct}%`, sub: `${k.booksStarted} cuốn đã khởi động` },
  ];
  $('#kpiGrid').innerHTML = kpis
    .map(
      (c) => `
      <div class="kpi-card">
        <div class="kpi-label">${esc(c.label)}</div>
        <div class="kpi-value">${esc(c.value)}</div>
        <div class="kpi-sub">${esc(c.sub)}</div>
      </div>`,
    )
    .join('');

  // Done list
  $('#doneSummary').textContent = `${ov.doneItems.length} cuốn đã triển khai`;
  $('#doneList').innerHTML = ov.doneItems.length
    ? ov.doneItems
        .map(
          (b) => `
        <div class="item-row" data-open-book="${esc(b.id)}">
          <div class="item-main">
            <div class="item-title">${esc(b.title)} <span class="badge badge-accent">${esc(phaseLabel(b.phase))}</span></div>
            <div class="item-meta">${esc(statusLabel(b.status))} · ${b.hasDossier ? '✅ Có dossier' : '⬜ Chưa dossier'} · ${b.episodesCount}/${b.targetVideos} tập video</div>
            <div class="progress-bar"><div class="progress-fill" style="width:${b.progressPct}%"></div></div>
          </div>
          <strong>${b.progressPct}%</strong>
        </div>`,
        )
        .join('')
    : '<p class="muted">Chưa có cuốn sách nào được bắt đầu. Hãy chọn 1 việc ở cột bên phải!</p>';

  // Next actions (Chưa làm gì)
  $('#nextActionsList').innerHTML = ov.nextActions.length
    ? ov.nextActions
        .map(
          (a) => `
        <div class="item-row" data-open-book="${esc(a.bookId)}">
          <div class="item-main">
            <div class="item-title">${esc(a.action)}</div>
            <div class="item-meta">Ưu tiên: ${a.priority === 'high' ? '🔥 Cao' : '⚡ Trung bình'}</div>
          </div>
          <button class="btn btn-sm btn-primary" type="button">Làm ngay →</button>
        </div>`,
        )
        .join('')
    : '<p class="muted">🎉 Tất cả đầu mục Pha 1 đều đã hoàn tất!</p>';

  // Pillar chart
  const maxPillar = Math.max(1, ...ov.byPillar.map((p) => p.total));
  $('#pillarChart').innerHTML = ov.byPillar
    .map((p) => {
      const pct = Math.round((p.total / maxPillar) * 100);
      return `
      <div class="bar-row">
        <div class="bar-head">
          <strong>${esc(p.name)}</strong>
          <span class="muted">${p.total} cuốn · ${p.extracted} hồ sơ · ${p.episodes} video · ${fmtNum(p.downloads)} lượt tải</span>
        </div>
        <div class="bar-track">
          <div class="bar-fill" style="width:${pct}%;background:${esc(p.color)}"></div>
        </div>
      </div>`;
    })
    .join('');

  // Rights stacked bar
  const total = Math.max(1, k.totalBooks);
  const pd = ov.byRights['public-domain'] || 0;
  const vf = ov.byRights['verify-needed'] || 0;
  const rv = ov.byRights['review-only'] || 0;
  $('#rightsChart').innerHTML = `
    <div class="stacked-bar">
      <div style="width:${(pd / total) * 100}%;background:var(--green)" title="Phạm vi công cộng: ${pd}"></div>
      <div style="width:${(vf / total) * 100}%;background:var(--amber)" title="Cần xác minh bản dịch: ${vf}"></div>
      <div style="width:${(rv / total) * 100}%;background:var(--rose)" title="Chỉ review/bình luận: ${rv}"></div>
    </div>
    <div class="legend-row">
      <span><span class="legend-dot" style="background:var(--green)"></span>Phạm vi công cộng: <strong>${pd}</strong></span>
      <span><span class="legend-dot" style="background:var(--amber)"></span>Cần xác minh bản dịch: <strong>${vf}</strong></span>
      <span><span class="legend-dot" style="background:var(--rose)"></span>Chỉ review/bình luận: <strong>${rv}</strong></span>
    </div>`;

  // Status chips
  $('#statusChart').innerHTML = ov.meta.bookStatuses
    .map((s) => `<span class="status-chip">${esc(s.label)}: <strong>${ov.byStatus[s.id] || 0}</strong></span>`)
    .join('');

  // Top 10 potential table
  $('#topTable tbody').innerHTML = ov.topPotential
    .map(
      (b, idx) => `
      <tr data-open-book="${esc(b.id)}">
        <td><strong>${idx + 1}</strong></td>
        <td><strong>${esc(b.title)}</strong><div class="muted">${esc(b.author || 'Khuyết danh')}</div></td>
        <td><span class="badge badge-neutral">${esc(b.pillarShort)}</span></td>
        <td>${esc(b.rightsLabel)}</td>
        <td>${fmtNum(b.downloads)}</td>
        <td><strong>${b.score}</strong>/100</td>
        <td><span class="badge badge-accent">${esc(statusLabel(b.status))}</span></td>
        <td><button class="btn btn-sm" type="button">Mở</button></td>
      </tr>`,
    )
    .join('');
}

// ---------- RENDER: PLAN & KANBAN ----------
function renderPlan() {
  if (!state.plan || !state.overview) return;

  $('#planPhasesView').innerHTML = state.plan.phases
    .map(
      (ph) => `
      <div class="card phase-card">
        <div class="card-head">
          <div>
            <h2>${esc(ph.name)}</h2>
            <div class="muted">${esc(ph.timeline)} · ${esc(ph.goal)}</div>
          </div>
          <strong>${ph.progressPct}%</strong>
        </div>
        <div class="progress-bar"><div class="progress-fill" style="width:${ph.progressPct}%"></div></div>
        <div class="phase-stats">
          <span>📚 ${ph.totalBooks} cuốn</span>
          <span>📝 ${ph.extracted} hồ sơ</span>
          <span>🎬 ${ph.episodesTotal}/${ph.targetVideos} tập video</span>
          <span>🚀 ${ph.published} cuốn đã đăng</span>
        </div>
        <div class="phase-books">
          ${ph.books
            .slice(0, ph.id === 'phase-3' ? 12 : ph.books.length)
            .map(
              (b) => `
            <div class="item-row" data-open-book="${esc(b.id)}">
              <div class="item-main">
                <div class="item-title">${esc(b.title)}</div>
                <div class="item-meta">${esc(b.pillarShort)} · ${b.score}đ · ${b.episodesCount}/${b.targetVideos} video · ${esc(statusLabel(b.status))}</div>
              </div>
              <span class="badge ${b.hasDossier ? 'badge-pd' : 'badge-neutral'}">${b.progressPct}%</span>
            </div>`,
            )
            .join('')}
          ${ph.id === 'phase-3' && ph.books.length > 12 ? `<div class="muted" style="padding:10px">… và ${ph.books.length - 12} cuốn khác (xem toàn bộ ở tab <strong>Kho 150 Sách</strong>).</div>` : ''}
        </div>
      </div>`,
    )
    .join('');

  // Kanban 6 cột
  const allPlanBooks = state.plan.phases.flatMap((ph) => ph.books.map((b) => ({ ...b, phaseId: ph.id })));
  const filtered = state.kanbanPhase === 'all' ? allPlanBooks : allPlanBooks.filter((b) => b.phaseId === state.kanbanPhase);

  $('#planKanbanView').innerHTML = state.overview.meta.bookStatuses
    .map((st) => {
      const colBooks = filtered.filter((b) => b.status === st.id);
      return `
      <div class="kanban-col" data-status="${esc(st.id)}">
        <div class="kanban-col-head">
          <span>${esc(st.label)}</span>
          <span class="pill-count">${colBooks.length}</span>
        </div>
        ${colBooks
          .slice(0, 40)
          .map(
            (b) => `
          <div class="kanban-card" data-open-book="${esc(b.id)}">
            <div class="item-title">${esc(b.title)}</div>
            <div class="item-meta">${esc(b.pillarShort)} · ${b.episodesCount}/${b.targetVideos} tập · ${b.progressPct}%</div>
          </div>`,
          )
          .join('')}
        ${colBooks.length > 40 ? `<div class="muted">+${colBooks.length - 40} cuốn nữa…</div>` : ''}
      </div>`;
    })
    .join('');
}

// ---------- RENDER: CATALOG ----------
function renderCatalog() {
  $('#catalogCount').textContent = state.books.length;
  $('#catalogTable tbody').innerHTML = state.books
    .map(
      (b) => `
      <tr data-open-book="${esc(b.id)}">
        <td>${b.priorityRank}</td>
        <td>
          <strong>${esc(b.title)}</strong>
          <div class="muted">${esc(b.author || 'Khuyết danh')} ${b.hasDossier ? '· 📝 Dossier' : ''} ${b.episodes.length ? `· 🎬 ${b.episodes.length} tập` : ''}</div>
        </td>
        <td><span class="badge badge-neutral">${esc(b.pillarShort)}</span></td>
        <td><span class="badge badge-accent">${phaseLabel(b.phase)}</span></td>
        <td>${rightsBadge(b.rightsTier, b.rightsLabel)}</td>
        <td><strong>${b.score}</strong></td>
        <td>${fmtNum(b.downloads)} / ${b.chapters || 0} ch</td>
        <td style="min-width:110px">
          <div class="muted">${b.progressPct}% (${b.checklistDone}/${b.checklistTotal})</div>
          <div class="progress-bar"><div class="progress-fill" style="width:${b.progressPct}%"></div></div>
        </td>
        <td><span class="badge badge-neutral">${esc(statusLabel(b.status))}</span></td>
      </tr>`,
    )
    .join('');
}

// ---------- RENDER: EPISODES QUEUE ----------
function renderEpisodes() {
  $('#episodesCount').textContent = state.episodes.length;
  if (!state.episodes.length) {
    $('#episodesList').innerHTML = '<div class="card muted">Chưa có tập video nào khớp bộ lọc. Hãy mở 1 cuốn sách để tạo kịch bản!</div>';
    return;
  }
  const epStatuses = state.overview?.meta?.episodeStatuses || [];
  $('#episodesList').innerHTML = state.episodes
    .map(
      (ep) => `
      <div class="ep-card" data-ep-id="${esc(ep.id)}" data-book-id="${esc(ep.bookId)}">
        <div class="ep-head">
          <div>
            <div class="muted">${esc(ep.bookTitle)} · Tập #${ep.number} · Công thức ${esc(ep.formula)} · ${ep.durationS}s</div>
            <div class="item-title">${esc(ep.title)}</div>
          </div>
          <span class="badge badge-accent">${esc(ep.template)} · ${esc(ep.voice)}</span>
        </div>
        ${ep.hook ? `<div class="ep-hook"><strong>Hook:</strong> ${esc(ep.hook)}</div>` : ''}
        ${ep.script ? `<div class="ep-script">${esc(ep.script)}</div>` : ''}
        ${ep.quoteCard ? `<div class="ep-quote">“${esc(ep.quoteCard)}”</div>` : ''}
        <div class="ep-actions">
          <select class="ep-status-select" data-book-id="${esc(ep.bookId)}" data-ep-id="${esc(ep.id)}">
            ${epStatuses.map((s) => `<option value="${esc(s.id)}" ${s.id === ep.status ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
          </select>
          <button class="btn btn-sm btn-primary btn-export-ep" data-book-id="${esc(ep.bookId)}" data-ep-id="${esc(ep.id)}" type="button">📤 Xuất LumReels</button>
          <button class="btn btn-sm" data-open-book="${esc(ep.bookId)}" type="button">Mở sách</button>
        </div>
        ${ep.exportPath ? `<div class="muted">Đã xuất: <code>${esc(ep.exportPath)}</code></div>` : ''}
      </div>`,
    )
    .join('');
}

// ---------- RENDER: UPDATES ----------
function renderUpdates() {
  $('#updatesCount').textContent = `${state.updates.length} bản ghi`;
  const typeIcons = { milestone: '🏁', dossier: '📝', episode: '🎬', book: '📚', sync: '🔄', note: '✍️' };
  $('#updatesTimeline').innerHTML = state.updates.length
    ? state.updates
        .map(
          (u) => `
        <div class="tl-item">
          <div class="tl-top">
            <span>${typeIcons[u.type] || '•'} <strong>${esc(u.type.toUpperCase())}</strong> ${u.bookTitle ? `· <a href="#" data-open-book="${esc(u.bookId)}">${esc(u.bookTitle)}</a>` : ''}</span>
            <span>${fmtDate(u.at)}</span>
          </div>
          <div class="tl-msg">${esc(u.message)}</div>
        </div>`,
        )
        .join('')
    : '<p class="muted">Chưa có lịch sử cập nhật nào.</p>';
}

// ---------- DRAWER ----------
async function openBookDrawer(bookId, { keepTab = false } = {}) {
  const detail = await api('GET', `/api/books/${encodeURIComponent(bookId)}`);
  state.activeBook = detail;

  $('#drawerKicker').textContent = `${phaseLabel(detail.phase)} · ${detail.pillarName} · Hạng ưu tiên #${detail.priorityRank}`;
  $('#drawerTitle').textContent = detail.title;
  $('#drawerAuthor').textContent = `${detail.author || 'Khuyết danh'} · ${fmtNum(detail.downloads)} lượt tải · ${detail.chapters || 0} chương`;
  $('#drawerEpCount').textContent = detail.episodes.length;

  $('#drawerRightsBox').innerHTML = `${rightsBadge(detail.rightsTier, detail.rightsLabel)} &nbsp; ${esc(detail.rightsGuidance)}`;

  const b = detail.scoreBreakdown;
  $('#drawerScoreBox').innerHTML = `
    <div class="score-pill"><strong>${detail.score}</strong><span>Tổng điểm</span></div>
    <div class="score-pill"><strong>${b.popularity}/35</strong><span>Quan tâm</span></div>
    <div class="score-pill"><strong>${b.structure}/25</strong><span>Cấu trúc</span></div>
    <div class="score-pill"><strong>${b.rights}/20</strong><span>Bản quyền</span></div>
    <div class="score-pill"><strong>${b.synergy}/20</strong><span>Độ khớp</span></div>
  `;

  $('#editStatus').value = detail.status;
  $('#editPhase').value = detail.phase;
  $('#editTargetVideos').value = detail.targetVideos;
  $('#editTemplate').value = detail.template;
  $('#editVoice').value = detail.voice;
  $('#editNotes').value = detail.notes || '';

  // Checklist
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

  $('#drawerAngles').innerHTML = (detail.suggestedAngles || []).map((a) => `<li>${esc(a)}</li>`).join('');

  // Dossier editor
  $('#dossierEditor').value = detail.dossier || '';
  $('#dossierMeta').textContent = detail.hasDossier ? `Đã lưu (${detail.dossier.length} ký tự)` : 'Chưa có file dossier.md';

  // Drawer episodes
  const epStatuses = state.overview.meta.episodeStatuses;
  $('#drawerEpisodesList').innerHTML = detail.episodes.length
    ? detail.episodes
        .map(
          (ep) => `
        <div class="ep-card">
          <div class="ep-head">
            <div>
              <div class="muted">Tập #${ep.number} · Công thức ${esc(ep.formula)} · ${ep.durationS}s · Mẫu ${esc(ep.template)}</div>
              <div class="item-title">${esc(ep.title)}</div>
            </div>
            <button class="btn btn-sm btn-danger btn-del-ep" data-ep-id="${esc(ep.id)}" type="button">Xoá</button>
          </div>
          ${ep.hook ? `<div class="ep-hook"><strong>Hook:</strong> ${esc(ep.hook)}</div>` : ''}
          ${ep.script ? `<div class="ep-script">${esc(ep.script)}</div>` : ''}
          ${ep.quoteCard ? `<div class="ep-quote">“${esc(ep.quoteCard)}”</div>` : ''}
          ${ep.cta ? `<div class="muted"><strong>CTA:</strong> ${esc(ep.cta)}</div>` : ''}
          <div class="ep-actions">
            <select class="ep-status-select" data-book-id="${esc(detail.id)}" data-ep-id="${esc(ep.id)}">
              ${epStatuses.map((s) => `<option value="${esc(s.id)}" ${s.id === ep.status ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
            </select>
            <button class="btn btn-sm btn-primary btn-export-ep" data-book-id="${esc(detail.id)}" data-ep-id="${esc(ep.id)}" type="button">📤 Xuất brief LumReels</button>
          </div>
          ${ep.exportPath ? `<div class="muted">File brief: <code>${esc(ep.exportPath)}</code></div>` : ''}
        </div>`,
        )
        .join('')
    : '<p class="muted">Chưa có kịch bản tập nào cho cuốn này. Thêm tập đầu tiên ngay bên dưới!</p>';

  if (!keepTab) switchDTab('info');
  $('#drawerBackdrop').classList.remove('hidden');
  $('#bookDrawer').classList.remove('hidden');
}

function closeBookDrawer() {
  state.activeBook = null;
  $('#drawerBackdrop').classList.add('hidden');
  $('#bookDrawer').classList.add('hidden');
}

function switchTab(tab) {
  state.tab = tab;
  $$('.nav-tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  $$('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${tab}`));
}

function switchDTab(dtab) {
  state.activeDTab = dtab;
  $$('.dtab').forEach((b) => b.classList.toggle('active', b.dataset.dtab === dtab));
  $$('.dpanel').forEach((p) => p.classList.toggle('active', p.id === `dtab-${dtab}`));
}

// ---------- EVENTS ----------
function bindEvents() {
  // Main tabs
  $('#mainNav').addEventListener('click', (e) => {
    const btn = e.target.closest('.nav-tab');
    if (btn) switchTab(btn.dataset.tab);
  });

  // Plan mode
  $('#planModePhases').addEventListener('click', () => {
    state.planMode = 'phases';
    $('#planModePhases').classList.add('active');
    $('#planModeKanban').classList.remove('active');
    $('#planPhasesView').classList.remove('hidden');
    $('#planKanbanView').classList.add('hidden');
    $('#kanbanPhaseFilterWrap').classList.add('hidden');
  });
  $('#planModeKanban').addEventListener('click', () => {
    state.planMode = 'kanban';
    $('#planModeKanban').classList.add('active');
    $('#planModePhases').classList.remove('active');
    $('#planPhasesView').classList.add('hidden');
    $('#planKanbanView').classList.remove('hidden');
    $('#kanbanPhaseFilterWrap').classList.remove('hidden');
  });
  $('#kanbanPhaseFilter').addEventListener('change', (e) => {
    state.kanbanPhase = e.target.value;
    renderPlan();
  });

  // Catalog filters
  const reloadCatalog = async () => {
    const q = new URLSearchParams(state.filters).toString();
    const res = await api('GET', `/api/books?${q}`);
    state.books = res.books;
    renderCatalog();
  };
  let searchTimer;
  $('#searchBooks').addEventListener('input', (e) => {
    state.filters.q = e.target.value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(reloadCatalog, 150);
  });
  for (const [id, key] of [
    ['#filterPillar', 'pillar'],
    ['#filterPhase', 'phase'],
    ['#filterStatus', 'status'],
    ['#filterRights', 'rightsTier'],
    ['#sortBooks', 'sort'],
  ]) {
    $(id).addEventListener('change', (e) => {
      state.filters[key] = e.target.value;
      reloadCatalog();
    });
  }

  // Episodes filters
  const reloadEps = async () => {
    const q = new URLSearchParams(state.epFilters).toString();
    const res = await api('GET', `/api/episodes?${q}`);
    state.episodes = res.episodes;
    renderEpisodes();
  };
  let epSearchTimer;
  $('#searchEpisodes').addEventListener('input', (e) => {
    state.epFilters.q = e.target.value;
    clearTimeout(epSearchTimer);
    epSearchTimer = setTimeout(reloadEps, 150);
  });
  $('#filterEpStatus').addEventListener('change', (e) => {
    state.epFilters.status = e.target.value;
    reloadEps();
  });
  $('#filterEpPillar').addEventListener('change', (e) => {
    state.epFilters.pillar = e.target.value;
    reloadEps();
  });

  // Global delegated click: open book / export / delete episode
  document.addEventListener('click', async (e) => {
    const exportBtn = e.target.closest('.btn-export-ep');
    if (exportBtn) {
      e.stopPropagation();
      try {
        const res = await api('POST', `/api/books/${encodeURIComponent(exportBtn.dataset.bookId)}/episodes/${encodeURIComponent(exportBtn.dataset.epId)}/export`, {});
        showToast(`✅ Đã xuất brief LumReels: ${res.relPath}`);
        await refreshAll();
      } catch (err) {
        showToast(`❌ ${err.message}`);
      }
      return;
    }

    const delBtn = e.target.closest('.btn-del-ep');
    if (delBtn && state.activeBook) {
      e.stopPropagation();
      try {
        await api('DELETE', `/api/books/${encodeURIComponent(state.activeBook.id)}/episodes/${encodeURIComponent(delBtn.dataset.epId)}`);
        showToast('🗑️ Đã xoá tập video');
        await refreshAll();
      } catch (err) {
        showToast(`❌ ${err.message}`);
      }
      return;
    }

    const openEl = e.target.closest('[data-open-book]');
    if (openEl) {
      e.preventDefault();
      openBookDrawer(openEl.dataset.openBook).catch((err) => showToast(`❌ ${err.message}`));
    }
  });

  // Delegated episode status change
  document.addEventListener('change', async (e) => {
    const sel = e.target.closest('.ep-status-select');
    if (sel) {
      try {
        await api('PATCH', `/api/books/${encodeURIComponent(sel.dataset.bookId)}/episodes/${encodeURIComponent(sel.dataset.epId)}`, { status: sel.value });
        showToast(`✅ Đã cập nhật trạng thái tập → ${epStatusLabel(sel.value)}`);
        await refreshAll();
      } catch (err) {
        showToast(`❌ ${err.message}`);
      }
      return;
    }

    const chk = e.target.closest('[data-check-key]');
    if (chk && state.activeBook) {
      try {
        await api('PATCH', `/api/books/${encodeURIComponent(state.activeBook.id)}`, {
          checklist: { [chk.dataset.checkKey]: chk.checked },
        });
        showToast('✅ Đã cập nhật checklist');
        await refreshAll();
      } catch (err) {
        showToast(`❌ ${err.message}`);
      }
    }
  });

  // Drawer controls
  $('#btnCloseDrawer').addEventListener('click', closeBookDrawer);
  $('#drawerBackdrop').addEventListener('click', closeBookDrawer);
  $('#drawerTabs').addEventListener('click', (e) => {
    const btn = e.target.closest('.dtab');
    if (btn) switchDTab(btn.dataset.dtab);
  });

  // Save book settings
  $('#bookSettingsForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.activeBook) return;
    try {
      await api('PATCH', `/api/books/${encodeURIComponent(state.activeBook.id)}`, {
        status: $('#editStatus').value,
        phase: $('#editPhase').value,
        targetVideos: Number($('#editTargetVideos').value) || 4,
        template: $('#editTemplate').value.trim(),
        voice: $('#editVoice').value.trim(),
        notes: $('#editNotes').value,
      });
      showToast('✅ Đã lưu thông tin sách');
      await refreshAll();
    } catch (err) {
      showToast(`❌ ${err.message}`);
    }
  });

  // Generate & Save dossier
  $('#btnGenDossier').addEventListener('click', async () => {
    if (!state.activeBook) return;
    try {
      const { template } = await api('POST', `/api/books/${encodeURIComponent(state.activeBook.id)}/dossier/template`, {});
      $('#dossierEditor').value = template;
      showToast('✨ Đã tạo khung mẫu — hãy chỉnh sửa và bấm Lưu');
    } catch (err) {
      showToast(`❌ ${err.message}`);
    }
  });
  $('#btnSaveDossier').addEventListener('click', async () => {
    if (!state.activeBook) return;
    try {
      await api('PUT', `/api/books/${encodeURIComponent(state.activeBook.id)}/dossier`, {
        content: $('#dossierEditor').value,
      });
      showToast('💾 Đã lưu Hồ sơ trích lục (dossier.md)');
      await refreshAll();
    } catch (err) {
      showToast(`❌ ${err.message}`);
    }
  });

  // Add episode
  $('#newEpisodeForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.activeBook) return;
    try {
      await api('POST', `/api/books/${encodeURIComponent(state.activeBook.id)}/episodes`, {
        title: $('#epTitle').value,
        formula: $('#epFormula').value,
        durationS: Number($('#epDuration').value) || 40,
        hook: $('#epHook').value,
        script: $('#epScript').value,
        quoteCard: $('#epQuote').value,
        cta: $('#epCta').value,
        status: $('#epScript').value.trim() ? 'scripted' : 'idea',
      });
      $('#newEpisodeForm').reset();
      $('#epDuration').value = 40;
      showToast('🎬 Đã thêm tập video mới');
      await refreshAll();
    } catch (err) {
      showToast(`❌ ${err.message}`);
    }
  });

  // Add manual update
  $('#updateForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('POST', '/api/updates', {
        type: $('#updType').value,
        bookId: $('#updBook').value || null,
        message: $('#updMessage').value,
      });
      $('#updMessage').value = '';
      showToast('✍️ Đã ghi nhận vào nhật ký');
      await refreshAll();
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
      await refreshAll();
    } catch (err) {
      showToast(`❌ Lỗi đồng bộ: ${err.message}`);
    } finally {
      $('#btnSync').disabled = false;
    }
  });
}

// ---------- BOOT ----------
initTheme();
bindEvents();
initSSE();
refreshAll().catch((err) => showToast(`❌ Không tải được dữ liệu: ${err.message}`));

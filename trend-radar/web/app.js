// BASA3D Trend Radar v2 — Multi-Signal Scanner & Analytics Dashboard
const state = {
  tab: 'dashboard',
  meta: null,
  scan: null,
  saved: [],
  // Filters for pre-scanned list (0ms client-side filtering)
  sourceFilter: 'all',
  clusterFilter: '',
  instantQuery: '',
  onlyHighScore: false,
  onlyCommercial: false,
  onlyEasy: false,
  onlyMulti: false,
  sortBy: 'score',
  viewMode: 'cards', // 'cards' | 'table'
  // Deep search state
  deepResults: [],
  deepQuery: '',
  queueFilter: 'all',
  scanning: false,
};

const $ = (id) => document.getElementById(id);

const MWCN_EXTRACTOR_SNIPPET = `copy(JSON.stringify(Array.from(document.querySelectorAll('a[href*="/models/"]')).map(a=>{const img=a.querySelector('img')||a.closest('div')?.querySelector('img');return{name:(a.innerText||img?.alt||'').trim().split('\\n')[0],url:a.href,thumbnail:img?.src||''}}).filter((v,i,arr)=>v.url&&v.name&&arr.findIndex(x=>x.url===v.url)===i).slice(0,40),null,2)); console.log('Đã copy danh sách mẫu MakerWorld CN vào clipboard!');`;

const ZH_KEYWORD_MAP = [
  ['giá đỡ điện thoại', '手机支架'],
  ['gia do dien thoai', '手机支架'],
  ['phone stand', '手机支架'],
  ['kem đánh răng', '挤牙膏'],
  ['mở nắp chai', '开瓶器'],
  ['bottle opener', '开瓶器'],
  ['hộp tăm', '牙签盒'],
  ['máy sấy', '吹风机支架'],
  ['bàn chải', '牙刷架'],
  ['móc khóa', '钥匙扣'],
  ['keychain', '钥匙扣'],
  ['xả stress', '解压'],
  ['fidget', '解压'],
  ['clicker', '按压解压'],
  ['slider', '推牌'],
  ['print in place', '一体打印'],
  ['print-in-place', '一体打印'],
  ['nguyên khối', '一体打印'],
  ['không support', '免支撑'],
  ['no support', '免支撑'],
  ['nam châm', '磁吸'],
  ['magnet', '磁吸'],
  ['kẹp túi', '封口夹'],
  ['kẹp', '夹子'],
  ['clip', '夹子'],
  ['organizer', '收纳'],
  ['hộp đựng', '收纳盒'],
  ['hộp', '收纳盒'],
  ['sắp xếp', '收纳'],
  ['bàn làm việc', '桌面收纳'],
  ['dây sạc', '理线器'],
  ['ví thẻ', '卡包'],
  ['lược', '梳子'],
  ['đèn', '小夜灯'],
  ['giá đỡ', '支架'],
  ['móc treo', '挂钩'],
  ['bán chạy', '摆摊'],
  ['bày bán', '摆摊'],
  ['gia dụng', '实用'],
  ['thực dụng', '实用'],
  ['khủng long', '恐龙'],
  ['rồng', '龙'],
  ['ironing', '熨烫'],
  ['calibration', '校准'],
  ['test', '测试'],
  ['bambu', '拓竹'],
];

function translateToChineseKeyword(input) {
  const raw = String(input || '').trim();
  if (!raw || /[\u4e00-\u9fff]/.test(raw)) return raw;
  const lower = raw.toLowerCase();
  for (const [k, zh] of ZH_KEYWORD_MAP) {
    if (lower.includes(k)) return zh;
  }
  return raw;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function fmtNum(n) {
  const num = Number(n || 0);
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
  return String(num);
}

let toastTimer = null;
function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, 2800);
}

async function api(url, opts = {}) {
  const res = await fetch(url, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

function isModelSaved(item) {
  return state.saved.some(
    (s) => s.sourceModelId === item.id || (item.url && s.url === item.url)
  );
}

function switchTab(tab) {
  state.tab = tab;
  document.querySelectorAll('.tab-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === tab);
  });
  $('viewDashboard').classList.toggle('active', tab === 'dashboard');
  $('viewExplore').classList.toggle('active', tab === 'explore');
  $('viewQueue').classList.toggle('active', tab === 'queue');
  if (tab === 'queue') renderQueue();
}

function getSourcePillHtml(src) {
  if (src === 'bilibili') return '<span class="pill-source bili">🇨🇳 BILIBILI TQ</span>';
  if (src === 'mw-cn') return '<span class="pill-source mwcn">🇨🇳 MW CHINA</span>';
  if (src === 'makerworld') return '<span class="pill-source mw">MW GLOBAL</span>';
  return '<span class="pill-source pr">PRINTABLES STL</span>';
}

function getLicensePillHtml(item) {
  if (item.source === 'bilibili') {
    return '<span class="lic-pill ref">Video tham khảo</span>';
  }
  if (item.commercialOk === true) {
    return `<span class="lic-pill ok" title="${escapeHtml(item.licenseName)}">✓ Thương mại OK</span>`;
  }
  if (item.commercialOk === false) {
    return `<span class="lic-pill nc" title="${escapeHtml(item.licenseName)}">NC Phi thương mại</span>`;
  }
  return `<span class="lic-pill unk" title="${escapeHtml(item.licenseName)}">Xem license</span>`;
}

function getFilteredItems() {
  const items = state.scan?.items || [];
  const q = state.instantQuery.toLowerCase();

  let list = items.filter((it) => {
    if (state.sourceFilter !== 'all' && it.source !== state.sourceFilter) return false;
    if (state.clusterFilter && !(it.clusters || []).includes(state.clusterFilter)) return false;
    if (state.onlyHighScore && (it.opportunityScore || 0) < 75) return false;
    if (state.onlyCommercial && it.commercialOk !== true) return false;
    if (state.onlyEasy && !it.easyPrint) return false;
    if (state.onlyMulti && (it.chartHits?.length || 0) < 2) return false;
    if (q) {
      const hay = [it.name, it.summary, it.author, it.categoryName, ...(it.tags || []), ...(it.badges || [])]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (state.sortBy === 'score') {
    list.sort((a, b) => (b.opportunityScore || 0) - (a.opportunityScore || 0));
  } else if (state.sortBy === 'hot') {
    list.sort((a, b) => (b.views || b.likes || 0) - (a.views || a.likes || 0));
  } else if (state.sortBy === 'proof') {
    list.sort((a, b) => (b.bookmarks || b.makes || 0) - (a.bookmarks || a.makes || 0));
  } else if (state.sortBy === 'fast') {
    list.sort((a, b) => {
      const da = a.durationSec || a.videoDurationSec || 999999;
      const db = b.durationSec || b.videoDurationSec || 999999;
      return da - db;
    });
  }
  return list;
}

function renderDashboardAnalytics() {
  const scan = state.scan;
  if (!scan) return;

  const s = scan.summary || {};
  $('scannedBadge').textContent = String(s.totalItems || 0);
  $('kpiTotal').textContent = String(s.totalItems || 0);
  $('kpiTotalSub').textContent = `${s.printablesCount || 0} Printables · ${s.bilibiliCount || 0} Trend TQ · ${s.mwcnCount || 0} MW CN`;
  $('kpiHighOpp').textContent = String(s.highOpportunityCount || 0);
  $('kpiCommercial').textContent = String(s.commercialOkCount || 0);
  $('kpiEasy').textContent = String(s.easyPrintCount || 0);
  $('kpiMulti').textContent = String(s.multiChartCount || 0);
  $('kpiDeltaSub').textContent =
    s.newSinceLastScan > 0
      ? `+${s.newSinceLastScan} mục mới so với lần quét trước`
      : `Đã lưu ${s.historyCount || 1} mốc lịch sử quét`;

  const dt = new Date(scan.scannedAt).toLocaleTimeString('vi-VN');
  $('scanMeta').textContent = `Đã quét ${s.totalItems} mục (${(scan.durationMs / 1000).toFixed(1)}s) · lúc ${dt}`;

  if (scan.warnings?.length) {
    $('scanWarnings').textContent = `Lưu ý nguồn quét: ${scan.warnings.join(' · ')}`;
    $('scanWarnings').hidden = false;
  } else {
    $('scanWarnings').hidden = true;
  }

  // Cluster horizontal bar chart
  const clusters = scan.clusters || [];
  const maxCount = Math.max(1, ...clusters.map((c) => c.count));
  $('resetClusterBtn').hidden = !state.clusterFilter;

  $('clusterBars').innerHTML = clusters
    .map((c) => {
      const prPct = Math.round((c.prCount / maxCount) * 100);
      const cnPct = Math.round((c.cnCount / maxCount) * 100);
      const active = state.clusterFilter === c.id ? 'active' : '';
      return `
      <div class="cluster-row ${active}" data-cluster="${escapeHtml(c.id)}">
        <div class="cluster-top">
          <div class="cluster-name">
            <span>${escapeHtml(c.label)}</span>
            ${c.hasChinaWave ? '<span class="wave-tag">🇨🇳 Sóng TQ</span>' : ''}
          </div>
          <div class="cluster-nums">${c.count} mục · TB ${c.avgScore}đ · ${c.commercialCount} TM</div>
        </div>
        <div class="bar-track">
          <div class="bar-fill-pr" style="width:${prPct}%" title="Printables: ${c.prCount}"></div>
          <div class="bar-fill-cn" style="width:${cnPct}%" title="Trung Quốc: ${c.cnCount}"></div>
        </div>
      </div>`;
    })
    .join('');

  // Top 5 Picks
  const picks = scan.topPicks || [];
  $('topPicksList').innerHTML = picks
    .map((p) => {
      const saved = isModelSaved(p);
      const metricStr =
        p.source === 'bilibili'
          ? `👁️ ${fmtNum(p.views)} · ⭐ Lưu ${fmtNum(p.bookmarks)}`
          : `❤️ ${fmtNum(p.likes)} · ⬇️ ${fmtNum(p.downloads)} · 🛠️ ${fmtNum(p.makes)}`;
      return `
      <div class="pick-row">
        <div class="pick-score">${p.opportunityScore}đ</div>
        <div class="pick-info">
          <a class="pick-title" href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(p.name)}</a>
          <div class="pick-sub">${p.source === 'bilibili' ? '🇨🇳 Bilibili TQ' : p.source === 'mw-cn' ? '🇨🇳 MW China' : '🟠 Printables'} · ${metricStr}</div>
        </div>
        <button type="button" class="btn btn-sm ${saved ? 'btn-saved' : 'btn-primary'}" data-save-scan="${escapeHtml(p.id)}">
          ${saved ? '✓ Đã lưu' : '+ Lưu'}
        </button>
      </div>`;
    })
    .join('');

  // License & Tier breakdown
  const t = scan.scoreTiers || {};
  const l = scan.licenseBreakdown || {};
  $('miniBreakdown').innerHTML = `
    <span><strong>Phân tầng điểm:</strong> 80+ (${t.sTier || 0}) · 65–79 (${t.aTier || 0}) · &lt;65 (${t.bTier || 0})</span>
    <span><strong>Bản quyền:</strong> ✅ TM OK (${l.commercialOk || 0}) · ⚠️ NC (${l.nonCommercial || 0}) · 📺 Tham khảo (${l.referenceOrUnknown || 0})</span>
  `;
}

function renderScannedList() {
  const list = getFilteredItems();
  $('filteredCountLabel').textContent = `Đang hiện ${list.length} / ${state.scan?.items?.length || 0} mục`;

  const cardsEl = $('scannedCardsGrid');
  const tableEl = $('scannedTableWrap');

  if (!list.length) {
    cardsEl.hidden = false;
    tableEl.hidden = true;
    cardsEl.innerHTML = `
      <div class="empty-state">
        <p>Không có mục nào khớp bộ lọc hiện tại.</p>
        <p class="hint">Thử bỏ bớt các nút lọc hoặc bấm <strong>Hiện tất cả cụm</strong>.</p>
      </div>`;
    return;
  }

  if (state.viewMode === 'table') {
    cardsEl.hidden = true;
    tableEl.hidden = false;
    tableEl.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Mẫu / Video &amp; Nguồn</th>
            <th>Điểm Cơ Hội</th>
            <th>Tín hiệu chính</th>
            <th>Lượt thích / Xem</th>
            <th>In thật / Lưu</th>
            <th>Bản quyền</th>
            <th>Thao tác</th>
          </tr>
        </thead>
        <tbody>
          ${list
            .map((m) => {
              const saved = isModelSaved(m);
              const hotCol =
                m.source === 'bilibili'
                  ? `👁️ ${fmtNum(m.views)}`
                  : `❤️ ${fmtNum(m.likes)} / ⬇️ ${fmtNum(m.downloads)}`;
              const proofCol =
                m.source === 'bilibili'
                  ? `⭐ ${fmtNum(m.bookmarks)} (${m.saveRatio || 0}×)`
                  : `🛠️ ${fmtNum(m.makes)} (${m.makeRatio || 0}%)`;
              const badges = (m.badges || [])
                .map((b) => `<span class="hl-tag">${escapeHtml(b)}</span>`)
                .join(' ');
              return `
              <tr>
                <td>
                  <div class="td-item">
                    ${
                      m.thumbnail
                        ? `<img class="td-thumb" src="${escapeHtml(m.thumbnail)}" referrerpolicy="no-referrer" alt="" loading="lazy" />`
                        : ''
                    }
                    <div style="min-width:0;">
                      <div style="margin-bottom:3px;">${getSourcePillHtml(m.source)}</div>
                      <a class="card-title" href="${escapeHtml(m.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(m.name)}</a>
                    </div>
                  </div>
                </td>
                <td class="mono">
                  <span class="score-pill ${m.opportunityScore >= 75 ? 'high' : ''}">⚡ ${m.opportunityScore}đ</span>
                </td>
                <td><div class="highlights-row">${badges || '<span class="hint">—</span>'}</div></td>
                <td class="mono">${hotCol}</td>
                <td class="mono">${proofCol}</td>
                <td>${getLicensePillHtml(m)}</td>
                <td>
                  <div style="display:flex; gap:6px;">
                    <a class="btn btn-sm btn-ghost" href="${escapeHtml(m.url)}" target="_blank" rel="noopener noreferrer">Mở ↗</a>
                    <button type="button" class="btn btn-sm ${saved ? 'btn-saved' : 'btn-primary'}" data-save-scan="${escapeHtml(m.id)}">${saved ? '✓' : '+ Lưu'}</button>
                  </div>
                </td>
              </tr>`;
            })
            .join('')}
        </tbody>
      </table>`;
    return;
  }

  cardsEl.hidden = false;
  tableEl.hidden = true;
  cardsEl.innerHTML = list
    .map((m) => {
      const saved = isModelSaved(m);
      const sb = m.scoreBreakdown || {};
      const badgesHtml = (m.badges || [])
        .map((b) => `<span class="hl-tag">${escapeHtml(b)}</span>`)
        .join('');
      const metricsHtml =
        m.source === 'bilibili'
          ? `
            <span title="Lượt xem">👁️ ${fmtNum(m.views)}</span>
            <span title="Lượt thích">👍 ${fmtNum(m.likes)}</span>
            <span title="Lượt lưu (bookmark)">⭐ ${fmtNum(m.bookmarks)}</span>
            ${m.durationText ? `<span>⏱ ${escapeHtml(m.durationText)}</span>` : ''}`
          : `
            <span title="Lượt thích">❤️ ${fmtNum(m.likes)}</span>
            <span title="Lượt tải">⬇️ ${fmtNum(m.downloads)}</span>
            <span title="Đã in thực tế">🛠️ ${fmtNum(m.makes)}</span>
            ${m.durationText ? `<span>⏱ ${escapeHtml(m.durationText)}</span>` : ''}`;

      return `
      <article class="model-card">
        <a class="thumb-wrap" href="${escapeHtml(m.url)}" target="_blank" rel="noopener noreferrer">
          ${
            m.thumbnail
              ? `<img src="${escapeHtml(m.thumbnail)}" referrerpolicy="no-referrer" alt="${escapeHtml(m.name)}" loading="lazy" />`
              : `<div class="thumb-empty">${m.source === 'bilibili' ? '📺' : '🧊'}</div>`
          }
          <div class="thumb-badges">
            <span class="score-pill ${m.opportunityScore >= 75 ? 'high' : ''}">⚡ ${m.opportunityScore}đ</span>
            ${getLicensePillHtml(m)}
          </div>
        </a>
        <div class="card-body">
          <div class="card-meta">
            ${getSourcePillHtml(m.source)}
            <span>by ${escapeHtml(m.author)}</span>
          </div>
          <a class="card-title" href="${escapeHtml(m.url)}" target="_blank" rel="noopener noreferrer">
            ${escapeHtml(m.name)}
          </a>
          ${badgesHtml ? `<div class="highlights-row">${badgesHtml}</div>` : ''}
          <div class="score-mini-bars" title="4 trụ cột điểm: Nóng (30) / In-Lưu thật (25) / Dễ in & Less-Voice (30) / Bản quyền (15)">
            <div class="score-mini-cell">🔥 ${sb.hotness ?? '-'}</div>
            <div class="score-mini-cell">🛠️ ${sb.proof ?? '-'}</div>
            <div class="score-mini-cell">🎬 ${sb.production ?? '-'}</div>
            <div class="score-mini-cell">⚖️ ${sb.license ?? '-'}</div>
          </div>
          <div class="metrics-row">${metricsHtml}</div>
          <div class="card-actions">
            <a class="btn btn-ghost btn-sm" href="${escapeHtml(m.url)}" target="_blank" rel="noopener noreferrer">
              ${m.source === 'bilibili' ? 'Xem clip ↗' : 'Mở & Tải STL ↗'}
            </a>
            <button type="button" class="btn btn-sm ${saved ? 'btn-saved' : 'btn-primary'}" data-save-scan="${escapeHtml(m.id)}">
              ${saved ? '✓ Đã lưu' : '+ Lưu in & quay'}
            </button>
          </div>
        </div>
      </article>`;
    })
    .join('');
}

function renderExploreMeta() {
  if (!state.meta) return;
  $('mwCnPresets').innerHTML = (state.meta.makerworldCnPresets || [])
    .map(
      (p) => `
      <a class="link-chip" href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(p.desc)}">
        <span>${escapeHtml(p.label)}</span><span class="hint">↗</span>
      </a>`
    )
    .join('');

  $('mwPresets').innerHTML = (state.meta.makerworldPresets || [])
    .map(
      (p) => `
      <a class="link-chip" href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(p.desc)}">
        <span>${escapeHtml(p.label)}</span><span class="hint">↗</span>
      </a>`
    )
    .join('');
}

function renderDeepResults() {
  const grid = $('deepSearchGrid');
  if (!state.deepQuery) {
    $('deepSearchResultHead').hidden = true;
    grid.innerHTML = '';
    return;
  }
  $('deepSearchResultHead').hidden = false;
  $('deepSearchResultText').textContent = `Kết quả tìm live trên Printables cho "${state.deepQuery}" (${state.deepResults.length} mẫu)`;

  if (!state.deepResults.length) {
    grid.innerHTML = '<div class="empty-state">Không tìm thấy mẫu nào trên Printables.</div>';
    return;
  }

  grid.innerHTML = state.deepResults
    .map((m) => {
      const saved = isModelSaved(m);
      return `
      <article class="model-card">
        <a class="thumb-wrap" href="${escapeHtml(m.url)}" target="_blank" rel="noopener noreferrer">
          ${m.thumbnail ? `<img src="${escapeHtml(m.thumbnail)}" referrerpolicy="no-referrer" alt="" loading="lazy" />` : ''}
          <div class="thumb-badges">
            <span class="score-pill ${m.lessVoiceScore >= 72 ? 'high' : ''}">⚡ ${m.lessVoiceScore}đ</span>
            ${getLicensePillHtml(m)}
          </div>
        </a>
        <div class="card-body">
          <div class="card-meta">${getSourcePillHtml(m.source)}<span>by ${escapeHtml(m.author)}</span></div>
          <a class="card-title" href="${escapeHtml(m.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(m.name)}</a>
          <div class="metrics-row">
            <span>❤️ ${fmtNum(m.likes)}</span>
            <span>⬇️ ${fmtNum(m.downloads)}</span>
            <span>🛠️ ${fmtNum(m.makes)}</span>
          </div>
          <div class="card-actions">
            <a class="btn btn-ghost btn-sm" href="${escapeHtml(m.url)}" target="_blank" rel="noopener noreferrer">Mở &amp; Tải STL ↗</a>
            <button type="button" class="btn btn-sm ${saved ? 'btn-saved' : 'btn-primary'}" data-save-deep="${escapeHtml(m.id)}">
              ${saved ? '✓ Đã lưu' : '+ Lưu in & quay'}
            </button>
          </div>
        </div>
      </article>`;
    })
    .join('');
}

function renderQueue() {
  $('queueBadge').textContent = String(state.saved.length);
  const statuses = state.meta?.queueStatuses || [];
  const counts = { all: state.saved.length };
  for (const st of statuses) counts[st.id] = state.saved.filter((x) => x.status === st.id).length;

  $('queueStatusPills').innerHTML = [
    { id: 'all', label: `Tất cả (${counts.all})` },
    ...statuses.map((s) => ({ id: s.id, label: `${s.label} (${counts[s.id] || 0})` })),
  ]
    .map(
      (p) => `
      <button type="button" class="pill-btn ${state.queueFilter === p.id ? 'active' : ''}" data-qfilter="${escapeHtml(p.id)}">
        ${escapeHtml(p.label)}
      </button>`
    )
    .join('');

  const filtered =
    state.queueFilter === 'all'
      ? state.saved
      : state.saved.filter((it) => it.status === state.queueFilter);

  const grid = $('queueGrid');
  if (!filtered.length) {
    grid.innerHTML = `
      <div class="empty-state">
        <p>Chưa có mẫu nào trong mục này.</p>
        <p class="hint">Qua tab <strong>📊 Thống Kê &amp; List Sẵn</strong> bấm <strong>+ Lưu in &amp; quay</strong> để đưa vào lịch in.</p>
      </div>`;
    return;
  }

  grid.innerHTML = filtered
    .map((it) => {
      const statusOpts = statuses
        .map(
          (s) =>
            `<option value="${escapeHtml(s.id)}" ${it.status === s.id ? 'selected' : ''}>${escapeHtml(s.label)}</option>`
        )
        .join('');
      return `
      <article class="queue-card" data-qid="${escapeHtml(it.id)}">
        <div class="queue-top">
          ${
            it.thumbnail
              ? `<img class="queue-thumb" src="${escapeHtml(it.thumbnail)}" referrerpolicy="no-referrer" alt="" />`
              : `<div class="queue-thumb-placeholder">🧊</div>`
          }
          <div style="flex:1; min-width:0;">
            <div style="margin-bottom:4px;">${getSourcePillHtml(it.source)}</div>
            <div class="card-title">${escapeHtml(it.name)}</div>
          </div>
        </div>
        <div class="queue-fields">
          <select class="q-status">${statusOpts}</select>
          <div class="queue-row-2">
            <input class="q-duration" type="text" value="${escapeHtml(it.durationText || '')}" placeholder="Thời gian in (vd: 40p)" />
            <input class="q-color" type="text" value="${escapeHtml(it.filamentColor || '')}" placeholder="Màu nhựa (vd: Matte Cam)" />
          </div>
          <input class="q-hook" type="text" value="${escapeHtml(it.hookIdea || '')}" placeholder="Hook 2 giây đầu / góc quay..." />
          <textarea class="q-notes" rows="2" placeholder="Ghi chú in / quay...">${escapeHtml(it.notes || '')}</textarea>
        </div>
        <div class="queue-foot">
          <div>${it.url ? `<a class="btn btn-ghost btn-sm" href="${escapeHtml(it.url)}" target="_blank" rel="noopener noreferrer">Mở link ↗</a>` : ''}</div>
          <div style="display:flex; gap:6px;">
            <button type="button" class="btn btn-primary btn-sm q-save-btn">Lưu thay đổi</button>
            <button type="button" class="btn btn-danger btn-sm q-del-btn">Xóa</button>
          </div>
        </div>
      </article>`;
    })
    .join('');
}

async function loadSaved() {
  try {
    const data = await api('/api/saved');
    state.saved = data.items || [];
    $('queueBadge').textContent = String(state.saved.length);
  } catch {
    state.saved = [];
  }
}

async function loadScan({ fresh = false } = {}) {
  if (state.scanning) return;
  state.scanning = true;
  $('scanError').hidden = true;
  const btn = $('runScanBtn');
  btn.disabled = true;
  btn.textContent = '⏳ Đang quét đa nguồn…';
  if (!state.scan) {
    $('scannedCardsGrid').innerHTML = Array.from({ length: 8 })
      .map(() => '<div class="skeleton"></div>')
      .join('');
  }

  try {
    const data = fresh ? await api('/api/scan', { method: 'POST' }) : await api('/api/scan/latest');
    state.scan = data;
    renderDashboardAnalytics();
    renderScannedList();
    if (fresh) {
      showToast(`Quét xong ${data.summary.totalItems} mục trong ${(data.durationMs / 1000).toFixed(1)}s!`);
    }
  } catch (err) {
    $('scanError').textContent = `Lỗi quét Radar: ${err.message}`;
    $('scanError').hidden = false;
  } finally {
    state.scanning = false;
    btn.disabled = false;
    btn.textContent = '⚡ Quét toàn bộ Radar';
  }
}

async function loadContests() {
  try {
    const data = await api('/api/contests');
    if (data.items?.length) {
      $('contestsPanel').hidden = false;
      $('contestsList').innerHTML = data.items
        .map(
          (c) => `
          <a class="link-chip" href="${escapeHtml(c.url)}" target="_blank" rel="noopener noreferrer">
            <span>🏆 ${escapeHtml(c.name)}</span><span class="hint">↗</span>
          </a>`
        )
        .join('');
    }
  } catch {
    // Non-critical
  }
}

async function saveItemToQueue(item) {
  if (!item) return;
  try {
    await api('/api/saved', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sourceModelId: item.id,
        source: item.source,
        name: item.name,
        url: item.url,
        thumbnail: item.thumbnail,
        author: item.author,
        categoryName: item.categoryName,
        licenseName: item.licenseName,
        commercialOk: item.commercialOk,
        durationText: item.durationText || '',
        lessVoiceScore: item.opportunityScore || item.lessVoiceScore,
        highlights: item.badges || item.highlights || [],
      }),
    });
    await loadSaved();
    renderDashboardAnalytics();
    renderScannedList();
    renderDeepResults();
    showToast(`Đã lưu "${item.name}" vào Hàng đợi In & Quay`);
  } catch (err) {
    showToast(`Lỗi lưu mẫu: ${err.message}`);
  }
}

function bindEvents() {
  document.querySelectorAll('.tab-btn').forEach((b) => {
    b.addEventListener('click', () => switchTab(b.dataset.tab));
  });

  $('runScanBtn').addEventListener('click', () => {
    switchTab('dashboard');
    loadScan({ fresh: true });
  });

  $('instantFilterInput').addEventListener('input', (e) => {
    state.instantQuery = e.target.value.trim();
    if (state.tab !== 'dashboard') switchTab('dashboard');
    renderScannedList();
  });

  $('clusterBars').addEventListener('click', (e) => {
    const row = e.target.closest('[data-cluster]');
    if (!row) return;
    const cid = row.dataset.cluster;
    state.clusterFilter = state.clusterFilter === cid ? '' : cid;
    renderDashboardAnalytics();
    renderScannedList();
  });

  $('resetClusterBtn').addEventListener('click', () => {
    state.clusterFilter = '';
    renderDashboardAnalytics();
    renderScannedList();
  });

  $('sourcePills').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-src]');
    if (!btn) return;
    state.sourceFilter = btn.dataset.src;
    $('sourcePills')
      .querySelectorAll('.pill-btn')
      .forEach((b) => b.classList.toggle('active', b === btn));
    renderScannedList();
  });

  $('modeCardsBtn').addEventListener('click', () => {
    state.viewMode = 'cards';
    $('modeCardsBtn').classList.add('active-view');
    $('modeTableBtn').classList.remove('active-view');
    renderScannedList();
  });

  $('modeTableBtn').addEventListener('click', () => {
    state.viewMode = 'table';
    $('modeTableBtn').classList.add('active-view');
    $('modeCardsBtn').classList.remove('active-view');
    renderScannedList();
  });

  $('fHighScore').addEventListener('change', (e) => {
    state.onlyHighScore = e.target.checked;
    renderScannedList();
  });
  $('fCommercial').addEventListener('change', (e) => {
    state.onlyCommercial = e.target.checked;
    renderScannedList();
  });
  $('fEasy').addEventListener('change', (e) => {
    state.onlyEasy = e.target.checked;
    renderScannedList();
  });
  $('fMulti').addEventListener('change', (e) => {
    state.onlyMulti = e.target.checked;
    renderScannedList();
  });
  $('sortSelect').addEventListener('change', (e) => {
    state.sortBy = e.target.value;
    renderScannedList();
  });

  // Save click delegation (Top Picks, Cards, Table)
  document.addEventListener('click', (e) => {
    const saveScanBtn = e.target.closest('[data-save-scan]');
    if (saveScanBtn) {
      const item = (state.scan?.items || []).find((x) => x.id === saveScanBtn.dataset.saveScan);
      saveItemToQueue(item);
      return;
    }
    const saveDeepBtn = e.target.closest('[data-save-deep]');
    if (saveDeepBtn) {
      const item = state.deepResults.find((x) => x.id === saveDeepBtn.dataset.saveDeep);
      saveItemToQueue(item);
    }
  });

  // Deep Search tab
  $('deepSearchForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const q = $('deepSearchInput').value.trim();
    if (!q) return;
    state.deepQuery = q;
    $('deepSearchGrid').innerHTML = Array.from({ length: 4 })
      .map(() => '<div class="skeleton"></div>')
      .join('');
    try {
      const data = await api(`/api/trends?q=${encodeURIComponent(q)}&limit=36`);
      state.deepResults = data.items || [];
      renderDeepResults();
    } catch (err) {
      showToast(`Lỗi tìm kiếm: ${err.message}`);
    }
  });

  $('clearDeepSearchBtn').addEventListener('click', () => {
    state.deepQuery = '';
    state.deepResults = [];
    $('deepSearchInput').value = '';
    renderDeepResults();
  });

  $('searchMakerWorldCnBtn').addEventListener('click', () => {
    const raw = $('deepSearchInput').value.trim();
    const zh = translateToChineseKeyword(raw);
    const url = zh
      ? `https://makerworld.com.cn/zh/search/models?keyword=${encodeURIComponent(zh)}&orderBy=hotScore`
      : 'https://makerworld.com.cn/zh/3d-models?orderBy=hotScore&designCreateSince=7';
    if (raw && zh !== raw) showToast(`Đổi "${raw}" → "${zh}" trên MakerWorld CN`);
    window.open(url, '_blank', 'noopener,noreferrer');
  });

  $('searchMakerWorldBtn').addEventListener('click', () => {
    const raw = $('deepSearchInput').value.trim();
    const url = raw
      ? `https://makerworld.com/en/search/models?keyword=${encodeURIComponent(raw)}&orderBy=hotScore`
      : 'https://makerworld.com/en/3d-models?orderBy=hotScore&designCreateSince=7';
    window.open(url, '_blank', 'noopener,noreferrer');
  });

  // Queue events
  $('queueStatusPills').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-qfilter]');
    if (!btn) return;
    state.queueFilter = btn.dataset.qfilter;
    renderQueue();
  });

  $('queueGrid').addEventListener('click', async (e) => {
    const card = e.target.closest('.queue-card');
    if (!card) return;
    const id = card.dataset.qid;
    if (e.target.closest('.q-save-btn')) {
      try {
        await api(`/api/saved/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            status: card.querySelector('.q-status').value,
            durationText: card.querySelector('.q-duration').value,
            filamentColor: card.querySelector('.q-color').value,
            hookIdea: card.querySelector('.q-hook').value,
            notes: card.querySelector('.q-notes').value,
          }),
        });
        await loadSaved();
        renderQueue();
        showToast('Đã lưu thay đổi!');
      } catch (err) {
        showToast(`Lỗi cập nhật: ${err.message}`);
      }
    }
    if (e.target.closest('.q-del-btn')) {
      try {
        await api(`/api/saved/${encodeURIComponent(id)}`, { method: 'DELETE' });
        await loadSaved();
        renderQueue();
        renderDashboardAnalytics();
        renderScannedList();
        showToast('Đã xóa mẫu khỏi hàng đợi');
      } catch (err) {
        showToast(`Lỗi xóa: ${err.message}`);
      }
    }
  });

  // Modals
  const openManual = () => {
    $('manualForm').reset();
    $('manualModal').hidden = false;
    $('mUrl').focus();
  };
  const openImport = () => {
    $('importForm').reset();
    $('importModal').hidden = false;
    $('importText').focus();
  };
  $('openManualModalBtn').addEventListener('click', openManual);
  $('openManualModalBtn2').addEventListener('click', openManual);
  $('openImportModalBtn').addEventListener('click', openImport);
  $('openImportModalBtn2').addEventListener('click', openImport);
  $('openGuideModalBtn').addEventListener('click', () => {
    $('guideModal').hidden = false;
  });

  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.hidden = true;
    });
  });

  document.querySelectorAll('.close-modal').forEach((b) => {
    b.addEventListener('click', () => {
      $(b.dataset.close).hidden = true;
    });
  });

  $('copyExtractorBtn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(MWCN_EXTRACTOR_SNIPPET);
      showToast('Đã copy lệnh! Dán vào Console trên trang makerworld.com.cn rồi dán kết quả vào đây.');
    } catch {
      $('importText').value = MWCN_EXTRACTOR_SNIPPET;
      showToast('Hãy copy đoạn lệnh trong ô để chạy trên Console của makerworld.com.cn');
    }
  });

  $('manualForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const commVal = $('mCommercial').value;
    const commercialOk = commVal === 'true' ? true : commVal === 'false' ? false : null;
    try {
      await api('/api/saved', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: $('mUrl').value.trim(),
          name: $('mName').value.trim(),
          durationText: $('mDuration').value.trim(),
          filamentColor: $('mColor').value.trim(),
          commercialOk,
          hookIdea: $('mHook').value.trim(),
          notes: $('mNotes').value.trim(),
        }),
      });
      $('manualModal').hidden = true;
      await loadSaved();
      switchTab('queue');
      showToast('Đã lưu mẫu mới vào Hàng đợi In & Quay!');
    } catch (err) {
      showToast(`Lỗi lưu mẫu: ${err.message}`);
    }
  });

  $('importForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await api('/api/import-mwcn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: $('importText').value }),
      });
      $('importModal').hidden = true;
      if (res.latest) {
        state.scan = res.latest;
        renderDashboardAnalytics();
        renderScannedList();
      } else {
        await loadScan({ fresh: true });
      }
      switchTab('dashboard');
      showToast(`Đã nạp ${res.added} mẫu mới (tổng ${res.total} mẫu MakerWorld CN) vào Bảng Thống Kê!`);
    } catch (err) {
      showToast(`Lỗi nạp danh sách: ${err.message}`);
    }
  });
}

async function init() {
  bindEvents();
  try {
    state.meta = await api('/api/meta');
    renderExploreMeta();
    await loadSaved();
    await Promise.all([loadScan({ fresh: false }), loadContests()]);
  } catch (err) {
    $('scanError').textContent = `Không khởi động được Radar: ${err.message}`;
    $('scanError').hidden = false;
  }
}

init();

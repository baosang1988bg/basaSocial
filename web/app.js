// Web UI — vanilla JS, không cần build.
const COLS = [
  { key: 'inbox', name: 'Chờ chạy' },
  { key: 'planning', name: 'Claude lên kế hoạch' },
  { key: 'executing', name: 'agy đang làm' },
  { key: 'review', name: '👉 Cần bạn xem' },
  { key: 'done', name: '✅ Xong' },
];
const state = { tasks: new Map(), projects: [], projectsRoot: '', filter: localStorage.getItem('pf') || '', q: '', openId: null, tab: 'result', diffView: 'final', events: [] };
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ago = (iso) => { const s = (Date.now() - new Date(iso)) / 1000; return s < 60 ? 'vừa xong' : s < 3600 ? `${Math.floor(s / 60)} phút trước` : s < 86400 ? `${Math.floor(s / 3600)} giờ trước` : new Date(iso).toLocaleString('vi-VN'); };

async function api(method, path, body) {
  const r = await fetch(path, { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
  return j;
}
function toast(msg, err = false) {
  const el = document.createElement('div');
  el.className = 'toast' + (err ? ' err' : '');
  el.textContent = msg;
  $('#toast').append(el);
  setTimeout(() => el.remove(), err ? 7000 : 3500);
}

// ---------- Trạng thái dễ hiểu ----------
const nFiles = (t) => (t.finalDiff || t.agyDiff)?.files?.length || 0;
function taskState(t) {
  if (t.busy) return { cls: 'run', text: `⏳ Đang chạy — ${t.activeAgent === 'claude' ? 'Claude' : t.activeAgent === 'agy' ? 'agy' : 'kiểm tra tự động'} đang làm…` };
  if (t.lastError && t.status !== 'done') return { cls: 'bad', text: '❌ Bị lỗi — bấm để xem & chạy lại' };
  if (t.status === 'done') {
    if (t.flags?.merged) return { cls: 'ok', text: `✅ Đã gộp vào project${t.flags.copiedBack?.length ? ` · chép về ${t.flags.copiedBack.length} mục media` : ''}${t.flags.stashWarning ? ` · ⚠ còn ${t.flags.stashWarning} git stash` : ''}` };
    if (t.flags?.aborted) return { cls: 'muted', text: '🗑 Đã bỏ' };
    return { cls: 'ok', text: '✅ Xong — bấm để đọc kết quả' };
  }
  if (t.status === 'review') {
    if (t.mode === 'read-only') return { cls: 'warn', text: '🟡 Có kết quả — bấm để đọc' };
    return { cls: 'warn', text: nFiles(t) ? `🟡 agy đã sửa ${nFiles(t)} file — chờ bạn duyệt` : '🟡 agy không sửa file nào — bấm để xem' };
  }
  if (t.status === 'inbox') return t.flags?.stopFailure ? { cls: 'warn', text: '⚠ Claude bị dừng giữa chừng — bấm để agy làm tiếp' } : { cls: 'muted', text: '⏸ Chưa chạy' };
  return { cls: 'run', text: '⏳ Đang chạy…' };
}
const plain = (s) => String(s || '').replace(/[#*`>|_\[\]]/g, '').replace(/\(file:\/\/\/[^)]*\)/g, '').replace(/\s+/g, ' ').trim();
function md(src) {
  let h = esc(src || '');
  h = h.replace(/```[\w-]*\n([\s\S]*?)```/g, (m, c) => `<pre class="code">${c}</pre>`);
  h = h.replace(/^#{1,6} (.+)$/gm, '<b class="mdh">$1</b>');
  h = h.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  h = h.replace(/`([^`\n]+)`/g, '<code>$1</code>');
  h = h.replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  h = h.replace(/\[([^\]]+)\]\(file:\/\/\/([^)\s]+)\)/g, (m, txt, p) => `<span class="file" title="${p}">${txt}</span>`);
  h = h.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noopener">$2</a>');
  return h;
}

// ---------- Theme ----------
const theme = localStorage.getItem('theme') || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
document.documentElement.dataset.theme = theme;
$('#btnTheme').onclick = () => {
  const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = t; localStorage.setItem('theme', t);
};

// ---------- Board ----------
function visibleTasks() {
  const q = state.q.toLowerCase();
  return [...state.tasks.values()].filter((t) =>
    (!state.filter || t.project === state.filter) &&
    (!q || `${t.title} ${t.prompt} ${t.id}`.toLowerCase().includes(q)));
}
function chipsFor(t) {
  const c = [`<span class="chip">${esc(t.project)}</span>`];
  c.push(`<span class="chip">${t.mode === 'read-only' ? 'Hỏi / nghiên cứu' : 'Sửa code'}</span>`);
  if (t.source === 'ide') c.push('<span class="chip ide">từ VS Code</span>');
  if (t.flags?.readOnlyViolation) c.push('<span class="chip bad">⚠ agy đã sửa file dù chỉ được đọc</span>');
  return c.join('');
}
function renderBoard() {
  const tasks = visibleTasks();
  $('#board').innerHTML = COLS.map((col) => {
    const items = tasks.filter((t) => t.status === col.key).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return `<section class="col"><div class="col-head">${col.name}<span class="n">${items.length}</span></div>
      <div class="col-body">${items.map((t) => `
        <article class="card ${t.id === state.openId ? 'sel' : ''}" data-id="${t.id}">
          <div class="t">${esc(t.title || t.prompt.slice(0, 80) || t.id)}</div>
          <div class="state ${taskState(t).cls}">${taskState(t).text}</div>
          ${t.summary && !t.busy ? `<div class="preview">${esc(plain(t.summary).slice(0, 150))}…</div>` : ''}
          <div class="chips">${chipsFor(t)}</div>
          <div class="time">${ago(t.updatedAt)}</div>
        </article>`).join('') || '<div class="empty">—</div>'}</div></section>`;
  }).join('');
}
$('#board').addEventListener('click', (e) => { const c = e.target.closest('.card'); if (c) openTask(c.dataset.id); });
$('#search').oninput = (e) => { state.q = e.target.value; renderBoard(); };
$('#projectFilter').onchange = (e) => { state.filter = e.target.value; localStorage.setItem('pf', state.filter); renderBoard(); };

// ---------- Projects ----------
async function loadProjects() {
  const r = await api('GET', '/api/projects');
  state.projects = r.projects; state.projectsRoot = r.root;
  const names = new Set([...r.projects.map((p) => p.name), ...[...state.tasks.values()].map((t) => t.project)]);
  $('#projectFilter').innerHTML = '<option value="">Tất cả project</option>' + [...names].map((n) => {
    const p = r.projects.find((x) => x.name === n);
    const badge = p ? `${p.pinned ? '★ ' : ''}${n}${p.running ? ` (${p.running} đang chạy)` : ''}${p.waitingReview ? ` · ${p.waitingReview} chờ review` : ''}` : n;
    return `<option value="${esc(n)}" ${n === state.filter ? 'selected' : ''}>${esc(badge)}</option>`;
  }).join('');
}

// ---------- Drawer ----------
async function openTask(id) {
  if (state.openId !== id) state.tab = 'result';
  state.openId = id; state.events = [];
  location.hash = `task=${id}`;
  $('#drawer').classList.remove('hidden');
  try {
    const r = await api('GET', `/api/tasks/${id}`);
    state.tasks.set(id, r.task); state.events = r.events;
    state.diffView = r.task.finalDiff ? 'final' : 'agy';
  } catch (e) { toast(e.message, true); }
  renderDrawer(); renderBoard();
}
function closeDrawer() { state.openId = null; $('#drawer').classList.add('hidden'); history.replaceState(null, '', location.pathname); renderBoard(); }
$('#dClose').onclick = closeDrawer;
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && state.openId && !document.querySelector('dialog[open]')) closeDrawer(); });
$('#dTabs').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; state.tab = b.dataset.tab; renderDrawer(); };

function renderDrawer() {
  const t = state.tasks.get(state.openId);
  if (!t) return;
  $('#dTitle').textContent = t.title || t.id;
  $('#dMeta').innerHTML = `<span class="state ${taskState(t).cls}">${taskState(t).text}</span>${chipsFor(t)}`;
  for (const b of $('#dTabs').children) b.classList.toggle('active', b.dataset.tab === state.tab);
  const body = $('#dBody');
  if (state.tab === 'detail' && document.activeElement?.id === 'briefEdit') { renderActions(t); return; } // đang gõ brief
  const keepBottom = state.tab === 'logs' && body.scrollHeight - body.scrollTop - body.clientHeight < 60;
  body.innerHTML = ({ result: viewResult, detail: (x) => viewOverview(x) + '<h3>Kiểm tra & review</h3>' + viewReview(x), logs: viewLogs, diff: viewDiff })[state.tab](t);
  if (state.tab === 'logs' && keepBottom) body.scrollTop = body.scrollHeight;
  bindDrawer(t);
  renderActions(t);
}

function viewResult(t) {
  const st = taskState(t);
  const ck = t.reviewReport?.checks;
  const cl = t.reviewReport?.claude;
  const write = t.mode === 'worktree-write';
  let explain = '';
  if (t.busy) explain = 'Task đang chạy. Bạn có thể đóng cửa sổ này, bảng sẽ tự cập nhật khi xong. Muốn xem chi tiết đang làm gì thì mở tab <b>Nhật ký</b>.';
  else if (t.lastError && t.status !== 'done') explain = `Lỗi: <code>${esc(t.lastError)}</code><br>Bấm <b>Chạy lại</b> sau khi đã khắc phục, hoặc <b>Bỏ</b>.`;
  else if (t.status === 'review' && write) explain = `agy đã làm xong trong một <b>bản sao riêng</b> của project, <b>project thật của bạn chưa bị đụng tới</b>.<br>
    Xem nội dung bên dưới (và tab <b>Thay đổi code</b>), rồi chọn ở cuối:<br>
    • <b>Chấp nhận & gộp</b>: đưa thay đổi vào project thật.<br>
    • <b>Nhờ Claude kiểm tra & sửa</b>: Claude đọc lại, chạy test, tự sửa chỗ chưa ổn (tốn token Claude).<br>
    • <b>Bảo agy làm lại</b>: ghi yêu cầu vào ô ghi chú rồi bấm.<br>
    • <b>Bỏ</b>: xoá bản sao, project không đổi gì.`;
  else if (t.status === 'review') explain = 'Đọc câu trả lời bên dưới. Không có gì cần gộp. Bấm <b>Đã xem, xong</b>.';
  else if (t.status === 'inbox') explain = t.flags?.stopFailure ? 'Claude Code bị dừng (lỗi API / hết lượt). Bấm <b>Cho agy làm tiếp</b> để giao phần việc dang dở cho agy.' : 'Task chưa chạy. Bấm <b>Chạy</b>.';
  const facts = write && !t.busy && t.status !== 'inbox' ? `<div class="facts">
      <div>📄 File thay đổi: <b>${nFiles(t)}</b></div>
      <div>🧪 Kiểm tra tự động: ${!ck ? 'chưa chạy' : !ck.results.length ? '<span class="muted">project này không có lệnh test/typecheck</span>' : ck.allPassed ? '<span class="okc">✔ tất cả qua</span>' : `<span class="badc">✘ ${ck.results.filter((x) => !x.ok).map((x) => x.name).join(', ')} lỗi</span>`}</div>
      <div>🤖 Claude kiểm tra: ${cl ? (cl.verdict === 'approve' ? '<span class="okc">✔ đạt</span>' : cl.verdict === 'rework' ? '<span class="badc">✘ cần làm lại</span>' : esc(cl.verdict)) : '<span class="muted">chưa</span>'}</div>
    </div>` : '';
  const files = write && nFiles(t) ? `<h3>File agy đã tạo / sửa</h3><div class="files">${(t.finalDiff || t.agyDiff).files.map((f) => `<span><span class="fs fs-${f.status[0]}">${{ A: 'mới', M: 'sửa', D: 'xoá', R: 'đổi tên' }[f.status[0]] || f.status}</span> ${esc(f.path)}</span>`).join('')}</div>` : '';
  return `<div class="banner ${st.cls}"><div class="b-title">${st.text}</div>${explain ? `<div class="b-text">${explain}</div>` : ''}</div>
    ${facts}
    ${cl?.notes ? `<h3>Nhận xét của Claude</h3><div class="md">${md(cl.notes)}</div>` : ''}
    <h3>${t.mode === 'read-only' ? 'Câu trả lời của agy' : 'Báo cáo của agy'}</h3>
    <div class="md">${t.summary ? md(t.summary) : '<span class="muted">(chưa có)</span>'}</div>
    ${files}
    <h3>Yêu cầu bạn đã giao</h3><div class="md muted">${md(t.prompt)}</div>`;
}

function viewOverview(t) {
  return `<div class="kv">
    <div>Task ID</div><div class="mono">${t.id}</div>
    <div>Thư mục</div><div class="mono">${esc(t.cwd)}</div>
    <div>Pipeline</div><div>${t.pipeline} · ${t.mode}${t.model ? ` · model ${esc(t.model)}` : ''}</div>
    ${t.branch ? `<div>Branch</div><div class="mono">${esc(t.branch)} (base ${esc(t.baseBranch || '')} @ ${esc((t.baseRef || '').slice(0, 8))})</div>` : ''}
    ${t.worktreePath ? `<div>Worktree</div><div class="mono">${esc(t.worktreePath)}</div>` : ''}
    <div>Exit code</div><div>${t.exitCode ?? '—'}</div>
    <div>Tạo lúc</div><div>${new Date(t.createdAt).toLocaleString('vi-VN')} · nguồn ${t.source}</div>
  </div>
  ${t.lastError ? `<h3>Lỗi</h3><div class="box badc">${esc(t.lastError)}</div>` : ''}
  <h3>Yêu cầu gốc</h3><div class="box">${esc(t.prompt)}</div>
  ${t.context ? `<h3>Ngữ cảnh</h3><div class="box">${esc(t.context)}</div>` : ''}
  <h3>Brief Claude viết cho Gemini ${t.busy ? '' : '<span class="muted">(sửa được khi task không chạy)</span>'}</h3>
  <textarea class="box" id="briefEdit" ${t.busy ? 'disabled' : ''} placeholder="(chưa có — pipeline 'agy' dùng prompt làm brief)">${esc(t.brief)}</textarea>
  ${t.busy ? '' : '<div style="margin-top:6px"><button class="btn" id="saveBrief">Lưu brief</button></div>'}
  <h3>Tóm tắt từ agent</h3><div class="box">${esc(t.summary || '—')}</div>`;
}

function fmtEvent(e) {
  const p = e.payload;
  if (e.type === 'json') {
    const o = p || {};
    let line = o.type || 'json';
    const text = o.result ?? (Array.isArray(o.message?.content) ? o.message.content.map((c) => c.text || (c.type === 'tool_use' ? `🔧 ${c.name} ${JSON.stringify(c.input || {}).slice(0, 160)}` : c.type === 'tool_result' ? `↩ ${String(typeof c.content === 'string' ? c.content : JSON.stringify(c.content)).slice(0, 160)}` : '')).filter(Boolean).join(' · ') : o.text || o.content || (o.name ? `🔧 ${o.name} ${JSON.stringify(o.input || o.args || {}).slice(0, 160)}` : ''));
    if (text) line += ': ' + (typeof text === 'string' ? text : JSON.stringify(text)).slice(0, 600);
    return `<details><summary>${esc(line)}</summary><pre>${esc(JSON.stringify(o, null, 2))}</pre></details>`;
  }
  if (e.type === 'start') return esc(`▶ ${p.bin} ${p.args.join(' ')}  (cwd: ${p.cwd})`);
  if (e.type === 'exit') return esc(`■ exit ${p.code}${p.stopped ? ' (đã dừng)' : ''}`);
  if (e.type === 'error') return esc(`✘ ${p.message || JSON.stringify(p)}`);
  return esc(typeof p === 'string' ? p : JSON.stringify(p));
}
function viewLogs() {
  if (!state.events.length) return '<div class="empty">Chưa có log.</div>';
  return `<div class="logs">${state.events.map((e) => `<div class="log ${e.type}"><span class="ts">${new Date(e.ts).toLocaleTimeString('vi-VN')}</span><span class="ag ag-${e.agent}">${e.agent}</span><span class="msg">${fmtEvent(e)}</span></div>`).join('')}</div>`;
}

function renderDiff(diffText) {
  const files = diffText.split(/^diff --git /m).filter(Boolean);
  return files.map((f, i) => {
    const lines = ('diff --git ' + f).split('\n');
    const name = (lines[0].match(/ b\/(.+)$/) || [])[1] || lines[0];
    const body = lines.slice(1).filter((l) => !/^(index |--- |\+\+\+ |new file mode|deleted file mode|similarity|rename )/.test(l))
      .map((l) => `<span class="dl ${l.startsWith('+') ? 'add' : l.startsWith('-') ? 'del' : l.startsWith('@@') ? 'hunk' : ''}">${esc(l)}</span>`).join('');
    return `<div class="dfile" id="df-${i}"><div class="dfile-h">${esc(name)}</div><pre>${body}</pre></div>`;
  }).join('');
}
function viewDiff(t) {
  const d = state.diffView === 'agy' ? t.agyDiff : t.finalDiff;
  const hasBoth = t.agyDiff && t.finalDiff && t.agyDiff.diff !== t.finalDiff.diff;
  const head = `<div class="diff-bar"><div class="seg">
      <button data-dv="agy" class="${state.diffView === 'agy' ? 'on' : ''}" ${t.agyDiff ? '' : 'disabled'}>Gemini (agy) làm</button>
      <button data-dv="final" class="${state.diffView === 'final' ? 'on' : ''}" ${t.finalDiff ? '' : 'disabled'}>Bản cuối (sau Claude review)</button>
    </div><span class="muted">${hasBoth ? 'Claude đã chỉnh sửa thêm sau khi agy xong' : t.finalDiff ? 'Chưa có chỉnh sửa thêm của Claude' : ''}</span></div>`;
  if (!d) return head + `<div class="empty">${t.mode === 'read-only' ? 'Task read-only: không có diff.' : 'Chưa có diff.'}</div>`;
  const files = `<div class="files">${d.files.map((f, i) => `<a href="#" data-jump="${i}"><span class="fs fs-${f.status[0]}">${esc(f.status[0])}</span>${esc(f.path)}</a>`).join('')}</div>`;
  return head + `<div class="muted mono" style="margin-bottom:8px">${esc(d.stat.trim().split('\n').pop() || '')}</div>` + files + (d.truncated ? '<div class="badc">Diff bị cắt bớt — xem đầy đủ bằng git trong worktree.</div>' : '') + renderDiff(d.diff);
}

function viewReview(t) {
  const r = t.reviewReport || {};
  const checks = (ck, title) => ck ? `<h3>${title} · ${new Date(ck.ranAt).toLocaleTimeString('vi-VN')}</h3>` + (ck.results.length ? ck.results.map((c) => `
    <div class="check"><span class="${c.ok ? 'okc' : 'badc'}">${c.ok ? '✔' : '✘'}</span>
      <details ${c.ok ? '' : 'open'}><summary><b>${esc(c.name)}</b> <span class="mono muted">${esc(c.cmd)}</span> · exit ${c.code} · ${(c.ms / 1000).toFixed(1)}s</summary><pre class="box">${esc(c.tail || '(không có output)')}</pre></details></div>`).join('')
    : '<div class="muted">Không phát hiện lệnh typecheck/lint/test. Thêm "checks" vào .agy-orchestrator.json của project.</div>') : '';
  const cl = r.claude;
  return `${cl ? `<h3>Nhận xét của Claude</h3><div><span class="verdict ${esc(cl.verdict)}">${esc(cl.verdict)}</span></div>
      <div class="box" style="margin-top:6px">${esc(cl.notes || '')}</div>
      ${cl.fixed?.length ? `<h3>Claude đã tự sửa</h3><ul>${cl.fixed.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}
      <details><summary class="muted">Output đầy đủ của Claude</summary><div class="box">${esc(cl.raw || '')}</div></details>` : '<div class="muted">Claude chưa review task này. Bấm "Let Claude Fix" để Claude review & sửa.</div>'}
    ${checks(r.checks, 'Checks hiện tại')}
    ${checks(r.checksBeforeReview, 'Checks trước khi Claude sửa')}
    ${t.reviewNotes?.length ? `<h3>Lịch sử ghi chú</h3>${t.reviewNotes.map((n) => `<div class="box" style="margin-bottom:6px"><b>${esc(n.by)}</b> · ${new Date(n.at).toLocaleString('vi-VN')}${n.verdict ? ` · ${esc(n.verdict)}` : ''}\n${esc(n.notes || '')}</div>`).join('')}` : ''}`;
}

function bindDrawer(t) {
  $('#saveBrief')?.addEventListener('click', async () => {
    try { state.tasks.set(t.id, await api('PATCH', `/api/tasks/${t.id}`, { brief: $('#briefEdit').value })); toast('Đã lưu brief'); } catch (e) { toast(e.message, true); }
  });
  $('#dBody').querySelectorAll('[data-dv]').forEach((b) => (b.onclick = () => { state.diffView = b.dataset.dv; renderDrawer(); }));
  $('#dBody').querySelectorAll('[data-jump]').forEach((a) => (a.onclick = (e) => { e.preventDefault(); $(`#df-${a.dataset.jump}`)?.scrollIntoView({ behavior: 'smooth' }); }));
}

function renderActions(t) {
  const A = [];
  const write = t.mode === 'worktree-write';
  const err = t.lastError && t.status !== 'done';
  if (t.busy) A.push(['stop', '■ Dừng', 'danger']);
  else if (t.status === 'inbox') A.push(t.flags?.stopFailure ? ['resume_with_agy', '▶ Cho agy làm tiếp', 'primary'] : ['start', '▶ Chạy', 'primary']);
  else if (err) A.push(['handoff', '🔁 Chạy lại (agy)', 'primary']);
  else if (t.status === 'review' && write && t.worktreePath) {
    if (nFiles(t)) A.push(['approve_merge', '✅ Chấp nhận & gộp vào project', 'ok']);
    A.push(['claude_fix', '🤖 Nhờ Claude kiểm tra & sửa', 'blue']);
    A.push(['rework', '🔁 Bảo agy làm lại', '']);
  } else if (t.status === 'review') {
    A.push(['approve_no_merge', '✅ Đã xem, xong', 'ok']);
    A.push(['handoff', '🔁 Hỏi lại agy', '']);
  } else if (t.status === 'done' && t.mode === 'read-only') A.push(['handoff', '🔁 Hỏi lại agy (dùng ghi chú)', '']);
  if (!t.busy && t.status !== 'done') A.push(['abort', '🗑 Bỏ', 'danger']);
  if (!t.busy && (t.status === 'done' || (!t.worktreePath && t.status === 'inbox'))) A.push(['delete', 'Xoá khỏi bảng', 'danger']);
  const needNotes = A.some(([a]) => ['rework', 'handoff', 'claude_fix', 'approve_merge'].includes(a));
  $('#dNotes').classList.toggle('hidden', !needNotes);
  $('#dNotes').placeholder = 'Ghi chú (tuỳ chọn): yêu cầu thêm khi làm lại / nhờ Claude sửa…';
  $('#dActions').innerHTML = A.map(([a, l, c]) => `<button class="btn ${c}" data-act="${a}">${l}</button>`).join('');
  $('#dActions').querySelectorAll('[data-act]').forEach((b) => (b.onclick = () => doAction(t, b.dataset.act)));
}

async function doAction(t, action) {
  const notes = $('#dNotes').value.trim();
  const confirmMsg = {
    approve_merge: `Đưa ${nFiles(t)} file agy đã làm vào project ${t.project}?${t.reviewReport?.checks?.results?.length && !t.reviewReport.checks.allPassed ? '\n\n⚠ Kiểm tra tự động đang LỖI.' : ''}${t.reviewReport?.claude ? '' : '\n\n(Claude chưa kiểm tra. Có thể bấm "Nhờ Claude kiểm tra & sửa" trước.)'}`,
    abort: 'Bỏ task này? Bản sao riêng sẽ bị xoá, project thật không thay đổi.',
    delete: 'Xoá task khỏi bảng?',
  }[action];
  if (confirmMsg && !confirm(confirmMsg)) return;
  try {
    if (action === 'delete') { await api('DELETE', `/api/tasks/${t.id}`); state.tasks.delete(t.id); closeDrawer(); return; }
    const r = await api('POST', `/api/tasks/${t.id}/actions`, { action, notes });
    if (r && r.id) state.tasks.set(r.id, r);
    $('#dNotes').value = '';
    toast({ approve_merge: 'Đã gộp vào project ✔', stop: 'Đã dừng', abort: 'Đã bỏ' }[action] || 'Đang chạy… bảng sẽ tự cập nhật');
    renderDrawer(); renderBoard();
  } catch (e) { toast(e.message, true); }
}

// ---------- New task ----------
$('#btnNew').onclick = async () => {
  await loadProjects().catch(() => {});
  const sel = $('#projectSel');
  sel.innerHTML = state.projects.map((p) => `<option value="${esc(p.path)}" ${p.name === state.filter ? 'selected' : ''}>${p.pinned ? '★ ' : ''}${esc(p.name)}${p.git ? '' : ' (chưa có git)'}</option>`).join('') + '<option value="__custom">Thư mục khác…</option>';
  sel.onchange = () => $('#customCwdWrap').classList.toggle('hidden', sel.value !== '__custom');
  sel.onchange();
  $('#newDlg').showModal();
};
$('#newForm').addEventListener('submit', async (e) => {
  if (e.submitter?.value !== 'ok') return;
  e.preventDefault();
  const f = new FormData(e.target);
  const cwd = f.get('projectSel') === '__custom' ? f.get('cwd') : f.get('projectSel');
  const kind = { ask: ['agy', 'read-only'], code: ['agy', 'worktree-write'], full: ['auto', 'worktree-write'] }[f.get('kind')];
  try {
    const t = await api('POST', '/api/tasks', { prompt: f.get('prompt'), cwd, pipeline: kind[0], mode: kind[1], model: f.get('model') || undefined, autostart: true });
    state.tasks.set(t.id, t);
    $('#newDlg').close(); e.target.reset();
    renderBoard(); openTask(t.id);
  } catch (err) { toast(err.message, true); }
});

// ---------- Settings / Health ----------
$('#btnSettings').onclick = () => { $('#setDlg').showModal(); renderSettings(false); };
async function renderSettings(deep) {
  const body = $('#setBody');
  body.innerHTML = '<div class="muted">Đang kiểm tra…</div>';
  try {
    const [h, wts] = await Promise.all([api('GET', `/api/health${deep ? '?deep=1' : ''}`), api('GET', '/api/worktrees')]);
    await loadProjects();
    const row = (name, x) => `<tr><td>${name}</td><td class="${x.ok ? 'okc' : 'badc'}">${x.ok ? '✔' : '✘'}</td><td class="mono">${esc(x.out?.split('\n')[0] || '')}</td><td class="mono muted">${esc(x.bin || '')}</td></tr>`;
    body.innerHTML = `
      <div class="grid2">
        <div>
          <h3>CLI</h3>
          <table><tr><th>Tool</th><th></th><th>Version</th><th>Path</th></tr>
            ${row('node', h.node)}${row('git', h.git)}${row('claude', h.claude)}${row('agy', h.agy)}</table>
          ${h.agy.ok ? '' : `<div class="box badc" style="margin-top:8px">Chưa có agy. Cài (PowerShell): irm https://antigravity.google/cli/install.ps1 | iex\nRồi chạy "agy" 1 lần trong terminal để đăng nhập Google.</div>`}
          <h3>MCP trong Claude Code</h3>
          <div>${h.mcp.checked ? (h.mcp.registered ? '<span class="okc">✔ claude-agy-orchestrator đã đăng ký</span>' : '<span class="badc">✘ chưa đăng ký — chạy npm run install:claude</span>') : '<button class="btn" id="deepCheck">Kiểm tra (claude mcp list)</button>'}</div>
        </div>
        <div>
          <h3>Cờ agy phát hiện từ --help</h3>
          <table>${Object.entries(h.agyFlags).map(([k, v]) => `<tr><td>${k}</td><td class="${v ? 'okc' : 'muted'}">${v ? 'có' : 'không'}</td></tr>`).join('')}</table>
          <div class="mono muted" style="margin:6px 0">args: ${esc(JSON.stringify(h.config.agy.args))}<br>write: ${esc(JSON.stringify(h.config.agy.writeArgs))}</div>
          <button class="btn" id="autotune" ${h.agy.ok ? '' : 'disabled'}>Tự chỉnh args agy theo --help</button>
          <div class="muted" style="margin-top:6px">Config: <span class="mono">${esc(h.config.file)}</span></div>
        </div>
      </div>
      <h3>Projects trong ${esc(state.projectsRoot)}</h3>
      <table><tr><th></th><th>Project</th><th>git</th><th>Node</th><th>Task</th><th>Config</th></tr>
        ${state.projects.map((p) => `<tr><td><button class="btn icon" data-pin="${esc(p.name)}" title="Ghim">${p.pinned ? '★' : '☆'}</button></td><td>${esc(p.name)}</td><td>${p.git ? '✔' : '<span class="badc">—</span>'}</td><td>${p.node ? '✔' : ''}</td><td>${p.running ? `<span class="chip run">${p.running} chạy</span> ` : ''}${p.waitingReview ? `<span class="chip">${p.waitingReview} chờ review</span> ` : ''}${p.total}</td><td>${p.stashes ? `<span class="chip" title="Code cất trong git stash không được dùng — chạy git stash list / git stash pop">⚠ ${p.stashes} stash</span> ` : ''}${p.hasConfig ? '.agy-orchestrator.json' : '<span class="muted">tự đoán</span>'}</td></tr>`).join('')}</table>
      <h3>Worktrees (${wts.length})</h3>
      ${wts.length ? `<table><tr><th>Project</th><th>Branch</th><th>Path</th><th>Task</th><th></th></tr>
        ${wts.map((w, i) => `<tr><td>${esc(w.project)}</td><td class="mono">${esc(w.branch)}</td><td class="mono">${esc(w.path)}${w.exists ? '' : ' <span class="badc">(mất)</span>'}</td><td>${w.taskId ? `<a href="#task=${w.taskId}">${w.taskId}</a> · ${esc(w.taskStatus)}` : `<span class="muted">${w.managed ? 'mồ côi' : 'không do orchestrator tạo'}</span>`}</td>
          <td>${w.managed || w.branch?.startsWith('agy/') ? `<button class="btn danger" data-clean="${i}">Dọn</button>` : ''}</td></tr>`).join('')}</table>` : '<div class="muted">Không có worktree nào.</div>'}
      <h3>agy --help</h3><details><summary class="muted">Xem</summary><pre class="box">${esc(h.agyHelp || '')}</pre></details>`;
    $('#deepCheck')?.addEventListener('click', () => renderSettings(true));
    $('#autotune')?.addEventListener('click', async () => { try { const r = await api('POST', '/api/health/autotune'); toast('Đã áp dụng: ' + JSON.stringify(r.applied.args)); renderSettings(false); } catch (e) { toast(e.message, true); } });
    body.querySelectorAll('[data-pin]').forEach((b) => (b.onclick = async () => { await api('POST', '/api/projects/pin', { name: b.dataset.pin }); renderSettings(false); }));
    body.querySelectorAll('[data-clean]').forEach((b) => (b.onclick = async () => {
      const w = wts[b.dataset.clean];
      if (!confirm(`Xoá worktree ${w.path} và branch ${w.branch}?`)) return;
      try { await api('POST', '/api/worktrees/cleanup', { repo: w.repo, path: w.path, branch: w.branch }); toast('Đã dọn'); renderSettings(false); } catch (e) { toast(e.message, true); }
    }));
  } catch (e) { body.innerHTML = `<div class="badc">${esc(e.message)}</div>`; }
}

// ---------- Alerts từ hooks ----------
function showAlert(a) {
  const el = document.createElement('div');
  el.className = 'alert';
  el.innerHTML = a.kind === 'stop-failure'
    ? `<div class="msg">⚠ Claude Code dừng do lỗi <b>${esc(a.error)}</b> ở <span class="mono">${esc(a.cwd)}</span>. Đã tạo task chờ tiếp tục.</div><button class="btn blue" data-open="${a.taskId}">Mở & Resume with agy</button><button class="btn icon">✕</button>`
    : `<div class="msg">⚠ Phiên Claude <span class="mono">${esc((a.sessionId || '').slice(0, 8))}</span> có ${a.count} lần tool lỗi liên tiếp (${esc(a.tool)}) ở <span class="mono">${esc(a.cwd)}</span> — đã nhắc Claude cân nhắc giao cho agy.<pre class="mono">${esc(a.error)}</pre></div><button class="btn icon">✕</button>`;
  el.querySelector('[data-open]')?.addEventListener('click', () => { openTask(a.taskId); el.remove(); });
  el.querySelector('.btn.icon').onclick = () => el.remove();
  $('#alerts').prepend(el);
}

// ---------- Realtime ----------
function connect() {
  const es = new EventSource('/api/events');
  es.onopen = () => $('#conn').classList.add('on');
  es.onerror = () => $('#conn').classList.remove('on');
  let raf = 0;
  const schedule = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; renderBoard(); if (state.openId) renderDrawer(); }); };
  es.addEventListener('task', (e) => { const t = JSON.parse(e.data); const isNewProject = ![...state.tasks.values()].some((x) => x.project === t.project); state.tasks.set(t.id, t); if (isNewProject) loadProjects().catch(() => {}); schedule(); });
  es.addEventListener('task-deleted', (e) => { state.tasks.delete(JSON.parse(e.data).id); schedule(); });
  es.addEventListener('log', (e) => { const ev = JSON.parse(e.data); if (ev.taskId === state.openId) { state.events.push(ev); if (state.tab === 'logs') schedule(); } });
  es.addEventListener('alert', (e) => showAlert(JSON.parse(e.data)));
}

async function init() {
  const list = await api('GET', '/api/tasks');
  for (const t of list) state.tasks.set(t.id, t);
  await loadProjects().catch(() => {});
  renderBoard();
  connect();
  const m = location.hash.match(/task=([\w-]+)/);
  if (m) openTask(m[1]);
  window.addEventListener('hashchange', () => { const h = location.hash.match(/task=([\w-]+)/); if (h && h[1] !== state.openId) { $('#setDlg').close(); openTask(h[1]); } });
  setInterval(renderBoard, 60000); // cập nhật "x phút trước"
}
init().catch((e) => toast('Không kết nối được backend: ' + e.message, true));

// Automation test E2E cho Web UI trên trình duyệt Chrome/Edge thật (0 dependency ngoài).
// Chạy: npm run test:web
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './fixtures/cdp.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FAKE = path.join(ROOT, 'test', 'fixtures', 'fake-agent.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'orch-web-'));
const projects = path.join(tmp, 'AOO');
const repoDemo = path.join(projects, 'demo');
const repoSecond = path.join(projects, 'shop3d');
const port = 19000 + Math.floor(Math.random() * 2000);
const base = `http://127.0.0.1:${port}`;

Object.assign(process.env, {
  GIT_CONFIG_GLOBAL: path.join(tmp, 'gitconfig-empty'),
  GIT_CONFIG_NOSYSTEM: '1',
  ORCH_DATA_DIR: path.join(tmp, 'data'),
  ORCH_PORT: String(port),
  ORCH_PROJECTS_ROOT: projects,
  ORCH_AGY_CMD: JSON.stringify([process.execPath, FAKE, 'agy']),
  ORCH_CLAUDE_CMD: JSON.stringify([process.execPath, FAKE, 'claude']),
});

const git = (cwd, ...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd, encoding: 'utf8' });
const api = async (method, p, body) => {
  const r = await fetch(base + p, { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json() };
};

let server;
let browser;

before(async () => {
  for (const dir of [repoDemo, repoSecond]) {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({
      name: path.basename(dir),
      scripts: { test: 'node -e "process.exit(0)"', lint: 'node -e "process.exit(0)"' },
    }));
    fs.writeFileSync(path.join(dir, '.gitignore'), 'node_modules/\n');
    git(dir, 'init', '-q', '-b', 'main');
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', 'init');
  }
  fs.mkdirSync(path.join(projects, 'notgit'), { recursive: true });

  const { createServer } = await import('../server/index.mjs');
  server = createServer();
  await new Promise((r) => server.listen(port, '127.0.0.1', r));
  browser = await launchBrowser();
});

after(async () => {
  await browser?.close();
  server?.close();
  try { (await import('../server/store.mjs')).flush(); } catch {}
  fs.rmSync(tmp, { recursive: true, force: true });
});

test('1. Tải Web UI: 5 cột Kanban, SSE realtime online, tải danh sách project, 0 lỗi JS', async () => {
  await browser.goto(base);
  await browser.waitFor(() => document.querySelectorAll('#board .col').length === 5, { label: '5 cột Kanban' });
  await browser.waitFor(() => document.querySelector('#conn')?.classList.contains('on'), { label: 'kết nối SSE #conn.on' });
  await browser.waitFor(() => [...document.querySelectorAll('#projectFilter option')].some((o) => o.value === 'demo'), { label: 'project demo trong filter' });

  const info = await browser.evaluate(() => ({
    title: document.title,
    cols: [...document.querySelectorAll('#board .col-head')].map((el) => el.textContent.replace(/\d+$/, '').trim()),
    projects: [...document.querySelectorAll('#projectFilter option')].map((o) => o.value),
  }));

  assert.equal(info.title, 'Claude × agy Orchestrator');
  assert.deepEqual(info.cols, ['Chờ chạy', 'Claude lên kế hoạch', 'agy đang làm', '👉 Cần bạn xem', '✅ Xong']);
  assert.ok(info.projects.includes('demo') && info.projects.includes('shop3d') && info.projects.includes('notgit'));
  assert.deepEqual(browser.pageErrors, []);
  assert.deepEqual(browser.consoleErrors, []);
});

test('2. Đổi giao diện Sáng / Tối và giữ nguyên sau khi tải lại trang', async () => {
  const beforeTheme = await browser.evaluate(() => document.documentElement.dataset.theme);
  await browser.click('#btnTheme');
  const toggled = await browser.evaluate(() => ({
    attr: document.documentElement.dataset.theme,
    stored: localStorage.getItem('theme'),
  }));
  assert.notEqual(toggled.attr, beforeTheme);
  assert.equal(toggled.stored, toggled.attr);

  await browser.goto(base);
  await browser.waitFor(() => document.querySelector('#conn')?.classList.contains('on'), { label: 'reload SSE' });
  const afterReload = await browser.evaluate(() => document.documentElement.dataset.theme);
  assert.equal(afterReload, toggled.attr);
});

test('3. Modal Giao việc mới (Sửa code) → realtime SSE sang Cần bạn xem → kiểm tra 4 tab Drawer + lưu brief', async () => {
  await browser.click('#btnNew');
  await browser.waitFor(() => document.querySelector('#newDlg')?.open === true, { label: 'mở modal tạo việc' });

  // Kiểm tra chuyển sang "Thư mục khác…" hiện ô nhập đường dẫn, chọn lại "demo" thì ẩn
  await browser.select('#projectSel', '__custom');
  assert.equal(await browser.evaluate(() => !document.querySelector('#customCwdWrap').classList.contains('hidden')), true);
  await browser.select('#projectSel', repoDemo);
  assert.equal(await browser.evaluate(() => document.querySelector('#customCwdWrap').classList.contains('hidden')), true);

  await browser.fill('#newForm textarea[name="prompt"]', 'Tạo file hello.txt cho web test');
  await browser.click('#newForm input[name="kind"][value="code"]');
  await browser.click('#newForm button[value="ok"]');

  await browser.waitFor(() => document.querySelector('#newDlg')?.open === false, { label: 'đóng modal sau submit' });
  await browser.waitFor(() => !document.querySelector('#drawer').classList.contains('hidden'), { label: 'mở drawer task mới' });
  await browser.waitFor(() => /#task=[\w-]+/.test(location.hash), { label: 'cập nhật location.hash' });

  const taskId = await browser.evaluate(() => location.hash.replace('#task=', ''));
  assert.ok(taskId);

  // Chờ SSE cập nhật trạng thái về review (không reload!)
  await browser.waitFor(() => {
    const body = document.querySelector('#dBody')?.textContent || '';
    return body.includes('Đã tạo hello.txt') && body.includes('tất cả qua');
  }, { timeout: 20000, label: 'tab Kết quả hiển thị hoàn tất review' });

  // Tab 1: Kết quả
  const resultText = await browser.evaluate(() => document.querySelector('#dBody').textContent);
  assert.match(resultText, /agy đã sửa 1 file — chờ bạn duyệt/);
  assert.match(resultText, /hello\.txt/);

  // Tab 2: Thay đổi code (diff)
  await browser.click('#dTabs button[data-tab="diff"]');
  await browser.waitFor(() => (document.querySelector('#dBody')?.textContent || '').includes('hello from agy'), { label: 'nội dung diff' });
  const diffInfo = await browser.evaluate(() => ({
    files: [...document.querySelectorAll('#dBody .dfile-h')].map((el) => el.textContent.trim()),
    text: document.querySelector('#dBody').textContent,
  }));
  assert.ok(diffInfo.files.includes('hello.txt'));
  assert.match(diffInfo.text, /\+hello from agy/);

  // Tab 3: Nhật ký (logs)
  await browser.click('#dTabs button[data-tab="logs"]');
  await browser.waitFor(() => document.querySelectorAll('#dBody .log').length >= 3, { label: 'dòng log agent' });

  // Tab 4: Chi tiết kỹ thuật + chỉnh sửa & lưu brief
  await browser.click('#dTabs button[data-tab="detail"]');
  await browser.fill('#briefEdit', 'Brief cập nhật từ Web UI test');
  await browser.click('#saveBrief');
  await browser.waitFor(() => (document.querySelector('#toast')?.textContent || '').includes('Đã lưu brief'), { label: 'toast lưu brief' });

  const { body: saved } = await api('GET', `/api/tasks/${taskId}`);
  assert.equal(saved.task.brief, 'Brief cập nhật từ Web UI test');

  // Chuyển lại tab Kết quả để kiểm tra hành động Duyệt & gộp
  await browser.click('#dTabs button[data-tab="result"]');
  browser.dialogs.length = 0;
  browser.setDialogAccept(true);
  await browser.click('#dActions button[data-act="approve_merge"]');

  await browser.waitFor(() => (document.querySelector('#toast')?.textContent || '').includes('Đã gộp vào project'), { label: 'toast approve_merge' });
  await browser.waitFor((id) => {
    const colDone = document.querySelectorAll('#board .col')[4];
    return !!colDone?.querySelector(`.card[data-id="${id}"]`);
  }, { args: [taskId], label: 'card chuyển sang cột Xong' });

  assert.equal(browser.dialogs.length, 1);
  assert.match(browser.dialogs[0].message, /Đưa 1 file agy đã làm vào project demo/);
  assert.equal(fs.readFileSync(path.join(repoDemo, 'hello.txt'), 'utf8'), 'hello from agy\n');

  // Đóng drawer bằng phím Escape
  await browser.pressKey('Escape');
  await browser.waitFor(() => document.querySelector('#drawer').classList.contains('hidden') && location.hash === '', { label: 'đóng drawer bằng Escape' });
});

test('4. Pipeline Sửa code kỹ (auto): chuyển diff agy/final → Rework → Abort → Delete khỏi bảng', async () => {
  await browser.click('#btnNew');
  await browser.waitFor(() => document.querySelector('#newDlg')?.open === true, { label: 'mở modal tạo việc full' });
  await browser.select('#projectSel', repoSecond);
  await browser.fill('#newForm textarea[name="prompt"]', 'Xây trang giới thiệu shop3d');
  await browser.click('#newForm input[name="kind"][value="full"]');
  await browser.click('#newForm button[value="ok"]');

  await browser.waitFor(() => {
    const txt = document.querySelector('#dBody')?.textContent || '';
    return txt.includes('looks good') && !document.querySelector('#dActions button[data-act="stop"]');
  }, { timeout: 25000, label: 'pipeline auto hoàn tất review' });

  const taskId = await browser.evaluate(() => location.hash.replace('#task=', ''));

  // Kiểm tra toggle 2 bản diff: final (có Claude sửa) vs agy (chưa có Claude sửa)
  await browser.click('#dTabs button[data-tab="diff"]');
  await browser.waitFor(() => !!document.querySelector('#dBody button[data-dv="final"]:not([disabled])'), { label: 'nút diff bản cuối sẵn sàng' });
  await browser.click('#dBody button[data-dv="final"]');
  await browser.waitFor(() => (document.querySelector('#dBody')?.textContent || '').includes('reviewed by claude'), { label: 'diff bản cuối' });
  await browser.click('#dBody button[data-dv="agy"]');
  await browser.waitFor(() => {
    const txt = document.querySelector('#dBody')?.textContent || '';
    return txt.includes('hello from agy') && !txt.includes('reviewed by claude');
  }, { label: 'diff bản agy' });

  // Gửi yêu cầu rework từ ghi chú
  await browser.fill('#dNotes', 'Bổ sung dòng rework cho shop3d');
  await browser.click('#dActions button[data-act="rework"]');
  await browser.waitFor(() => {
    const hasStop = !!document.querySelector('#dActions button[data-act="stop"]');
    const body = document.querySelector('#dBody')?.textContent || '';
    return !hasStop && body.includes('rework done');
  }, { timeout: 25000, label: 'rework hoàn tất và hiện rework done trong diff' });

  // Bỏ (abort) → card chuyển sang cột Xong (Đã bỏ) → Xoá khỏi bảng (delete)
  browser.setDialogAccept(true);
  await browser.click('#dActions button[data-act="abort"]');
  await browser.waitFor(() => (document.querySelector('#dMeta')?.textContent || '').includes('Đã bỏ'), { label: 'trạng thái Đã bỏ' });

  await browser.click('#dActions button[data-act="delete"]');
  await browser.waitFor((id) => !document.querySelector(`.card[data-id="${id}"]`), { args: [taskId], label: 'card bị xoá khỏi board qua SSE' });
  assert.equal(await browser.evaluate(() => document.querySelector('#drawer').classList.contains('hidden')), true);
});

test('5. Tìm kiếm (#search), lọc theo project (#projectFilter) và deep-link #task=<id>', async () => {
  // Tạo thêm 1 task ở shop3d (chưa chạy) để test lọc giữa demo và shop3d
  const { body: tShop } = await api('POST', '/api/tasks', {
    prompt: 'Kiểm tra từ khoá BASA3D-FILTER-UNIQUE',
    cwd: repoSecond,
    pipeline: 'agy',
    mode: 'read-only',
    autostart: false,
  });
  await browser.waitFor((id) => !!document.querySelector(`.card[data-id="${id}"]`), { args: [tShop.id], label: 'card shop3d xuất hiện qua SSE' });

  // Lọc tìm kiếm
  await browser.fill('#search', 'BASA3D-FILTER-UNIQUE');
  await browser.waitFor(() => document.querySelectorAll('#board .card').length === 1, { label: 'lọc còn 1 card' });
  assert.equal(await browser.evaluate(() => document.querySelector('#board .card').dataset.id), tShop.id);

  // Xoá ô tìm kiếm → hiện lại nhiều hơn 1 card
  await browser.fill('#search', '');
  await browser.waitFor(() => document.querySelectorAll('#board .card').length >= 2, { label: 'hiện lại tất cả card' });

  // Lọc theo project shop3d + lưu localStorage
  await browser.select('#projectFilter', 'shop3d');
  await browser.waitFor(() => [...document.querySelectorAll('#board .card')].every((c) => c.textContent.includes('shop3d')), { label: 'lọc project shop3d' });
  assert.equal(await browser.evaluate(() => localStorage.getItem('pf')), 'shop3d');

  // Trả filter về tất cả
  await browser.select('#projectFilter', '');

  // Deep-link tải mới trực tiếp tới #task=<id>
  await browser.goto('about:blank');
  await browser.goto(`${base}/#task=${tShop.id}`);
  await browser.waitFor((id) => {
    const dr = document.querySelector('#drawer');
    return dr && !dr.classList.contains('hidden') && location.hash === `#task=${id}`;
  }, { args: [tShop.id], label: 'mở drawer bằng deep-link hash' });
  await browser.click('#dClose');
});

test('6. Modal Settings / Health hiển thị CLI, Projects, Worktrees và ghim project (★)', async () => {
  await browser.click('#btnSettings');
  await browser.waitFor(() => document.querySelector('#setDlg')?.open === true, { label: 'mở modal Settings' });
  await browser.waitFor(() => (document.querySelector('#setBody')?.textContent || '').includes('Projects trong'), { label: 'tải xong dữ liệu Health & Projects' });

  const text = await browser.evaluate(() => document.querySelector('#setBody').textContent);
  assert.match(text, /node/);
  assert.match(text, /git/);
  assert.match(text, /Worktrees/);

  // Ghim project demo
  await browser.click('#setBody button[data-pin="demo"]');
  await browser.waitFor(() => document.querySelector('#setBody button[data-pin="demo"]')?.textContent.trim() === '★', { label: 'biểu tượng ghim ★' });
  const optText = await browser.evaluate(() => [...document.querySelectorAll('#projectFilter option')].find((o) => o.value === 'demo')?.textContent || '');
  assert.match(optText, /^★ demo/);

  // Đóng modal Settings
  await browser.click('#setDlg .set-head button');
  await browser.waitFor(() => document.querySelector('#setDlg')?.open === false, { label: 'đóng modal Settings' });
});

test('7. Alert realtime từ hooks (tool-failure & stop-failure) mở thẳng task Resume with agy', async () => {
  // 1) tool-failure alert
  await api('POST', '/api/hooks/tool-failure', {
    session_id: 'sess-web-1',
    cwd: repoDemo,
    count: 3,
    tool_name: 'Bash',
    error: 'ECONNREFUSED test error',
  });
  await browser.waitFor(() => (document.querySelector('#alerts')?.textContent || '').includes('ECONNREFUSED test error'), { label: 'alert tool-failure' });
  await browser.click('#alerts .alert .btn.icon');
  await browser.waitFor(() => document.querySelectorAll('#alerts .alert').length === 0, { label: 'đóng alert tool-failure' });

  // 2) stop-failure alert → bấm "Mở & Resume with agy" mở đúng Drawer với nút Cho agy làm tiếp
  const { body: sf } = await api('POST', '/api/hooks/stop-failure', {
    session_id: 'sess-web-2',
    cwd: repoDemo,
    error_type: 'rate_limit',
    lastPrompt: 'Tiếp tục sửa lỗi form thanh toán',
  });
  await browser.waitFor((id) => !!document.querySelector(`#alerts button[data-open="${id}"]`), { args: [sf.taskId], label: 'nút mở alert stop-failure' });
  await browser.click(`#alerts button[data-open="${sf.taskId}"]`);

  await browser.waitFor(() => !!document.querySelector('#dActions button[data-act="resume_with_agy"]'), { label: 'nút Cho agy làm tiếp trong drawer' });
  const dTitle = await browser.evaluate(() => document.querySelector('#dTitle').textContent);
  assert.match(dTitle, /StopFailure/);
  await browser.click('#dClose');
});

test('8. Chế độ Hỏi / nghiên cứu (read-only) hiện cảnh báo đỏ khi agent sửa file trái phép', async () => {
  const { body: tRo } = await api('POST', '/api/tasks', {
    prompt: 'Nghiên cứu cấu trúc dự án',
    cwd: repoSecond,
    pipeline: 'agy',
    mode: 'read-only',
    autostart: true,
  });

  await browser.waitFor((id) => {
    const card = document.querySelector(`.card[data-id="${id}"]`);
    return card && card.textContent.includes('agy đã sửa file dù chỉ được đọc');
  }, { args: [tRo.id], timeout: 20000, label: 'chip cảnh báo readOnlyViolation trên board' });
});

test('9. Chống XSS: HTML độc hại trong prompt/title được escape an toàn và 0 lỗi JS suốt phiên', async () => {
  const payload = '<img src=x onerror="window.__xss=1"><b>XSS_TEST</b>';
  const { body: tXss } = await api('POST', '/api/tasks', {
    prompt: payload,
    title: payload,
    cwd: repoSecond,
    pipeline: 'agy',
    mode: 'read-only',
    autostart: false,
  });

  await browser.waitFor((id) => !!document.querySelector(`.card[data-id="${id}"]`), { args: [tXss.id], label: 'card chứa payload XSS' });
  await browser.click(`.card[data-id="${tXss.id}"]`);
  await browser.waitFor(() => (document.querySelector('#dTitle')?.textContent || '').includes('XSS_TEST'), { label: 'drawer mở card XSS' });

  const check = await browser.evaluate(() => ({
    xssRan: window.__xss,
    injectedImgs: document.querySelectorAll('#board img, #drawer img').length,
    escapedTitle: document.querySelector('#dTitle').textContent,
  }));

  assert.equal(check.xssRan, undefined, 'script XSS không được phép thực thi');
  assert.equal(check.injectedImgs, 0, 'thẻ <img> không được render thành DOM thật');
  assert.equal(check.escapedTitle, payload);
  assert.deepEqual(browser.pageErrors, [], `Không được có page error: ${browser.pageErrors.join('; ')}`);
  assert.deepEqual(browser.consoleErrors, [], `Không được có console.error: ${browser.consoleErrors.join('; ')}`);
});

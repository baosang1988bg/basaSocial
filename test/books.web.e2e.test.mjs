// Automation test E2E cho Book Studio Web UI trên Chrome thật qua CDP (0 dependency).
// Chạy: npm run test:books:web
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './fixtures/cdp.mjs';
import { createBookStudioServer } from '../book-studio/server.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REAL_BOOKS_DIR = path.join(ROOT, 'books');

let tmpDir;
let server;
let browser;
let base;

before(async () => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'basa-books-web-e2e-'));
  fs.cpSync(REAL_BOOKS_DIR, tmpDir, { recursive: true });

  const port = 19700 + Math.floor(Math.random() * 2000);
  base = `http://127.0.0.1:${port}`;
  server = createBookStudioServer({
    baseDir: tmpDir,
    syncImpl: async () => ({ total: 150, prevCount: 150, delta: 0, syncedAt: new Date().toISOString() }),
  });
  await new Promise((r) => server.listen(port, '127.0.0.1', r));
  browser = await launchBrowser();
});

after(async () => {
  await browser?.close();
  await new Promise((r) => server?.close(r));
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('1. Tải Book Studio Web UI: đủ 6 KPI, kết nối SSE, 5 trụ cột, Đã làm / Chưa làm và 0 lỗi JS', async () => {
  await browser.goto(base);
  await browser.waitFor(() => document.querySelectorAll('#kpiGrid .kpi-card').length === 6, { label: '6 thẻ KPI' });
  await browser.waitFor(() => document.querySelector('#conn')?.classList.contains('on'), { label: 'SSE #conn.on' });
  await browser.waitFor(() => document.querySelectorAll('#pillarChart .bar-row').length === 5, { label: '5 trụ cột' });

  const info = await browser.evaluate(() => ({
    title: document.title,
    doneCount: document.querySelectorAll('#doneList .item-row').length,
    nextCount: document.querySelectorAll('#nextActionsList .item-row').length,
    topRows: document.querySelectorAll('#topTable tbody tr').length,
    firstKpi: document.querySelector('#kpiGrid .kpi-value')?.textContent?.trim(),
  }));

  assert.ok(info.title.includes('Book Studio'));
  assert.equal(info.firstKpi, '150');
  assert.ok(info.doneCount >= 3, 'Phải hiển thị ít nhất 3 cuốn Pha 1 đã triển khai');
  assert.ok(info.nextCount >= 1, 'Phải hiển thị danh sách việc cần làm tiếp');
  assert.equal(info.topRows, 10);
  assert.deepEqual(browser.pageErrors, []);
  assert.deepEqual(browser.consoleErrors, []);
});

test('2. Đổi giao diện Sáng / Tối và giữ nguyên sau khi tải lại trang', async () => {
  const beforeTheme = await browser.evaluate(() => document.documentElement.dataset.theme);
  await browser.click('#btnTheme');
  const afterTheme = await browser.evaluate(() => document.documentElement.dataset.theme);
  assert.notEqual(afterTheme, beforeTheme);

  await browser.goto(base);
  await browser.waitFor(() => document.querySelectorAll('#kpiGrid .kpi-card').length === 6, { label: 'reload KPI' });
  const persisted = await browser.evaluate(() => document.documentElement.dataset.theme);
  assert.equal(persisted, afterTheme);
});

test('3. Tab Kế hoạch & Kanban: hiển thị 3 pha và chuyển đổi sang Kanban 6 cột', async () => {
  await browser.click('.nav-tab[data-tab="plan"]');
  await browser.waitFor(() => document.querySelectorAll('#planPhasesView .phase-card').length === 3, { label: '3 pha kế hoạch' });

  await browser.click('#planModeKanban');
  await browser.waitFor(() => !document.querySelector('#planKanbanView').classList.contains('hidden'), { label: 'Kanban hiện ra' });
  const cols = await browser.evaluate(() => document.querySelectorAll('#planKanbanView .kanban-col').length);
  assert.equal(cols, 6);
});

test('4. Tab Kho 150 Sách: tìm kiếm, lọc và mở Drawer chỉnh sửa Hồ sơ trích lục + thêm tập video + xuất LumReels', async () => {
  await browser.click('.nav-tab[data-tab="catalog"]');
  await browser.waitFor(() => document.querySelector('#catalogCount')?.textContent === '150', { label: 'đủ 150 sách' });

  await browser.fill('#searchBooks', 'Miếng ngon Hà Nội');
  await browser.waitFor(() => document.querySelectorAll('#catalogTable tbody tr').length === 1, { label: 'lọc ra Miếng ngon Hà Nội' });

  // Mở drawer cuốn Miếng ngon Hà Nội
  await browser.click('#catalogTable tbody tr[data-open-book="mieng-ngon-ha-noi"]');
  await browser.waitFor(() => !document.querySelector('#bookDrawer').classList.contains('hidden'), { label: 'mở Drawer' });
  const drawerTitle = await browser.evaluate(() => document.querySelector('#drawerTitle').textContent);
  assert.equal(drawerTitle, 'Miếng ngon Hà Nội');

  // Tạo khung mẫu dossier & lưu file thật ra đĩa
  await browser.click('.dtab[data-dtab="dossier"]');
  await browser.click('#btnGenDossier');
  await browser.waitFor(() => document.querySelector('#dossierEditor').value.includes('Miếng ngon Hà Nội'), { label: 'khung mẫu dossier' });
  await browser.click('#btnSaveDossier');
  await browser.waitFor(() => document.querySelector('#dossierMeta')?.textContent?.includes('Đã lưu'), { label: 'UI báo đã lưu dossier' });
  assert.ok(fs.existsSync(path.join(tmpDir, 'dossiers', 'mieng-ngon-ha-noi.md')), 'File dossier.md phải tồn tại trên đĩa');

  // Thêm tập video mới & xuất brief LumReels
  await browser.click('.dtab[data-dtab="episodes"]');
  await browser.fill('#epTitle', 'Vũ Bằng tả phở Hà Nội khiến người xa quê rưng rưng');
  await browser.select('#epFormula', 'A');
  await browser.fill('#epHook', 'Đọc 1 trang sách này lúc nửa đêm đảm bảo bạn phải đi tìm bát phở!');
  await browser.fill('#epScript', 'Miếng ngon Hà Nội không chỉ là sách ẩm thực mà là bức thư tình Vũ Bằng gửi về Hà Nội.');
  await browser.fill('#epQuote', 'Ăn một miếng ngon là nhớ cả một vùng ký ức.');
  await browser.fill('#epCta', 'Món ăn quê nhà nào khiến bạn nhớ nhất?');
  await browser.click('#btnAddEpisode');

  await browser.waitFor(
    () => document.querySelector('#drawerEpCount')?.textContent === '1' && document.querySelectorAll('#drawerEpisodesList .ep-card').length === 1,
    { label: 'tập video mới xuất hiện' },
  );

  // Xuất brief LumReels
  await browser.click('#drawerEpisodesList .btn-export-ep');
  await browser.waitFor(
    () => document.querySelector('#drawerEpisodesList')?.textContent?.includes('mieng-ngon-ha-noi-ep01.txt'),
    { label: 'UI hiển thị đường dẫn file brief LumReels' },
  );
  assert.ok(fs.existsSync(path.join(tmpDir, 'exports', 'mieng-ngon-ha-noi-ep01.txt')), 'File export LumReels phải tồn tại trên đĩa');

  await browser.click('#btnCloseDrawer');
  await browser.waitFor(() => document.querySelector('#bookDrawer').classList.contains('hidden'), { label: 'đóng Drawer' });
});

test('5. Tab Hàng đợi Video & Tab Nhật ký Cập nhật: ghi nhận tiến độ mới và hiển thị ngay', async () => {
  await browser.click('.nav-tab[data-tab="episodes"]');
  await browser.waitFor(() => document.querySelectorAll('#episodesList .ep-card').length >= 12, { label: '>= 12 tập video trong hàng đợi' });

  await browser.click('.nav-tab[data-tab="updates"]');
  await browser.fill('#updMessage', 'Đã chạy E2E thành công cho Miếng ngon Hà Nội!');
  await browser.click('#updateForm button[type="submit"]');

  await browser.waitFor(
    () => [...document.querySelectorAll('#updatesTimeline .tl-msg')].some((el) => el.textContent.includes('Miếng ngon Hà Nội!')),
    { label: 'bản ghi mới trong timeline' },
  );

  assert.deepEqual(browser.pageErrors, []);
  assert.deepEqual(browser.consoleErrors, []);
});

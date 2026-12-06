// Unit test cho bộ phân tích sách (books/analyzer.mjs), lớp lưu trữ tiến độ (books/store.mjs)
// và script đồng bộ danh mục (scripts/books-sync.mjs). Không phụ thuộc gói ngoài.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  analyzeCatalog,
  classifyPillar,
  classifyRightsTier,
  PHASE1_PRIORITY_IDS,
  PILLARS,
} from '../books/analyzer.mjs';
import {
  loadRawCatalog,
  getAllBooks,
  listBooks,
  getBookDetail,
  updateBook,
  saveDossier,
  generateDossierTemplate,
  addEpisode,
  updateEpisode,
  deleteEpisode,
  exportEpisodeToLumReels,
  listEpisodes,
  listUpdates,
  addUpdate,
  getPlan,
  getOverview,
} from '../books/store.mjs';
import { syncCatalog } from '../scripts/books-sync.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REAL_BOOKS_DIR = path.join(ROOT, 'books');

let tmpDir;

before(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'basa-books-unit-'));
  fs.copyFileSync(path.join(REAL_BOOKS_DIR, 'catalog.json'), path.join(tmpDir, 'catalog.json'));
});

after(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('1. Danh mục thật books/catalog.json có đủ 150 đầu sách và phân tích hợp lệ', () => {
  const raw = loadRawCatalog(REAL_BOOKS_DIR);
  assert.equal(raw.books.length, 150);

  const analyzed = analyzeCatalog(raw.books);
  assert.equal(analyzed.length, 150);

  const p1 = analyzed.filter((b) => b.recommendedPhase === 'phase-1');
  const p2 = analyzed.filter((b) => b.recommendedPhase === 'phase-2');
  const p3 = analyzed.filter((b) => b.recommendedPhase === 'phase-3');
  assert.equal(p1.length, PHASE1_PRIORITY_IDS.length);
  assert.equal(p2.length, 20);
  assert.equal(p3.length, 120);

  const validPillars = new Set(PILLARS.map((p) => p.id));
  for (const b of analyzed) {
    assert.ok(validPillars.has(b.pillarId), `Pillar không hợp lệ: ${b.pillarId}`);
    assert.ok(b.score >= 0 && b.score <= 100, `Score vượt khoảng 0-100: ${b.score}`);
    assert.ok(['public-domain', 'verify-needed', 'review-only'].includes(b.rightsTier));
    assert.ok(Array.isArray(b.suggestedAngles) && b.suggestedAngles.length === 3);
  }
});

test('2. Phân loại trụ cột & bản quyền chính xác cho các sách đại diện', () => {
  assert.equal(classifyPillar({ title: 'Việt Nam Phong Tục', genres: ['Văn hoá, phong tục', 'Việt Nam'] }), 'van-hoa');
  assert.equal(classifyPillar({ title: 'Việt Nam Sử Lược', genres: ['Lịch sử', 'Việt Nam'] }), 'su-viet');
  assert.equal(classifyPillar({ title: 'Thuật Xử Thế Của Người Xưa', genres: ['Kỹ năng, xử thế'] }), 'xu-the');
  assert.equal(classifyPillar({ title: 'Lĩnh Nam Chích Quái', genres: ['Cổ tích, thần thoại'] }), 'dan-gian');
  assert.equal(classifyPillar({ title: 'Tam Quốc Diễn Nghĩa', genres: ['Tiểu thuyết cổ điển', 'Tiểu thuyết lịch sử'] }), 'kinh-dien');

  assert.equal(
    classifyRightsTier({ title: 'Việt Nam Sử Lược', author: 'Trần Trọng Kim', genres: ['Lịch sử'], rights: '' }).tier,
    'public-domain',
  );
  assert.equal(
    classifyRightsTier({ title: 'Kiếm Lai', author: 'Phong Hỏa Hí Chư Hầu', genres: ['Tiên hiệp, huyền huyễn'], rights: '' }).tier,
    'review-only',
  );
  assert.equal(
    classifyRightsTier({
      title: '48 Nguyên Tắc',
      author: 'Robert Greene',
      genres: ['Kỹ năng, xử thế'],
      rights: 'Người chia sẻ giữ quyền (Phạm Hưng) và cho phép LaziBook phát hành trong app.',
    }).tier,
    'review-only',
  );
});

test('3. Tìm kiếm, lọc theo trụ cột/pha/trạng thái và sắp xếp', () => {
  const all = getAllBooks(tmpDir);
  assert.equal(all.length, 150);

  const byQuery = listBooks({ q: 'Phong Tục' }, tmpDir);
  assert.ok(byQuery.some((b) => b.id === 'viet-nam-phong-tuc'));

  const p1 = listBooks({ phase: 'phase-1' }, tmpDir);
  assert.equal(p1.length, 10);
  assert.equal(p1[0].id, 'viet-nam-phong-tuc');

  const byDl = listBooks({ sort: 'downloads' }, tmpDir);
  assert.ok(byDl[0].downloads >= byDl[1].downloads);
});

test('4. Lưu Dossier, cập nhật trạng thái, checklist và vòng đời tập video + xuất LumReels', () => {
  const book = getBookDetail('viet-nam-phong-tuc', tmpDir);
  assert.ok(book);
  assert.equal(book.status, 'todo');
  assert.equal(book.hasDossier, false);

  // Lưu dossier tự động chuyển trạng thái → extracted & bật checklist dossierWritten
  const tpl = generateDossierTemplate(book);
  const afterDossier = saveDossier('viet-nam-phong-tuc', tpl, tmpDir);
  assert.equal(afterDossier.hasDossier, true);
  assert.equal(afterDossier.status, 'extracted');
  assert.equal(afterDossier.checklist.dossierWritten, true);
  assert.ok(afterDossier.dossier.includes('Việt Nam Phong Tục'));

  // Thêm 3 tập video → tự động bật nuggetsSelected & scriptsReady & status=scripted
  const ep1 = addEpisode('viet-nam-phong-tuc', {
    title: 'Vì sao miếng trầu là đầu câu chuyện?',
    formula: 'A',
    hook: 'Tại sao người Việt xưa gặp nhau việc đầu tiên là mời trầu?',
    script: 'Nội dung mẫu về tục ăn trầu trong Việt Nam Phong Tục.',
    quoteCard: 'Miếng trầu là đầu câu chuyện.',
    cta: 'Lưu lại để nhớ!',
    status: 'scripted',
  }, tmpDir);
  addEpisode('viet-nam-phong-tuc', { title: 'Phép vua thua lệ làng', formula: 'B', script: 'Giải thích lệ làng.' }, tmpDir);
  addEpisode('viet-nam-phong-tuc', { title: 'Nghi lễ cưới hỏi xưa', formula: 'A', script: 'Giải thích 6 lễ.' }, tmpDir);

  let detail = getBookDetail('viet-nam-phong-tuc', tmpDir);
  assert.equal(detail.episodes.length, 3);
  assert.equal(detail.status, 'scripted');
  assert.equal(detail.checklist.nuggetsSelected, true);
  assert.equal(detail.checklist.scriptsReady, true);

  // Xuất brief LumReels
  const exp = exportEpisodeToLumReels('viet-nam-phong-tuc', ep1.id, tmpDir);
  assert.ok(fs.existsSync(exp.fullPath));
  assert.equal(exp.episode.status, 'exported');
  const briefText = fs.readFileSync(exp.fullPath, 'utf8');
  assert.ok(briefText.includes('HOOK (0–3s)'));
  assert.ok(briefText.includes('node lumreels/cli.mjs make'));

  // Cập nhật tập → rendered, rồi xoá tập thử
  const updatedEp = updateEpisode('viet-nam-phong-tuc', ep1.id, { status: 'rendered', lumreelsJobId: '261206-test' }, tmpDir);
  assert.equal(updatedEp.status, 'rendered');
  detail = getBookDetail('viet-nam-phong-tuc', tmpDir);
  assert.equal(detail.status, 'rendered');
  assert.equal(detail.checklist.renderedMp4, true);

  assert.equal(listEpisodes({ status: 'rendered' }, tmpDir).length, 1);

  const removed = deleteEpisode('viet-nam-phong-tuc', ep1.id, tmpDir);
  assert.equal(removed, true);
  assert.equal(getBookDetail('viet-nam-phong-tuc', tmpDir).episodes.length, 2);
});

test('5. Cập nhật tiến độ thủ công, tổng quan KPI, kế hoạch 3 pha và syncCatalog không mất dữ liệu cũ', async () => {
  updateBook('viet-nam-su-luoc', { status: 'researching', notes: 'Đối chiếu thêm với Sử Việt 30s' }, tmpDir);
  const u = addUpdate({ type: 'milestone', message: 'Hoàn tất kiểm thử Mốc 1', bookId: 'viet-nam-su-luoc' }, tmpDir);
  assert.ok(u.id);
  assert.equal(u.bookTitle, 'Việt Nam Sử Lược');

  const updates = listUpdates(tmpDir);
  assert.ok(updates.length >= 3);

  const plan = getPlan(tmpDir);
  assert.equal(plan.phases.length, 3);
  assert.equal(plan.phases[0].totalBooks, 10);
  assert.ok(plan.nextActions.length > 0);

  const ov = getOverview(tmpDir);
  assert.equal(ov.kpis.totalBooks, 150);
  assert.equal(ov.kpis.dossiersDone, 1);
  assert.ok(ov.doneItems.length >= 2);

  // Giả lập syncCatalog với mock fetch → giữ nguyên tracker & ghi log sync
  const rawCatalog = JSON.parse(fs.readFileSync(path.join(tmpDir, 'catalog.json'), 'utf8'));
  const syncRes = await syncCatalog({
    baseDir: tmpDir,
    fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ books: rawCatalog.books }) }),
  });
  assert.equal(syncRes.total, 150);
  assert.equal(syncRes.delta, 0);
  assert.equal(getBookDetail('viet-nam-su-luoc', tmpDir).notes, 'Đối chiếu thêm với Sử Việt 30s');
});

test('6. Xác thực dữ liệu thật Mốc 2: books/PLAN.md, 3 hồ sơ Pha 1 và 11 kịch bản sẵn sàng', () => {
  assert.ok(fs.existsSync(path.join(REAL_BOOKS_DIR, 'PLAN.md')));
  const ov = getOverview(REAL_BOOKS_DIR);
  assert.equal(ov.kpis.totalBooks, 150);
  assert.ok(ov.kpis.dossiersDone >= 3, 'Cần có ít nhất 3 hồ sơ trích lục Pha 1');
  assert.ok(ov.kpis.episodesCreated >= 11, 'Cần có ít nhất 11 kịch bản video Pha 1');
  assert.ok(ov.kpis.episodesExported >= 1, 'Cần có ít nhất 1 brief LumReels đã xuất');

  for (const id of ['viet-nam-phong-tuc', 'viet-nam-su-luoc', 'thuat-xu-the-cua-nguoi-xua']) {
    const detail = getBookDetail(id, REAL_BOOKS_DIR);
    assert.equal(detail.hasDossier, true, `Thiếu dossier cho ${id}`);
    assert.ok(detail.dossier.length > 500, `Dossier quá ngắn cho ${id}`);
    assert.ok(detail.episodes.length >= 3, `Thiếu tập video cho ${id}`);
    for (const ep of detail.episodes) {
      assert.ok(ep.hook.length > 10 && ep.script.length > 50, `Kịch bản tập ${ep.id} chưa đầy đủ`);
    }
  }
});

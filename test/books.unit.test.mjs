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
import {
  BUILTIN_SKETCHES,
  pickBuiltInSketch,
  renderBuiltInSketchSvg,
  roughRectPaths,
} from '../book-studio/sketch-lib.mjs';
import {
  VISUAL_COMBOS,
  LAYOUT_MODES,
  VISUAL_STYLES,
  translateQueryForCoco,
  searchWikimedia,
  searchCocoMaterial,
  saveSceneVisualAsset,
  generateAiSketchAsset,
  autoFillEpisodeVisuals,
} from '../book-studio/visual-sources.mjs';
import { generateEpisodeSceneFiles } from '../book-studio/video-gen.mjs';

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

test('7. Kho phác thảo vẽ tay (sketch-lib) & nguồn minh hoạ (visual-sources): đủ 6 combo, 3 bố cục, 4 phong cách', async () => {
  assert.equal(BUILTIN_SKETCHES.length, 14);
  assert.equal(VISUAL_COMBOS.length, 6);
  assert.equal(LAYOUT_MODES.length, 3);
  assert.equal(VISUAL_STYLES.length, 4);
  assert.equal(VISUAL_COMBOS[0].id, 'auto-smart');
  assert.equal(LAYOUT_MODES[0].id, 'visual-focus');
  assert.equal(VISUAL_STYLES[0].id, 'ink-watercolor');

  // Tự khớp SVG phác thảo theo từ khoá tiếng Việt
  assert.equal(pickBuiltInSketch('Miếng trầu là đầu câu chuyện', 'van-hoa').id, 'coi-trau');
  assert.equal(pickBuiltInSketch('Trận Bạch Đằng chiến thuyền', 'su-viet').id, 'chien-thuyen');
  assert.equal(pickBuiltInSketch('Bát phở Hà Nội bốc khói', 'van-hoa').id, 'bat-pho');
  assert.equal(pickBuiltInSketch('Quote chốt', 'van-hoa', 'quote').id, 'dau-trien');
  assert.equal(pickBuiltInSketch('Lưu lại nhé', 'van-hoa', 'cta').id, 'bong-den');

  const svg = renderBuiltInSketchSvg('coi-trau');
  assert.ok(svg.includes('<svg') && svg.includes('class="sketch-path"'));
  assert.equal(roughRectPaths(10, 10, 200, 100, 5).length, 2);
  assert.equal(translateQueryForCoco('miếng trầu cau'), 'betel');

  // Mock fetch kiểm tra Wikimedia, CocoMaterial, AI Sketch & autoFillEpisodeVisuals (6 combo)
  const fakeJpg = Buffer.concat([Buffer.from('ffd8ffe000104a464946', 'hex'), Buffer.alloc(600, 0xab)]);
  const fakeSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M10 10 L90 90"/></svg>';
  const mockFetch = async (url) => {
    if (String(url).includes('commons.wikimedia.org')) {
      return {
        ok: true, status: 200,
        json: async () => ({
          query: {
            pages: {
              101: {
                pageid: 101,
                title: 'File:Dong Ho painting - Test.jpg',
                imageinfo: [{ thumburl: 'https://upload.example/test.jpg', extmetadata: { LicenseShortName: { value: 'Public domain' } } }],
              },
            },
          },
        }),
      };
    }
    if (String(url).includes('cocomaterial.com')) {
      return {
        ok: true, status: 200,
        json: async () => ({ results: [{ id: 9, name: 'Book Sketch', tags: 'book', svgContent: fakeSvg }] }),
      };
    }
    if (String(url).includes('pollinations.ai') || String(url).includes('upload.example')) {
      return {
        ok: true, status: 200,
        headers: new Map([['content-type', 'image/jpeg']]),
        arrayBuffer: async () => fakeJpg,
      };
    }
    return { ok: false, status: 404 };
  };

  const wm = await searchWikimedia({ query: 'Dong Ho', fetchImpl: mockFetch });
  assert.equal(wm.length, 1);
  assert.equal(wm[0].license, 'Public domain');

  const coco = await searchCocoMaterial({ query: 'sách', fetchImpl: mockFetch });
  assert.equal(coco.length, 1);
  assert.ok(coco[0].svgContent.includes('<svg'));

  // Lưu ảnh upload base64 cục bộ
  const up = await saveSceneVisualAsset({
    baseDir: tmpDir, bookId: 'viet-nam-phong-tuc', epId: 'ep-test', slot: 'hook',
    asset: { dataUrl: `data:image/jpeg;base64,${fakeJpg.toString('base64')}`, title: 'Ảnh mẫu' },
  });
  assert.equal(up.localPath, './media/scene-hook.jpg');
  assert.ok(fs.existsSync(path.join(tmpDir, 'renders', 'viet-nam-phong-tuc', 'ep-test', 'scene', 'media', 'scene-hook.jpg')));

  // Sinh AI sketch (Pollinations mock)
  const ai = await generateAiSketchAsset({
    baseDir: tmpDir, bookId: 'viet-nam-phong-tuc', epId: 'ep-test', slot: 'card-1',
    prompt: 'Vietnamese sketch', style: 'ink-watercolor', fetchImpl: mockFetch,
  });
  assert.equal(ai.source, 'ai-pollinations');
  assert.equal(ai.localPath, './media/scene-card-1.jpg');

  // Kiểm thử autoFill cho các combo
  const timeline = {
    durationS: 35,
    hook: { text: 'Miếng trầu mở đầu câu chuyện', t0: 0, t1: 5 },
    cards: [{ index: 1, text: 'Đình làng xưa', t0: 5, t1: 20 }],
    quote: { text: 'Hiểu nếp xưa', t0: 20, t1: 28 },
    cta: { text: 'Lưu lại nhé', t0: 28, t1: 35 },
  };
  const book = { id: 'viet-nam-phong-tuc', title: 'Việt Nam Phong Tục', pillarId: 'van-hoa' };
  const ep = { id: 'ep-test', visuals: {} };

  for (const combo of ['auto-smart', 'whiteboard-sketch', 'wikimedia-heritage', 'ai-watercolor', 'hybrid-woodblock']) {
    const v = await autoFillEpisodeVisuals({ baseDir: tmpDir, book, episode: ep, timeline, combo, fetchImpl: mockFetch });
    assert.ok(v.hook && v['card-1'] && v.quote && v.cta, `Combo ${combo} phải điền đủ mọi slot`);
  }
});

test('8. Engine sinh scene 9:16 hỗ trợ đủ 3 bố cục, 4 phong cách, stroke-draw, ảnh cục bộ và 0 link mạng ngoài (CSP offline)', () => {
  const book = getBookDetail('viet-nam-phong-tuc', tmpDir);
  const epBase = {
    id: 'ep-scene-m2',
    number: 1,
    title: 'Test Storyboard',
    durationS: 35,
    hook: 'Tại sao miếng trầu là đầu câu chuyện?',
    script: 'Đình làng Việt xưa có hương ước riêng. Nghi lễ cưới hỏi giữ trọn nghĩa tình.',
    quoteCard: 'Hiểu nếp xưa để giữ điều hay.',
    cta: 'Lưu lại để đọc!',
    visuals: {
      hook: { kind: 'image', source: 'wikimedia', localPath: './media/scene-hook.jpg', caption: 'Tranh cổ', license: 'Public domain', motion: 'ken-burns' },
      'card-1': { kind: 'svg-sketch', source: 'cocomaterial', localPath: './media/scene-card-1.svg', caption: 'Phác thảo đình', license: 'CC0', motion: 'stroke-draw' },
    },
  };
  const mediaDir = path.join(tmpDir, 'renders', book.id, epBase.id, 'scene', 'media');
  fs.mkdirSync(mediaDir, { recursive: true });
  fs.writeFileSync(path.join(mediaDir, 'scene-hook.jpg'), Buffer.alloc(600, 1));
  fs.writeFileSync(path.join(mediaDir, 'scene-card-1.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M5 5 L95 95"/></svg>');

  for (const layoutMode of ['visual-focus', 'editorial-card', 'fullscreen-cinematic']) {
    const { sceneDir } = generateEpisodeSceneFiles({
      baseDir: tmpDir,
      book,
      episode: { ...epBase, layoutMode, visualStyle: 'woodblock-vn' },
    });
    const html = fs.readFileSync(path.join(sceneDir, 'index.html'), 'utf8');
    assert.ok(html.includes(`mode-${layoutMode}`), `Thiếu class mode-${layoutMode}`);
    assert.ok(html.includes('./media/scene-hook.jpg'), 'Phải nhúng đường dẫn ảnh cục bộ ./media/');
    assert.ok(html.includes('stroke-dashoffset'), 'Phải có hiệu ứng tự vẽ nét stroke-dashoffset');
    assert.ok(!/(?:src|href)\s*=\s*["']https?:\/\//i.test(html), 'Không được chứa link mạng ngoài gây lỗi CSP offline');
    assert.ok(!/-apple-system|BlinkMacSystemFont|Georgia/i.test(html), 'Không được chứa font hệ thống ngoài danh sách engine/fonts của LumReels');
  }
});

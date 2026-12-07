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
import { generateEpisodeSceneFiles, buildTimelinePlan, autoFitTimelineToVoice, normalizeCrop, normalizeCaptionLayout } from '../book-studio/video-gen.mjs';
import { HYBRID_ARCHETYPES_META, splitMeaningfulBeats, buildHybridEpisodePlan } from '../book-studio/hybrid-director.mjs';
import {
  listChannels,
  listChannelClips,
  getClipDetail,
  updateClipAudio,
  autoFitClipAudio,
  updateClipScene,
  syncClip,
} from '../book-studio/channels-store.mjs';
import { buildSrtFromVoiceLines, exportToCapCut } from '../book-studio/capcut-export.mjs';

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

test('7. Kho phác thảo vẽ tay (sketch-lib) & nguồn minh hoạ (visual-sources): đủ 7 combo, 3 bố cục, 4 phong cách', async () => {
  assert.equal(BUILTIN_SKETCHES.length, 14);
  assert.equal(VISUAL_COMBOS.length, 7);
  assert.equal(LAYOUT_MODES.length, 3);
  assert.equal(VISUAL_STYLES.length, 4);
  assert.equal(VISUAL_COMBOS[0].id, 'editorial-hybrid');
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

test('9. Timeline overrides, autoFitTimelineToVoice, Pan/Zoom Crop và CaptionLayout WYSIWYG', () => {
  const book = getBookDetail('viet-nam-phong-tuc', tmpDir);
  const ep = {
    id: 'ep-tl-test',
    number: 1,
    title: 'Test Timeline & Crop',
    hook: 'Câu mở đầu hấp dẫn.',
    script: 'Ý thứ nhất rất sâu sắc. Ý thứ hai cực kỳ thực tế.',
    quoteCard: 'Câu trích dẫn hay.',
    cta: 'Lưu lại để đọc!',
    durationS: 30,
    template: '011',
    layoutMode: 'visual-focus',
    visualStyle: 'ink-watercolor',
    visuals: {
      hook: { kind: 'builtin-sketch', svgId: 'khay-trau', crop: { x: 25, y: 70, zoom: 1.45, motion: 'zoom-out' } },
    },
    captionLayout: { offsetY: -40, scale: 1.12 },
  };

  // 1. AutoFit chống chồng câu theo thời lượng giọng TTS thật
  const fit = autoFitTimelineToVoice(book, ep, [
    { dur: 3.5 }, { dur: 4.8 }, { dur: 5.2 }, { dur: 3.1 }, { dur: 2.8 },
  ]);
  assert.ok(fit.durationS >= 22);
  assert.ok(fit.timelineOverrides.slots.hook.t1 > 3.5);
  assert.equal(fit.timelineOverrides.voiceLines.length, 5);

  // 2. Áp timelineOverrides vào buildTimelinePlan -> không chồng câu
  const tl = buildTimelinePlan(book, { ...ep, durationS: fit.durationS, timelineOverrides: fit.timelineOverrides });
  assert.equal(tl.hasOverrides, true);
  assert.ok(tl.voiceLines[1].t >= tl.voiceLines[0].t + 3.5);
  assert.equal(tl.cta.t1, fit.durationS);

  // 3. Crop + CaptionLayout + window.__sceneStudio hiện diện trong scene HTML
  const crop = normalizeCrop({ x: 25, y: 70, zoom: 1.45, motion: 'zoom-out' });
  assert.equal(crop.x, 25);
  assert.equal(crop.zoom, 1.45);
  assert.equal(normalizeCaptionLayout({ offsetY: -40, scale: 1.12 }).offsetY, -40);

  const { sceneDir } = generateEpisodeSceneFiles({
    baseDir: tmpDir,
    book,
    episode: { ...ep, durationS: fit.durationS, timelineOverrides: fit.timelineOverrides },
  });
  const html = fs.readFileSync(path.join(sceneDir, 'index.html'), 'utf8');
  assert.ok(html.includes('window.__sceneStudio'), 'Scene HTML phải có cầu nối __sceneStudio cho Direct Edit');
  assert.ok(html.includes('"zoom":1.45'), 'Phải nhúng thông số crop.zoom vào DATA');
  assert.ok(html.includes('"offsetY":-40'), 'Phải nhúng captionLayout.offsetY vào DATA');
});

test('10. channels-store.mjs: quản lý đa kênh, sửa audio/text có .bak, khôi phục & đồng bộ clips/jobs', () => {
  const chRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'basa-ch-unit-'));
  try {
    const clipsDir = path.join(chRoot, 'clips');
    const jobsDir = path.join(chRoot, 'lumreels', 'jobs');
    const regPath = path.join(chRoot, 'channels', 'registry.json');
    fs.mkdirSync(path.dirname(regPath), { recursive: true });
    fs.writeFileSync(regPath, JSON.stringify({
      version: 1,
      channels: [{ id: 'basa3d', name: 'BASA3D', templates: ['011'], durationS: 25 }],
    }));

    const clipId = '261207000000-011-test';
    const cDir = path.join(clipsDir, clipId, 'scene');
    fs.mkdirSync(cDir, { recursive: true });
    fs.writeFileSync(path.join(clipsDir, clipId, 'job.json'), JSON.stringify({ id: clipId, templateId: '011', durationS: 25 }));
    fs.writeFileSync(path.join(clipsDir, clipId, 'brief.json'), JSON.stringify({
      templateId: '011',
      slots: { tieu_de_nho: 'VÌ SAO NHỰA', tieu_de_lon: 'BỊ KÉO SỢI?' },
      scenes: [{ from: 0, to: 12, y: 'Hook' }, { from: 12, to: 25, y: 'Mẹo' }],
    }));
    fs.writeFileSync(path.join(cDir, 'audio.json'), JSON.stringify({
      music: { style: 'chill', gain: -9, seed: 11 },
      sfx: [{ t: 0.1, name: 'paper', gain: -9 }],
      voice: { speaker: 'Trúc Ly', lines: [{ t: 0.3, text: 'Câu một dài' }, { t: 0.8, text: 'Câu hai chồng nhịp' }] },
    }));
    fs.writeFileSync(path.join(cDir, 'index.html'), '<!doctype html><html><body><svg><text>VÌ SAO NHỰA</text><text>BỊ KÉO SỢI?</text></svg></body></html>');

    const opts = { repoRoot: chRoot, clipsDir, jobsDir, registryPath: regPath };
    const chList = listChannels(opts);
    assert.equal(chList.totalClips, 1);
    assert.equal(chList.channels[0].clipCount, 1);

    const clips = listChannelClips({ channel: 'basa3d' }, opts);
    assert.equal(clips.length, 1);
    assert.equal(clips[0].syncStatus, 'ONLY_CLIPS');

    // Auto-fit audio tránh chồng câu
    const fitted = autoFitClipAudio(clipId, opts);
    assert.ok(fitted.audio.voice.lines[1].t > 1.5, 'Câu 2 phải được giãn ra khỏi câu 1');

    // Sửa audio trực tiếp + kiểm tra tạo .bak
    const updAud = updateClipAudio(clipId, { voice: { speaker: 'Hải Đăng', lines: [{ t: 0.4, text: 'Xin chào BASA3D', say: 'Xin chào Ba Sa Ba Đê' }] } }, opts);
    assert.equal(updAud.audio.voice.speaker, 'Hải Đăng');
    assert.equal(updAud.audio.voice.lines[0].say, 'Xin chào Ba Sa Ba Đê');

    // Sửa chữ trên scene an toàn + khôi phục .bak
    const rep = updateClipScene(clipId, { replacements: [{ from: 'BỊ KÉO SỢI?', to: 'BỊ ẨM NƯỚC?' }] }, opts);
    assert.equal(rep.replacedCount, 1);
    assert.ok(rep.clip.sceneHtml.includes('BỊ ẨM NƯỚC?'));
    assert.equal(rep.clip.hasSceneBackup, true);

    const restored = updateClipScene(clipId, { restoreBackup: true }, opts);
    assert.ok(restored.clip.sceneHtml.includes('BỊ KÉO SỢI?'));

    // Sync import từ clips/ sang lumreels/jobs/ -> syncStatus = OK
    const sy = syncClip(clipId, 'import', opts);
    assert.ok(sy.copied >= 3);
    assert.equal(sy.clip.syncStatus, 'OK');
    assert.ok(getClipDetail(clipId, opts).inJobs);
  } finally {
    fs.rmSync(chRoot, { recursive: true, force: true });
  }
});

test('11. capcut-export.mjs: sinh SRT, xuất Bundle và xuất Draft CapCut hợp lệ qua core.js', () => {
  const srt = buildSrtFromVoiceLines([{ t: 0.2, text: 'Dòng 1' }, { t: 4.5, text: 'Dòng 2' }], 12, [{ dur: 3.0 }, { dur: 4.0 }]);
  assert.ok(srt.includes('00:00:00,200 --> 00:00:03,200'));
  assert.ok(srt.includes('Dòng 2'));

  const book = getBookDetail('viet-nam-phong-tuc', tmpDir);
  const ep = book.episodes[0];
  // 1. Chế độ Bundle
  const bundleRes = exportToCapCut({ sourceType: 'book', baseDir: tmpDir, book, episode: ep, mode: 'bundle' });
  assert.equal(bundleRes.ok, true);
  assert.ok(fs.existsSync(bundleRes.srtPath));
  assert.ok(fs.existsSync(bundleRes.manifestPath));

  // 2. Chế độ Multitrack trực tiếp vào thư mục CapCut Drafts giả lập có base draft chuẩn
  const ccRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'basa-capcut-unit-'));
  try {
    const baseDraftDir = path.join(ccRoot, 'base-template');
    fs.mkdirSync(baseDraftDir, { recursive: true });
    // Tạo 1 ảnh thật + 1 base draft tối thiểu hợp lệ cho CapCutDraft.harvest()
    const mediaDir = path.join(tmpDir, 'renders', book.id, ep.id, 'scene', 'media');
    fs.mkdirSync(mediaDir, { recursive: true });
    const imgFile = path.join(mediaDir, 'scene-hook.jpg');
    fs.writeFileSync(imgFile, Buffer.concat([Buffer.from('ffd8ffe000104a464946', 'hex'), Buffer.alloc(600, 0xaa)]));
    ep.visuals = { ...(ep.visuals || {}), hook: { kind: 'image', localPath: './media/scene-hook.jpg', crop: { x: 40, y: 60, zoom: 1.2, motion: 'ken-burns' } } };

    const baseContent = {
      id: 'BASE-ID',
      name: 'base-template',
      duration: 5000000,
      fps: 30,
      canvas_config: { width: 1080, height: 1920, ratio: '9:16' },
      materials: {
        videos: [{ id: 'V1', type: 'photo', path: imgFile, material_name: 'img.jpg', width: 1080, height: 1920, duration: 5000000 }],
        audios: [{ id: 'A1', type: 'audio', path: '', material_name: 'a.wav', duration: 3000000 }],
        texts: [{ id: 'T1', type: 'text', content: JSON.stringify({ text: 'Mẫu', styles: [{ range: [0, 3], size: 14 }] }) }],
      },
      tracks: [
        { id: 'TRV', type: 'video', name: 'video', segments: [{ id: 'SV1', material_id: 'V1', extra_material_refs: [], target_timerange: { start: 0, duration: 5000000 }, source_timerange: { start: 0, duration: 5000000 }, render_index: 0 }] },
        { id: 'TRA', type: 'audio', name: 'audio', segments: [{ id: 'SA1', material_id: 'A1', extra_material_refs: [], target_timerange: { start: 0, duration: 3000000 }, source_timerange: { start: 0, duration: 3000000 }, render_index: 1 }] },
        { id: 'TRT', type: 'text', name: 'text', segments: [{ id: 'ST1', material_id: 'T1', extra_material_refs: [], target_timerange: { start: 0, duration: 3000000 }, source_timerange: { start: 0, duration: 3000000 }, render_index: 2 }] },
      ],
    };
    fs.writeFileSync(path.join(baseDraftDir, 'draft_content.json'), JSON.stringify(baseContent));

    const draftRes = exportToCapCut({
      sourceType: 'book',
      baseDir: tmpDir,
      book,
      episode: ep,
      mode: 'multitrack',
      draftName: 'test-export-01',
      baseDraft: 'base-template',
      draftsDir: ccRoot,
      force: true,
    });
    assert.equal(draftRes.ok, true);
    assert.equal(draftRes.validation.ok, true);
    assert.ok(draftRes.stats.videoSegments >= 1);
    assert.ok(draftRes.stats.textSegments >= 3);
    assert.ok(fs.existsSync(path.join(draftRes.draftDir, 'draft_content.json')));
    assert.ok(fs.existsSync(draftRes.srtPath));
  } finally {
    fs.rmSync(ccRoot, { recursive: true, force: true });
  }
});

test('12. Hybrid Editorial Director & 5 khuôn Infographic động + Storyboard trọn ý', () => {
  assert.equal(HYBRID_ARCHETYPES_META.length, 6);
  const beats = splitMeaningfulBeats(
    'Viết năm 1915 bởi Phan Kế Bính. Từ cưới hỏi, giỗ chạp, hội làng đến ăn trầu, uống rượu. Ở cuối mỗi mục cụ đều viết phần Xét ra — khen thẳng cái đẹp cần giữ, chê thẳng hủ tục rườm rà cần bỏ. Đọc sau hơn 100 năm vẫn trúng phóc chuyện hôm nay.',
  );
  assert.equal(beats.length, 4);

  const book = getBookDetail('viet-nam-phong-tuc', tmpDir);
  const ep = {
    id: 'ep-hybrid-unit',
    number: 9,
    title: 'Thử nghiệm Hybrid',
    durationS: 40,
    template: '011',
    hook: 'Vì sao cuốn sách 100 năm tuổi này vẫn đáng đọc?',
    script:
      'Từ cưới hỏi, giỗ chạp, hội làng đến ăn trầu, uống rượu. Ở cuối mỗi mục cụ đều viết phần Xét ra — khen thẳng cái đẹp cần giữ, chê thẳng hủ tục rườm rà cần bỏ. Đọc sau hơn 100 năm vẫn trúng phóc chuyện hôm nay.',
    quoteCard: 'Hiểu nếp xưa để giữ điều hay, bỏ điều dở.',
    cta: 'Lưu lại để tìm đọc! Bạn thích tập tục nào nhất?',
  };

  const plan = buildHybridEpisodePlan({ baseDir: tmpDir, book, episode: ep });
  const kinds = new Set(Object.values(plan.visuals).map((v) => v.kind));
  assert.ok(kinds.has('split-compare'), 'Phải tự nhận diện câu đối lập -> split-compare');
  assert.ok(kinds.has('collage-reveal'), 'Phải tự nhận diện câu liệt kê -> collage-reveal');
  assert.ok(kinds.has('timeline-bridge'), 'Phải tự nhận diện mốc 100 năm -> timeline-bridge');
  assert.ok(kinds.has('book-highlight'), 'Quote phải dùng book-highlight');
  assert.ok(kinds.has('book-anchor-cta'), 'CTA phải dùng book-anchor-cta');

  const { sceneDir } = generateEpisodeSceneFiles({
    baseDir: tmpDir,
    book,
    episode: { ...ep, storyboard: plan.storyboard, visuals: plan.visuals },
  });
  const html = fs.readFileSync(path.join(sceneDir, 'index.html'), 'utf8');
  assert.ok(html.includes('split-compare'));
  assert.ok(html.includes('collage-reveal'));
  assert.ok(html.includes('timeline-bridge'));
  assert.ok(html.includes('book-highlight'));
  assert.ok(html.includes('book-anchor-cta'));
});

// Integration test cho toàn bộ HTTP API của Book Studio (book-studio/server.mjs).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createBookStudioServer } from '../book-studio/server.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REAL_BOOKS_DIR = path.join(ROOT, 'books');

let tmpDir;
let tmpChDir;
let tmpCcDir;
let server;
let base;

async function api(method, p, body, extraHeaders = {}) {
  const r = await fetch(base + p, {
    method,
    headers: { 'content-type': 'application/json', ...extraHeaders },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  return { status: r.status, body: await r.json() };
}

before(async () => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'basa-books-api-'));
  fs.cpSync(REAL_BOOKS_DIR, tmpDir, { recursive: true });

  // Thư mục tạm cho Kênh & BASA3D + CapCut Drafts
  tmpChDir = fs.mkdtempSync(path.join(os.tmpdir(), 'basa-ch-api-'));
  tmpCcDir = fs.mkdtempSync(path.join(os.tmpdir(), 'basa-cc-api-'));
  fs.mkdirSync(path.join(tmpChDir, 'channels'), { recursive: true });
  fs.writeFileSync(path.join(tmpChDir, 'channels', 'registry.json'), JSON.stringify({
    version: 1,
    channels: [{ id: 'basa3d', name: 'BASA3D', templates: ['011'], durationS: 25 }],
  }));
  const testClipDir = path.join(tmpChDir, 'clips', '261207100000-011-api1', 'scene');
  fs.mkdirSync(testClipDir, { recursive: true });
  fs.writeFileSync(path.join(tmpChDir, 'clips', '261207100000-011-api1', 'job.json'), JSON.stringify({ id: '261207100000-011-api1', templateId: '011', durationS: 25 }));
  fs.writeFileSync(path.join(tmpChDir, 'clips', '261207100000-011-api1', 'brief.json'), JSON.stringify({
    templateId: '011',
    slots: { tieu_de_nho: 'MẸO IN 3D', tieu_de_lon: 'CHỐNG TẮC KIM' },
    scenes: [{ from: 0, to: 10, y: 'Hook' }, { from: 10, to: 25, y: 'Mẹo' }],
  }));
  fs.writeFileSync(path.join(testClipDir, 'audio.json'), JSON.stringify({
    music: { style: 'chill', gain: -10, seed: 11 },
    sfx: [{ t: 0.1, name: 'paper', gain: -9 }],
    voice: { speaker: 'Hải Đăng', lines: [{ t: 0.3, text: 'Mở nắp khi in PLA' }, { t: 0.9, text: 'Tránh kẹt đầu phun' }] },
  }));
  fs.writeFileSync(path.join(testClipDir, 'index.html'), '<!doctype html><html><body><svg><text>MẸO IN 3D</text><text>CHỐNG TẮC KIM</text></svg></body></html>');

  const port = 19500 + Math.floor(Math.random() * 2000);
  base = `http://127.0.0.1:${port}`;
  server = createBookStudioServer({
    baseDir: tmpDir,
    channelsOpts: {
      repoRoot: tmpChDir,
      clipsDir: path.join(tmpChDir, 'clips'),
      jobsDir: path.join(tmpChDir, 'lumreels', 'jobs'),
      registryPath: path.join(tmpChDir, 'channels', 'registry.json'),
    },
    realVideoOpts: {
      repoRoot: tmpChDir,
      projectsDir: path.join(tmpChDir, 'projects', 'basa3d-real'),
      videosRealDir: path.join(tmpChDir, 'videos', 'real'),
    },
    realRenderImpl: async (id, { format = 'tiktok', onProgress }, storeOpts) => {
      onProgress?.({ msg: '🎞️ Beat #1/7 test...', pct: 50 });
      const cfg = JSON.parse(fs.readFileSync(path.join(storeOpts.projectsDir, id, 'reel.json'), 'utf8'));
      const slug = cfg.slug || id;
      const outDir = path.join(storeOpts.videosRealDir, format);
      fs.mkdirSync(outDir, { recursive: true });
      const mp4Path = path.join(outDir, `${slug}-${format}.mp4`);
      const previewPath = path.join(outDir, `${slug}-${format}-preview-grid.png`);
      fs.writeFileSync(mp4Path, Buffer.from('00000018667479706d703432000000006d70343269736f6d', 'hex'));
      fs.writeFileSync(previewPath, Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex'));
      onProgress?.({ msg: '✅ Xuất thành công', pct: 100 });
      return { id, format, mp4Path, previewPath };
    },
    capcutDraftsDir: tmpCcDir,
    syncImpl: async () => ({ total: 150, prevCount: 150, delta: 0, syncedAt: new Date().toISOString() }),
    renderImpl: async ({ baseDir, book, episode, onProgress }) => {
      onProgress?.({ msg: 'Đang dựng thử trong test...', pct: 60 });
      const outDir = path.join(baseDir, 'renders', book.id, episode.id);
      fs.mkdirSync(outDir, { recursive: true });
      const mp4Path = path.join(outDir, 'out.mp4');
      const previewPath = path.join(outDir, 'preview.jpg');
      fs.writeFileSync(mp4Path, Buffer.from('00000018667479706d703432000000006d70343269736f6d', 'hex'));
      fs.writeFileSync(previewPath, Buffer.from('ffd8ffe000104a46494600010101004800480000ffd9', 'hex'));
      onProgress?.({ msg: 'Xong!', pct: 100 });
      return { jobId: 'test-job-01', mp4Path, previewPath, durationS: episode.durationS || 35 };
    },
    audioPreviewImpl: async ({ baseDir, book, episode }) => {
      const outDir = path.join(baseDir, 'renders', book.id, episode.id);
      fs.mkdirSync(outDir, { recursive: true });
      const wavPath = path.join(outDir, 'preview-audio.wav');
      const dataLen = 4800;
      const buf = Buffer.alloc(44 + dataLen);
      buf.write('RIFF', 0); buf.writeUInt32LE(36 + dataLen, 4); buf.write('WAVEfmt ', 8);
      buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
      buf.writeUInt32LE(24000, 24); buf.writeUInt32LE(48000, 28); buf.writeUInt16LE(2, 32);
      buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(dataLen, 40);
      fs.writeFileSync(wavPath, buf);
      return { wavPath, hash: 'testwav01', cached: false, durationS: episode.durationS || 35, speaker: 'mac:Linh', music: 'chill', warnings: [], voice: [] };
    },
    visualFetchImpl: async (url) => {
      const fakeJpg = Buffer.concat([Buffer.from('ffd8ffe000104a464946', 'hex'), Buffer.alloc(600, 0xcd)]);
      const fakeSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M5 5 L95 95"/></svg>';
      if (String(url).includes('commons.wikimedia.org')) {
        return {
          ok: true, status: 200,
          json: async () => ({
            query: {
              pages: {
                201: {
                  pageid: 201,
                  title: 'File:Annamite_tea.jpg',
                  imageinfo: [{ thumburl: 'https://upload.example/annamite.jpg', extmetadata: { LicenseShortName: { value: 'Public domain' } } }],
                },
              },
            },
          }),
        };
      }
      if (String(url).includes('cocomaterial.com')) {
        return {
          ok: true, status: 200,
          json: async () => ({ results: [{ id: 12, name: 'Tea Sketch', tags: 'tea', svgContent: fakeSvg }] }),
        };
      }
      if (String(url).includes('pollinations.ai') || String(url).includes('upload.example')) {
        return { ok: true, status: 200, headers: new Map([['content-type', 'image/jpeg']]), arrayBuffer: async () => fakeJpg };
      }
      return { ok: false, status: 404 };
    },
  });
  await new Promise((r) => server.listen(port, '127.0.0.1', r));
});

after(async () => {
  await new Promise((r) => server?.close(r));
  fs.rmSync(tmpDir, { recursive: true, force: true });
  fs.rmSync(tmpChDir, { recursive: true, force: true });
  fs.rmSync(tmpCcDir, { recursive: true, force: true });
});

test('1. GET /api/overview và GET /api/plan trả về KPI chuẩn từ 150 sách', async () => {
  const ov = await api('GET', '/api/overview');
  assert.equal(ov.status, 200);
  assert.equal(ov.body.kpis.totalBooks, 150);
  assert.ok(ov.body.kpis.dossiersDone >= 3);
  assert.ok(ov.body.kpis.episodesCreated >= 11);
  assert.equal(ov.body.byPillar.length, 5);
  assert.equal(ov.body.phases.length, 3);

  const plan = await api('GET', '/api/plan');
  assert.equal(plan.status, 200);
  assert.equal(plan.body.phases[0].totalBooks, 10);
  assert.ok(plan.body.nextActions.length > 0);
});

test('2. GET /api/books hỗ trợ tìm kiếm, lọc trụ cột/pha/trạng thái và sắp xếp', async () => {
  const all = await api('GET', '/api/books');
  assert.equal(all.status, 200);
  assert.equal(all.body.total, 150);

  const p1 = await api('GET', '/api/books?phase=phase-1');
  assert.equal(p1.body.total, 10);

  const search = await api('GET', '/api/books?q=S%E1%BB%91%20%C4%90%E1%BB%8F');
  assert.ok(search.body.books.some((b) => b.id === 'so-do'));

  const missing = await api('GET', '/api/books/khong-ton-tai-xyz');
  assert.equal(missing.status, 404);
});

test('3. PATCH sách, tạo mẫu & lưu dossier, CRUD tập video và xuất brief LumReels', async () => {
  const tpl = await api('POST', '/api/books/so-do/dossier/template', {});
  assert.equal(tpl.status, 200);
  assert.ok(tpl.body.template.includes('Số Đỏ'));

  const saved = await api('PUT', '/api/books/so-do/dossier', {
    content: tpl.body.template + '\nGhi chú thêm: Xuân Tóc Đỏ và nghệ thuật châm biếm.\n',
  });
  assert.equal(saved.status, 200);
  assert.equal(saved.body.hasDossier, true);
  assert.equal(saved.body.status, 'extracted');

  const patched = await api('PATCH', '/api/books/so-do', {
    notes: 'Ưu tiên kịch bản châm biếm 40s',
    checklist: { catalogChecked: true, nuggetsSelected: true },
  });
  assert.equal(patched.status, 200);
  assert.equal(patched.body.notes, 'Ưu tiên kịch bản châm biếm 40s');

  const epRes = await api('POST', '/api/books/so-do/episodes', {
    title: 'Xuân Tóc Đỏ: kịch bản phông bạt trước thời đại 90 năm',
    formula: 'C',
    hook: 'Bạn nghĩ văn hoá phông bạt mới có gần đây? Vũ Trọng Phụng viết từ năm 1936!',
    script: 'Nội dung phân tích Số Đỏ cực sắc bén cho tập 1.',
    quoteCard: 'Số Đỏ — Vũ Trọng Phụng (1936)',
    cta: 'Bình luận nhân vật bạn ấn tượng nhất!',
    status: 'scripted',
  });
  assert.equal(epRes.status, 201);
  const epId = epRes.body.id;

  const exp = await api('POST', `/api/books/so-do/episodes/${epId}/export`, {});
  assert.equal(exp.status, 200);
  assert.equal(exp.body.episode.status, 'exported');
  assert.ok(fs.existsSync(exp.body.fullPath));

  const patchEp = await api('PATCH', `/api/books/so-do/episodes/${epId}`, { status: 'rendered' });
  assert.equal(patchEp.status, 200);
  assert.equal(patchEp.body.status, 'rendered');

  const eps = await api('GET', '/api/episodes?status=rendered');
  assert.ok(eps.body.episodes.some((e) => e.id === epId));

  const del = await api('DELETE', `/api/books/so-do/episodes/${epId}`);
  assert.equal(del.status, 200);
  assert.equal(del.body.ok, true);
});

test('4. Nhật ký cập nhật, đồng bộ catalog và bảo vệ Origin ngoài localhost', async () => {
  const created = await api('POST', '/api/updates', {
    type: 'milestone',
    bookId: 'so-do',
    message: 'Đã chạy test tích hợp API Book Studio',
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.bookTitle, 'Số Đỏ');

  const list = await api('GET', '/api/updates');
  assert.equal(list.status, 200);
  assert.ok(list.body.updates.some((u) => u.id === created.body.id));

  const sync = await api('POST', '/api/catalog/sync', {});
  assert.equal(sync.status, 200);
  assert.equal(sync.body.total, 150);

  // Chặn Origin lạ (CSRF guard)
  const blocked = await api('GET', '/api/overview', undefined, { origin: 'https://evil.example' });
  assert.equal(blocked.status, 403);
});

test('5. Studio API: options, sinh live scene 9:16, runtime LumReels, render MP4 + HTTP Range và preview.jpg', async () => {
  const opts = await api('GET', '/api/studio/options');
  assert.equal(opts.status, 200);
  assert.ok(opts.body.templates.length >= 4);
  assert.ok(opts.body.voices.length >= 4);
  assert.ok(opts.body.music.length >= 4);

  const detail = await api('GET', '/api/books/viet-nam-phong-tuc');
  const ep = detail.body.episodes[0];
  assert.ok(ep);

  // Sinh live scene tức thì
  const sc = await api('POST', `/api/books/viet-nam-phong-tuc/episodes/${ep.id}/scene`, {
    template: '011',
    music: 'chill',
    durationS: 35,
  });
  assert.equal(sc.status, 200);
  assert.equal(sc.body.ok, true);
  assert.ok(sc.body.timeline.cards.length >= 1);

  // Tải scene HTML và runtime LumReels
  const htmlRes = await fetch(base + sc.body.sceneUrl);
  assert.equal(htmlRes.status, 200);
  const html = await htmlRes.text();
  assert.ok(html.includes('VideoScene.define'));
  assert.ok(html.includes('Việt Nam Phong Tục'));

  const rtRes = await fetch(base + `/api/books/viet-nam-phong-tuc/episodes/${ep.id}/scene/lib/runtime/scene.js`);
  assert.equal(rtRes.status, 200);

  // Chạy render MP4 bất đồng bộ & chờ done
  const ren = await api('POST', `/api/books/viet-nam-phong-tuc/episodes/${ep.id}/render`, { quality: 'draft' });
  assert.equal(ren.status, 202);

  let job;
  for (let i = 0; i < 30; i++) {
    const jr = await api('GET', `/api/render-jobs/${ep.id}`);
    job = jr.body;
    if (job.state === 'done' || job.state === 'error') break;
    await new Promise((r) => setTimeout(r, 50));
  }
  assert.equal(job.state, 'done');
  assert.equal(job.jobId, 'test-job-01');

  // Kiểm tra stream MP4 có hỗ trợ Range 206 và preview.jpg
  const rangeRes = await fetch(base + `/api/books/viet-nam-phong-tuc/episodes/${ep.id}/media/mp4`, {
    headers: { range: 'bytes=0-7' },
  });
  assert.equal(rangeRes.status, 206);
  assert.equal((await rangeRes.arrayBuffer()).byteLength, 8);

  const prevRes = await fetch(base + `/api/books/viet-nam-phong-tuc/episodes/${ep.id}/media/preview.jpg`);
  assert.equal(prevRes.status, 200);

  // Kiểm tra tạo & stream tiếng preview (WAV hỗ trợ HTTP Range 206)
  const ap = await api('POST', `/api/books/viet-nam-phong-tuc/episodes/${ep.id}/audio-preview`, { music: 'chill' });
  assert.equal(ap.status, 200);
  assert.equal(ap.body.ok, true);
  assert.ok(ap.body.audioUrl.includes('/media/audio.wav'));

  const wavRange = await fetch(base + ap.body.audioUrl, { headers: { range: 'bytes=0-15' } });
  assert.equal(wavRange.status, 206);
  assert.equal((await wavRange.arrayBuffer()).byteLength, 16);

  // Kiểm tra API cấu hình giọng đọc (không bao giờ trả raw API key về client)
  const vsSave = await api('PUT', '/api/voice-settings', {
    elevenlabsApiKey: 'sk_test_fake_123',
    elevenlabsVoiceId: 'voice_abc',
    geminiStylePrompt: 'Đọc trầm ấm kể chuyện:',
  });
  assert.equal(vsSave.status, 200);
  assert.equal(vsSave.body.hasElevenlabsKey, true);
  assert.equal(vsSave.body.elevenlabsVoiceId, 'voice_abc');
  assert.equal(vsSave.body.elevenlabsApiKey, undefined);

  const vsGet = await api('GET', '/api/voice-settings');
  assert.equal(vsGet.status, 200);
  assert.equal(vsGet.body.hasElevenlabsKey, true);
  assert.equal(vsGet.body.elevenlabsApiKey, undefined);
});

test('6. Visuals API: options 7 combo/3 bố cục/4 phong cách, search Wikimedia/Coco/Builtin, select, AI sketch, auto-fill & stream media', async () => {
  const opts = await api('GET', '/api/studio/options');
  assert.equal(opts.body.visualCombos.length, 7);
  assert.equal(opts.body.hybridArchetypes.length, 6);
  assert.equal(opts.body.layoutModes.length, 3);
  assert.equal(opts.body.visualStyles.length, 4);

  const builtIn = await api('GET', '/api/visuals/search?source=builtin&q=tr%E1%BA%A7u');
  assert.equal(builtIn.status, 200);
  assert.ok(builtIn.body.items.some((x) => x.id === 'coi-trau'));

  const wm = await api('GET', '/api/visuals/search?source=wikimedia&q=Annamite');
  assert.equal(wm.status, 200);
  assert.equal(wm.body.items[0].license, 'Public domain');

  const coco = await api('GET', '/api/visuals/search?source=cocomaterial&q=tr%C3%A0');
  assert.equal(coco.status, 200);
  assert.ok(coco.body.items[0].svgContent.includes('<svg'));

  const detail = await api('GET', '/api/books/viet-nam-phong-tuc');
  const ep = detail.body.episodes[0];

  // Auto-fill theo combo mặc định auto-smart
  const af = await api('POST', `/api/books/viet-nam-phong-tuc/episodes/${ep.id}/visuals/auto-fill`, {
    visualCombo: 'auto-smart',
    layoutMode: 'visual-focus',
    visualStyle: 'ink-watercolor',
  });
  assert.equal(af.status, 200);
  assert.equal(af.body.ok, true);
  assert.ok(af.body.slots.length >= 4);
  assert.ok(af.body.slots[0].visual, 'Hook phải được gán hình minh hoạ');

  // Sinh AI sketch cho slot card-1
  const ai = await api('POST', `/api/books/viet-nam-phong-tuc/episodes/${ep.id}/visuals/generate-ai`, {
    slot: 'card-1',
    style: 'woodblock-vn',
    prompt: 'Traditional Vietnamese woodblock sketch',
  });
  assert.equal(ai.status, 200);
  assert.equal(ai.body.visual.source, 'ai-pollinations');

  // Phục vụ file ảnh cục bộ qua /scene/media/
  const fileName = ai.body.visual.localPath.replace('./media/', '');
  const imgRes = await fetch(base + `/api/books/viet-nam-phong-tuc/episodes/${ep.id}/scene/media/${fileName}`);
  assert.equal(imgRes.status, 200);
  assert.ok((await imgRes.arrayBuffer()).byteLength >= 600);

  // Chọn thủ công 1 SVG built-in cho slot quote
  const sel = await api('POST', `/api/books/viet-nam-phong-tuc/episodes/${ep.id}/visuals/select`, {
    slot: 'quote',
    asset: { kind: 'builtin-sketch', svgId: 'dau-trien' },
  });
  assert.equal(sel.status, 200);
  assert.equal(sel.body.visual.svgId, 'dau-trien');
});

test('7. Timeline AutoFit API + Pan/Zoom Crop & CaptionLayout API lưu bền vững', async () => {
  const detail = await api('GET', '/api/books/viet-nam-phong-tuc');
  const ep = detail.body.episodes[0];

  const fit = await api('POST', `/api/books/viet-nam-phong-tuc/episodes/${ep.id}/timeline/autofit`, {
    voiceMeta: [{ dur: 3.2 }, { dur: 4.5 }, { dur: 4.1 }, { dur: 3.0 }, { dur: 2.5 }],
  });
  assert.equal(fit.status, 200);
  assert.equal(fit.body.ok, true);
  assert.equal(fit.body.timeline.hasOverrides, true);

  const cr = await api('PATCH', `/api/books/viet-nam-phong-tuc/episodes/${ep.id}/visuals/hook/crop`, {
    crop: { x: 35, y: 65, zoom: 1.5, motion: 'static' },
    captionLayout: { offsetY: -36, scale: 1.08 },
  });
  assert.equal(cr.status, 200);
  assert.equal(cr.body.crop.zoom, 1.5);
  assert.equal(cr.body.captionLayout.offsetY, -36);

  const reloaded = await api('GET', '/api/books/viet-nam-phong-tuc');
  const ep2 = reloaded.body.episodes.find((e) => e.id === ep.id);
  assert.equal(ep2.visuals.hook.crop.zoom, 1.5);
  assert.equal(ep2.captionLayout.offsetY, -36);
});

test('8. Channels & BASA3D API: liệt kê kênh/clip, xem scene, sửa audio/text/bak & sync', async () => {
  const ch = await api('GET', '/api/channels');
  assert.equal(ch.status, 200);
  assert.equal(ch.body.totalClips, 1);

  const clips = await api('GET', '/api/channels/clips?channel=basa3d');
  assert.equal(clips.status, 200);
  assert.equal(clips.body.clips[0].id, '261207100000-011-api1');

  const d = await api('GET', '/api/clips/261207100000-011-api1');
  assert.equal(d.status, 200);
  assert.ok(d.body.textItems.some((t) => t.text === 'CHỐNG TẮC KIM'));

  const htmlRes = await fetch(base + '/api/clips/261207100000-011-api1/scene/index.html');
  assert.equal(htmlRes.status, 200);
  assert.ok((await htmlRes.text()).includes('CHỐNG TẮC KIM'));

  const af = await api('POST', '/api/clips/261207100000-011-api1/audio/autofit', {});
  assert.equal(af.status, 200);
  assert.ok(af.body.clip.audio.voice.lines[1].t > 1.5);

  const rep = await api('PATCH', '/api/clips/261207100000-011-api1/scene', {
    replacements: [{ from: 'CHỐNG TẮC KIM', to: 'CHỐNG KẸT NHỰA' }],
  });
  assert.equal(rep.status, 200);
  assert.ok(rep.body.clip.sceneHtml.includes('CHỐNG KẸT NHỰA'));

  const sy = await api('POST', '/api/clips/261207100000-011-api1/sync', { direction: 'import' });
  assert.equal(sy.status, 200);
  assert.equal(sy.body.clip.syncStatus, 'OK');

  // Cập nhật trạng thái đăng (Chưa đăng / Chờ check / Đã duyệt / Đã đăng) + lọc theo publishStatus
  const stUp = await api('PATCH', '/api/clips/261207100000-011-api1/status', { publishStatus: 'approved' });
  assert.equal(stUp.status, 200);
  assert.equal(stUp.body.clip.publishStatus, 'approved');
  const filtered = await api('GET', '/api/channels/clips?channel=basa3d&publishStatus=approved');
  assert.equal(filtered.body.total, 1);
  const badSt = await api('PATCH', '/api/clips/261207100000-011-api1/status', { publishStatus: 'invalid-st' });
  assert.equal(badSt.status, 400);

  // Tick nền tảng (TikTok) -> tự động chuyển sang published + lưu publishedAt + ghi chú
  const platUp = await api('PATCH', '/api/clips/261207100000-011-api1/status', {
    publishedPlatforms: { tiktok: true },
    publishedNote: 'https://tiktok.com/@basa3d/video/123',
  });
  assert.equal(platUp.status, 200);
  assert.equal(platUp.body.clip.publishStatus, 'published');
  assert.equal(platUp.body.clip.publishedPlatforms.tiktok, true);
  assert.equal(platUp.body.clip.publishedPlatforms.facebook, false);
  assert.ok(platUp.body.clip.publishedAt);
  assert.equal(platUp.body.clip.publishedNote, 'https://tiktok.com/@basa3d/video/123');

  // Bỏ đánh dấu đã đăng (clearPlatforms) -> về unpublished & xoá publishedAt
  const unpub = await api('PATCH', '/api/clips/261207100000-011-api1/status', {
    publishStatus: 'unpublished',
    clearPlatforms: true,
    publishedAt: null,
  });
  assert.equal(unpub.status, 200);
  assert.equal(unpub.body.clip.publishStatus, 'unpublished');
  assert.equal(unpub.body.clip.publishedPlatforms.tiktok, false);
  assert.equal(unpub.body.clip.publishedAt, null);
});

test('9. CapCut API: kiểm tra status, lưu settings và xuất Bundle (.srt + manifest)', async () => {
  const st = await api('GET', '/api/capcut/status');
  assert.equal(st.status, 200);
  assert.equal(st.body.dirExists, true);

  const detail = await api('GET', '/api/books/viet-nam-phong-tuc');
  const ep = detail.body.episodes[0];
  const exp = await api('POST', '/api/capcut/export', {
    sourceType: 'book',
    bookId: 'viet-nam-phong-tuc',
    epId: ep.id,
    mode: 'bundle',
    draftName: 'api-bundle-test',
  });
  assert.equal(exp.status, 200);
  assert.equal(exp.body.ok, true);
  assert.ok(fs.existsSync(exp.body.srtPath));
});

test('10. Hybrid Editorial API: auto-fill editorial-hybrid, lưu khuôn split-compare, liệt kê media & reset storyboard', async () => {
  const detail = await api('GET', '/api/books/viet-nam-phong-tuc');
  const ep = detail.body.episodes[0];

  const hy = await api('POST', `/api/books/viet-nam-phong-tuc/episodes/${ep.id}/visuals/auto-fill`, {
    visualCombo: 'editorial-hybrid',
    layoutMode: 'visual-focus',
    visualStyle: 'ink-watercolor',
  });
  assert.equal(hy.status, 200);
  assert.equal(hy.body.ok, true);
  assert.equal(hy.body.hasStoryboard, true);
  assert.ok(hy.body.slots.some((s) => s.visual?.kind === 'book-highlight'));
  assert.ok(hy.body.slots.some((s) => s.visual?.kind === 'book-anchor-cta'));

  const pick = await api('POST', `/api/books/viet-nam-phong-tuc/episodes/${ep.id}/visuals/select`, {
    slot: 'card-1',
    badgeLabel: 'ĐỐI CHIẾU',
    asset: {
      kind: 'split-compare',
      payload: {
        title: 'Giữ Hay Bỏ?',
        revealAt: 0.45,
        left: { tone: 'good', badge: 'GIỮ', heading: 'Nếp đẹp', items: ['Trọng nghĩa'] },
        right: { tone: 'bad', badge: 'BỎ', heading: 'Hủ tục', items: ['Phô trương'], strike: true, stamp: 'NÊN BỎ' },
      },
    },
  });
  assert.equal(pick.status, 200);
  assert.equal(pick.body.visual.kind, 'split-compare');

  const media = await api('GET', `/api/books/viet-nam-phong-tuc/episodes/${ep.id}/media/list`);
  assert.equal(media.status, 200);
  assert.ok(Array.isArray(media.body.files));

  const rst = await api('POST', `/api/books/viet-nam-phong-tuc/episodes/${ep.id}/storyboard/reset`, {});
  assert.equal(rst.status, 200);
  assert.equal(rst.body.hasStoryboard, false);
});

test('11. Video Thật Tự Quay BASA3D API: presets, tạo tập, upload clip thô, sửa beats, dựng MP4 & stream', async () => {
  const list0 = await api('GET', '/api/real-videos');
  assert.equal(list0.status, 200);
  assert.equal(list0.body.presets.length, 10);

  const created = await api('POST', '/api/real-videos', { presetId: 'real-01-ren-oc-chat' });
  assert.equal(created.status, 201);
  assert.equal(created.body.id, 'real-01-ren-oc-chat');
  assert.equal(created.body.readyToRender, false);

  // Upload 3 clip thô
  for (const name of ['01_fail.mp4', '02_slicer.mp4', '03_pass.mp4']) {
    const up = await fetch(`${base}/api/real-videos/real-01-ren-oc-chat/upload?filename=${name}`, {
      method: 'POST',
      headers: { 'content-type': 'application/octet-stream' },
      body: Buffer.from('00000018667479706d703432', 'hex'),
    });
    assert.equal(up.status, 200);
  }

  const upd = await api('PUT', '/api/real-videos/real-01-ren-oc-chat', {
    safeZone: 'universal',
    publishStatus: 'approved',
  });
  assert.equal(upd.status, 200);
  assert.equal(upd.body.readyToRender, true);
  assert.equal(upd.body.safeZone, 'universal');
  assert.equal(upd.body.publishStatus, 'approved');

  const ren = await api('POST', '/api/real-videos/real-01-ren-oc-chat/render', { format: 'universal', voiceMode: 'none' });
  assert.equal(ren.status, 202);

  // Chờ render hoàn tất
  for (let i = 0; i < 20; i++) {
    const st = await api('GET', '/api/render-jobs/real:real-01-ren-oc-chat');
    if (st.body.state === 'done') break;
    await new Promise((r) => setTimeout(r, 30));
  }

  const mp4Res = await fetch(`${base}/api/real-videos/real-01-ren-oc-chat/media/mp4?format=universal`);
  assert.equal(mp4Res.status, 200);
  assert.ok((await mp4Res.arrayBuffer()).byteLength > 0);

  const pvRes = await fetch(`${base}/api/real-videos/real-01-ren-oc-chat/media/preview.png?format=universal`);
  assert.equal(pvRes.status, 200);

  const delRaw = await api('DELETE', '/api/real-videos/real-01-ren-oc-chat/raw/03_pass.mp4');
  assert.equal(delRaw.status, 200);
  assert.equal(delRaw.body.readyToRender, false);

  const delProj = await api('DELETE', '/api/real-videos/real-01-ren-oc-chat');
  assert.equal(delProj.status, 200);
});

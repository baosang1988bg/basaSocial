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

  const port = 19500 + Math.floor(Math.random() * 2000);
  base = `http://127.0.0.1:${port}`;
  server = createBookStudioServer({
    baseDir: tmpDir,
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

test('6. Visuals API: options 6 combo/3 bố cục/4 phong cách, search Wikimedia/Coco/Builtin, select, AI sketch, auto-fill & stream media', async () => {
  const opts = await api('GET', '/api/studio/options');
  assert.equal(opts.body.visualCombos.length, 6);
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

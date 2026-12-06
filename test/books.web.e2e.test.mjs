// Automation test E2E cho Book Studio Web UI (Studio 3 cột + Preview 9:16 + Gen Video MP4) trên Chrome thật.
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
    renderImpl: async ({ baseDir, book, episode, onProgress }) => {
      onProgress?.({ msg: 'Đang dựng scene + giọng đọc...', pct: 55 });
      const outDir = path.join(baseDir, 'renders', book.id, episode.id);
      fs.mkdirSync(outDir, { recursive: true });
      const mp4Path = path.join(outDir, 'out.mp4');
      const previewPath = path.join(outDir, 'preview.jpg');
      // 1x1 JPEG hợp lệ + MP4 header nhỏ để kiểm tra UI phát & ảnh preview
      fs.writeFileSync(mp4Path, Buffer.from('00000018667479706d703432000000006d70343269736f6d', 'hex'));
      fs.writeFileSync(
        previewPath,
        Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==', 'base64'),
      );
      onProgress?.({ msg: '✅ Render xong MP4!', pct: 100 });
      return { jobId: 'e2e-lum-01', mp4Path, previewPath, durationS: episode.durationS || 40 };
    },
    audioPreviewImpl: async ({ baseDir, book, episode }) => {
      const outDir = path.join(baseDir, 'renders', book.id, episode.id);
      fs.mkdirSync(outDir, { recursive: true });
      const wavPath = path.join(outDir, 'preview-audio.wav');
      const dataLen = 24000;
      const buf = Buffer.alloc(44 + dataLen);
      buf.write('RIFF', 0); buf.writeUInt32LE(36 + dataLen, 4); buf.write('WAVEfmt ', 8);
      buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
      buf.writeUInt32LE(24000, 24); buf.writeUInt32LE(48000, 28); buf.writeUInt16LE(2, 32);
      buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(dataLen, 40);
      fs.writeFileSync(wavPath, buf);
      return {
        wavPath,
        hash: 'e2ewav01',
        cached: false,
        durationS: episode.durationS || 40,
        speaker: 'mac:Linh',
        music: 'chill',
        warnings: ['Câu 2 hơi dài 0.3s — lưu ý kiểm tra nhịp.'],
        voice: [],
      };
    },
  });
  await new Promise((r) => server.listen(port, '127.0.0.1', r));
  browser = await launchBrowser();
});

after(async () => {
  await browser?.close();
  await new Promise((r) => server?.close(r));
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('1. Mở Studio: tự nạp sách đầu tiên + Live Preview 9:16 chạy ngay với VideoScene, 0 lỗi JS', async () => {
  await browser.goto(base);
  await browser.waitFor(() => document.querySelector('#conn')?.classList.contains('on'), { label: 'SSE #conn.on' });
  await browser.waitFor(() => document.querySelectorAll('#studioBookList .mini-item').length === 10, { label: '10 cuốn Pha 1' });
  await browser.waitFor(() => {
    const f = document.querySelector('#livePreviewFrame');
    return !!(f && f.contentWindow && f.contentWindow.__scene && typeof f.contentWindow.__scene.seek === 'function');
  }, { label: 'iframe Live Preview 9:16 sẵn sàng VideoScene' });

  const info = await browser.evaluate(() => {
    const win = document.querySelector('#livePreviewFrame').contentWindow;
    return {
      title: document.title,
      epHeading: document.querySelector('#studioEpHeading').textContent,
      sceneDuration: win.__scene.duration,
      bookTitleInScene: win.document.querySelector('#bookTitle')?.textContent,
    };
  });

  assert.ok(info.title.includes('Book Studio'));
  assert.ok(info.epHeading.includes('Tập #1'));
  assert.ok(info.sceneDuration >= 15);
  assert.equal(info.bookTitleInScene, 'Việt Nam Phong Tục');
  assert.deepEqual(browser.pageErrors, []);
  assert.deepEqual(browser.consoleErrors, []);
});

test('2. Sửa kịch bản + bấm "⚡ Xem trước (có tiếng)" + kiểm tra âm thanh preview & nhảy Quote', async () => {
  await browser.fill('#stHook', 'Thử đổi câu Hook mới để kiểm tra Live Preview ngay!');
  await browser.click('#btnPreviewNow');

  await browser.waitFor(() => {
    const win = document.querySelector('#livePreviewFrame')?.contentWindow;
    return win?.document?.body?.textContent?.includes('Thử đổi câu Hook mới');
  }, { label: 'Hook mới hiển thị trong iframe Live Preview' });

  // Kiểm tra track tiếng preview đã được trộn, nạp vào <audio>, hiển thị trạng thái & cảnh báo nhịp đọc
  await browser.waitFor(
    () => document.querySelector('#previewAudio')?.getAttribute('src')?.includes('/media/audio.wav') &&
      document.querySelector('#audioStatusText')?.textContent?.includes('Sẵn sàng tiếng'),
    { label: 'audio preview nạp vào #previewAudio' },
  );
  const warnVisible = await browser.evaluate(() => !document.querySelector('#audioWarningsBox').classList.contains('hidden'));
  assert.equal(warnVisible, true);

  // Kiểm tra nút bật/tắt tiếng
  await browser.click('#btnMuteAudio');
  const muted = await browser.evaluate(() => document.querySelector('#previewAudio').muted && document.querySelector('#btnMuteAudio').textContent === '🔇');
  assert.equal(muted, true);

  // Bấm nút nhảy tới đoạn Quote
  await browser.click('#jumpBtns [data-jump="quote"]');
  const jumpedTime = await browser.evaluate(() => Number(document.querySelector('#liveScrubber').value));
  assert.ok(jumpedTime > 10, `Kỳ vọng nhảy qua giây 10 tới đoạn Quote, nhận được ${jumpedTime}`);
});

test('3. Bấm "🎬 Gen Video MP4" -> render xong tự mở trình phát MP4 & có lưới 16 khung', async () => {
  await browser.click('#btnGenMp4');
  await browser.waitFor(
    () => document.querySelector('#renderPctText')?.textContent === '100%' && !document.querySelector('#mp4Player').classList.contains('hidden'),
    { label: 'render xong 100% và bật player MP4' },
  );

  // Kiểm tra nút tải MP4 & chuyển qua tab Lưới 16 khung
  const mp4Href = await browser.evaluate(() => document.querySelector('#btnDownloadMp4').getAttribute('href'));
  assert.ok(mp4Href.includes('/media/mp4?download=1'));

  await browser.click('#previewModeTabs [data-pmode="sheet"]');
  await browser.waitFor(() => !document.querySelector('#previewSheetImg').classList.contains('hidden'), { label: 'ảnh lưới 16 khung hiện ra' });
});

test('4. Tạo nhanh "+ Tập mới" cho 1 cuốn chưa có tập (Miếng ngon Hà Nội) và đổi Sáng/Tối', async () => {
  await browser.click('#studioBookList [data-studio-book="mieng-ngon-ha-noi"]');
  await browser.waitFor(() => document.querySelector('#studioBookKicker').textContent.includes('Miếng ngon Hà Nội'), { label: 'chọn Miếng ngon Hà Nội' });

  await browser.click('#btnQuickNewEp');
  await browser.waitFor(() => document.querySelectorAll('#studioEpList .mini-item').length === 1, { label: 'tạo tập #1 mới' });
  await browser.waitFor(() => {
    const win = document.querySelector('#livePreviewFrame')?.contentWindow;
    return win?.document?.querySelector('#bookTitle')?.textContent === 'Miếng ngon Hà Nội';
  }, { label: 'Live Preview chuyển sang Miếng ngon Hà Nội' });

  const beforeTheme = await browser.evaluate(() => document.documentElement.dataset.theme);
  await browser.click('#btnTheme');
  const afterTheme = await browser.evaluate(() => document.documentElement.dataset.theme);
  assert.notEqual(afterTheme, beforeTheme);
});

test('5. Tab Kế hoạch & Tiến độ + Tab Kho 150 Sách (mở Drawer lưu dossier.md)', async () => {
  await browser.click('.nav-tab[data-tab="progress"]');
  await browser.waitFor(() => document.querySelectorAll('#kpiGrid .kpi-card').length === 4, { label: '4 thẻ KPI' });
  await browser.fill('#updMessage', 'Đã test xong Studio Gen Video & Preview 9:16!');
  await browser.click('#updateForm button[type="submit"]');
  await browser.waitFor(
    () => [...document.querySelectorAll('#updatesTimeline .tl-item')].some((el) => el.textContent.includes('Preview 9:16!')),
    { label: 'bản ghi nhật ký mới' },
  );

  await browser.click('.nav-tab[data-tab="catalog"]');
  await browser.waitFor(() => document.querySelector('#catalogCount').textContent === '150', { label: 'đủ 150 sách' });
  await browser.fill('#searchBooks', 'Số Đỏ');
  await browser.waitFor(() => document.querySelectorAll('#catalogTable tbody tr').length === 1, { label: 'lọc ra Số Đỏ' });

  await browser.click('#catalogTable [data-open-dossier="so-do"]');
  await browser.waitFor(() => !document.querySelector('#bookDrawer').classList.contains('hidden'), { label: 'mở Drawer hồ sơ Số Đỏ' });
  await browser.click('#btnGenDossier');
  await browser.waitFor(() => document.querySelector('#dossierEditor').value.includes('Số Đỏ'), { label: 'sinh mẫu dossier Số Đỏ' });
  await browser.click('#btnSaveDossier');
  await browser.waitFor(() => document.querySelector('#dossierMeta').textContent.includes('Đã lưu'), { label: 'đã lưu dossier Số Đỏ' });
  assert.ok(fs.existsSync(path.join(tmpDir, 'dossiers', 'so-do.md')));

  // Kiểm tra Modal Cài đặt Giọng đọc (VieNeu / ElevenLabs / Gemini TTS)
  await browser.click('#btnVoiceSettings');
  await browser.waitFor(() => !document.querySelector('#voiceModal').classList.contains('hidden'), { label: 'mở modal Giọng đọc' });
  await browser.fill('#vsGmPrompt', 'Đọc truyền cảm kiểu sách nói:');
  await browser.click('#voiceSettingsForm button[type="submit"]');
  await browser.waitFor(() => document.querySelector('#voiceModal').classList.contains('hidden'), { label: 'đóng modal sau khi lưu' });

  assert.deepEqual(browser.pageErrors, []);
  assert.deepEqual(browser.consoleErrors, []);
});

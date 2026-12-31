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
    visualFetchImpl: async (url) => {
      const tinyJpg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==', 'base64');
      const paddedJpg = Buffer.concat([tinyJpg, Buffer.alloc(600, 0x00)]);
      const fakeSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M10 10 L90 90 L90 10 Z" stroke="#222" fill="none" stroke-width="4"/></svg>';
      if (String(url).includes('commons.wikimedia.org')) {
        return {
          ok: true, status: 200,
          json: async () => ({
            query: {
              pages: {
                301: {
                  pageid: 301,
                  title: 'File:Dong Ho - Muc dong.jpg',
                  imageinfo: [{ thumburl: 'https://upload.example/dongho.jpg', extmetadata: { LicenseShortName: { value: 'Public domain' } } }],
                },
              },
            },
          }),
        };
      }
      if (String(url).includes('cocomaterial.com')) {
        return {
          ok: true, status: 200,
          json: async () => ({ results: [{ id: 55, name: 'Hand Book', tags: 'book', svgContent: fakeSvg }] }),
        };
      }
      if (String(url).includes('pollinations.ai') || String(url).includes('upload.example')) {
        return { ok: true, status: 200, headers: new Map([['content-type', 'image/jpeg']]), arrayBuffer: async () => paddedJpg };
      }
      return { ok: false, status: 404 };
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

test('6. Multi-Combo Option Select, Storyboard, hiệu ứng tự vẽ nét SVG, Auto-Fill & Modal 4 tab Chọn hình', async () => {
  await browser.click('.nav-tab[data-tab="studio"]');
  await browser.waitFor(() => document.querySelectorAll('#storyboardGrid .sb-card').length >= 4, { label: 'thẻ Storyboard' });

  // Kiểm tra 3 option select mặc định đúng khuyến nghị
  const defaults = await browser.evaluate(() => ({
    combo: document.querySelector('#stVisualCombo').value,
    layout: document.querySelector('#stLayoutMode').value,
    style: document.querySelector('#stVisualStyle').value,
  }));
  assert.deepEqual(defaults, { combo: 'auto-smart', layout: 'visual-focus', style: 'ink-watercolor' });

  // Kiểm tra hiệu ứng tự vẽ nét SVG (stroke-dashoffset thay đổi khi seek t từ 0.05 -> 2.0)
  const strokeAnim = await browser.evaluate(() => {
    const win = document.querySelector('#livePreviewFrame').contentWindow;
    win.__scene.seek(0.05);
    const p = win.document.querySelector('.scene-layer[data-slot="hook"] .sketch-svg path');
    if (!p) return { hasSvg: false };
    const d0 = Number(p.getAttribute('stroke-dashoffset'));
    win.__scene.seek(2.2);
    const d1 = Number(p.getAttribute('stroke-dashoffset'));
    return { hasSvg: true, d0, d1 };
  });
  assert.equal(strokeAnim.hasSvg, true);
  assert.ok(strokeAnim.d1 < strokeAnim.d0, `Kỳ vọng stroke-dashoffset giảm khi vẽ nét (${strokeAnim.d0} -> ${strokeAnim.d1})`);

  // Đổi nhanh Phong cách video (#stTemplate) -> Live Preview cập nhật ngay & DOM không trùng #timelineDock
  const dockCount = await browser.evaluate(() => document.querySelectorAll('#timelineDock').length);
  assert.equal(dockCount, 1, 'Chỉ được có duy nhất 1 #timelineDock trong DOM');

  await browser.select('#stTemplate', '006');
  await browser.waitFor(() => (document.querySelector('#toast')?.textContent || '').includes('phong cách video'), {
    label: 'Đổi nhanh #stTemplate cập nhật Live Preview tức thì',
  });
  await browser.select('#stTemplate', '011');

  // Đổi Bố cục 9:16 -> fullscreen-cinematic và kiểm tra Live Preview cập nhật ngay
  await browser.select('#stLayoutMode', 'fullscreen-cinematic');
  await browser.waitFor(() => {
    const win = document.querySelector('#livePreviewFrame')?.contentWindow;
    return win?.document?.querySelector('#root')?.classList?.contains('mode-fullscreen-cinematic');
  }, { label: 'Live Preview chuyển sang mode-fullscreen-cinematic' });

  // Trở về visual-focus và bấm "✨ Tự ghép minh hoạ cả tập" với combo whiteboard-sketch
  await browser.select('#stLayoutMode', 'visual-focus');
  await browser.select('#stVisualCombo', 'whiteboard-sketch');
  await browser.click('#btnAutoFillVisuals');
  await browser.waitFor(
    () => !document.querySelector('#btnAutoFillVisuals').disabled && document.querySelector('#storyboardGrid').textContent.includes('Coco SVG'),
    { label: 'Auto-fill whiteboard-sketch hoàn tất' },
  );

  // Mở Modal 4 tab Đổi hình cho cảnh Hook -> sinh tranh AI Sketch
  await browser.click('#storyboardGrid .btn-pick-visual[data-pick-slot="hook"]');
  await browser.waitFor(() => !document.querySelector('#visualModal').classList.contains('hidden'), { label: 'mở Modal chọn hình' });
  await browser.click('#vpTabs [data-vptab="ai"]');
  await browser.click('#btnRunAiSketch');
  await browser.waitFor(() => document.querySelector('#visualModal').classList.contains('hidden'), { label: 'đóng Modal sau khi sinh AI' });

  await browser.waitFor(() => {
    const win = document.querySelector('#livePreviewFrame')?.contentWindow;
    const img = win?.document?.querySelector('.scene-layer[data-slot="hook"] img.art-img');
    return !!(img && img.getAttribute('src')?.includes('./media/scene-hook.jpg'));
  }, { label: 'Live Preview hiển thị ảnh AI cục bộ ./media/scene-hook.jpg' });

  assert.deepEqual(browser.pageErrors, []);
  assert.deepEqual(browser.consoleErrors, []);
});

test('7. E2E Nâng cấp: Timeline Dock, Sửa trực tiếp 9:16, Workspace Kênh & BASA3D, và Modal Xuất CapCut', async () => {
  await browser.goto(base);
  await browser.waitFor(() => document.querySelectorAll('#tlTrackScenes .tl-block').length >= 4, {
    label: 'Timeline Dock hiển thị đầy đủ block cảnh',
  });
  await browser.waitFor(() => document.querySelectorAll('#tlTrackVoice .tl-voice-block').length >= 4, {
    label: 'Timeline Dock hiển thị đầy đủ block lời đọc',
  });

  // 1. Bấm Tự giãn chống chồng câu trên Timeline Dock
  await browser.click('#btnTlAutoFit');
  await browser.waitFor(() => (document.querySelector('#toast')?.textContent || '').includes('Timeline'), {
    label: 'Toast xác nhận đã tự giãn Timeline',
  });

  // 2. Bật chế độ Sửa trực tiếp trên khung Preview 9:16 -> sửa chữ inline
  await browser.click('#btnDirectEditToggle');
  await browser.waitFor(() => !document.querySelector('#directEditOverlay').classList.contains('hidden'), {
    label: 'Hiện lớp Sửa trực tiếp trên khung 9:16',
  });
  await browser.click('#deCaptionZone');
  await browser.waitFor(() => !document.querySelector('#deInlineEditor').classList.contains('hidden'), {
    label: 'Mở khung nhập text inline trên 9:16',
  });
  await browser.fill('#deInlineInput', 'Miếng trầu mở đầu câu chuyện nghìn năm!');
  await browser.click('#btnDeSaveText');
  await browser.waitFor(() => document.querySelector('#stHook').value.includes('nghìn năm'), {
    label: 'Chữ sửa trực tiếp trên 9:16 đồng bộ ngược vào form Hook',
  });
  await browser.click('#btnDirectEditToggle');

  // 3. Mở Modal Xuất CapCut -> xuất chế độ Bundle
  await browser.click('#btnExportCapCut');
  await browser.waitFor(() => !document.querySelector('#capcutModal').classList.contains('hidden'), {
    label: 'Mở Modal Xuất CapCut',
  });
  await browser.select('#ccMode', 'bundle');
  await browser.click('#btnCcRunExport');
  await browser.waitFor(() => (document.querySelector('#ccResultBox')?.textContent || '').includes('thành công'), {
    label: 'Xuất CapCut Bundle thành công',
  });
  await browser.click('#btnCloseCapCutModal');

  // 4. Chuyển Workspace sang riêng BASA3D -> tải đúng danh sách clip BASA3D + bộ lọc trạng thái đăng
  await browser.click('#workspaceSwitcher [data-ws="basa3d"]');
  await browser.waitFor(() => document.querySelectorAll('#chClipList [data-clip-id]').length >= 1, {
    label: 'Workspace riêng BASA3D tải được danh sách clip',
  });
  await browser.waitFor(() => {
    const win = document.querySelector('#livePreviewFrame')?.contentWindow;
    return !!(win && win.__scene && typeof win.__scene.seek === 'function');
  }, { label: 'Live Preview 9:16 chạy được scene clip BASA3D' });
  const basaUiState = await browser.evaluate(() => ({
    filterHidden: document.querySelector('#chFilterSelect').classList.contains('hidden'),
    pillCount: document.querySelectorAll('#chStatusFilters .status-pill').length,
    hasStatusSelect: !!document.querySelector('#clipPublishStatus'),
  }));
  assert.deepEqual(basaUiState, { filterHidden: true, pillCount: 5, hasStatusSelect: true });

  // Kiểm tra thao tác tick nhanh Đã đăng + chọn nền tảng TikTok + lưu ghi chú trên Web UI
  await browser.click('#clipPlatformChips [data-platform="tiktok"]');
  await browser.waitFor(
    () =>
      document.querySelector('#clipPublishStatus')?.value === 'published' &&
      document.querySelector('#clipPlatformChips [data-platform="tiktok"]')?.classList.contains('active'),
    { label: 'Tick TikTok tự động đánh dấu Đã đăng và bật chip active' },
  );
  await browser.fill('#clipPublishedNote', 'Đã đăng TikTok tối T5');
  await browser.click('#btnClipSavePubNote');
  await browser.waitFor(
    () => document.querySelector('#chPublishStats')?.textContent.includes('1 /'),
    { label: 'Thanh tiến độ cập nhật số video đã đăng' },
  );
  // Bỏ đánh dấu lại để không ảnh hưởng bước sau
  await browser.click('#btnClipQuickPublish');
  await browser.waitFor(
    () => document.querySelector('#clipPublishStatus')?.value === 'unpublished',
    { label: 'Bấm nút bỏ đánh dấu trả về Chưa đăng' },
  );

  // Chuyển sang Workspace Kênh khác -> tách riêng khỏi BASA3D
  await browser.click('#workspaceSwitcher [data-ws="channels"]');
  await browser.waitFor(() => !document.querySelector('#chFilterSelect').classList.contains('hidden'), {
    label: 'Workspace Kênh khác hiện bộ lọc kênh',
  });

  // Chuyển về lại Workspace 150 Sách
  await browser.click('#workspaceSwitcher [data-ws="books"]');
  await browser.waitFor(() => !document.querySelector('#wsEditorBooks').classList.contains('hidden'), {
    label: 'Quay lại Workspace 150 Sách mượt mà',
  });

  assert.deepEqual(browser.pageErrors, []);
  assert.deepEqual(browser.consoleErrors, []);
});

test('8. E2E Hybrid Editorial trên Web UI: Tự dựng Hybrid 1 chạm & sửa khuôn So sánh 2 vế trong Modal', async () => {
  await browser.click('#btnAutoHybrid');
  await browser.waitFor(
    () => !document.querySelector('#btnAutoHybrid').disabled && document.querySelector('#stVisualCombo').value === 'editorial-hybrid',
    { label: 'Bấm Tự dựng Hybrid chuyển sang combo editorial-hybrid' },
  );
  await browser.waitFor(
    () => document.querySelector('#storyboardGrid').textContent.includes('Trang trích dẫn'),
    { label: 'Storyboard hiển thị thẻ Khuôn Hybrid' },
  );

  // Mở Modal Đổi hình cho cảnh card-1 -> kiểm tra Tab Khuôn Hybrid đang mở -> sửa tiêu đề & lưu
  const targetSlot = await browser.evaluate(() => {
    const btn = document.querySelector('#storyboardGrid .btn-pick-visual[data-pick-slot="card-1"]')
      || document.querySelector('#storyboardGrid .btn-pick-visual');
    return btn?.dataset?.pickSlot || 'hook';
  });
  await browser.click(`#storyboardGrid .btn-pick-visual[data-pick-slot="${targetSlot}"]`);
  await browser.waitFor(() => !document.querySelector('#visualModal').classList.contains('hidden'), { label: 'Mở Modal Khuôn Hybrid' });
  await browser.click('#vpTabs [data-vptab="hybrid"]');
  await browser.select('#vpHybridKind', 'split-compare');
  await browser.fill('#hfTitle', 'So Sánh Nếp Xưa Và Nay');
  await browser.click('#btnApplyHybrid');
  await browser.waitFor(() => document.querySelector('#visualModal').classList.contains('hidden'), { label: 'Đóng Modal sau khi lưu Khuôn Hybrid' });

  await browser.waitFor(() => {
    const win = document.querySelector('#livePreviewFrame')?.contentWindow;
    return Boolean(win?.document?.querySelector('[data-archetype="split-compare"]'));
  }, { label: 'Live Preview 9:16 hiển thị khuôn split-compare vừa chỉnh' });

  assert.deepEqual(browser.pageErrors, []);
  assert.deepEqual(browser.consoleErrors, []);
});

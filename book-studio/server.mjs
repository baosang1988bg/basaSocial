// HTTP API + SSE + phục vụ Web UI & Video Preview/Render cho Book Studio.
// Zero-dependency (Node >= 20), chỉ lắng nghe 127.0.0.1.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  bus,
  getBooksDir,
  getOverview,
  getPlan,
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
} from '../books/store.mjs';
import { syncCatalog } from '../scripts/books-sync.mjs';
import {
  LUMREELS_DIR,
  STUDIO_TEMPLATES,
  STUDIO_MUSIC,
  STUDIO_VOICES,
  hasLocalVieNeu,
  episodeSceneDir,
  buildTimelinePlan,
  generateEpisodeSceneFiles,
  generateAudioPreview,
  renderWithLumReels,
} from './video-gen.mjs';
import { getPublicVoiceSettings, saveVoiceSettings } from './voice-config.mjs';
import {
  VISUAL_COMBOS,
  LAYOUT_MODES,
  VISUAL_STYLES,
  WIKIMEDIA_PRESETS,
  buildSceneSlots,
  buildAiPromptForScene,
  searchVisualLibrary,
  saveSceneVisualAsset,
  generateAiSketchAsset,
  autoFillEpisodeVisuals,
  sceneMediaDir,
} from './visual-sources.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WEB_DIR = path.join(HERE, 'web');
const ENGINE_DIR = path.join(LUMREELS_DIR, 'engine');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.mp4': 'video/mp4',
  '.wav': 'audio/wav',
};

function send(res, code, body) {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
}

function sendFile(res, filePath, { downloadName } = {}) {
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    return send(res, 404, { error: 'Không tìm thấy tệp' });
  }
  const headers = {
    'content-type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
    'cache-control': 'no-cache',
  };
  if (downloadName) {
    headers['content-disposition'] = `attachment; filename="${downloadName}"`;
  }
  res.writeHead(200, headers);
  fs.createReadStream(filePath).pipe(res);
}

function sendMediaWithRange(req, res, filePath, { contentType = 'video/mp4', missingMsg = 'Chưa có tệp media', downloadName } = {}) {
  if (!fs.existsSync(filePath)) return send(res, 404, { error: missingMsg });
  const stat = fs.statSync(filePath);
  const size = stat.size;
  const range = req.headers.range;
  const baseHeaders = {
    'content-type': contentType,
    'accept-ranges': 'bytes',
    'cache-control': 'no-store',
  };
  if (downloadName) {
    baseHeaders['content-disposition'] = `attachment; filename="${downloadName}"`;
  }
  if (range) {
    const m = range.match(/bytes=(\d*)-(\d*)/);
    const start = m && m[1] ? Number(m[1]) : 0;
    const end = m && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
    if (start >= size || start > end) {
      res.writeHead(416, { 'content-range': `bytes */${size}` });
      return res.end();
    }
    res.writeHead(206, {
      ...baseHeaders,
      'content-range': `bytes ${start}-${end}/${size}`,
      'content-length': end - start + 1,
    });
    fs.createReadStream(filePath, { start, end }).pipe(res);
  } else {
    res.writeHead(200, { ...baseHeaders, 'content-length': size });
    fs.createReadStream(filePath).pipe(res);
  }
}

async function readBody(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 5e6) throw new Error('Body quá lớn');
  }
  if (!raw.trim()) return {};
  try {
    return JSON.parse(raw);
  } catch {
    const err = new Error('JSON không hợp lệ');
    err.status = 400;
    throw err;
  }
}

export function createBookStudioServer({
  baseDir,
  syncImpl = syncCatalog,
  renderImpl = renderWithLumReels,
  audioPreviewImpl = generateAudioPreview,
  visualFetchImpl = fetch,
} = {}) {
  const dir = () => baseDir || getBooksDir();
  const renderJobs = new Map(); // epId -> { state, pct, logs, error, jobId, updatedAt }
  const routes = [];
  const route = (method, pattern, fn) =>
    routes.push({ method, re: new RegExp('^' + pattern.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$'), fn });

  function emitRender(epId, patch) {
    const prev = renderJobs.get(epId) || { epId, state: 'idle', pct: 0, logs: [], error: null, jobId: null };
    const next = { ...prev, ...patch, updatedAt: new Date().toISOString() };
    renderJobs.set(epId, next);
    bus.emit('render', next);
    return next;
  }

  route('GET', '/api/studio/options', (req, res) =>
    send(res, 200, {
      templates: STUDIO_TEMPLATES,
      music: STUDIO_MUSIC,
      voices: STUDIO_VOICES,
      visualCombos: VISUAL_COMBOS,
      layoutModes: LAYOUT_MODES,
      visualStyles: VISUAL_STYLES,
      wikimediaPresets: WIKIMEDIA_PRESETS,
      lumreelsInstalled: fs.existsSync(path.join(LUMREELS_DIR, 'cli.mjs')),
      vieneuInstalled: hasLocalVieNeu(),
      voiceSettings: getPublicVoiceSettings(dir()),
    }),
  );

  route('GET', '/api/voice-settings', (req, res) =>
    send(res, 200, {
      vieneuInstalled: hasLocalVieNeu(),
      ...getPublicVoiceSettings(dir()),
    }),
  );

  route('PUT', '/api/voice-settings', async (req, res) => {
    const body = await readBody(req);
    const saved = saveVoiceSettings(body, dir());
    send(res, 200, { vieneuInstalled: hasLocalVieNeu(), ...saved });
  });

  route('GET', '/api/overview', (req, res) => send(res, 200, getOverview(dir())));
  route('GET', '/api/plan', (req, res) => send(res, 200, getPlan(dir())));

  route('GET', '/api/books', (req, res, p, q) => {
    const items = listBooks(
      {
        q: q.get('q') || '',
        pillar: q.get('pillar') || 'all',
        phase: q.get('phase') || 'all',
        status: q.get('status') || 'all',
        rightsTier: q.get('rightsTier') || 'all',
        sort: q.get('sort') || 'priority',
      },
      dir(),
    );
    send(res, 200, { total: items.length, books: items });
  });

  route('GET', '/api/books/:id', (req, res, p) => {
    const detail = getBookDetail(p.id, dir());
    detail ? send(res, 200, detail) : send(res, 404, { error: 'Không tìm thấy sách' });
  });

  route('PATCH', '/api/books/:id', async (req, res, p) => {
    const body = await readBody(req);
    const updated = updateBook(p.id, body, dir());
    updated ? send(res, 200, updated) : send(res, 404, { error: 'Không tìm thấy sách' });
  });

  route('POST', '/api/books/:id/dossier/template', (req, res, p) => {
    const detail = getBookDetail(p.id, dir());
    if (!detail) return send(res, 404, { error: 'Không tìm thấy sách' });
    send(res, 200, { template: generateDossierTemplate(detail) });
  });

  route('PUT', '/api/books/:id/dossier', async (req, res, p) => {
    const body = await readBody(req);
    if (typeof body.content !== 'string') return send(res, 400, { error: 'Thiếu trường content (string)' });
    const updated = saveDossier(p.id, body.content, dir());
    updated ? send(res, 200, updated) : send(res, 404, { error: 'Không tìm thấy sách' });
  });

  route('POST', '/api/books/:id/episodes', async (req, res, p) => {
    const body = await readBody(req);
    try {
      const ep = addEpisode(p.id, body, dir());
      ep ? send(res, 201, ep) : send(res, 404, { error: 'Không tìm thấy sách' });
    } catch (err) {
      send(res, 400, { error: err.message });
    }
  });

  route('PATCH', '/api/books/:id/episodes/:epId', async (req, res, p) => {
    const body = await readBody(req);
    const ep = updateEpisode(p.id, p.epId, body, dir());
    ep ? send(res, 200, ep) : send(res, 404, { error: 'Không tìm thấy tập video' });
  });

  route('DELETE', '/api/books/:id/episodes/:epId', (req, res, p) => {
    const ok = deleteEpisode(p.id, p.epId, dir());
    ok ? send(res, 200, { ok: true }) : send(res, 404, { error: 'Không tìm thấy tập video' });
  });

  route('POST', '/api/books/:id/episodes/:epId/export', (req, res, p) => {
    const result = exportEpisodeToLumReels(p.id, p.epId, dir());
    result ? send(res, 200, result) : send(res, 404, { error: 'Không tìm thấy tập video' });
  });

  // --- SINH LIVE SCENE TỨC THÌ ĐỂ PREVIEW NGAY (< 50ms) ---
  route('POST', '/api/books/:id/episodes/:epId/scene', async (req, res, p) => {
    const body = await readBody(req);
    const detail = getBookDetail(p.id, dir());
    if (!detail) return send(res, 404, { error: 'Không tìm thấy sách' });
    let ep = detail.episodes.find((e) => e.id === p.epId);
    if (!ep) return send(res, 404, { error: 'Không tìm thấy tập video' });

    // Nếu người dùng vừa chỉnh kịch bản rồi bấm Xem trước ngay -> lưu luôn trước khi sinh cảnh
    const patch = {};
    for (const k of ['title', 'hook', 'script', 'quoteCard', 'cta', 'template', 'voice', 'music', 'formula', 'visualCombo', 'layoutMode', 'visualStyle']) {
      if (typeof body[k] === 'string') patch[k] = body[k];
    }
    if (Number.isFinite(body.durationS)) patch.durationS = Number(body.durationS);
    if (Object.keys(patch).length > 0) {
      ep = updateEpisode(p.id, p.epId, patch, dir()) || ep;
    }

    const { timeline, audioJson } = generateEpisodeSceneFiles({
      baseDir: dir(),
      book: detail,
      episode: ep,
      music: body.music,
      voice: body.voice,
    });
    const slots = buildSceneSlots(timeline).map((s) => ({
      ...s,
      suggestedPrompt: buildAiPromptForScene(detail, s.text, ep.visualStyle || 'ink-watercolor'),
      visual: (ep.visuals && ep.visuals[s.slot]) || null,
    }));
    send(res, 200, {
      ok: true,
      sceneUrl: `/api/books/${encodeURIComponent(p.id)}/episodes/${encodeURIComponent(p.epId)}/scene/index.html?v=${Date.now()}`,
      timeline,
      slots,
      audio: audioJson,
    });
  });

  // --- KHO MINH HOẠ: TÌM KIẾM, CHỌN / UPLOAD ẢNH, SINH AI SKETCH, TỰ GHÉP CẢ TẬP ---
  route('GET', '/api/visuals/search', async (req, res, p, q) => {
    try {
      const items = await searchVisualLibrary({
        source: q.get('source') || 'builtin',
        query: q.get('q') || '',
        category: q.get('category') || '',
        pillarId: q.get('pillar') || null,
        limit: Number(q.get('limit')) || 12,
        fetchImpl: visualFetchImpl,
      });
      send(res, 200, { total: items.length, items });
    } catch (err) {
      send(res, 502, { error: `Không tìm được hình ảnh: ${err.message}` });
    }
  });

  route('POST', '/api/books/:id/episodes/:epId/visuals/select', async (req, res, p) => {
    const body = await readBody(req);
    const detail = getBookDetail(p.id, dir());
    if (!detail) return send(res, 404, { error: 'Không tìm thấy sách' });
    let ep = detail.episodes.find((e) => e.id === p.epId);
    if (!ep) return send(res, 404, { error: 'Không tìm thấy tập video' });
    if (!body.slot || !body.asset) return send(res, 400, { error: 'Thiếu slot hoặc asset' });

    const savedVisual = await saveSceneVisualAsset({
      baseDir: dir(),
      bookId: p.id,
      epId: p.epId,
      slot: body.slot,
      asset: body.asset,
      fetchImpl: visualFetchImpl,
    });
    ep = updateEpisode(p.id, p.epId, { visuals: { [body.slot]: savedVisual } }, dir()) || ep;
    const { timeline } = generateEpisodeSceneFiles({ baseDir: dir(), book: detail, episode: ep });
    send(res, 200, {
      ok: true,
      slot: body.slot,
      visual: savedVisual,
      episode: ep,
      sceneUrl: `/api/books/${encodeURIComponent(p.id)}/episodes/${encodeURIComponent(p.epId)}/scene/index.html?v=${Date.now()}`,
      slots: buildSceneSlots(timeline).map((s) => ({
        ...s,
        suggestedPrompt: buildAiPromptForScene(detail, s.text, ep.visualStyle || 'ink-watercolor'),
        visual: (ep.visuals && ep.visuals[s.slot]) || null,
      })),
    });
  });

  route('POST', '/api/books/:id/episodes/:epId/visuals/generate-ai', async (req, res, p) => {
    const body = await readBody(req);
    const detail = getBookDetail(p.id, dir());
    if (!detail) return send(res, 404, { error: 'Không tìm thấy sách' });
    let ep = detail.episodes.find((e) => e.id === p.epId);
    if (!ep) return send(res, 404, { error: 'Không tìm thấy tập video' });
    const slot = body.slot || 'hook';
    const style = body.style || ep.visualStyle || 'ink-watercolor';
    const prompt = body.prompt || buildAiPromptForScene(detail, ep.hook || ep.title, style);

    const savedVisual = await generateAiSketchAsset({
      baseDir: dir(),
      bookId: p.id,
      epId: p.epId,
      slot,
      prompt,
      style,
      provider: body.provider || 'auto',
      seed: Number(body.seed) || Math.floor(Math.random() * 9999),
      fetchImpl: visualFetchImpl,
    });
    ep = updateEpisode(p.id, p.epId, { visuals: { [slot]: savedVisual }, visualStyle: style }, dir()) || ep;
    const { timeline } = generateEpisodeSceneFiles({ baseDir: dir(), book: detail, episode: ep });
    send(res, 200, {
      ok: true,
      slot,
      visual: savedVisual,
      episode: ep,
      sceneUrl: `/api/books/${encodeURIComponent(p.id)}/episodes/${encodeURIComponent(p.epId)}/scene/index.html?v=${Date.now()}`,
      slots: buildSceneSlots(timeline).map((s) => ({
        ...s,
        suggestedPrompt: buildAiPromptForScene(detail, s.text, ep.visualStyle || 'ink-watercolor'),
        visual: (ep.visuals && ep.visuals[s.slot]) || null,
      })),
    });
  });

  route('POST', '/api/books/:id/episodes/:epId/visuals/auto-fill', async (req, res, p) => {
    const body = await readBody(req);
    const detail = getBookDetail(p.id, dir());
    if (!detail) return send(res, 404, { error: 'Không tìm thấy sách' });
    let ep = detail.episodes.find((e) => e.id === p.epId);
    if (!ep) return send(res, 404, { error: 'Không tìm thấy tập video' });

    const combo = body.visualCombo || ep.visualCombo || 'auto-smart';
    const layoutMode = body.layoutMode || ep.layoutMode || 'visual-focus';
    const style = body.visualStyle || ep.visualStyle || 'ink-watercolor';
    const timeline = buildTimelinePlan(detail, ep);

    const visuals = await autoFillEpisodeVisuals({
      baseDir: dir(),
      book: detail,
      episode: ep,
      timeline,
      combo,
      style,
      fetchImpl: visualFetchImpl,
    });
    ep = updateEpisode(p.id, p.epId, { visualCombo: combo, layoutMode, visualStyle: style, visuals }, dir()) || ep;
    generateEpisodeSceneFiles({ baseDir: dir(), book: detail, episode: ep });
    send(res, 200, {
      ok: true,
      visualCombo: combo,
      layoutMode,
      visualStyle: style,
      episode: ep,
      sceneUrl: `/api/books/${encodeURIComponent(p.id)}/episodes/${encodeURIComponent(p.epId)}/scene/index.html?v=${Date.now()}`,
      slots: buildSceneSlots(timeline).map((s) => ({
        ...s,
        suggestedPrompt: buildAiPromptForScene(detail, s.text, style),
        visual: (ep.visuals && ep.visuals[s.slot]) || null,
      })),
    });
  });

  // --- PHỤC VỤ ẢNH/SVG CỤC BỘ TRONG scene/media/ CHO LIVE PREVIEW IFRAME ---
  route('GET', '/api/books/:id/episodes/:epId/scene/media/:file', (req, res, p) => {
    const mediaRoot = sceneMediaDir(dir(), p.id, p.epId);
    const target = path.normalize(path.join(mediaRoot, p.file));
    if (!target.startsWith(mediaRoot)) return send(res, 403, { error: 'Forbidden' });
    sendFile(res, target);
  });

  // --- PHỤC VỤ LIVE SCENE HTML ---
  route('GET', '/api/books/:id/episodes/:epId/scene/index.html', (req, res, p) => {
    const detail = getBookDetail(p.id, dir());
    if (!detail) return send(res, 404, { error: 'Không tìm thấy sách' });
    const ep = detail.episodes.find((e) => e.id === p.epId);
    if (!ep) return send(res, 404, { error: 'Không tìm thấy tập video' });

    const sceneHtml = path.join(episodeSceneDir(dir(), p.id, p.epId), 'scene', 'index.html');
    if (!fs.existsSync(sceneHtml)) {
      generateEpisodeSceneFiles({ baseDir: dir(), book: detail, episode: ep });
    }
    sendFile(res, sceneHtml);
  });

  // --- PHỤC VỤ RUNTIME LUMREELS (fonts, gsap, scene.js) CHO IFRAME LIVE PREVIEW ---
  route('GET', '/api/books/:id/episodes/:epId/scene/lib/:sub1', (req, res, p) => {
    const target = path.normalize(path.join(ENGINE_DIR, p.sub1));
    if (!target.startsWith(ENGINE_DIR)) return send(res, 403, { error: 'Forbidden' });
    sendFile(res, target);
  });
  route('GET', '/api/books/:id/episodes/:epId/scene/lib/:sub1/:sub2', (req, res, p) => {
    const target = path.normalize(path.join(ENGINE_DIR, p.sub1, p.sub2));
    if (!target.startsWith(ENGINE_DIR)) return send(res, 403, { error: 'Forbidden' });
    sendFile(res, target);
  });
  route('GET', '/api/books/:id/episodes/:epId/scene/lib/:sub1/:sub2/:sub3', (req, res, p) => {
    const target = path.normalize(path.join(ENGINE_DIR, p.sub1, p.sub2, p.sub3));
    if (!target.startsWith(ENGINE_DIR)) return send(res, 403, { error: 'Forbidden' });
    sendFile(res, target);
  });

  // --- GEN VIDEO MP4 THẬT BẰNG LUMREELS (CHẠY NỀN + STREAM TIẾN TRÌNH QUA SSE) ---
  route('POST', '/api/books/:id/episodes/:epId/render', async (req, res, p) => {
    const body = await readBody(req);
    const detail = getBookDetail(p.id, dir());
    if (!detail) return send(res, 404, { error: 'Không tìm thấy sách' });
    let ep = detail.episodes.find((e) => e.id === p.epId);
    if (!ep) return send(res, 404, { error: 'Không tìm thấy tập video' });

    const current = renderJobs.get(p.epId);
    if (current && current.state === 'running') {
      return send(res, 409, { error: 'Tập này đang được render, vui lòng chờ hoàn tất.', job: current });
    }

    // Lưu nhanh kịch bản nếu gửi kèm
    const patch = {};
    for (const k of ['title', 'hook', 'script', 'quoteCard', 'cta', 'template', 'voice', 'music', 'formula', 'visualCombo', 'layoutMode', 'visualStyle']) {
      if (typeof body[k] === 'string') patch[k] = body[k];
    }
    if (Number.isFinite(body.durationS)) patch.durationS = Number(body.durationS);
    if (Object.keys(patch).length > 0) {
      ep = updateEpisode(p.id, p.epId, patch, dir()) || ep;
    }

    const quality = body.quality || 'draft';
    const initial = emitRender(p.epId, {
      bookId: p.id,
      state: 'running',
      pct: 5,
      logs: [`Bắt đầu Gen Video MP4 (${quality}) cho "${ep.title}"...`],
      error: null,
    });

    // Chạy bất đồng bộ và báo kết quả qua SSE
    (async () => {
      try {
        const result = await renderImpl({
          baseDir: dir(),
          book: detail,
          episode: ep,
          quality,
          music: body.music || ep.music,
          voice: body.voice || ep.voice,
          onProgress: ({ msg, pct }) => {
            const cur = renderJobs.get(p.epId);
            const logs = [...(cur?.logs || []), msg].slice(-40);
            emitRender(p.epId, { pct: pct ?? cur?.pct ?? 50, logs });
          },
        });
        updateEpisode(p.id, p.epId, { status: 'rendered', lumreelsJobId: result.jobId || ep.lumreelsJobId || '' }, dir());
        emitRender(p.epId, {
          state: 'done',
          pct: 100,
          jobId: result.jobId || null,
          mp4Url: `/api/books/${encodeURIComponent(p.id)}/episodes/${encodeURIComponent(p.epId)}/media/mp4?v=${Date.now()}`,
          previewUrl: result.previewPath
            ? `/api/books/${encodeURIComponent(p.id)}/episodes/${encodeURIComponent(p.epId)}/media/preview.jpg?v=${Date.now()}`
            : null,
        });
      } catch (err) {
        const cur = renderJobs.get(p.epId);
        const logs = [...(cur?.logs || []), `❌ Lỗi: ${err.message}`].slice(-40);
        emitRender(p.epId, { state: 'error', error: err.message, logs });
      }
    })();

    send(res, 202, initial);
  });

  route('GET', '/api/render-jobs/:epId', (req, res, p) => {
    const job = renderJobs.get(p.epId) || { epId: p.epId, state: 'idle', pct: 0, logs: [], error: null };
    send(res, 200, job);
  });

  // --- TẠO TIẾNG PREVIEW (GIỌNG ĐỌC + NHẠC NỀN + SFX) ĐỂ NGHE NGAY TRONG LIVE PREVIEW ---
  route('POST', '/api/books/:id/episodes/:epId/audio-preview', async (req, res, p) => {
    const body = await readBody(req);
    const detail = getBookDetail(p.id, dir());
    if (!detail) return send(res, 404, { error: 'Không tìm thấy sách' });
    let ep = detail.episodes.find((e) => e.id === p.epId);
    if (!ep) return send(res, 404, { error: 'Không tìm thấy tập video' });

    const patch = {};
    for (const k of ['title', 'hook', 'script', 'quoteCard', 'cta', 'template', 'voice', 'music', 'formula']) {
      if (typeof body[k] === 'string') patch[k] = body[k];
    }
    if (Number.isFinite(body.durationS)) patch.durationS = Number(body.durationS);
    if (Object.keys(patch).length > 0) {
      ep = updateEpisode(p.id, p.epId, patch, dir()) || ep;
    }

    try {
      const result = await audioPreviewImpl({
        baseDir: dir(),
        book: detail,
        episode: ep,
        music: body.music || ep.music,
        voice: body.voice || ep.voice,
        force: Boolean(body.force),
      });
      send(res, 200, {
        ok: true,
        cached: Boolean(result.cached),
        durationS: result.durationS,
        speaker: result.speaker,
        music: result.music,
        warnings: result.warnings || [],
        voice: result.voice || [],
        audioUrl: `/api/books/${encodeURIComponent(p.id)}/episodes/${encodeURIComponent(p.epId)}/media/audio.wav?h=${encodeURIComponent(result.hash || Date.now())}`,
      });
    } catch (err) {
      send(res, 500, { error: `Không tạo được tiếng preview: ${err.message}` });
    }
  });

  // --- PHỤC VỤ FILE MP4, AUDIO PREVIEW (CÓ RANGE REQUEST) & ẢNH LƯỚI 16 KHUNG HÌNH ---
  route('GET', '/api/books/:id/episodes/:epId/media/mp4', (req, res, p, q) => {
    const mp4 = path.join(episodeSceneDir(dir(), p.id, p.epId), 'out.mp4');
    const dl = q.get('download') === '1' ? `${p.id}-${p.epId}.mp4` : undefined;
    sendMediaWithRange(req, res, mp4, {
      contentType: 'video/mp4',
      missingMsg: 'Chưa có file MP4 — hãy bấm Gen Video MP4 trước.',
      downloadName: dl,
    });
  });

  route('GET', '/api/books/:id/episodes/:epId/media/audio.wav', (req, res, p) => {
    const wav = path.join(episodeSceneDir(dir(), p.id, p.epId), 'preview-audio.wav');
    sendMediaWithRange(req, res, wav, {
      contentType: 'audio/wav',
      missingMsg: 'Chưa tạo tiếng preview — hãy bấm Xem trước ngay hoặc Tạo tiếng Preview.',
    });
  });

  route('GET', '/api/books/:id/episodes/:epId/media/preview.jpg', (req, res, p) => {
    const img = path.join(episodeSceneDir(dir(), p.id, p.epId), 'preview.jpg');
    sendFile(res, img);
  });

  route('GET', '/api/episodes', (req, res, p, q) => {
    const items = listEpisodes(
      {
        status: q.get('status') || 'all',
        pillar: q.get('pillar') || 'all',
        q: q.get('q') || '',
      },
      dir(),
    );
    send(res, 200, { total: items.length, episodes: items });
  });

  route('GET', '/api/updates', (req, res) => send(res, 200, { updates: listUpdates(dir()) }));

  route('POST', '/api/updates', async (req, res) => {
    const body = await readBody(req);
    try {
      const item = addUpdate(body, dir());
      send(res, 201, item);
    } catch (err) {
      send(res, 400, { error: err.message });
    }
  });

  route('POST', '/api/catalog/sync', async (req, res) => {
    try {
      const r = await syncImpl({ baseDir: dir() });
      send(res, 200, r);
    } catch (err) {
      send(res, 502, { error: err.message });
    }
  });

  route('GET', '/api/events', (req, res) => {
    res.writeHead(200, {
      'content-type': 'text/event-stream',
      'cache-control': 'no-store',
      connection: 'keep-alive',
    });
    res.write('retry: 2000\n\n');
    const onChange = (payload) => res.write(`event: change\ndata: ${JSON.stringify(payload)}\n\n`);
    const onRender = (payload) => res.write(`event: render\ndata: ${JSON.stringify(payload)}\n\n`);
    bus.on('change', onChange);
    bus.on('render', onRender);
    const ping = setInterval(() => res.write(': ping\n\n'), 20000);
    req.on('close', () => {
      clearInterval(ping);
      bus.off('change', onChange);
      bus.off('render', onRender);
    });
  });

  function serveStatic(req, res, pathname) {
    if (!fs.existsSync(WEB_DIR)) {
      return send(res, 404, { error: 'Chưa có thư mục book-studio/web' });
    }
    const clean = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    let target = path.normalize(path.join(WEB_DIR, clean));
    if (!target.startsWith(WEB_DIR) || !fs.existsSync(target) || fs.statSync(target).isDirectory()) {
      target = path.join(WEB_DIR, 'index.html');
    }
    if (!fs.existsSync(target)) {
      return send(res, 404, { error: 'Not found' });
    }
    sendFile(res, target);
  }

  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    const origin = req.headers.origin;
    if (origin && !/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(origin)) {
      return send(res, 403, { error: 'Origin không được phép' });
    }

    if (url.pathname.startsWith('/api/')) {
      for (const r of routes) {
        if (r.method !== req.method) continue;
        const m = url.pathname.match(r.re);
        if (!m) continue;
        try {
          await r.fn(req, res, m.groups || {}, url.searchParams);
        } catch (err) {
          send(res, err.status || 500, { error: err.message || 'Lỗi máy chủ' });
        }
        return;
      }
      return send(res, 404, { error: 'API không tồn tại' });
    }

    serveStatic(req, res, url.pathname);
  });
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isCli) {
  const port = Number(process.env.BOOK_STUDIO_PORT) || 7799;
  const server = createBookStudioServer();
  server.listen(port, '127.0.0.1', () => {
    console.log(`📚 Book Studio Web UI đang chạy tại http://127.0.0.1:${port}`);
  });
}

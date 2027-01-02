// HTTP API + SSE + phục vụ Web UI & Video Preview/Render cho Book Studio.
// Zero-dependency (Node >= 20), chỉ lắng nghe 127.0.0.1.
import http from 'node:http';
import net from 'node:net';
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
  autoFitTimelineToVoice,
  normalizeCrop,
  normalizeCaptionLayout,
  generateEpisodeSceneFiles,
  generateAudioPreview,
  renderWithLumReels,
} from './video-gen.mjs';
import { getPublicVoiceSettings, saveVoiceSettings } from './voice-config.mjs';
import {
  CLIP_PUBLISH_STATUSES,
  listChannels,
  listChannelClips,
  getClipDetail,
  resolveClipFile,
  updateClipStatus,
  updateClipAudio,
  autoFitClipAudio,
  updateClipScene,
  syncClip,
  generateClipAudioPreview,
  renderClipWithLumReels,
} from './channels-store.mjs';
import {
  getCapCutStatus,
  saveCapCutSettings,
  exportToCapCut,
} from './capcut-export.mjs';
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
import {
  HYBRID_ARCHETYPES_META,
  listEpisodeMediaFiles,
  buildHybridEpisodePlan,
} from './hybrid-director.mjs';
import {
  listRealVideos,
  getRealVideoDetail,
  createRealVideoProject,
  updateRealVideoProject,
  deleteRealVideoProject,
  saveRealVideoRawBuffer,
  deleteRealVideoRawFile,
  resolveRealVideoRawFile,
  resolveRealVideoOutputFile,
  fillDemoClipsIntoProject,
  renderRealVideoProject,
} from './real-video-store.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..');
const WEB_DIR = path.join(HERE, 'web');
const GUIDE_ASSETS_DIR = path.join(REPO_ROOT, 'docs', 'guide-assets');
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
  '.mov': 'video/quicktime',
  '.m4v': 'video/x-m4v',
  '.webm': 'video/webm',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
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

async function readRawBuffer(req, maxBytes = 350 * 1024 * 1024) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > maxBytes) {
      const err = new Error('Tệp tải lên vượt quá giới hạn 350MB');
      err.status = 413;
      throw err;
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

export function createBookStudioServer({
  baseDir,
  channelsOpts = {},
  realVideoOpts = {},
  capcutDraftsDir,
  syncImpl = syncCatalog,
  renderImpl = renderWithLumReels,
  audioPreviewImpl = generateAudioPreview,
  clipRenderImpl = renderClipWithLumReels,
  clipAudioImpl = generateClipAudioPreview,
  realRenderImpl = renderRealVideoProject,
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
      clipPublishStatuses: CLIP_PUBLISH_STATUSES,
      hybridArchetypes: HYBRID_ARCHETYPES_META,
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

  route('GET', '/api/voice-settings/basatts-health', async (req, res, p, q) => {
    const saved = getPublicVoiceSettings(dir());
    const host = String(q.get('host') || saved.basattsHostUrl || 'http://localhost:7860').trim().replace(/\/+$/, '');
    try {
      const r = await fetch(`${host}/health`, { signal: AbortSignal.timeout(3000) });
      if (!r.ok) return send(res, 200, { online: false, host, status: r.status, voices: [] });
      const data = await r.json().catch(() => ({}));
      const voices = Array.isArray(data.voices) ? data.voices : [];
      send(res, 200, { online: true, host, voices });
    } catch (err) {
      send(res, 200, { online: false, host, error: err.message, voices: [] });
    }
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
    if ('timelineOverrides' in body) patch.timelineOverrides = body.timelineOverrides;
    if ('captionLayout' in body) patch.captionLayout = body.captionLayout;
    if ('storyboard' in body) patch.storyboard = Array.isArray(body.storyboard) ? body.storyboard : null;
    if (body.visuals && typeof body.visuals === 'object') patch.visuals = body.visuals;
    if (Object.keys(patch).length > 0) {
      ep = updateEpisode(p.id, p.epId, patch, dir()) || ep;
    }

    const { dir: epDir, timeline, audioJson } = generateEpisodeSceneFiles({
      baseDir: dir(),
      book: detail,
      episode: ep,
      music: body.music,
      voice: body.voice,
    });
    let audioMeta = null;
    try {
      const mp = path.join(epDir, 'preview-audio.meta.json');
      if (fs.existsSync(mp)) audioMeta = JSON.parse(fs.readFileSync(mp, 'utf8'));
    } catch {}
    const sbMap = Object.fromEntries((Array.isArray(ep.storyboard) ? ep.storyboard : []).map((b) => [b.slot, b]));
    const slots = buildSceneSlots(timeline).map((s) => ({
      ...s,
      badgeLabel: sbMap[s.slot]?.badgeLabel || ep.visuals?.[s.slot]?.badgeLabel || '',
      suggestedPrompt: buildAiPromptForScene(detail, s.text, ep.visualStyle || 'ink-watercolor'),
      visual: (ep.visuals && ep.visuals[s.slot]) || sbMap[s.slot]?.visual || null,
      crop: normalizeCrop(ep.visuals?.[s.slot]?.crop),
    }));
    send(res, 200, {
      ok: true,
      sceneUrl: `/api/books/${encodeURIComponent(p.id)}/episodes/${encodeURIComponent(p.epId)}/scene/index.html?v=${Date.now()}`,
      timeline,
      slots,
      hasStoryboard: Boolean(Array.isArray(ep.storyboard) && ep.storyboard.length),
      mediaFiles: listEpisodeMediaFiles(dir(), p.id, p.epId),
      captionLayout: normalizeCaptionLayout(ep.captionLayout),
      audio: audioJson,
      audioMeta,
    });
  });

  // --- TỰ GIÃN TIMELINE CHỐNG CHỒNG CÂU THEO ĐỘ DÀI GIỌNG TTS THỰC TẾ ---
  route('POST', '/api/books/:id/episodes/:epId/timeline/autofit', async (req, res, p) => {
    const body = await readBody(req);
    const detail = getBookDetail(p.id, dir());
    if (!detail) return send(res, 404, { error: 'Không tìm thấy sách' });
    let ep = detail.episodes.find((e) => e.id === p.epId);
    if (!ep) return send(res, 404, { error: 'Không tìm thấy tập video' });

    const epDir = episodeSceneDir(dir(), p.id, p.epId);
    let voiceMeta = Array.isArray(body.voiceMeta) ? body.voiceMeta : [];
    if (!voiceMeta.length) {
      try {
        const mp = path.join(epDir, 'preview-audio.meta.json');
        if (fs.existsSync(mp)) {
          const parsed = JSON.parse(fs.readFileSync(mp, 'utf8'));
          if (Array.isArray(parsed.voice)) voiceMeta = parsed.voice;
        }
      } catch {}
    }

    const fit = autoFitTimelineToVoice(detail, ep, voiceMeta);
    ep = updateEpisode(p.id, p.epId, { durationS: fit.durationS, timelineOverrides: fit.timelineOverrides }, dir()) || ep;
    const { timeline, audioJson } = generateEpisodeSceneFiles({ baseDir: dir(), book: detail, episode: ep });
    const slots = buildSceneSlots(timeline).map((s) => ({
      ...s,
      suggestedPrompt: buildAiPromptForScene(detail, s.text, ep.visualStyle || 'ink-watercolor'),
      visual: (ep.visuals && ep.visuals[s.slot]) || null,
      crop: normalizeCrop(ep.visuals?.[s.slot]?.crop),
    }));
    send(res, 200, {
      ok: true,
      episode: ep,
      timeline,
      slots,
      audio: audioJson,
      sceneUrl: `/api/books/${encodeURIComponent(p.id)}/episodes/${encodeURIComponent(p.epId)}/scene/index.html?v=${Date.now()}`,
    });
  });

  // --- CẬP NHẬT PAN/ZOOM CROP CHO TỪNG CẢNH HOẶC VỊ TRÍ PHỤ ĐỀ (WYSIWYG) ---
  route('PATCH', '/api/books/:id/episodes/:epId/visuals/:slot/crop', async (req, res, p) => {
    const body = await readBody(req);
    const detail = getBookDetail(p.id, dir());
    if (!detail) return send(res, 404, { error: 'Không tìm thấy sách' });
    let ep = detail.episodes.find((e) => e.id === p.epId);
    if (!ep) return send(res, 404, { error: 'Không tìm thấy tập video' });

    const crop = normalizeCrop(body.crop || body);
    const patch = { visuals: { [p.slot]: { crop } } };
    if (body.captionLayout) patch.captionLayout = normalizeCaptionLayout(body.captionLayout);
    ep = updateEpisode(p.id, p.epId, patch, dir()) || ep;
    const { timeline } = generateEpisodeSceneFiles({ baseDir: dir(), book: detail, episode: ep });
    send(res, 200, {
      ok: true,
      slot: p.slot,
      crop,
      captionLayout: normalizeCaptionLayout(ep.captionLayout),
      episode: ep,
      timeline,
      sceneUrl: `/api/books/${encodeURIComponent(p.id)}/episodes/${encodeURIComponent(p.epId)}/scene/index.html?v=${Date.now()}`,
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
    const epPatch = { visuals: { [body.slot]: savedVisual } };
    if (Array.isArray(ep.storyboard) && ep.storyboard.length) {
      epPatch.storyboard = ep.storyboard.map((b) =>
        b.slot === body.slot
          ? {
              ...b,
              ...(body.badgeLabel !== undefined ? { badgeLabel: String(body.badgeLabel).trim() } : {}),
              visual: savedVisual,
            }
          : b,
      );
    }
    ep = updateEpisode(p.id, p.epId, epPatch, dir()) || ep;
    const { timeline } = generateEpisodeSceneFiles({ baseDir: dir(), book: detail, episode: ep });
    send(res, 200, {
      ok: true,
      slot: body.slot,
      visual: savedVisual,
      episode: ep,
      mediaFiles: listEpisodeMediaFiles(dir(), p.id, p.epId),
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
    if (body.callout) savedVisual.callout = String(body.callout).trim();
    if (body.paperFilter !== false) savedVisual.paperFilter = true;
    const epPatch = { visuals: { [slot]: savedVisual }, visualStyle: style };
    if (Array.isArray(ep.storyboard) && ep.storyboard.length) {
      epPatch.storyboard = ep.storyboard.map((b) => (b.slot === slot ? { ...b, visual: savedVisual } : b));
    }
    ep = updateEpisode(p.id, p.epId, epPatch, dir()) || ep;
    const { timeline } = generateEpisodeSceneFiles({ baseDir: dir(), book: detail, episode: ep });
    send(res, 200, {
      ok: true,
      slot,
      visual: savedVisual,
      episode: ep,
      mediaFiles: listEpisodeMediaFiles(dir(), p.id, p.epId),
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

    const combo = body.visualCombo || ep.visualCombo || 'editorial-hybrid';
    const layoutMode = body.layoutMode || ep.layoutMode || 'visual-focus';
    const style = body.visualStyle || ep.visualStyle || 'ink-watercolor';

    let visuals;
    if (combo === 'editorial-hybrid') {
      const plan = buildHybridEpisodePlan({ baseDir: dir(), book: detail, episode: ep, style });
      visuals = plan.visuals;
      ep = updateEpisode(p.id, p.epId, { visualCombo: combo, layoutMode, visualStyle: style, visuals, storyboard: plan.storyboard, timelineOverrides: null }, dir()) || ep;
    } else {
      const timeline = buildTimelinePlan(detail, ep);
      visuals = await autoFillEpisodeVisuals({
        baseDir: dir(),
        book: detail,
        episode: ep,
        timeline,
        combo,
        style,
        fetchImpl: visualFetchImpl,
      });
      ep = updateEpisode(p.id, p.epId, { visualCombo: combo, layoutMode, visualStyle: style, visuals }, dir()) || ep;
    }
    const { timeline } = generateEpisodeSceneFiles({ baseDir: dir(), book: detail, episode: ep });
    send(res, 200, {
      ok: true,
      visualCombo: combo,
      layoutMode,
      visualStyle: style,
      episode: ep,
      hasStoryboard: Boolean(Array.isArray(ep.storyboard) && ep.storyboard.length),
      mediaFiles: listEpisodeMediaFiles(dir(), p.id, p.epId),
      sceneUrl: `/api/books/${encodeURIComponent(p.id)}/episodes/${encodeURIComponent(p.epId)}/scene/index.html?v=${Date.now()}`,
      slots: buildSceneSlots(timeline).map((s) => ({
        ...s,
        suggestedPrompt: buildAiPromptForScene(detail, s.text, style),
        visual: (ep.visuals && ep.visuals[s.slot]) || null,
      })),
    });
  });

  route('GET', '/api/books/:id/episodes/:epId/media/list', (req, res, p) => {
    const files = listEpisodeMediaFiles(dir(), p.id, p.epId);
    send(res, 200, { total: files.length, files });
  });

  route('POST', '/api/books/:id/episodes/:epId/storyboard/reset', (req, res, p) => {
    const detail = getBookDetail(p.id, dir());
    if (!detail) return send(res, 404, { error: 'Không tìm thấy sách' });
    let ep = detail.episodes.find((e) => e.id === p.epId);
    if (!ep) return send(res, 404, { error: 'Không tìm thấy tập video' });
    ep = updateEpisode(p.id, p.epId, { storyboard: null, timelineOverrides: null }, dir()) || ep;
    const { timeline } = generateEpisodeSceneFiles({ baseDir: dir(), book: detail, episode: ep });
    send(res, 200, {
      ok: true,
      episode: ep,
      hasStoryboard: false,
      sceneUrl: `/api/books/${encodeURIComponent(p.id)}/episodes/${encodeURIComponent(p.epId)}/scene/index.html?v=${Date.now()}`,
      slots: buildSceneSlots(timeline).map((s) => ({
        ...s,
        suggestedPrompt: buildAiPromptForScene(detail, s.text, ep.visualStyle || 'ink-watercolor'),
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

  // ==================== ĐA KÊNH & BASA3D (channels/ + clips/ + lumreels/jobs/) ====================
  route('GET', '/api/channels', (req, res) => {
    send(res, 200, listChannels(channelsOpts));
  });

  route('GET', '/api/channels/clips', (req, res, p, q) => {
    const clips = listChannelClips(
      {
        channel: q.get('channel') || 'all',
        excludeChannel: q.get('excludeChannel') || '',
        publishStatus: q.get('publishStatus') || 'all',
        q: q.get('q') || '',
      },
      channelsOpts,
    );
    send(res, 200, { total: clips.length, clips });
  });

  route('GET', '/api/clips/:jobId', (req, res, p) => {
    const detail = getClipDetail(p.jobId, channelsOpts);
    if (!detail) return send(res, 404, { error: 'Không tìm thấy clip' });
    const enc = encodeURIComponent(detail.id);
    send(res, 200, {
      ...detail,
      sceneUrl: `/api/clips/${enc}/scene/index.html?v=${Date.now()}`,
      mp4Url: detail.hasMp4 ? `/api/clips/${enc}/media/mp4?v=${Date.now()}` : null,
      previewUrl: detail.hasPreview ? `/api/clips/${enc}/media/preview.jpg?v=${Date.now()}` : null,
      audioUrl: detail.hasAudioPreview ? `/api/clips/${enc}/media/audio.wav?v=${Date.now()}` : null,
    });
  });

  route('GET', '/api/clips/:jobId/scene/index.html', (req, res, p) => {
    const file = resolveClipFile(p.jobId, path.join('scene', 'index.html'), channelsOpts);
    if (!file) return send(res, 404, { error: 'Không tìm thấy scene/index.html của clip' });
    sendFile(res, file);
  });

  route('GET', '/api/clips/:jobId/scene/media/:file', (req, res, p) => {
    const file = resolveClipFile(p.jobId, path.join('scene', 'media', p.file), channelsOpts);
    if (!file) return send(res, 404, { error: 'Không tìm thấy tệp media' });
    sendFile(res, file);
  });

  route('GET', '/api/clips/:jobId/scene/lib/:sub1', (req, res, p) => {
    const target = path.normalize(path.join(ENGINE_DIR, p.sub1));
    if (!target.startsWith(ENGINE_DIR)) return send(res, 403, { error: 'Forbidden' });
    sendFile(res, target);
  });
  route('GET', '/api/clips/:jobId/scene/lib/:sub1/:sub2', (req, res, p) => {
    const target = path.normalize(path.join(ENGINE_DIR, p.sub1, p.sub2));
    if (!target.startsWith(ENGINE_DIR)) return send(res, 403, { error: 'Forbidden' });
    sendFile(res, target);
  });
  route('GET', '/api/clips/:jobId/scene/lib/:sub1/:sub2/:sub3', (req, res, p) => {
    const target = path.normalize(path.join(ENGINE_DIR, p.sub1, p.sub2, p.sub3));
    if (!target.startsWith(ENGINE_DIR)) return send(res, 403, { error: 'Forbidden' });
    sendFile(res, target);
  });

  route('PATCH', '/api/clips/:jobId/status', async (req, res, p) => {
    const body = await readBody(req);
    const hasRichPatch =
      body &&
      (body.publishedPlatforms !== undefined ||
        body.publishedNote !== undefined ||
        body.publishedAt !== undefined ||
        body.clearPlatforms !== undefined);
    const updated = updateClipStatus(p.jobId, hasRichPatch ? body : body.publishStatus, channelsOpts);
    if (!updated) return send(res, 404, { error: 'Không tìm thấy clip' });
    send(res, 200, { ok: true, clip: updated });
  });

  route('PATCH', '/api/clips/:jobId/audio', async (req, res, p) => {
    const body = await readBody(req);
    const updated = updateClipAudio(p.jobId, body, channelsOpts);
    if (!updated) return send(res, 404, { error: 'Không tìm thấy clip' });
    send(res, 200, { ok: true, clip: updated });
  });

  route('POST', '/api/clips/:jobId/audio/autofit', (req, res, p) => {
    const updated = autoFitClipAudio(p.jobId, channelsOpts);
    if (!updated) return send(res, 404, { error: 'Không tìm thấy clip' });
    send(res, 200, { ok: true, clip: updated });
  });

  route('PATCH', '/api/clips/:jobId/scene', async (req, res, p) => {
    const body = await readBody(req);
    const result = updateClipScene(p.jobId, body, channelsOpts);
    if (!result) return send(res, 404, { error: 'Không tìm thấy clip' });
    send(res, 200, {
      ok: true,
      ...result,
      sceneUrl: `/api/clips/${encodeURIComponent(p.jobId)}/scene/index.html?v=${Date.now()}`,
    });
  });

  route('POST', '/api/clips/:jobId/sync', async (req, res, p) => {
    const body = await readBody(req);
    const direction = body.direction === 'import' ? 'import' : 'export';
    const result = syncClip(p.jobId, direction, channelsOpts);
    send(res, 200, result);
  });

  route('POST', '/api/clips/:jobId/audio-preview', async (req, res, p) => {
    const body = await readBody(req);
    try {
      const result = await clipAudioImpl(p.jobId, { baseDir: dir(), force: Boolean(body.force) }, channelsOpts);
      send(res, 200, {
        ok: true,
        cached: Boolean(result.cached),
        durationS: result.durationS,
        speaker: result.speaker,
        music: result.music,
        warnings: result.warnings || [],
        voice: result.voice || [],
        audioUrl: `/api/clips/${encodeURIComponent(p.jobId)}/media/audio.wav?h=${encodeURIComponent(result.hash || Date.now())}`,
      });
    } catch (err) {
      send(res, err.status || 500, { error: `Không tạo được tiếng preview: ${err.message}` });
    }
  });

  route('POST', '/api/clips/:jobId/render', async (req, res, p) => {
    const body = await readBody(req);
    const detail = getClipDetail(p.jobId, channelsOpts);
    if (!detail) return send(res, 404, { error: 'Không tìm thấy clip' });

    const key = `clip:${detail.id}`;
    const current = renderJobs.get(key);
    if (current && current.state === 'running') {
      return send(res, 409, { error: 'Clip này đang được render, vui lòng chờ hoàn tất.', job: current });
    }

    const quality = body.quality || 'draft';
    const initial = emitRender(key, {
      clipId: detail.id,
      state: 'running',
      pct: 5,
      logs: [`Bắt đầu render MP4 (${quality}) cho clip "${detail.title}"...`],
      error: null,
    });

    (async () => {
      try {
        const result = await clipRenderImpl(
          detail.id,
          {
            baseDir: dir(),
            quality,
            onProgress: ({ msg, pct }) => {
              const cur = renderJobs.get(key);
              const logs = [...(cur?.logs || []), msg].slice(-40);
              emitRender(key, { pct: pct ?? cur?.pct ?? 50, logs });
            },
          },
          channelsOpts,
        );
        const enc = encodeURIComponent(detail.id);
        emitRender(key, {
          state: 'done',
          pct: 100,
          jobId: result.jobId,
          mp4Url: `/api/clips/${enc}/media/mp4?v=${Date.now()}`,
          previewUrl: result.previewPath ? `/api/clips/${enc}/media/preview.jpg?v=${Date.now()}` : null,
        });
      } catch (err) {
        const cur = renderJobs.get(key);
        const logs = [...(cur?.logs || []), `❌ Lỗi: ${err.message}`].slice(-40);
        emitRender(key, { state: 'error', error: err.message, logs });
      }
    })();

    send(res, 202, initial);
  });

  route('GET', '/api/clips/:jobId/media/mp4', (req, res, p, q) => {
    const file = resolveClipFile(p.jobId, 'out.mp4', channelsOpts);
    if (!file) return send(res, 404, { error: 'Chưa có file MP4 — hãy bấm Gen Video MP4 trước.' });
    const dl = q.get('download') === '1' ? `${p.jobId}.mp4` : undefined;
    sendMediaWithRange(req, res, file, { contentType: 'video/mp4', downloadName: dl });
  });

  route('GET', '/api/clips/:jobId/media/audio.wav', (req, res, p) => {
    const file = resolveClipFile(p.jobId, 'preview-audio.wav', channelsOpts);
    if (!file) return send(res, 404, { error: 'Chưa tạo tiếng preview cho clip này.' });
    sendMediaWithRange(req, res, file, { contentType: 'audio/wav' });
  });

  route('GET', '/api/clips/:jobId/media/preview.jpg', (req, res, p) => {
    const file =
      resolveClipFile(p.jobId, 'preview.jpg', channelsOpts) ||
      resolveClipFile(p.jobId, path.join('scene', 'preview.jpg'), channelsOpts);
    if (!file) return send(res, 404, { error: 'Chưa có ảnh lưới 16 khung.' });
    sendFile(res, file);
  });

  // ==================== VIDEO THẬT TỰ QUAY BASA3D (projects/basa3d-real/) ====================
  route('GET', '/api/real-videos', (req, res) => {
    send(res, 200, listRealVideos(realVideoOpts));
  });

  route('POST', '/api/real-videos', async (req, res) => {
    const body = await readBody(req);
    const created = createRealVideoProject(body, realVideoOpts);
    send(res, 201, created);
  });

  route('GET', '/api/real-videos/:id', (req, res, p) => {
    const detail = getRealVideoDetail(p.id, realVideoOpts);
    if (!detail) return send(res, 404, { error: 'Không tìm thấy dự án Video Thật' });
    send(res, 200, detail);
  });

  route('PUT', '/api/real-videos/:id', async (req, res, p) => {
    const body = await readBody(req);
    const updated = updateRealVideoProject(p.id, body, realVideoOpts);
    send(res, 200, updated);
  });

  route('DELETE', '/api/real-videos/:id', (req, res, p) => {
    const result = deleteRealVideoProject(p.id, realVideoOpts);
    send(res, 200, result);
  });

  route('POST', '/api/real-videos/:id/upload', async (req, res, p, q) => {
    const filename = q.get('filename') || req.headers['x-file-name'] || '';
    const buf = await readRawBuffer(req);
    if (!buf.length) return send(res, 400, { error: 'Tệp tải lên rỗng' });
    const updated = saveRealVideoRawBuffer(p.id, filename, buf, realVideoOpts);
    send(res, 200, updated);
  });

  route('POST', '/api/real-videos/:id/fill-demo', async (req, res, p) => {
    const updated = await fillDemoClipsIntoProject(p.id, realVideoOpts);
    send(res, 200, updated);
  });

  route('DELETE', '/api/real-videos/:id/raw/:file', (req, res, p) => {
    const updated = deleteRealVideoRawFile(p.id, decodeURIComponent(p.file), realVideoOpts);
    send(res, 200, updated);
  });

  route('GET', '/api/real-videos/:id/raw/:file', (req, res, p) => {
    const file = resolveRealVideoRawFile(p.id, decodeURIComponent(p.file), realVideoOpts);
    if (!file) return send(res, 404, { error: 'Không tìm thấy clip thô' });
    const ext = path.extname(file).toLowerCase();
    if (['.mp4', '.mov', '.m4v', '.webm', '.wav', '.mp3', '.m4a'].includes(ext)) {
      return sendMediaWithRange(req, res, file, { contentType: MIME[ext] || 'application/octet-stream' });
    }
    sendFile(res, file);
  });

  route('POST', '/api/real-videos/:id/render', async (req, res, p) => {
    const body = await readBody(req);
    const detail = getRealVideoDetail(p.id, realVideoOpts);
    if (!detail) return send(res, 404, { error: 'Không tìm thấy dự án Video Thật' });

    const key = `real:${detail.id}`;
    const current = renderJobs.get(key);
    if (current && current.state === 'running') {
      return send(res, 409, { error: 'Video Thật này đang được dựng, vui lòng chờ hoàn tất.', job: current });
    }

    const format = body.format || detail.safeZone || 'tiktok';
    const voiceMode = body.voiceMode || detail.config?.audio?.voiceMode || 'tts';
    const safeGuide = Boolean(body.safeGuide);
    const allFormats = Boolean(body.allFormats);

    const initial = emitRender(key, {
      realId: detail.id,
      state: 'running',
      pct: 5,
      logs: [`🎬 Bắt đầu dựng Video Thật (${allFormats ? '4 kênh' : format} · voice=${voiceMode}) cho "${detail.title}"...`],
      error: null,
    });

    (async () => {
      try {
        const result = await realRenderImpl(
          detail.id,
          {
            format,
            voiceMode,
            safeGuide,
            allFormats,
            onProgress: ({ msg, pct }) => {
              const cur = renderJobs.get(key);
              const logs = [...(cur?.logs || []), msg].slice(-40);
              emitRender(key, { pct: pct ?? cur?.pct ?? 50, logs });
            },
          },
          realVideoOpts,
        );
        const enc = encodeURIComponent(detail.id);
        const fmtEnc = encodeURIComponent(result.format || format);
        emitRender(key, {
          state: 'done',
          pct: 100,
          format: result.format || format,
          mp4Url: `/api/real-videos/${enc}/media/mp4?format=${fmtEnc}&v=${Date.now()}`,
          previewUrl: result.previewPath
            ? `/api/real-videos/${enc}/media/preview.png?format=${fmtEnc}&v=${Date.now()}`
            : null,
        });
      } catch (err) {
        const cur = renderJobs.get(key);
        const logs = [...(cur?.logs || []), `❌ Lỗi: ${err.message}`].slice(-40);
        emitRender(key, { state: 'error', error: err.message, logs });
      }
    })();

    send(res, 202, initial);
  });

  route('GET', '/api/hub/services', async (req, res) => {
    const checkPort = (port) =>
      new Promise((resolve) => {
        const sock = net.createConnection({ port, host: '127.0.0.1' });
        const done = (ok) => {
          sock.destroy();
          resolve(ok);
        };
        sock.setTimeout(300);
        sock.once('connect', () => done(true));
        sock.once('timeout', () => done(false));
        sock.once('error', () => done(false));
      });
    const trendPort = Number(process.env.TREND_RADAR_PORT) || 7800;
    const remotionPort = Number(process.env.REMOTION_STUDIO_PORT) || 3100;
    const [trendOnline, remotionOnline] = await Promise.all([
      checkPort(trendPort),
      checkPort(remotionPort),
    ]);
    send(res, 200, {
      trendRadar: { online: trendOnline, url: `http://127.0.0.1:${trendPort}` },
      remotionStudio: { online: remotionOnline, url: `http://localhost:${remotionPort}` },
    });
  });

  // Video Gallery API (scans videos/ dynamically + persists review state)
  const VIDEOS_ROOT = path.join(REPO_ROOT, 'videos');
  const GALLERY_STATE_PATH = path.join(VIDEOS_ROOT, '.basa3d-preview-state.json');

  function parseMarkdownCaptions() {
    const map = {};
    const files = [
      'content/basa3d-series-v2-story.md',
      'content/basa3d-series-meo-in-3d.md',
      'content/basa3d-series-clip-04-12.md',
      'content/basa3d-series-clip-13-16.md',
    ];
    for (const rel of files) {
      const full = path.join(REPO_ROOT, rel);
      if (!fs.existsSync(full)) continue;
      const txt = fs.readFileSync(full, 'utf8');
      const sections = txt.split(/\n##\s+/);
      for (const sec of sections.slice(1)) {
        const heading = sec.split('\n')[0] || '';
        const capMatch = sec.match(/\*\*Caption:\*\*\s*\n([\s\S]*?)(?=\n---|\n##|\n\*\*|$)/);
        if (!capMatch) continue;
        const caption = capMatch[1]
          .split('\n')
          .map((l) => l.replace(/^\s*>\s?/, ''))
          .join('\n')
          .trim();
        const fileMatch = sec.match(/videos\/(BASA3D-[^\s`)]+\.mp4)/);
        if (fileMatch) map[fileMatch[1]] = caption;
        const v2Match = heading.match(/Clip\s+(\d+)-v2/i);
        if (v2Match) map[`v2-${v2Match[1].padStart(2, '0')}`] = caption;
        const oldMatch = heading.match(/Clip\s+(\d+)\b(?!-v2)/i);
        if (oldMatch) map[`tk-${oldMatch[1].padStart(2, '0')}`] = caption;
      }
    }
    return map;
  }

  function scanGalleryVideos() {
    const captions = parseMarkdownCaptions();
    const results = [];
    if (!fs.existsSync(VIDEOS_ROOT)) return results;

    const v2Nums = new Set();
    const rootFiles = fs.readdirSync(VIDEOS_ROOT).filter((f) => f.endsWith('.mp4'));
    for (const f of rootFiles) {
      if (f.startsWith('2026-') || f.includes('demo-') || f.startsWith('DEMO-')) continue;
      const mV2 = f.match(/^BASA3D-(\d+)-v2-(.+?)(?:-\d+s)?\.mp4$/i);
      const mHero = f.match(/^BASA3D-(\d+)-hero-(.+?)\.mp4$/i);
      if (!mV2 && !mHero) continue;
      const stat = fs.statSync(path.join(VIDEOS_ROOT, f));
      const num = (mHero ? mHero[1] : mV2[1]).padStart(2, '0');
      const slug = (mHero ? mHero[2] : mV2[2]).replace(/-/g, ' ');
      if (mV2) v2Nums.add(num);
      results.push({
        id: mHero ? `${num}-hero` : `${num}-v2`,
        ep: mHero ? `${num}-HERO` : `${num}-v2`,
        channel: 'basa3d',
        group: mHero ? 'hero' : 'v2',
        title: mHero ? `${slug} (Mẫu Hero-First 3D)` : slug,
        file: f,
        relPath: `videos/${f}`,
        videoUrl: `/api/gallery/media/${encodeURIComponent(f)}`,
        sizeMB: Number((stat.size / (1024 * 1024)).toFixed(1)),
        mtimeMs: stat.mtimeMs,
        superseded: false,
        defaultApproved: num === '07' && Boolean(mV2),
        caption: captions[f] || captions[mHero ? `tk-${num}` : `v2-${num}`] || '',
      });
    }

    const tkDir = path.join(VIDEOS_ROOT, 'tiktok');
    if (fs.existsSync(tkDir)) {
      for (const f of fs.readdirSync(tkDir).filter((x) => x.endsWith('.mp4'))) {
        if (f.includes('demo-')) continue;
        const m = f.match(/^BASA3D-(\d+)-(.+?)-tiktok\.mp4$/i);
        if (!m) continue;
        const stat = fs.statSync(path.join(tkDir, f));
        const num = m[1].padStart(2, '0');
        const slug = m[2].replace(/-/g, ' ');
        results.push({
          id: `${num}-tk`,
          ep: num,
          channel: 'basa3d',
          group: 'tiktok',
          title: slug,
          file: `tiktok/${f}`,
          relPath: `videos/tiktok/${f}`,
          videoUrl: `/api/gallery/media/tiktok/${encodeURIComponent(f)}`,
          sizeMB: Number((stat.size / (1024 * 1024)).toFixed(1)),
          mtimeMs: stat.mtimeMs,
          superseded: v2Nums.has(num),
          defaultApproved: ['01', '02', '03'].includes(num),
          caption: captions[`tk-${num}`] || '',
        });
      }
    }

    const otherDirs = ['tech-de-hieu', 'su-viet-30s', 'what-if-30s', 'con-so-biet-noi', 'tin-nhan-dem'];
    for (const dir of otherDirs) {
      const fullDir = path.join(VIDEOS_ROOT, dir);
      if (!fs.existsSync(fullDir)) continue;
      for (const f of fs.readdirSync(fullDir).filter((x) => x.endsWith('.mp4'))) {
        const stat = fs.statSync(path.join(fullDir, f));
        results.push({
          id: `${dir}/${f}`,
          ep: dir,
          channel: dir,
          group: 'other',
          title: f.replace(/\.mp4$/i, '').replace(/-/g, ' '),
          file: `${dir}/${f}`,
          relPath: `videos/${dir}/${f}`,
          videoUrl: `/api/gallery/media/${encodeURIComponent(dir)}/${encodeURIComponent(f)}`,
          sizeMB: Number((stat.size / (1024 * 1024)).toFixed(1)),
          mtimeMs: stat.mtimeMs,
          superseded: false,
          defaultApproved: false,
          caption: '',
        });
      }
    }

    const groupRank = { hero: 0, v2: 1, tiktok: 2, other: 3 };
    results.sort((a, b) => (groupRank[a.group] - groupRank[b.group]) || b.mtimeMs - a.mtimeMs);
    return results;
  }

  route('GET', '/api/gallery/videos', (req, res) => {
    let state = {};
    try {
      if (fs.existsSync(GALLERY_STATE_PATH)) {
        state = JSON.parse(fs.readFileSync(GALLERY_STATE_PATH, 'utf8'));
      }
    } catch {
      state = {};
    }
    send(res, 200, { videos: scanGalleryVideos(), state });
  });

  route('POST', '/api/gallery/state', async (req, res) => {
    const body = await readBody(req);
    if (!body?.id) return send(res, 400, { error: 'Missing id' });
    let state = {};
    try {
      if (fs.existsSync(GALLERY_STATE_PATH)) {
        state = JSON.parse(fs.readFileSync(GALLERY_STATE_PATH, 'utf8'));
      }
    } catch {
      state = {};
    }
    state[body.id] = { ...(state[body.id] || {}), ...(body.patch || {}), updatedAt: new Date().toISOString() };
    fs.writeFileSync(GALLERY_STATE_PATH, JSON.stringify(state, null, 2), 'utf8');
    send(res, 200, { ok: true, state });
  });

  route('GET', '/api/gallery/media/:file', (req, res, p) => {
    const safe = path.resolve(VIDEOS_ROOT, p.file);
    if (!safe.startsWith(VIDEOS_ROOT + path.sep) || !fs.existsSync(safe)) return send(res, 404, { error: 'Not found' });
    sendMediaWithRange(req, res, safe, { contentType: 'video/mp4' });
  });

  route('GET', '/api/gallery/media/:dir/:file', (req, res, p) => {
    const safe = path.resolve(VIDEOS_ROOT, p.dir, p.file);
    if (!safe.startsWith(VIDEOS_ROOT + path.sep) || !fs.existsSync(safe)) return send(res, 404, { error: 'Not found' });
    sendMediaWithRange(req, res, safe, { contentType: 'video/mp4' });
  });

  route('GET', '/api/real-videos/:id/media/mp4', (req, res, p, q) => {
    const fmt = q.get('format') || null;
    const file = resolveRealVideoOutputFile(p.id, 'mp4', fmt, realVideoOpts);
    if (!file) return send(res, 404, { error: 'Chưa có file MP4 — hãy bấm Dựng Video MP4 trước.' });
    const dl = q.get('download') === '1' ? `${p.id}-${fmt || 'reel'}.mp4` : undefined;
    sendMediaWithRange(req, res, file, { contentType: 'video/mp4', downloadName: dl });
  });

  route('GET', '/api/real-videos/:id/media/preview.png', (req, res, p, q) => {
    const fmt = q.get('format') || null;
    const file = resolveRealVideoOutputFile(p.id, 'preview', fmt, realVideoOpts);
    if (!file) return send(res, 404, { error: 'Chưa có ảnh lưới 8 khung kiểm tra.' });
    sendFile(res, file);
  });

  // ==================== XUẤT DRAFT SANG CAPCUT DESKTOP ====================
  route('GET', '/api/capcut/status', (req, res, p, q) => {
    const overrideDir = q.get('draftsDir') || capcutDraftsDir;
    send(res, 200, getCapCutStatus(dir(), { draftsDir: overrideDir || undefined }));
  });

  route('PUT', '/api/capcut/settings', async (req, res) => {
    const body = await readBody(req);
    const saved = saveCapCutSettings(body, dir());
    send(res, 200, { ok: true, settings: saved, status: getCapCutStatus(dir(), { draftsDir: capcutDraftsDir }) });
  });

  route('POST', '/api/capcut/export', async (req, res) => {
    const body = await readBody(req);
    const sourceType = body.sourceType === 'clip' ? 'clip' : 'book';
    let book = null;
    let episode = null;
    let clipDetail = null;

    if (sourceType === 'clip') {
      clipDetail = getClipDetail(body.jobId, channelsOpts);
      if (!clipDetail) return send(res, 404, { error: 'Không tìm thấy clip để xuất sang CapCut' });
    } else {
      book = getBookDetail(body.bookId, dir());
      if (!book) return send(res, 404, { error: 'Không tìm thấy sách' });
      episode = book.episodes.find((e) => e.id === body.epId);
      if (!episode) return send(res, 404, { error: 'Không tìm thấy tập video' });
    }

    const result = exportToCapCut({
      sourceType,
      baseDir: dir(),
      book,
      episode,
      clipDetail,
      mode: body.mode || 'multitrack',
      draftName: body.draftName || '',
      baseDraft: body.baseDraft || '',
      draftsDir: body.draftsDir || capcutDraftsDir || '',
      force: Boolean(body.force),
    });
    send(res, 200, result);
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
    if (pathname.startsWith('/guide-assets/')) {
      const rel = pathname.slice('/guide-assets/'.length);
      const assetTarget = path.normalize(path.join(GUIDE_ASSETS_DIR, rel));
      if (!assetTarget.startsWith(GUIDE_ASSETS_DIR) || !fs.existsSync(assetTarget) || fs.statSync(assetTarget).isDirectory()) {
        return send(res, 404, { error: 'Không tìm thấy ảnh hướng dẫn' });
      }
      return sendFile(res, assetTarget);
    }
    if (pathname === '/guide' || pathname === '/guide/') {
      const guideHtml = path.join(WEB_DIR, 'guide.html');
      if (fs.existsSync(guideHtml)) return sendFile(res, guideHtml);
    }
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
          const params = {};
          for (const [k, v] of Object.entries(m.groups || {})) {
            try { params[k] = decodeURIComponent(v); } catch { params[k] = v; }
          }
          await r.fn(req, res, params, url.searchParams);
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

// Quản lý & biên tập chung các clip đa kênh (channels/ + clips/ + lumreels/jobs/) ngay trong Book Studio.
// Zero-dependency (Node >= 20), giữ nguyên đồ họa viết tay (mẫu 011 BASA3D, 006 Sử Việt...) và luôn tạo .bak khi ghi.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { REPO_ROOT, LUMREELS_DIR, mixAudioFromJson } from './video-gen.mjs';
import { loadVoiceSettings } from './voice-config.mjs';

const SYNC_FILES = ['job.json', 'brief.json', 'PROMPT.md', 'scene/index.html', 'scene/audio.json'];

export const CLIP_PUBLISH_STATUSES = [
  { id: 'unpublished', label: 'Chưa đăng', color: 'neutral' },
  { id: 'pending-check', label: 'Chờ check', color: 'warn' },
  { id: 'approved', label: 'Đã duyệt', color: 'verify' },
  { id: 'published', label: 'Đã đăng', color: 'pd' },
];
const VALID_PUBLISH_STATUS_IDS = new Set(CLIP_PUBLISH_STATUSES.map((s) => s.id));

export const PUBLISH_PLATFORMS = [
  { id: 'tiktok', short: 'TT', label: 'TikTok' },
  { id: 'facebook', short: 'FB', label: 'FB Reels' },
  { id: 'youtube', short: 'YT', label: 'YT Shorts' },
  { id: 'instagram', short: 'IG', label: 'IG Reels' },
];

export function normalizePublishedPlatforms(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    tiktok: Boolean(src.tiktok),
    facebook: Boolean(src.facebook),
    youtube: Boolean(src.youtube),
    instagram: Boolean(src.instagram),
  };
}

export function normalizePublishStatus(val, { hasMp4 = false } = {}) {
  const clean = String(val || '').trim();
  if (VALID_PUBLISH_STATUS_IDS.has(clean)) return clean;
  return hasMp4 ? 'pending-check' : 'unpublished';
}

function resolvePaths(opts = {}) {
  const root = opts.repoRoot || REPO_ROOT;
  return {
    root,
    clipsDir: opts.clipsDir || path.join(root, 'clips'),
    jobsDir: opts.jobsDir || path.join(root, 'lumreels', 'jobs'),
    registryPath: opts.registryPath || path.join(root, 'channels', 'registry.json'),
    lumreelsDir: opts.lumreelsDir || LUMREELS_DIR,
  };
}

function readJsonSafe(file) {
  try {
    if (!fs.existsSync(file)) return null;
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

function listSubDirs(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((name) => {
      if (name.startsWith('.') || name.startsWith('_')) return false;
      try {
        return fs.statSync(path.join(dir, name)).isDirectory();
      } catch {
        return false;
      }
    });
}

export function sanitizeJobId(jobId) {
  const clean = String(jobId || '').trim();
  if (!/^[a-zA-Z0-9._-]+$/.test(clean) || clean.includes('..')) {
    const err = new Error('Mã clip không hợp lệ');
    err.status = 400;
    throw err;
  }
  return clean;
}

export function loadChannelsRegistry(opts = {}) {
  const { registryPath } = resolvePaths(opts);
  const raw = readJsonSafe(registryPath);
  return Array.isArray(raw?.channels) ? raw.channels : [];
}

function detectClipMeta(jobId, registry, paths) {
  const jobDir = path.join(paths.jobsDir, jobId);
  const clipDir = path.join(paths.clipsDir, jobId);
  const primaryDir = fs.existsSync(path.join(jobDir, 'scene', 'index.html'))
    ? jobDir
    : fs.existsSync(path.join(clipDir, 'scene', 'index.html'))
      ? clipDir
      : fs.existsSync(jobDir)
        ? jobDir
        : clipDir;

  const brief = readJsonSafe(path.join(primaryDir, 'brief.json'));
  const job = readJsonSafe(path.join(primaryDir, 'job.json'));
  const audio = readJsonSafe(path.join(primaryDir, 'scene', 'audio.json'));
  const tpl = String(brief?.templateId || job?.templateId || (jobId.match(/-(\d{3})-/)?.[1] ?? ''));
  const channelId =
    brief?.bookId
      ? 'books'
      : brief?.channel ||
        (tpl === '011'
          ? 'basa3d'
          : registry.find((c) => Array.isArray(c.templates) && c.templates.includes(tpl))?.id || 'other');

  const title = extractClipTitle(jobId, brief, job);
  const durationS = Number(job?.durationS || brief?.durationS || 25);

  const inJobs = fs.existsSync(path.join(jobDir, 'scene', 'index.html'));
  const inClips = fs.existsSync(path.join(clipDir, 'scene', 'index.html'));
  const hasMp4 = fs.existsSync(path.join(jobDir, 'out.mp4')) || fs.existsSync(path.join(clipDir, 'out.mp4'));
  const publishStatus = normalizePublishStatus(job?.publishStatus || brief?.publishStatus, { hasMp4 });
  const publishedPlatforms = normalizePublishedPlatforms(job?.publishedPlatforms || brief?.publishedPlatforms);
  const publishedAt = job?.publishedAt || brief?.publishedAt || null;
  const publishedNote = String(job?.publishedNote ?? brief?.publishedNote ?? '').trim();
  const format = String(brief?.format || (tpl === '011' && durationS >= 40 ? '011-story-v2' : tpl || '011'));

  let syncStatus = 'ONLY_CLIPS';
  const syncDiffs = [];
  if (inJobs && inClips) {
    for (const f of SYNC_FILES) {
      const a = path.join(jobDir, f);
      const b = path.join(clipDir, f);
      const ea = fs.existsSync(a);
      const eb = fs.existsSync(b);
      if (ea !== eb || (ea && eb && !fs.readFileSync(a).equals(fs.readFileSync(b)))) {
        syncDiffs.push(f);
      }
    }
    syncStatus = syncDiffs.length ? 'DIFF' : 'OK';
  } else if (inJobs) {
    syncStatus = 'ONLY_JOBS';
  }

  return {
    id: jobId,
    channelId,
    templateId: tpl || '011',
    title,
    durationS,
    primaryDir,
    jobDir,
    clipDir,
    inJobs,
    inClips,
    syncStatus,
    syncDiffs,
    hasMp4,
    hasPreview: fs.existsSync(path.join(jobDir, 'preview.jpg')) || fs.existsSync(path.join(clipDir, 'preview.jpg')) || fs.existsSync(path.join(jobDir, 'scene', 'preview.jpg')),
    hasAudioPreview: fs.existsSync(path.join(primaryDir, 'preview-audio.wav')),
    publishStatus,
    publishedPlatforms,
    publishedAt,
    publishedNote,
    format,
    voiceSpeaker: audio ? (audio.voice?.speaker || 'none') : (job?.audio?.voice || 'none'),
    voiceCount: Array.isArray(audio?.voice?.lines) ? audio.voice.lines.length : 0,
    musicStyle: audio ? (audio.music?.style || 'none') : (channelId === 'basa3d' ? 'none' : (job?.audio?.music || 'none')),
    updatedAt: job?.updatedAt || null,
    brief,
    job,
    audio,
  };
}

function extractClipTitle(jobId, brief, job) {
  if (brief?.title) return String(brief.title);
  if (brief?.slots) {
    const parts = [brief.slots.tieu_de_nho, brief.slots.tieu_de_lon, brief.slots.title, brief.slots.hook]
      .filter((x) => typeof x === 'string' && x.trim())
      .map((x) => x.trim());
    if (parts.length) return parts.join(' — ');
  }
  if (typeof job?.content === 'string' && job.content.trim()) {
    const firstLines = job.content
      .split(/\r?\n/)
      .map((l) => l.replace(/^[a-z0-9_]+\s*:\s*/i, '').trim())
      .filter(Boolean)
      .slice(0, 2);
    if (firstLines.length) return firstLines.join(' ');
  }
  return jobId;
}

// Trích xuất các chuỗi chữ hiển thị an toàn từ SVG <text> / HTML trong scene/index.html để sửa nhanh
export function extractSceneTextItems(html, brief = null) {
  const seen = new Set();
  const items = [];
  const pushItem = (text, source) => {
    const clean = String(text || '').trim();
    if (!clean || clean.length < 2 || clean.length > 140) return;
    if (/^\$\{|\{\{|https?:\/\/|^#[0-9a-f]{3,8}$/i.test(clean)) return;
    if (seen.has(clean)) return;
    seen.add(clean);
    items.push({ id: `txt-${items.length + 1}`, text: clean, source });
  };

  // 1. Từ brief.slots (nếu khớp nguyên văn trong HTML -> cực an toàn để sửa)
  if (brief?.slots && typeof brief.slots === 'object') {
    const walk = (val, key) => {
      if (typeof val === 'string') {
        const plain = val.replace(/\*\*/g, '').trim();
        if (html.includes(plain)) pushItem(plain, `brief.${key}`);
        else if (html.includes(val.trim())) pushItem(val.trim(), `brief.${key}`);
      } else if (Array.isArray(val)) {
        val.forEach((v) => walk(v, key));
      }
    };
    for (const [k, v] of Object.entries(brief.slots)) {
      if (['nhan_vat', 'dao_cu_1', 'dao_cu_2'].includes(k)) continue;
      walk(v, k);
    }
  }

  // 2. Từ các thẻ <text ...>...</text> trong HTML/JS template literal
  const textTagRe = /<text\b[^>]*>([^<${}]+)<\/text>/gi;
  let m;
  while ((m = textTagRe.exec(html))) {
    pushItem(m[1], 'svg-text');
  }

  return items.slice(0, 28);
}

// Tạo timeline chuẩn hoá dùng chung cho Timeline Dock (Scene từ brief.scenes + Voice từ audio.json)
export function buildClipTimeline(meta) {
  const durationS = Math.max(5, Number(meta.durationS) || 25);
  const voiceLines = Array.isArray(meta.audio?.voice?.lines)
    ? meta.audio.voice.lines.map((l, idx) => ({
        index: idx,
        t: Number(l.t) || 0,
        text: String(l.text || ''),
        ...(l.say ? { say: String(l.say) } : {}),
      }))
    : [];

  const sfx = Array.isArray(meta.audio?.sfx)
    ? meta.audio.sfx.map((s, idx) => ({ index: idx, t: Number(s.t) || 0, name: s.name || 'pop', gain: s.gain ?? -8 }))
    : [];

  let slots = [];
  if (Array.isArray(meta.brief?.scenes) && meta.brief.scenes.length) {
    slots = meta.brief.scenes.map((sc, i) => ({
      slot: `scene-${i + 1}`,
      label: `Cảnh ${i + 1}`,
      text: sc.y || sc.title || `Cảnh ${i + 1}`,
      t0: Number(sc.from) || 0,
      t1: i === meta.brief.scenes.length - 1 ? Math.max(Number(sc.to) || durationS, durationS) : Number(sc.to) || durationS,
    }));
  } else if (voiceLines.length) {
    slots = voiceLines.map((vl, i) => ({
      slot: `line-${i + 1}`,
      label: `Câu ${i + 1}`,
      text: vl.text,
      t0: vl.t,
      t1: i + 1 < voiceLines.length ? Math.max(vl.t + 0.5, voiceLines[i + 1].t) : durationS,
    }));
  } else {
    slots = [{ slot: 'scene-1', label: 'Toàn cảnh', text: meta.title, t0: 0, t1: durationS }];
  }

  return { durationS, slots, voiceLines, sfx, isClip: true };
}

export function listChannels(opts = {}) {
  const paths = resolvePaths(opts);
  const registry = loadChannelsRegistry(opts);
  const clips = listChannelClips({}, opts);

  const countByChannel = new Map();
  for (const c of clips) {
    countByChannel.set(c.channelId, (countByChannel.get(c.channelId) || 0) + 1);
  }

  const channels = registry.map((ch) => ({
    ...ch,
    clipCount: countByChannel.get(ch.id) || 0,
  }));

  const otherCount = countByChannel.get('other') || 0;
  if (otherCount > 0) {
    channels.push({
      id: 'other',
      name: 'Clip khác',
      lang: 'vi',
      templates: [],
      durationS: 25,
      voices: [],
      music: 'chill',
      status: 'other',
      clipCount: otherCount,
    });
  }

  return { totalClips: clips.length, channels };
}

export function listChannelClips({ channel = 'all', excludeChannel = '', publishStatus = 'all', q = '' } = {}, opts = {}) {
  const paths = resolvePaths(opts);
  const registry = loadChannelsRegistry(opts);
  const ids = new Set([...listSubDirs(paths.clipsDir), ...listSubDirs(paths.jobsDir)]);
  const query = String(q || '').trim().toLowerCase();
  const excluded = new Set(String(excludeChannel || '').split(',').map((s) => s.trim()).filter(Boolean));

  const items = [];
  for (const id of [...ids].sort().reverse()) {
    const hasScene =
      fs.existsSync(path.join(paths.jobsDir, id, 'scene', 'index.html')) ||
      fs.existsSync(path.join(paths.clipsDir, id, 'scene', 'index.html'));
    if (!hasScene) continue;
    const m = detectClipMeta(id, registry, paths);
    if (m.channelId === 'books' && channel !== 'books') continue;
    if (excluded.has(m.channelId)) continue;
    if (channel && channel !== 'all' && m.channelId !== channel) continue;
    if (publishStatus && publishStatus !== 'all' && m.publishStatus !== publishStatus) continue;
    if (query && !m.title.toLowerCase().includes(query) && !m.id.toLowerCase().includes(query) && !m.channelId.toLowerCase().includes(query)) {
      continue;
    }
    items.push({
      id: m.id,
      channelId: m.channelId,
      templateId: m.templateId,
      title: m.title,
      durationS: m.durationS,
      inJobs: m.inJobs,
      inClips: m.inClips,
      syncStatus: m.syncStatus,
      syncDiffs: m.syncDiffs,
      hasMp4: m.hasMp4,
      hasPreview: m.hasPreview,
      hasAudioPreview: m.hasAudioPreview,
      publishStatus: m.publishStatus,
      publishedPlatforms: m.publishedPlatforms,
      publishedAt: m.publishedAt,
      publishedNote: m.publishedNote,
      format: m.format,
      voiceSpeaker: m.voiceSpeaker,
      voiceCount: m.voiceCount,
      musicStyle: m.musicStyle,
      updatedAt: m.updatedAt,
    });
  }
  return items;
}

export function getClipDetail(jobId, opts = {}) {
  const safeId = sanitizeJobId(jobId);
  const paths = resolvePaths(opts);
  const registry = loadChannelsRegistry(opts);
  const m = detectClipMeta(safeId, registry, paths);
  if (!m.inJobs && !m.inClips) return null;

  const scenePath = path.join(m.primaryDir, 'scene', 'index.html');
  const sceneHtml = fs.existsSync(scenePath) ? fs.readFileSync(scenePath, 'utf8') : '';
  const audioMeta = readJsonSafe(path.join(m.primaryDir, 'preview-audio.meta.json'));
  const timeline = buildClipTimeline(m);
  const textItems = extractSceneTextItems(sceneHtml, m.brief);
  const channelInfo = registry.find((c) => c.id === m.channelId) || null;

  return {
    id: m.id,
    channelId: m.channelId,
    channelName: channelInfo?.name || m.channelId,
    templateId: m.templateId,
    title: m.title,
    durationS: m.durationS,
    primaryDir: m.primaryDir,
    inJobs: m.inJobs,
    inClips: m.inClips,
    syncStatus: m.syncStatus,
    syncDiffs: m.syncDiffs,
    hasMp4: m.hasMp4,
    hasPreview: m.hasPreview,
    hasAudioPreview: m.hasAudioPreview,
    publishStatus: m.publishStatus,
    publishedPlatforms: m.publishedPlatforms,
    publishedAt: m.publishedAt,
    publishedNote: m.publishedNote,
    format: m.format,
    hasSceneBackup: fs.existsSync(`${scenePath}.bak`),
    job: m.job,
    brief: m.brief,
    audio: m.audio || (m.channelId === 'basa3d'
      ? { sfx: [], voice: { speaker: 'Hải Đăng', lines: [] } }
      : { music: { style: 'chill', gain: -10, seed: 11 }, sfx: [], voice: { speaker: 'Hải Đăng', lines: [] } }),
    audioMeta,
    timeline,
    textItems,
    sceneHtml,
  };
}

export function resolveClipFile(jobId, relFile, opts = {}) {
  const safeId = sanitizeJobId(jobId);
  const paths = resolvePaths(opts);
  const jobFile = path.join(paths.jobsDir, safeId, relFile);
  if (fs.existsSync(jobFile)) return jobFile;
  const clipFile = path.join(paths.clipsDir, safeId, relFile);
  if (fs.existsSync(clipFile)) return clipFile;
  return null;
}

function writeFileWithBackup(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  if (fs.existsSync(filePath)) {
    const prev = fs.readFileSync(filePath, 'utf8');
    if (prev !== content) {
      fs.copyFileSync(filePath, `${filePath}.bak`);
    }
  }
  fs.writeFileSync(filePath, content, 'utf8');
}

function getWritableDirs(safeId, paths, syncBoth = true) {
  const dirs = [];
  const jDir = path.join(paths.jobsDir, safeId);
  const cDir = path.join(paths.clipsDir, safeId);
  if (fs.existsSync(path.join(jDir, 'scene', 'index.html'))) dirs.push(jDir);
  if (fs.existsSync(path.join(cDir, 'scene', 'index.html'))) {
    if (syncBoth || !dirs.length) dirs.push(cDir);
  }
  return dirs;
}

export function updateClipStatus(jobId, statusOrPatch, opts = {}) {
  const safeId = sanitizeJobId(jobId);
  const isObj = statusOrPatch && typeof statusOrPatch === 'object' && !Array.isArray(statusOrPatch);
  const patch = isObj ? statusOrPatch : { publishStatus: statusOrPatch };

  if (patch.publishStatus !== undefined) {
    const checkStatus = String(patch.publishStatus || '').trim();
    if (!VALID_PUBLISH_STATUS_IDS.has(checkStatus)) {
      const err = new Error(`Trạng thái không hợp lệ (${checkStatus}). Chỉ chấp nhận: ${[...VALID_PUBLISH_STATUS_IDS].join(', ')}`);
      err.status = 400;
      throw err;
    }
  }

  const paths = resolvePaths(opts);
  const dirs = getWritableDirs(safeId, paths, true);
  if (!dirs.length) return null;

  const registry = loadChannelsRegistry(opts);
  const current = detectClipMeta(safeId, registry, paths);

  let nextPlatforms = current.publishedPlatforms;
  if (patch.clearPlatforms) {
    nextPlatforms = normalizePublishedPlatforms({});
  } else if (patch.publishedPlatforms !== undefined) {
    nextPlatforms = normalizePublishedPlatforms({
      ...current.publishedPlatforms,
      ...patch.publishedPlatforms,
    });
  }
  const hasAnyPlatform = Object.values(nextPlatforms).some(Boolean);

  let cleanStatus;
  if (patch.publishStatus !== undefined) {
    cleanStatus = String(patch.publishStatus || '').trim();
  } else {
    cleanStatus = hasAnyPlatform && current.publishStatus !== 'published' ? 'published' : current.publishStatus;
  }

  const now = new Date().toISOString();
  let nextPublishedAt = current.publishedAt;
  if (patch.publishedAt !== undefined) {
    nextPublishedAt = patch.publishedAt ? String(patch.publishedAt) : null;
  } else if (cleanStatus === 'published' && !nextPublishedAt) {
    nextPublishedAt = now;
  } else if (cleanStatus !== 'published' && patch.clearPlatforms) {
    nextPublishedAt = null;
  }

  const nextNote =
    patch.publishedNote !== undefined
      ? String(patch.publishedNote ?? '').trim().slice(0, 400)
      : current.publishedNote;

  for (const d of dirs) {
    const jPath = path.join(d, 'job.json');
    const jObj = readJsonSafe(jPath);
    if (jObj) {
      jObj.publishStatus = cleanStatus;
      jObj.publishedPlatforms = nextPlatforms;
      jObj.publishedAt = nextPublishedAt;
      jObj.publishedNote = nextNote;
      jObj.updatedAt = now;
      fs.writeFileSync(jPath, JSON.stringify(jObj, null, 2) + '\n', 'utf8');
    } else {
      const bPath = path.join(d, 'brief.json');
      const bObj = readJsonSafe(bPath) || {};
      bObj.publishStatus = cleanStatus;
      bObj.publishedPlatforms = nextPlatforms;
      bObj.publishedAt = nextPublishedAt;
      bObj.publishedNote = nextNote;
      fs.writeFileSync(bPath, JSON.stringify(bObj, null, 2) + '\n', 'utf8');
    }
  }
  return getClipDetail(safeId, opts);
}

export function updateClipAudio(jobId, patch = {}, opts = {}) {
  const safeId = sanitizeJobId(jobId);
  const paths = resolvePaths(opts);
  const detail = getClipDetail(safeId, opts);
  if (!detail) return null;

  const prev = detail.audio || {};
  const next = {
    ...(prev.music ? { music: { ...prev.music } } : {}),
    sfx: Array.isArray(prev.sfx) ? [...prev.sfx] : [],
    ...(prev.voice ? { voice: { ...prev.voice } } : {}),
  };

  if (patch.music !== undefined) {
    if (patch.music === null || patch.music === 'none' || patch.music?.style === 'none') {
      delete next.music;
    } else if (typeof patch.music === 'string') {
      next.music = { style: patch.music, gain: prev.music?.gain ?? -10, seed: prev.music?.seed ?? 11 };
    } else if (typeof patch.music === 'object') {
      next.music = { style: patch.music.style || 'chill', gain: Number(patch.music.gain ?? -10), seed: Number(patch.music.seed ?? 11) };
    }
  }

  if (Array.isArray(patch.sfx)) {
    next.sfx = patch.sfx
      .map((s) => ({
        t: Number(Math.max(0, Number(s.t) || 0).toFixed(2)),
        name: String(s.name || 'pop').trim(),
        gain: Number.isFinite(Number(s.gain)) ? Number(s.gain) : -9,
      }))
      .sort((a, b) => a.t - b.t);
  }

  if (patch.voice !== undefined) {
    if (patch.voice === null || patch.voice.speaker === 'none') {
      next.voice = { speaker: 'none', lines: Array.isArray(patch.voice?.lines) ? patch.voice.lines : prev.voice?.lines || [] };
    } else if (typeof patch.voice === 'object') {
      const speaker = String(patch.voice.speaker || prev.voice?.speaker || 'Hải Đăng').trim();
      const rawLines = Array.isArray(patch.voice.lines) ? patch.voice.lines : prev.voice?.lines || [];
      const lines = rawLines
        .map((l) => {
          const item = {
            t: Number(Math.max(0, Number(l.t) || 0).toFixed(2)),
            text: String(l.text || '').trim(),
          };
          if (typeof l.say === 'string' && l.say.trim() && l.say.trim() !== item.text) {
            item.say = l.say.trim();
          }
          return item;
        })
        .filter((l) => l.text);
      next.voice = { speaker, lines };
    }
  }

  const dirs = getWritableDirs(safeId, paths, patch.syncBoth !== false);
  const serialized = JSON.stringify(next, null, 2) + '\n';
  for (const d of dirs) {
    writeFileWithBackup(path.join(d, 'scene', 'audio.json'), serialized);
    const jPath = path.join(d, 'job.json');
    const jObj = readJsonSafe(jPath);
    if (jObj) {
      let jobChanged = false;
      if (Number.isFinite(Number(patch.durationS)) && Number(patch.durationS) >= 10 && Number(patch.durationS) <= 120) {
        jObj.durationS = Math.round(Number(patch.durationS));
        jobChanged = true;
      }
      if (patch.music !== undefined) {
        jObj.audio = { ...(jObj.audio || {}), music: next.music?.style || 'none' };
        jobChanged = true;
      }
      if (patch.voice !== undefined) {
        jObj.audio = { ...(jObj.audio || {}), voice: next.voice?.speaker && next.voice.speaker !== 'none' ? 'auto' : 'none' };
        jobChanged = true;
      }
      if (jobChanged) {
        jObj.updatedAt = new Date().toISOString();
        fs.writeFileSync(jPath, JSON.stringify(jObj, null, 2) + '\n', 'utf8');
      }
    }
  }

  return getClipDetail(safeId, opts);
}

export function autoFitClipAudio(jobId, opts = {}) {
  const detail = getClipDetail(jobId, opts);
  if (!detail) return null;
  const lines = detail.audio?.voice?.lines || [];
  if (!lines.length) return detail;

  const voiceMeta = detail.audioMeta?.voice || [];
  const gap = 0.25;
  let cursor = 0.25;
  const nextLines = lines.map((l, idx) => {
    const dur = Number(voiceMeta[idx]?.dur) || Math.max(1.4, l.text.length / 15 + 0.4);
    const t = Number(cursor.toFixed(2));
    cursor = t + dur + gap;
    return { ...l, t };
  });

  const needed = Math.ceil(cursor + 0.5);
  const durationS = Math.max(detail.durationS, Math.min(90, needed));
  return updateClipAudio(jobId, { voice: { ...detail.audio.voice, lines: nextLines }, durationS }, opts);
}

export function updateClipScene(jobId, { replacements, rawHtml, restoreBackup = false, safeZone = null, syncBoth = true } = {}, opts = {}) {
  const safeId = sanitizeJobId(jobId);
  const paths = resolvePaths(opts);
  const detail = getClipDetail(safeId, opts);
  if (!detail) return null;

  const dirs = getWritableDirs(safeId, paths, syncBoth);
  if (!dirs.length) return null;

  if (restoreBackup) {
    const primaryScene = path.join(detail.primaryDir, 'scene', 'index.html');
    const bak = `${primaryScene}.bak`;
    if (!fs.existsSync(bak)) {
      const err = new Error('Chưa có bản sao lưu (.bak) để khôi phục');
      err.status = 404;
      throw err;
    }
    const restored = fs.readFileSync(bak, 'utf8');
    for (const d of dirs) {
      fs.writeFileSync(path.join(d, 'scene', 'index.html'), restored, 'utf8');
    }
    return { clip: getClipDetail(safeId, opts), restored: true };
  }

  let nextHtml = typeof rawHtml === 'string' ? rawHtml : detail.sceneHtml;
  let replacedCount = 0;
  if (safeZone && ['tiktok', 'reels', 'shorts', 'universal', 'full'].includes(safeZone)) {
    if (/data-safe-zone="[^"]*"/.test(nextHtml)) {
      nextHtml = nextHtml.replace(/data-safe-zone="[^"]*"/, `data-safe-zone="${safeZone}"`);
    } else {
      nextHtml = nextHtml.replace(/(<div\s+id="root"[^>]*)(>)/, `$1 data-safe-zone="${safeZone}"$2`);
    }
    replacedCount++;
  }
  if (Array.isArray(replacements)) {
    for (const rep of replacements) {
      const from = String(rep?.from || '');
      const to = String(rep?.to ?? '');
      if (!from || from === to) continue;
      if (nextHtml.includes(from)) {
        nextHtml = nextHtml.split(from).join(to);
        replacedCount++;
      }
    }
  }

  if (!nextHtml.includes('<html') && !nextHtml.includes('<!doctype')) {
    const err = new Error('Nội dung HTML cảnh không hợp lệ');
    err.status = 400;
    throw err;
  }

  for (const d of dirs) {
    writeFileWithBackup(path.join(d, 'scene', 'index.html'), nextHtml);
  }
  return { clip: getClipDetail(safeId, opts), replacedCount };
}

export function syncClip(jobId, direction = 'export', opts = {}) {
  const safeId = sanitizeJobId(jobId);
  const paths = resolvePaths(opts);
  const fromRoot = direction === 'import' ? paths.clipsDir : paths.jobsDir;
  const toRoot = direction === 'import' ? paths.jobsDir : paths.clipsDir;
  const keepBackup = direction === 'import';

  const src = path.join(fromRoot, safeId);
  if (!fs.existsSync(src)) {
    const err = new Error(`Không tìm thấy clip ${safeId} trong ${direction === 'import' ? 'clips/' : 'lumreels/jobs/'}`);
    err.status = 404;
    throw err;
  }

  let copied = 0;
  const syncList = [...SYNC_FILES];
  const mediaSrc = path.join(src, 'scene', 'media');
  if (fs.existsSync(mediaSrc)) {
    for (const mf of fs.readdirSync(mediaSrc).sort()) {
      const full = path.join(mediaSrc, mf);
      if (fs.statSync(full).isFile() && !mf.endsWith('.bak')) syncList.push(path.join('scene', 'media', mf));
    }
  }
  for (const f of syncList) {
    const a = path.join(src, f);
    if (!fs.existsSync(a)) continue;
    const b = path.join(toRoot, safeId, f);
    fs.mkdirSync(path.dirname(b), { recursive: true });
    if (fs.existsSync(b)) {
      if (fs.readFileSync(a).equals(fs.readFileSync(b))) continue;
      if (keepBackup) fs.copyFileSync(b, `${b}.bak`);
    }
    fs.copyFileSync(a, b);
    copied++;
  }
  const srcMedia = path.join(src, 'scene', 'media');
  if (fs.existsSync(srcMedia) && fs.statSync(srcMedia).isDirectory()) {
    const dstMedia = path.join(toRoot, safeId, 'scene', 'media');
    fs.mkdirSync(dstMedia, { recursive: true });
    for (const file of fs.readdirSync(srcMedia)) {
      const a = path.join(srcMedia, file);
      if (!fs.statSync(a).isFile()) continue;
      const b = path.join(dstMedia, file);
      if (fs.existsSync(b) && fs.readFileSync(a).equals(fs.readFileSync(b))) continue;
      fs.copyFileSync(a, b);
      copied++;
    }
  }
  return { ok: true, direction, jobId: safeId, copied, clip: getClipDetail(safeId, opts) };
}

export async function generateClipAudioPreview(jobId, { baseDir, force = false } = {}, opts = {}) {
  const safeId = sanitizeJobId(jobId);
  const detail = getClipDetail(safeId, opts);
  if (!detail) {
    const err = new Error('Không tìm thấy clip');
    err.status = 404;
    throw err;
  }
  const settings = loadVoiceSettings(baseDir);
  return mixAudioFromJson({
    workDir: path.join(detail.primaryDir, 'audio-work'),
    outWav: path.join(detail.primaryDir, 'preview-audio.wav'),
    metaPath: path.join(detail.primaryDir, 'preview-audio.meta.json'),
    durationS: detail.durationS,
    audioJson: detail.audio,
    settings,
    force,
  });
}

function runCmd(cmd, args, { cwd, onLine } = {}) {
  return new Promise((resolve, reject) => {
    const proc = spawn(cmd, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    const emit = (chunk, isErr) => {
      const text = chunk.toString();
      if (isErr) stderr += text;
      else stdout += text;
      if (onLine) {
        for (const line of text.split(/\r?\n/)) {
          if (line.trim()) onLine(line.trim());
        }
      }
    };
    proc.stdout.on('data', (c) => emit(c, false));
    proc.stderr.on('data', (c) => emit(c, true));
    proc.on('error', reject);
    proc.on('close', (code) => {
      if (code === 0) resolve({ stdout, stderr });
      else reject(new Error(`Lệnh thoát mã ${code}: ${(stderr || stdout).slice(-400)}`));
    });
  });
}

export async function renderClipWithLumReels(jobId, { baseDir, quality = 'draft', onProgress } = {}, opts = {}) {
  const safeId = sanitizeJobId(jobId);
  const paths = resolvePaths(opts);
  const log = (msg, pct) => onProgress?.({ msg, pct });

  if (!fs.existsSync(path.join(paths.lumreelsDir, 'cli.mjs'))) {
    throw new Error('Không tìm thấy lumreels/cli.mjs trong workspace.');
  }

  // Đảm bảo clip đã có trong lumreels/jobs/<id>
  if (!fs.existsSync(path.join(paths.jobsDir, safeId, 'scene', 'index.html'))) {
    log('1/3 Đang nhập nguồn clip từ clips/ sang lumreels/jobs/...', 15);
    syncClip(safeId, 'import', opts);
  }

  const detail = getClipDetail(safeId, opts);
  if (!detail) throw new Error('Không tìm thấy clip để render.');

  let prebuiltWav = null;
  const hasAnyAudio = Boolean(
    (detail.audio?.music?.style && detail.audio.music.style !== 'none') ||
    (detail.audio?.voice?.speaker && detail.audio.voice.speaker !== 'none') ||
    (Array.isArray(detail.audio?.sfx) && detail.audio.sfx.length > 0),
  );
  if (hasAnyAudio) {
    log('2/3 Đang trộn giọng đọc + nhạc nền + SFX...', 35);
    const mixed = await generateClipAudioPreview(safeId, { baseDir }, opts);
    prebuiltWav = mixed.wavPath;
  }

  const qFlag = ['draft', 'looks', 'delivery'].includes(quality) ? quality : 'draft';
  log(`3/3 Đang render MP4 bằng LumReels (${qFlag})...`, 55);
  const args = ['cli.mjs', 'render', safeId, '--quality', qFlag];
  if (prebuiltWav && fs.existsSync(prebuiltWav)) {
    args.push('--audio', prebuiltWav);
  }
  await runCmd(process.execPath, args, {
    cwd: paths.lumreelsDir,
    onLine: (line) => log(line, 78),
  });

  const mp4Path = path.join(paths.jobsDir, safeId, 'out.mp4');
  const previewPath = path.join(paths.jobsDir, safeId, 'preview.jpg');
  if (!fs.existsSync(mp4Path)) {
    throw new Error(`Render hoàn tất nhưng không tìm thấy ${mp4Path}`);
  }
  log('✅ Render clip MP4 hoàn tất!', 100);
  return {
    jobId: safeId,
    mp4Path,
    previewPath: fs.existsSync(previewPath) ? previewPath : null,
    durationS: detail.durationS,
  };
}

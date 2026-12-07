// Xuất dự án từ Book Studio (hoặc Kênh & BASA3D) sang CapCut Desktop Draft hoặc gói Bundle + phụ đề SRT.
// Import trực tiếp tools/capcut-mcp/src/core.js (0 dependency ngoài, atomic save + backup + validate).
import fs from 'node:fs';
import path from 'node:path';
import { CapCutDraft, listDrafts, cloneDraft, capcutRunning, DRAFTS_DIR, _us } from '../tools/capcut-mcp/src/core.js';
import { getBooksDir } from '../books/store.mjs';
import { episodeSceneDir, buildTimelinePlan, normalizeCrop } from './video-gen.mjs';
import { buildSceneSlots } from './visual-sources.mjs';

function settingsPath(baseDir = getBooksDir()) {
  return path.join(baseDir, '.capcut-settings.json');
}

export function loadCapCutSettings(baseDir = getBooksDir()) {
  const file = settingsPath(baseDir);
  let saved = {};
  try {
    if (fs.existsSync(file)) saved = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {}
  return {
    draftsDir: String(saved.draftsDir || process.env.CAPCUT_DRAFTS_DIR || DRAFTS_DIR).trim(),
    baseDraft: String(saved.baseDraft || process.env.CAPCUT_TEMPLATE_DRAFT || '').trim(),
  };
}

export function saveCapCutSettings(patch = {}, baseDir = getBooksDir()) {
  const prev = loadCapCutSettings(baseDir);
  const next = {
    draftsDir: typeof patch.draftsDir === 'string' && patch.draftsDir.trim() ? patch.draftsDir.trim() : prev.draftsDir,
    baseDraft: typeof patch.baseDraft === 'string' ? patch.baseDraft.trim() : prev.baseDraft,
    updatedAt: new Date().toISOString(),
  };
  fs.mkdirSync(baseDir, { recursive: true });
  fs.writeFileSync(settingsPath(baseDir), JSON.stringify(next, null, 2) + '\n', 'utf8');
  return next;
}

export function getCapCutStatus(baseDir = getBooksDir(), { draftsDir: overrideDir } = {}) {
  const settings = loadCapCutSettings(baseDir);
  const draftsDir = overrideDir || settings.draftsDir || DRAFTS_DIR;
  const dirExists = Boolean(draftsDir && fs.existsSync(draftsDir));
  const drafts = dirExists ? listDrafts(draftsDir) : [];
  const running = capcutRunning();

  // Kiểm tra draft nào có sẵn template text để gợi ý
  const enriched = drafts.map((d) => {
    let hasTextTemplate = false;
    let hasVideoTemplate = false;
    try {
      const content = JSON.parse(fs.readFileSync(path.join(draftsDir, d.name, 'draft_content.json'), 'utf8'));
      hasTextTemplate = Array.isArray(content.materials?.texts) && content.materials.texts.length > 0;
      hasVideoTemplate = Array.isArray(content.materials?.videos) && content.materials.videos.length > 0;
    } catch {}
    return { ...d, hasTextTemplate, hasVideoTemplate };
  });

  const recommendedBase =
    (settings.baseDraft && enriched.some((d) => d.name === settings.baseDraft) ? settings.baseDraft : '') ||
    enriched.find((d) => d.hasTextTemplate && d.hasVideoTemplate)?.name ||
    enriched.find((d) => d.hasVideoTemplate)?.name ||
    enriched[0]?.name ||
    '';

  return {
    draftsDir,
    dirExists,
    capcutRunning: running,
    drafts: enriched,
    baseDraft: recommendedBase,
    settings,
  };
}

function fmtSrtTime(sec) {
  const msTotal = Math.max(0, Math.round((Number(sec) || 0) * 1000));
  const hh = Math.floor(msTotal / 3600000);
  const mm = Math.floor((msTotal % 3600000) / 60000);
  const ss = Math.floor((msTotal % 60000) / 1000);
  const ms = msTotal % 1000;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

export function buildSrtFromVoiceLines(voiceLines = [], durationS = 30, voiceMeta = []) {
  if (!Array.isArray(voiceLines) || !voiceLines.length) return '';
  const blocks = [];
  for (let i = 0; i < voiceLines.length; i++) {
    const line = voiceLines[i];
    const start = Number(line.t) || 0;
    const realDur = Number(voiceMeta?.[i]?.dur);
    const nextT = i + 1 < voiceLines.length ? Number(voiceLines[i + 1].t) : durationS;
    const end = Number.isFinite(realDur) && realDur > 0.2
      ? Math.min(durationS, start + realDur)
      : Math.max(start + 0.6, Math.min(durationS, nextT - 0.08));
    blocks.push(`${i + 1}\n${fmtSrtTime(start)} --> ${fmtSrtTime(end)}\n${String(line.text || '').trim()}\n`);
  }
  return blocks.join('\n');
}

function slugifyName(name) {
  return (
    String(name || 'basa-draft')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'basa-draft'
  );
}

function readJsonSafe(file) {
  try {
    return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
  } catch {
    return null;
  }
}

function collectBookAssets(baseDir, book, episode) {
  const epDir = episodeSceneDir(baseDir, book.id, episode.id);
  const sceneDir = path.join(epDir, 'scene');
  const timeline = buildTimelinePlan(book, episode);
  const slots = buildSceneSlots(timeline);
  const audioMeta = readJsonSafe(path.join(epDir, 'preview-audio.meta.json'));
  const mp4File = path.join(epDir, 'out.mp4');
  const previewAudioWav = path.join(epDir, 'preview-audio.wav');

  const visualItems = slots.map((s) => {
    const v = episode.visuals?.[s.slot] || null;
    const crop = normalizeCrop(v?.crop);
    let file = null;
    let kind = 'svg-builtin';
    if (v?.localPath) {
      const candidate = path.join(sceneDir, v.localPath.replace(/^\.\//, ''));
      if (fs.existsSync(candidate)) {
        file = candidate;
        kind = v.kind === 'image' ? 'image' : 'svg';
      }
    }
    return {
      slot: s.slot,
      label: s.label,
      text: s.text,
      t0: s.t0,
      t1: s.t1,
      dur: Number(Math.max(0.5, s.t1 - s.t0).toFixed(2)),
      kind,
      file,
      crop,
    };
  });

  return {
    title: `${book.title} - ${episode.title}`,
    slug: slugifyName(`${book.id}-${episode.id}`),
    durationS: timeline.durationS,
    mp4File: fs.existsSync(mp4File) ? mp4File : null,
    previewAudioWav: fs.existsSync(previewAudioWav) ? previewAudioWav : null,
    audioMeta,
    voiceLines: timeline.voiceLines,
    visualItems,
  };
}

function collectClipAssets(clipDetail) {
  const dir = clipDetail.primaryDir;
  const mp4File = path.join(dir, 'out.mp4');
  const previewAudioWav = path.join(dir, 'preview-audio.wav');
  const voiceLines = clipDetail.audio?.voice?.lines || [];
  return {
    title: `${clipDetail.channelId} - ${clipDetail.title}`,
    slug: slugifyName(`${clipDetail.channelId}-${clipDetail.id}`),
    durationS: clipDetail.durationS,
    mp4File: fs.existsSync(mp4File) ? mp4File : null,
    previewAudioWav: fs.existsSync(previewAudioWav) ? previewAudioWav : null,
    audioMeta: clipDetail.audioMeta || readJsonSafe(path.join(dir, 'preview-audio.meta.json')),
    voiceLines,
    visualItems: (clipDetail.timeline?.slots || []).map((s) => ({
      slot: s.slot,
      label: s.label,
      text: s.text,
      t0: s.t0,
      t1: s.t1,
      dur: Number(Math.max(0.5, s.t1 - s.t0).toFixed(2)),
      kind: 'html-scene',
      file: null,
      crop: normalizeCrop(),
    })),
  };
}

function writeBundleFolder(exportsRoot, assets, srtContent) {
  const bundleDir = path.join(exportsRoot, `capcut-${assets.slug}`);
  const mediaDir = path.join(bundleDir, 'media');
  const audioDir = path.join(bundleDir, 'audio');
  fs.mkdirSync(mediaDir, { recursive: true });
  fs.mkdirSync(audioDir, { recursive: true });

  const copiedMedia = [];
  if (assets.mp4File && fs.existsSync(assets.mp4File)) {
    const dst = path.join(mediaDir, 'video-main.mp4');
    fs.copyFileSync(assets.mp4File, dst);
    copiedMedia.push({ kind: 'video', file: dst });
  }
  for (const v of assets.visualItems) {
    if (v.file && fs.existsSync(v.file)) {
      const ext = path.extname(v.file) || '.png';
      const dst = path.join(mediaDir, `${v.slot}${ext}`);
      fs.copyFileSync(v.file, dst);
      copiedMedia.push({ kind: v.kind, slot: v.slot, t0: v.t0, t1: v.t1, crop: v.crop, file: dst });
    }
  }

  const copiedAudio = [];
  const voiceItems = assets.audioMeta?.voice || [];
  for (let i = 0; i < voiceItems.length; i++) {
    const vi = voiceItems[i];
    if (vi.file && fs.existsSync(vi.file)) {
      const dst = path.join(audioDir, `voice-${String(i + 1).padStart(2, '0')}.wav`);
      fs.copyFileSync(vi.file, dst);
      copiedAudio.push({ kind: 'voice', index: i, t: vi.t, dur: vi.dur, text: vi.text, file: dst });
    }
  }
  if (assets.audioMeta?.musicFile && fs.existsSync(assets.audioMeta.musicFile)) {
    const dst = path.join(audioDir, 'music.wav');
    fs.copyFileSync(assets.audioMeta.musicFile, dst);
    copiedAudio.push({ kind: 'music', t: 0, file: dst });
  }
  if (!copiedAudio.length && assets.previewAudioWav && fs.existsSync(assets.previewAudioWav)) {
    const dst = path.join(audioDir, 'preview-audio-mixed.wav');
    fs.copyFileSync(assets.previewAudioWav, dst);
    copiedAudio.push({ kind: 'mixed', t: 0, file: dst });
  }

  const srtPath = path.join(bundleDir, 'subtitles.srt');
  fs.writeFileSync(srtPath, srtContent, 'utf8');

  const manifestPath = path.join(bundleDir, 'manifest.json');
  fs.writeFileSync(
    manifestPath,
    JSON.stringify(
      {
        title: assets.title,
        durationS: assets.durationS,
        exportedAt: new Date().toISOString(),
        srtPath,
        media: copiedMedia,
        audio: copiedAudio,
        scenes: assets.visualItems.map(({ slot, label, t0, t1, text, crop }) => ({ slot, label, t0, t1, text, crop })),
      },
      null,
      2,
    ) + '\n',
    'utf8',
  );

  return { bundleDir, srtPath, manifestPath, copiedMedia, copiedAudio };
}

export function exportToCapCut({
  sourceType = 'book',
  baseDir = getBooksDir(),
  book = null,
  episode = null,
  clipDetail = null,
  mode = 'multitrack',
  draftName = '',
  baseDraft = '',
  draftsDir: customDraftsDir = '',
  force = false,
} = {}) {
  const assets = sourceType === 'clip' ? collectClipAssets(clipDetail) : collectBookAssets(baseDir, book, episode);
  const srtContent = buildSrtFromVoiceLines(assets.voiceLines, assets.durationS, assets.audioMeta?.voice || []);
  const exportsRoot = path.join(baseDir, 'exports');
  fs.mkdirSync(exportsRoot, { recursive: true });

  // Luôn tạo sẵn gói bundle gọn (để media path ổn định + có file .srt)
  const bundle = writeBundleFolder(exportsRoot, assets, srtContent);

  if (mode === 'bundle') {
    return {
      ok: true,
      mode: 'bundle',
      bundleDir: bundle.bundleDir,
      srtPath: bundle.srtPath,
      manifestPath: bundle.manifestPath,
      stats: { mediaCount: bundle.copiedMedia.length, audioCount: bundle.copiedAudio.length, subtitleCount: assets.voiceLines.length },
      warnings: [],
    };
  }

  const status = getCapCutStatus(baseDir, { draftsDir: customDraftsDir || undefined });
  if (!status.dirExists) {
    const err = new Error(`Không tìm thấy thư mục CapCut Drafts (${status.draftsDir}). Hãy chuyển sang chế độ "Gói thư mục Bundle" hoặc nhập đúng đường dẫn CapCut Drafts.`);
    err.status = 400;
    throw err;
  }
  const chosenBase = baseDraft || status.baseDraft;
  if (!chosenBase) {
    const err = new Error('Chưa có Base Draft mẫu trong CapCut. Hãy mở CapCut tạo 1 dự án mẫu (có 1 ảnh/video + 1 dòng chữ), đóng CapCut rồi bấm lại — hoặc chọn chế độ "Gói thư mục Bundle".');
    err.status = 400;
    throw err;
  }
  if (status.capcutRunning && !force) {
    const err = new Error('CapCut Desktop đang chạy. Hãy đóng CapCut trước khi xuất Draft để tránh bị autosave ghi đè.');
    err.status = 409;
    throw err;
  }

  const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(2, 12);
  const safeName = slugifyName(draftName || `${assets.slug}-${stamp}`);
  const cloned = cloneDraft(chosenBase, safeName, { empty: true, draftsDir: status.draftsDir });
  const draft = new CapCutDraft(safeName, { draftsDir: status.draftsDir, templateDraft: chosenBase });

  // Thiết lập khung hình dọc 9:16 1080×1920
  draft.content.canvas_config = { ...(draft.content.canvas_config || {}), width: 1080, height: 1920, ratio: '9:16' };

  const warnings = [];
  let videoSegments = 0;
  let audioSegments = 0;
  let textSegments = 0;

  // 1. Video / Hình ảnh Track
  if (mode === 'hybrid' && assets.mp4File) {
    const mainMp4 = bundle.copiedMedia.find((m) => m.kind === 'video')?.file || assets.mp4File;
    draft.addVideo(mainMp4, { atUs: 0, durUs: Math.round(assets.durationS * _us) });
    videoSegments++;
  } else {
    const imageAssets = bundle.copiedMedia.filter((m) => m.kind === 'image');
    if (imageAssets.length) {
      for (const img of imageAssets) {
        const crop = normalizeCrop(img.crop);
        const posX = Number((((50 - crop.x) / 50) * 0.35).toFixed(3));
        const posY = Number((((crop.y - 50) / 50) * 0.35).toFixed(3));
        draft.addImage(img.file, {
          atUs: Math.round(img.t0 * _us),
          durUs: Math.round(Math.max(0.5, img.t1 - img.t0) * _us),
          scale: crop.zoom,
          posX,
          posY,
        });
        videoSegments++;
      }
    } else if (assets.mp4File) {
      const mainMp4 = bundle.copiedMedia.find((m) => m.kind === 'video')?.file || assets.mp4File;
      draft.addVideo(mainMp4, { atUs: 0, durUs: Math.round(assets.durationS * _us) });
      videoSegments++;
      warnings.push('Các cảnh hiện tại dùng vector SVG nên đã tự động gắn file MP4 hoàn chỉnh làm Video Track chính.');
    } else {
      warnings.push('Chưa có ảnh bitmap (PNG/JPG) hoặc file MP4 render sẵn — hãy bấm "Gen Video MP4" trước nếu muốn có sẵn Video Track trong CapCut.');
    }
  }

  // 2. Audio Tracks (giọng tách từng câu ở track 1, nhạc nền ở track 2)
  const voiceFiles = bundle.copiedAudio.filter((a) => a.kind === 'voice');
  const musicFile = bundle.copiedAudio.find((a) => a.kind === 'music');
  const mixedFile = bundle.copiedAudio.find((a) => a.kind === 'mixed');

  if (voiceFiles.length) {
    const vTrack = draft.addTrack('audio', 'Voice Lines');
    for (const vf of voiceFiles) {
      draft.addAudio(vf.file, {
        trackIndex: vTrack,
        atUs: Math.round((vf.t || 0) * _us),
        ...(vf.dur ? { durUs: Math.round(vf.dur * _us) } : {}),
      });
      audioSegments++;
    }
  }
  if (musicFile) {
    const mTrack = draft.addTrack('audio', 'Background Music');
    draft.addAudio(musicFile.file, {
      trackIndex: mTrack,
      atUs: 0,
      durUs: Math.round(assets.durationS * _us),
      volume: 0.25,
    });
    audioSegments++;
  } else if (!voiceFiles.length && mixedFile) {
    const aTrack = draft.addTrack('audio', 'Audio Preview');
    draft.addAudio(mixedFile.file, { trackIndex: aTrack, atUs: 0, durUs: Math.round(assets.durationS * _us) });
    audioSegments++;
  }

  // 3. Text Track (nếu base draft có sẵn template text)
  const hasTextTpl = Boolean(draft.templates().text);
  if (hasTextTpl && assets.voiceLines.length) {
    const tTrack = draft.addTrack('text', 'Subtitles');
    for (let i = 0; i < assets.voiceLines.length; i++) {
      const vl = assets.voiceLines[i];
      const realDur = Number(assets.audioMeta?.voice?.[i]?.dur);
      const nextT = i + 1 < assets.voiceLines.length ? Number(assets.voiceLines[i + 1].t) : assets.durationS;
      const dur = Number.isFinite(realDur) && realDur > 0.2 ? realDur : Math.max(0.8, nextT - vl.t - 0.1);
      draft.addText(vl.text, {
        trackIndex: tTrack,
        atUs: Math.round((vl.t || 0) * _us),
        durUs: Math.round(Math.max(0.4, dur) * _us),
        posY: -0.55,
      });
      textSegments++;
    }
  } else if (assets.voiceLines.length) {
    warnings.push('Base Draft chưa có layer chữ mẫu nên phụ đề được xuất sẵn thành file subtitles.srt (bạn kéo file .srt vào CapCut là xong).');
  }

  // Chép thêm file subtitles.srt ngay vào thư mục draft để tiện nhập
  const draftSrtPath = path.join(cloned.dir, 'subtitles.srt');
  fs.writeFileSync(draftSrtPath, srtContent, 'utf8');

  const saved = draft.save({ force });
  return {
    ok: true,
    mode,
    draftName: safeName,
    draftDir: cloned.dir,
    bundleDir: bundle.bundleDir,
    srtPath: draftSrtPath,
    stats: { videoSegments, audioSegments, textSegments, subtitleCount: assets.voiceLines.length },
    warnings,
    validation: saved.validation,
  };
}

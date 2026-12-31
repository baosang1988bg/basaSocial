#!/usr/bin/env node
/**
 * BASA3D Real-Video + Split-Screen Bambu Studio Auto-Compositor
 * -------------------------------------------------------------
 * Dựng tự động video ngắn 9:16 (1080×1920, 30fps, H.264 + AAC -14 LUFS)
 * theo công thức Video Thật (Faceless Real-Hands + Split-Screen Slicer 2 tầng)
 * với 2 lớp chữ chuẩn Safe Zone (TikTok / Reels / Shorts / Universal)
 * và hỗ trợ giữ tiếng thật ASMR + trộn giọng VieNeu / Edge-TTS / giọng thu thật.
 *
 * Cách dùng:
 *   node scripts/build-real-reel.mjs --init-demo
 *   node scripts/build-real-reel.mjs templates/basa3d-real-reel/demo/reel.json --format tiktok --preview
 *   node scripts/build-real-reel.mjs path/to/reel.json --format universal --voice none --safe-guide --preview
 *   node scripts/build-real-reel.mjs path/to/reel.json --all-formats
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WIDTH = 1080;
const HEIGHT = 1920;
const FPS = 30;

// Đồng bộ tọa độ Safe Zone từ content/social-safe-zones.md (khung 1080×1920)
export const SAFE_ZONES = {
  tiktok: {
    label: 'TikTok VN',
    top: 205,
    bottom: 430,
    left: 60,
    right: 175,
    headerY: 222,
    subHeaderY: 292,
    captionY: 1435,
    badgeY: 1482,
  },
  reels: {
    label: 'Facebook / Instagram Reels',
    top: 275,
    bottom: 565,
    left: 65,
    right: 155,
    headerY: 290,
    subHeaderY: 358,
    captionY: 1308,
    badgeY: 1352,
  },
  shorts: {
    label: 'YouTube Shorts',
    top: 295,
    bottom: 565,
    left: 48,
    right: 192,
    headerY: 308,
    subHeaderY: 376,
    captionY: 1308,
    badgeY: 1352,
  },
  universal: {
    label: 'Universal (4 nền tảng)',
    top: 275,
    bottom: 550,
    left: 60,
    right: 192,
    headerY: 290,
    subHeaderY: 358,
    captionY: 1318,
    badgeY: 1362,
  },
  full: {
    label: 'Full-bleed (không thu lề)',
    top: 80,
    bottom: 180,
    left: 40,
    right: 40,
    headerY: 105,
    subHeaderY: 175,
    captionY: 1690,
    badgeY: 1745,
  },
};

function runCmd(cmd, args, { silent = true } = {}) {
  const res = spawnSync(cmd, args, {
    encoding: 'utf8',
    stdio: silent ? ['ignore', 'pipe', 'pipe'] : 'inherit',
  });
  if (res.error) throw res.error;
  if (res.status !== 0) {
    const err = (res.stderr || res.stdout || '').trim().slice(-1200);
    throw new Error(`${cmd} exited with ${res.status}:\n${err}`);
  }
  return res;
}

function probeMedia(filePath) {
  const res = runCmd('ffprobe', [
    '-v', 'error',
    '-print_format', 'json',
    '-show_format',
    '-show_streams',
    filePath,
  ]);
  const info = JSON.parse(res.stdout || '{}');
  const streams = info.streams || [];
  const vStream = streams.find((s) => s.codec_type === 'video');
  const aStream = streams.find((s) => s.codec_type === 'audio');
  const dur = Number(info.format?.duration || vStream?.duration || 0);
  const ext = path.extname(filePath).toLowerCase();
  const isImage = ['.png', '.jpg', '.jpeg', '.webp'].includes(ext) || (!aStream && dur <= 0.05);
  return {
    width: Number(vStream?.width || 0),
    height: Number(vStream?.height || 0),
    hasAudio: Boolean(aStream),
    duration: Number.isFinite(dur) ? dur : 0,
    isImage,
  };
}

function escAssPath(p) {
  // Escape path for FFmpeg libass filter on macOS/Linux/Windows
  return p.replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'");
}

function escAssText(s) {
  return String(s || '')
    .replace(/\\/g, '\\\\')
    .replace(/\{/g, '\\{')
    .replace(/\}/g, '\\}')
    .replace(/\r?\n/g, '\\N')
    .trim();
}

function formatAssTime(sec) {
  const clamped = Math.max(0, Number(sec) || 0);
  const h = Math.floor(clamped / 3600);
  const m = Math.floor((clamped % 3600) / 60);
  const s = Math.floor(clamped % 60);
  const cs = Math.floor((clamped - Math.floor(clamped)) * 100);
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

/**
 * Chia câu thoại tiếng Việt thành các cụm 1–2 từ ngắn kiểu karaoke TikTok/Reels.
 */
function chunkVietnameseCaption(text, maxWordsPerChunk = 2) {
  const clean = String(text || '')
    .replace(/[.,!?;:"“”()[\]]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return [];
  const words = clean.split(' ');
  const chunks = [];
  let i = 0;
  while (i < words.length) {
    const w1 = words[i];
    const w2 = words[i + 1];
    // Nếu từ dài (>7 ký tự) hoặc còn 1 từ cuối → đứng riêng 1 nhịp cho dễ đọc
    if (!w2 || maxWordsPerChunk <= 1 || w1.length >= 8 || (w1.length + w2.length) > 13) {
      chunks.push(w1.toUpperCase());
      i += 1;
    } else {
      chunks.push(`${w1} ${w2}`.toUpperCase());
      i += 2;
    }
  }
  return chunks;
}

/**
 * Tạo file phụ đề .ass gồm 2 lớp chữ chuẩn Safe Zone:
 *  - Header (trên, vàng viền đen, bám sát từng bước)
 *  - SubHeader (dòng phụ ngay dưới Header, ví dụ "ĐẶT -0,1 MM")
 *  - Caption (dưới, trắng viền đen dày, nhảy từng cụm 1-2 từ)
 *  - BrandBadge (nhãn thương hiệu BASA3D tinh tế trong Safe Zone)
 */
function buildAssFile({ beats, safe, fontName = 'Arial', brandWatermark = 'BASA3D', totalDuration = 17 }) {
  const safeRight = safe.right;
  const safeLeft = safe.left;
  // Vùng trên (y < 450) không bị cột icon phải che -> căn giữa cân đối trục màn hình
  const headerMarginL = 68;
  const headerMarginR = 68;
  const captionMarginL = Math.max(60, safeLeft);
  const captionMarginR = Math.max(60, safeRight);
  const captionMarginV = Math.max(80, HEIGHT - safe.captionY);
  const badgeMarginV = Math.max(60, HEIGHT - safe.badgeY);

  const lines = [
    '[Script Info]',
    'ScriptType: v4.00+',
    `PlayResX: ${WIDTH}`,
    `PlayResY: ${HEIGHT}`,
    'WrapStyle: 2',
    'ScaledBorderAndShadow: yes',
    '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    // Header: Vàng tươi #FFD43B (ASS BGR = 3BD4FF), viền đen đậm 5px
    `Style: Header,${fontName},54,&H003BD4FF,&H0000FFFF,&H00121212,&H88000000,-1,0,0,0,100,100,1.2,0,1,5.2,2.2,8,${headerMarginL},${headerMarginR},${safe.headerY},1`,
    // SubHeader: Trắng nổi bật trên nền tối bán trong suốt
    `Style: SubHeader,${fontName},38,&H00FFFFFF,&H0000FFFF,&H00121212,&HBB141414,-1,0,0,0,100,100,1.0,0,3,10,0,8,${headerMarginL},${headerMarginR},${safe.subHeaderY},1`,
    // Caption: Trắng tinh #FFFFFF, viền đen dày 7.5px kiểu Reels/TikTok
    `Style: Caption,${fontName},72,&H00FFFFFF,&H003BD4FF,&H000A0A0A,&H99000000,-1,0,0,0,100,100,0.8,0,1,7.5,2.5,2,${captionMarginL},${captionMarginR},${captionMarginV},1`,
    // TagLeft / TagRight cho compare-split (đặt gọn phía dưới Header)
    `Style: TagFail,${fontName},38,&H00FFFFFF,&H00FFFFFF,&H00741DE1,&H00741DE1,-1,0,0,0,100,100,1.0,0,3,12,0,7,80,560,${safe.headerY + 95},1`,
    `Style: TagPass,${fontName},38,&H00FFFFFF,&H00FFFFFF,&H0042AE00,&H0042AE00,-1,0,0,0,100,100,1.0,0,3,12,0,9,560,80,${safe.headerY + 95},1`,
    // BrandBadge: Pill thương hiệu BASA3D xanh dương (#1374F6 -> BGR F67413) rõ nét ở beat cuối
    `Style: BrandBadge,${fontName},38,&H00FFFFFF,&H00FFFFFF,&H00F67413,&H00F67413,-1,0,0,0,100,100,1.2,0,3,12,0,2,${captionMarginL},${captionMarginR},${badgeMarginV},1`,
    '',
    '[Events]',
    'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
  ];

  for (const b of beats) {
    const t0 = b.startTime;
    const t1 = b.endTime;

    if (b.header) {
      const hText = escAssText(b.header.toUpperCase());
      lines.push(
        `Dialogue: 2,${formatAssTime(t0)},${formatAssTime(t1)},Header,,0,0,0,,{\\fad(70,50)}${hText}`
      );
    }

    if (b.subHeader) {
      const sText = escAssText(b.subHeader.toUpperCase());
      lines.push(
        `Dialogue: 2,${formatAssTime(t0)},${formatAssTime(t1)},SubHeader,,0,0,0,,{\\fad(80,50)}${sText}`
      );
    }

    if (b.type === 'compare-split') {
      const lTag = escAssText((b.leftLabel || 'TRƯỚC · LỖI').toUpperCase());
      const rTag = escAssText((b.rightLabel || 'SAU · MƯỢT').toUpperCase());
      lines.push(`Dialogue: 2,${formatAssTime(t0)},${formatAssTime(t1)},TagFail,,0,0,0,,${lTag}`);
      lines.push(`Dialogue: 2,${formatAssTime(t0)},${formatAssTime(t1)},TagPass,,0,0,0,,${rTag}`);
    }

    // Lớp 2: Phụ đề karaoke từng cụm 1-2 từ (tắt được bằng showCaptions: false ở beat cuối so sánh)
    if (b.showCaptions !== false) {
      const chunks = Array.isArray(b.captionChunks) && b.captionChunks.length
        ? b.captionChunks.map((c) => String(c).toUpperCase())
        : chunkVietnameseCaption(b.captionText || b.voiceText || '', b.maxWordsPerChunk || 2);

      if (chunks.length > 0) {
        const speakStart = t0 + (b.voiceOffset || 0.06);
        const speakDur = Math.max(0.4, (b.voiceDur || (t1 - t0 - 0.12)));
        const span = Math.min(speakDur, Math.max(0.4, t1 - speakStart - 0.04));
        // Phân bổ thời lượng theo số ký tự để khớp tốc độ đọc tự nhiên hơn
        const weights = chunks.map((c) => Math.max(3, c.replace(/\s+/g, '').length));
        const totalW = weights.reduce((a, x) => a + x, 0);
        let cur = speakStart;
        for (let idx = 0; idx < chunks.length; idx++) {
          const dt = (span * weights[idx]) / totalW;
          const cEnd = idx === chunks.length - 1 ? Math.min(t1 - 0.02, cur + dt) : cur + dt;
          const anim = '{\\fscx112\\fscy112\\t(0,85,\\fscx100\\fscy100)}';
          lines.push(
            `Dialogue: 3,${formatAssTime(cur)},${formatAssTime(Math.max(cur + 0.08, cEnd))},Caption,,0,0,0,,${anim}${escAssText(chunks[idx])}`
          );
          cur = cEnd;
        }
      }
    }

    if (b.outroBadge) {
      lines.push(
        `Dialogue: 2,${formatAssTime(t0)},${formatAssTime(t1)},BrandBadge,,0,0,0,,{\\fad(120,80)}${escAssText(b.outroBadge)}`
      );
    }
  }

  if (brandWatermark && !beats.some((b) => b.outroBadge)) {
    lines.push(
      `Dialogue: 1,${formatAssTime(0)},${formatAssTime(totalDuration)},BrandBadge,,0,0,0,,${escAssText(brandWatermark)}`
    );
  }

  return lines.join('\n') + '\n';
}

/**
 * Render từng beat thành phân đoạn chuẩn 1080×1920 30fps + audio 48kHz stereo đồng nhất.
 */
function renderBeatSegment({ beat, index, baseDir, workDir, safe, keepClipAudio }) {
  const segPath = path.join(workDir, `seg_${String(index).padStart(2, '0')}.mp4`);
  const dur = Math.max(0.5, Number(beat.duration || 2.5));
  const speed = Math.max(0.5, Math.min(2.0, Number(beat.speed || 1.0)));
  const asmrGain = Number.isFinite(Number(beat.asmrGain)) ? Number(beat.asmrGain) : 0.55;

  const resolveSrc = (rel) => {
    const p = path.isAbsolute(rel) ? rel : path.resolve(baseDir, rel);
    if (!fs.existsSync(p)) throw new Error(`Không tìm thấy file media cho beat #${index + 1}: ${p}`);
    return p;
  };

  if (beat.type === 'real') {
    const src = resolveSrc(beat.src);
    const meta = probeMedia(src);
    const trimStart = Math.max(0, Number(beat.start || 0));
    const srcDurNeeded = dur * speed;

    const inputs = meta.isImage
      ? ['-loop', '1', '-t', String(dur), '-i', src]
      : ['-ss', String(trimStart), '-t', String(srcDurNeeded + 0.25), '-i', src];

    // Giữ tỉ lệ fill 9:16, cho phép dịch khung nhẹ bằng cropOffsetX/Y (-0.5..0.5)
    const ox = Number(beat.cropOffsetX || 0);
    const oy = Number(beat.cropOffsetY || 0);
    const cropExpr = `crop=${WIDTH}:${HEIGHT}:max(0\\,min(iw-${WIDTH}\\,(iw-${WIDTH})/2+(${ox})*(iw-${WIDTH}))):max(0\\,min(ih-${HEIGHT}\\,(ih-${HEIGHT})/2+(${oy})*(ih-${HEIGHT})))`;
    const vFilter = [
      `scale=${WIDTH}:${HEIGHT}:force_original_aspect_ratio=increase`,
      cropExpr,
      speed !== 1 ? `setpts=PTS/${speed.toFixed(4)}` : null,
      `fps=${FPS}`,
      'setsar=1',
      'format=yuv420p',
    ].filter(Boolean).join(',');

    let aArgs;
    if (keepClipAudio && meta.hasAudio && !meta.isImage) {
      const aFilter = [
        speed !== 1 ? `atempo=${speed.toFixed(3)}` : null,
        `volume=${asmrGain.toFixed(2)}`,
        'aresample=48000',
        `apad=whole_dur=${dur.toFixed(3)}`,
        `atrim=0:${dur.toFixed(3)}`,
      ].filter(Boolean).join(',');
      aArgs = ['-filter_complex', `[0:v]${vFilter}[v];[0:a]${aFilter}[a]`, '-map', '[v]', '-map', '[a]'];
    } else {
      inputs.push('-f', 'lavfi', '-t', String(dur), '-i', 'anullsrc=r=48000:cl=stereo');
      aArgs = ['-filter_complex', `[0:v]${vFilter}[v]`, '-map', '[v]', '-map', '1:a'];
    }

    runCmd('ffmpeg', [
      '-y', '-v', 'error',
      ...inputs,
      ...aArgs,
      '-t', String(dur),
      '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
      segPath,
    ]);
    return segPath;
  }

  if (beat.type === 'slicer-split') {
    const src = resolveSrc(beat.src);
    const meta = probeMedia(src);
    const trimStart = Math.max(0, Number(beat.start || 0));
    const srcDurNeeded = dur * speed;

    const inputs = meta.isImage
      ? ['-loop', '1', '-t', String(dur), '-i', src]
      : ['-ss', String(trimStart), '-t', String(srcDurNeeded + 0.25), '-i', src];

    // Tính khung Split-Screen 2 tầng nằm gọn TRONG Safe Zone giữa Header và Caption (ép chẵn để chuẩn yuv420p)
    const even = (n) => Math.max(2, Math.floor(n / 2) * 2);
    const topStartY = even(beat.subHeader ? safe.subHeaderY + 62 : safe.headerY + 76);
    const bottomEndY = even(safe.captionY - 96);
    const availH = even(Math.max(520, bottomEndY - topStartY));
    const gap = 18;
    const topCardH = even(availH * 0.38);
    const botCardH = even(availH - topCardH - gap);

    // Tầng trên (toàn cảnh Bambu Studio — nằm trên vùng icon phải y≈820 nên rộng thoáng 960px)
    const topCardW = 960;
    const topCardX = even((WIDTH - topCardW) / 2);
    const topCardY = topStartY;

    // Tầng dưới (zoom panel thông số — chừa cột icon bên phải để KHÔNG BAO GIỜ bị che nút Tim/Share)
    const botCardMaxRight = WIDTH - Math.max(safe.right, 150);
    const botCardX = even(Math.max(safe.left + 8, 68));
    const botCardW = even(Math.min(820, botCardMaxRight - botCardX));
    const botCardY = even(topCardY + topCardH + gap);

    // Normalized crop regions on the 16:9 slicer screen recording
    const ov = beat.overviewCrop || { x: 0.0, y: 0.0, w: 1.0, h: 1.0 };
    const zm = beat.zoomCrop || { x: 0.0, y: 0.20, w: 0.28, h: 0.72 };

    const innerTopW = even(topCardW - 12);
    const innerTopH = even(topCardH - 12);
    const innerBotW = even(botCardW - 12);
    const innerBotH = even(botCardH - 12);

    const speedFilter = speed !== 1 ? `,setpts=PTS/${speed.toFixed(4)}` : '';
    const baseSplit = `[0:v]fps=${FPS}${speedFilter},setsar=1,split=3[sbg][stop][sbot]`;

    // Nền mờ tối sang trọng
    const bgChain = `[sbg]scale=${WIDTH}:${HEIGHT}:force_original_aspect_ratio=increase,crop=${WIDTH}:${HEIGHT},gblur=sigma=26,eq=brightness=-0.34:saturation=0.7[bg]`;

    // Tầng trên: toàn cảnh Bambu Studio với viền xám tối sắc nét
    const ovCrop = `crop=iw*${ov.w}:ih*${ov.h}:iw*${ov.x}:ih*${ov.y}`;
    const topChain = `[stop]${ovCrop},scale=${innerTopW}:${innerTopH}:force_original_aspect_ratio=decrease:force_divisible_by=2,pad=${innerTopW}:${innerTopH}:(ow-iw)/2:(oh-ih)/2:color=#1E2024,pad=${topCardW}:${topCardH}:6:6:color=#333942[topcard]`;

    // Tầng dưới: phóng to panel thông số + khung highlight cam #E86A17 vẽ TRƯỚC khi scale để tọa độ luôn khớp tuyệt đối trên mọi Safe Zone
    const zmCrop = `crop=iw*${zm.w}:ih*${zm.h}:iw*${zm.x}:ih*${zm.y}`;
    let highlightStr = '';
    if (beat.highlightBox) {
      const hb = beat.highlightBox;
      highlightStr = `,drawbox=x=iw*${hb.rx}:y=ih*${hb.ry}:w=iw*${hb.rw}:h=ih*${hb.rh}:color=#E86A17@0.95:t=5`;
    }
    const botFit = beat.zoomFit === 'contain'
      ? `scale=${innerBotW}:${innerBotH}:force_original_aspect_ratio=decrease:force_divisible_by=2:flags=lanczos,pad=${innerBotW}:${innerBotH}:(ow-iw)/2:(oh-ih)/2:color=#FFFFFF`
      : `scale=${innerBotW}:${innerBotH}:force_original_aspect_ratio=increase:force_divisible_by=2:flags=lanczos,crop=${innerBotW}:${innerBotH}:(iw-ow)/2:(ih-oh)/2`;
    const botChain = `[sbot]${zmCrop}${highlightStr},${botFit},pad=${botCardW}:${botCardH}:6:6:color=#00AE42[botcard]`;

    const compChain = `[bg][topcard]overlay=${topCardX}:${topCardY}[tmp1];[tmp1][botcard]overlay=${botCardX}:${botCardY},format=yuv420p[v]`;
    const filterComplex = `${baseSplit};${bgChain};${topChain};${botChain};${compChain}`;

    inputs.push('-f', 'lavfi', '-t', String(dur), '-i', 'anullsrc=r=48000:cl=stereo');
    runCmd('ffmpeg', [
      '-y', '-v', 'error',
      ...inputs,
      '-filter_complex', filterComplex,
      '-map', '[v]', '-map', '1:a',
      '-t', String(dur),
      '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
      segPath,
    ]);
    return segPath;
  }

  if (beat.type === 'compare-split') {
    const leftSrc = resolveSrc(beat.leftSrc);
    const rightSrc = resolveSrc(beat.rightSrc);
    const lMeta = probeMedia(leftSrc);
    const rMeta = probeMedia(rightSrc);
    const halfW = WIDTH / 2;

    const inputs = [];
    if (lMeta.isImage) inputs.push('-loop', '1', '-t', String(dur), '-i', leftSrc);
    else inputs.push('-ss', String(beat.leftStart || 0), '-t', String(dur + 0.25), '-i', leftSrc);

    if (rMeta.isImage) inputs.push('-loop', '1', '-t', String(dur), '-i', rightSrc);
    else inputs.push('-ss', String(beat.rightStart || 0), '-t', String(dur + 0.25), '-i', rightSrc);

    inputs.push('-f', 'lavfi', '-t', String(dur), '-i', 'anullsrc=r=48000:cl=stereo');

    const fc = [
      `[0:v]scale=${halfW}:${HEIGHT}:force_original_aspect_ratio=increase,crop=${halfW}:${HEIGHT},fps=${FPS},setsar=1[lv]`,
      `[1:v]scale=${halfW}:${HEIGHT}:force_original_aspect_ratio=increase,crop=${halfW}:${HEIGHT},fps=${FPS},setsar=1[rv]`,
      `[lv][rv]hstack=inputs=2,drawbox=x=${halfW - 3}:y=0:w=6:h=${HEIGHT}:color=white@0.9:t=fill,format=yuv420p[v]`,
    ].join(';');

    runCmd('ffmpeg', [
      '-y', '-v', 'error',
      ...inputs,
      '-filter_complex', fc,
      '-map', '[v]', '-map', '2:a',
      '-t', String(dur),
      '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
      segPath,
    ]);
    return segPath;
  }

  throw new Error(`Loại beat không hỗ trợ: "${beat.type}". Dùng: real | slicer-split | compare-split`);
}

/**
 * Gọi bộ máy TTS có sẵn của BaSaSocial (lumreels/engine/audio/voice.mjs: VieNeu → edge-tts)
 * kèm content/voice-lexicon.json để phát âm chuẩn thuật ngữ in 3D.
 */
async function synthesizeBeatVoices({ beats, audioCfg, workDir }) {
  const voiceModPath = path.join(ROOT, 'lumreels', 'engine', 'audio', 'voice.mjs');
  if (!fs.existsSync(voiceModPath)) {
    throw new Error(`Không tìm thấy engine giọng đọc tại ${voiceModPath}`);
  }
  const { synthVoice } = await import(pathToFileURL(voiceModPath).href);
  const voiceCacheDir = path.join(workDir, 'tts');
  fs.mkdirSync(voiceCacheDir, { recursive: true });

  const lines = [];
  const lineIndexByBeat = new Map();
  for (let i = 0; i < beats.length; i++) {
    const b = beats[i];
    if (b.voiceText && String(b.voiceText).trim()) {
      lineIndexByBeat.set(i, lines.length);
      lines.push({
        t: 0,
        text: String(b.voiceText).trim(),
        ...(b.voiceSay ? { say: String(b.voiceSay).trim() } : {}),
      });
    }
  }
  if (!lines.length) return [];

  const engine = audioCfg.engine || 'vieneu';
  const voice = audioCfg.voice || 'Hải Đăng';
  const speed = Number(audioCfg.speed || 1.06);
  const results = await synthVoice(lines, voiceCacheDir, {
    engine,
    voice,
    speed,
    fallback: true,
  });

  return beats.map((b, idx) => {
    const li = lineIndexByBeat.get(idx);
    return li !== undefined ? results[li] : null;
  });
}

/**
 * Tạo filter overlay Safe Zone Debug (vùng đỏ bán trong suốt báo các vùng bị UI che)
 * dùng khi truyền cờ --safe-guide để kiểm tra trực quan.
 */
function buildSafeGuideFilters(safe) {
  return [
    `drawbox=x=0:y=0:w=${WIDTH}:h=${safe.top}:color=red@0.26:t=fill`,
    `drawbox=x=0:y=${HEIGHT - safe.bottom}:w=${WIDTH}:h=${safe.bottom}:color=red@0.26:t=fill`,
    `drawbox=x=${WIDTH - safe.right}:y=820:w=${safe.right}:h=${HEIGHT - safe.bottom - 820}:color=orange@0.28:t=fill`,
    `drawbox=x=${safe.left}:y=${safe.top}:w=${WIDTH - safe.left - safe.right}:h=${HEIGHT - safe.top - safe.bottom}:color=lime@0.85:t=3`,
  ].join(',');
}

/**
 * Xuất lưới xem trước 4×2 (8 khung hình trải đều theo từng beat) để kiểm tra chữ & bố cục.
 */
function exportContactSheet(mp4Path, outPngPath, beats) {
  const tmpDir = path.join(path.dirname(outPngPath), '.preview_frames');
  fs.mkdirSync(tmpDir, { recursive: true });
  const total = beats[beats.length - 1]?.endTime || 16;
  const sampleTimes = [];
  for (const b of beats) {
    sampleTimes.push(Math.min(total - 0.15, b.startTime + Math.min(0.85, (b.endTime - b.startTime) * 0.55)));
  }
  while (sampleTimes.length < 8) {
    sampleTimes.push(Math.max(0.1, total - 0.25));
  }
  const picks = sampleTimes.slice(0, 8);
  const frameFiles = [];
  for (let i = 0; i < picks.length; i++) {
    const f = path.join(tmpDir, `f_${i}.png`);
    runCmd('ffmpeg', [
      '-y', '-v', 'error',
      '-ss', picks[i].toFixed(2),
      '-i', mp4Path,
      '-frames:v', '1',
      '-vf', 'scale=360:640',
      f,
    ]);
    frameFiles.push(f);
  }
  const inputs = frameFiles.flatMap((f) => ['-i', f]);
  runCmd('ffmpeg', [
    '-y', '-v', 'error',
    ...inputs,
    '-filter_complex',
    '[0:v][1:v][2:v][3:v]hstack=inputs=4[top];[4:v][5:v][6:v][7:v]hstack=inputs=4[bot];[top][bot]vstack=inputs=2[grid]',
    '-map', '[grid]',
    outPngPath,
  ]);
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

export async function buildRealReel(manifestPath, options = {}) {
  const absManifest = path.resolve(manifestPath);
  const baseDir = path.dirname(absManifest);
  const cfg = JSON.parse(fs.readFileSync(absManifest, 'utf8'));

  const format = options.format || cfg.safeZone || 'tiktok';
  const safe = SAFE_ZONES[format];
  if (!safe) throw new Error(`Format Safe Zone không hợp lệ: ${format}`);

  const voiceMode = options.voice || cfg.audio?.voiceMode || 'tts';
  const keepClipAudio = cfg.audio?.keepClipAudio !== false;
  const slug = cfg.slug || path.basename(baseDir);
  const workDir = path.join(baseDir, '.build', format);
  fs.mkdirSync(workDir, { recursive: true });

  const outPath = options.out
    ? path.resolve(options.out)
    : path.join(ROOT, 'videos', 'real', format, `${slug}-${format}.mp4`);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });

  console.log(`\n🎬 BASA3D Real-Video Builder · ${slug} · format=${format} (${safe.label}) · voice=${voiceMode}`);

  const beats = (cfg.beats || []).map((b) => ({ ...b }));
  if (!beats.length) throw new Error('Manifest thiếu mảng "beats"');

  // Bước 1: Tạo giọng đọc TTS nếu voiceMode === 'tts'
  let ttsFiles = beats.map(() => null);
  if (voiceMode === 'tts') {
    try {
      console.log('  🎙️  Đang tạo giọng đọc (VieNeu / edge-tts + voice-lexicon.json)...');
      ttsFiles = await synthesizeBeatVoices({ beats, audioCfg: cfg.audio || {}, workDir });
    } catch (err) {
      console.warn(`  ⚠️  Không tạo được TTS (${err.message.split('\n')[0]}). Chuyển sang chế độ giữ tiếng gốc/không voice.`);
    }
  }

  // Bước 2: Chốt mốc thời gian từng beat (autoTiming giúp lời thoại không bao giờ bị cắt cụt)
  let cursor = 0;
  for (let i = 0; i < beats.length; i++) {
    const b = beats[i];
    const tts = ttsFiles[i];
    const padTail = Number(b.padTail ?? 0.22);
    if (tts && tts.dur > 0) {
      b.voiceDur = tts.dur;
      b.voiceFile = tts.file;
      if (b.duration === 'auto' || (!b.duration && cfg.autoTiming !== false)) {
        b.duration = Math.max(Number(b.minDuration || 1.8), Number((tts.dur + padTail).toFixed(2)));
      } else if (Number(b.duration) < tts.dur + 0.1) {
        console.log(`  ⏱️  Beat #${i + 1}: kéo dài nhẹ ${b.duration}s → ${(tts.dur + padTail).toFixed(2)}s để đủ câu thoại`);
        b.duration = Number((tts.dur + padTail).toFixed(2));
      }
    } else {
      b.duration = Number(b.duration || 2.5);
    }
    b.startTime = Number(cursor.toFixed(3));
    cursor += b.duration;
    b.endTime = Number(cursor.toFixed(3));
  }
  const totalDuration = Number(cursor.toFixed(3));
  console.log(`  ⏱️  Tổng thời lượng: ${totalDuration.toFixed(2)}s (${beats.length} beats)`);

  // Bước 3: Render từng phân đoạn video chuẩn 1080×1920 30fps
  const segPaths = [];
  for (let i = 0; i < beats.length; i++) {
    const b = beats[i];
    console.log(`  🎞️  Beat #${i + 1}/${beats.length} [${b.type}] ${b.startTime.toFixed(1)}s–${b.endTime.toFixed(1)}s · ${b.header || ''}`);
    const seg = renderBeatSegment({ beat: b, index: i, baseDir, workDir, safe, keepClipAudio });
    segPaths.push(seg);
  }

  // Bước 4: Nối liền các beat (concat demuxer siêu nhanh vì đồng nhất codec/fps/sample-rate)
  const concatListPath = path.join(workDir, 'concat.txt');
  fs.writeFileSync(
    concatListPath,
    segPaths.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join('\n') + '\n',
    'utf8'
  );
  const rawConcatPath = path.join(workDir, 'concat_raw.mp4');
  runCmd('ffmpeg', [
    '-y', '-v', 'error',
    '-f', 'concat', '-safe', '0',
    '-i', concatListPath,
    '-c', 'copy',
    rawConcatPath,
  ]);

  // Bước 5: Tạo file phụ đề 2 lớp (.ass) chuẩn Safe Zone
  const assPath = path.join(workDir, 'overlays.ass');
  const assContent = buildAssFile({
    beats,
    safe,
    fontName: cfg.typography?.fontName || 'Arial',
    brandWatermark: cfg.brand?.watermark ?? 'BASA3D',
    totalDuration,
  });
  fs.writeFileSync(assPath, assContent, 'utf8');

  // Bước 6: Trộn lớp chữ ASS (+ Safe Guide nếu yêu cầu) và trộn âm thanh (Clip ASMR + Voiceover + Loudnorm -14 LUFS)
  const fontsDir = cfg.typography?.fontsDir
    ? path.resolve(baseDir, cfg.typography.fontsDir)
    : path.join(ROOT, 'templates', 'basa3d-real-reel', 'fonts');
  const hasCustomFonts = fs.existsSync(fontsDir) && fs.readdirSync(fontsDir).some((f) => /\.(ttf|otf)$/i.test(f));

  const assFilter = hasCustomFonts
    ? `ass='${escAssPath(assPath)}':fontsdir='${escAssPath(fontsDir)}'`
    : `ass='${escAssPath(assPath)}'`;
  const vfChain = options.safeGuide ? `${assFilter},${buildSafeGuideFilters(safe)}` : assFilter;

  const finalInputs = ['-i', rawConcatPath];
  const filterParts = [`[0:v]${vfChain}[vout]`];
  const mixInputs = [];

  // Kênh 0: âm thanh thật từ các clip (ASMR)
  const bgGain = keepClipAudio ? Number(cfg.audio?.clipAudioGain ?? 0.65) : 0.0;
  filterParts.push(`[0:a]volume=${bgGain.toFixed(2)}[basea]`);
  mixInputs.push('[basea]');

  // Kênh voiceover (từ TTS từng beat hoặc file thu âm ngoài)
  if (voiceMode === 'file' && cfg.audio?.voiceFile) {
    const vf = path.isAbsolute(cfg.audio.voiceFile)
      ? cfg.audio.voiceFile
      : path.resolve(baseDir, cfg.audio.voiceFile);
    if (!fs.existsSync(vf)) throw new Error(`Không tìm thấy file voiceover: ${vf}`);
    finalInputs.push('-i', vf);
    filterParts.push(`[1:a]aresample=48000,aformat=channel_layouts=stereo,volume=1.15[vo]`);
    mixInputs.push('[vo]');
  } else if (voiceMode === 'tts') {
    let idxCounter = 1;
    for (const b of beats) {
      if (!b.voiceFile || !fs.existsSync(b.voiceFile)) continue;
      finalInputs.push('-i', b.voiceFile);
      const delayMs = Math.round((b.startTime + (b.voiceOffset || 0.05)) * 1000);
      filterParts.push(
        `[${idxCounter}:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${delayMs}|${delayMs},volume=1.2[v${idxCounter}]`
      );
      mixInputs.push(`[v${idxCounter}]`);
      idxCounter += 1;
    }
  }

  const loudnorm = cfg.audio?.loudnorm !== false ? ',loudnorm=I=-14:TP=-1.0:LRA=11' : '';
  if (mixInputs.length > 1) {
    filterParts.push(
      `${mixInputs.join('')}amix=inputs=${mixInputs.length}:duration=first:dropout_transition=0:normalize=0${loudnorm}[aout]`
    );
  } else {
    filterParts.push(`[basea]anull${loudnorm}[aout]`);
  }

  runCmd('ffmpeg', [
    '-y', '-v', 'error',
    ...finalInputs,
    '-filter_complex', filterParts.join(';'),
    '-map', '[vout]',
    '-map', '[aout]',
    '-t', String(totalDuration),
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
    outPath,
  ]);

  console.log(`  ✅ Xuất thành công: ${path.relative(ROOT, outPath)}`);

  let previewPath = null;
  if (options.preview) {
    previewPath = outPath.replace(/\.mp4$/i, '-preview-grid.png');
    exportContactSheet(outPath, previewPath, beats);
    console.log(`  🖼️  Lưới kiểm hình 8 khung: ${path.relative(ROOT, previewPath)}`);
  }

  return { outPath, previewPath, totalDuration };
}

/**
 * Tạo bộ dữ liệu giả lập (demo) gồm 3 clip tay 9:16 + 1 clip mô phỏng màn hình Bambu Studio 16:9
 * để kiểm thử toàn bộ pipeline trước khi quay clip thật.
 */
function initDemoProject() {
  const demoDir = path.join(ROOT, 'templates', 'basa3d-real-reel', 'demo');
  const rawDir = path.join(demoDir, 'raw');
  fs.mkdirSync(rawDir, { recursive: true });

  console.log('🧪 Đang tạo bộ media giả lập (3 clip 9:16 + 1 màn hình Bambu Studio 16:9)...');

  // 1) 01_fail.mp4 — 9:16 nền xám trung tính + mô phỏng bu-lông hồng bị kẹt (có tiếng cạch nhựa)
  runCmd('ffmpeg', [
    '-y', '-v', 'error',
    '-f', 'lavfi', '-i', 'color=c=#C8CBCF:s=1080x1920:d=5.5:r=30',
    '-f', 'lavfi', '-i', 'sine=frequency=240:duration=5.5',
    '-filter_complex',
    "[0:v]drawbox=x=0:y=1340:w=1080:h=580:color=#23262A:t=fill," +
      "drawbox=x=390:y=780:w=300:h=420:color=#D9267A:t=fill," +
      "drawbox=x=350:y=720:w=380:h=95:color=#B81D65:t=fill," +
      "drawbox=x=355:y=920:w=370:h=105:color=#EC4899:t=fill," +
      "drawtext=text='FAIL CLIP (PINK BOLT STUCK)':fontcolor=white:fontsize=34:x=(w-text_w)/2:y=620[v];" +
      "[1:a]volume=0.06,aeval='val(0)*gt(mod(t,0.7),0.58)'[a]",
    '-map', '[v]', '-map', '[a]',
    '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-ar', '48000', '-ac', '2',
    path.join(rawDir, '01_fail.mp4'),
  ]);

  // 2) 02_slicer.mp4 — 16:9 (1920×1080) mô phỏng màn hình Bambu Studio (panel trái + bàn in PEI xanh phải)
  runCmd('ffmpeg', [
    '-y', '-v', 'error',
    '-f', 'lavfi', '-i', 'color=c=#22252A:s=1920x1080:d=8.5:r=30',
    '-vf',
    // Thanh top Bambu Studio
    "drawbox=x=0:y=0:w=1920:h=56:color=#16181C:t=fill," +
      "drawbox=x=24:y=12:w=180:h=32:color=#00AE42:t=fill," +
      // Sidebar trái nền trắng (x: 0..540)
      "drawbox=x=0:y=56:w=540:h=1024:color=#F7F8FA:t=fill," +
      "drawbox=x=20:y=220:w=500:h=760:color=#FFFFFF:t=fill," +
      "drawbox=x=20:y=220:w=110:h=44:color=#00AE42:t=fill," +
      "drawtext=text='Quality   Strength   Speed   Support':fontcolor=#1F2937:fontsize=22:x=32:y=282," +
      "drawbox=x=30:y=316:w=90:h=4:color=#00AE42:t=fill," +
      "drawtext=text='Precision':fontcolor=#111827:fontsize=26:x=32:y=350," +
      "drawtext=text='Slice gap closing radius     0.049 mm':fontcolor=#4B5563:fontsize=20:x=32:y=405," +
      "drawtext=text='Resolution                   0.012 mm':fontcolor=#4B5563:fontsize=20:x=32:y=450," +
      "drawtext=text='X-Y hole compensation        0.1   mm':fontcolor=#E86A17:fontsize=22:x=32:y=525," +
      "drawbox=x=325:y=515:w=160:h=40:color=#E86A17:t=3," +
      "drawtext=text='X-Y contour compensation    -0.1   mm':fontcolor=#E86A17:fontsize=22:x=32:y=595," +
      "drawbox=x=325:y=585:w=160:h=40:color=#E86A17:t=3," +
      "drawtext=text='Elephant foot compensation   0.075 mm':fontcolor=#4B5563:fontsize=20:x=32:y=665," +
      // Bàn in PEI bên phải + mô hình ốc xanh lá
      "drawbox=x=700:y=140:w=1040:h=820:color=#2D3138:t=fill," +
      "drawbox=x=720:y=160:w=1000:h=780:color=#383D46:t=fill," +
      "drawbox=x=1080:y=390:w=130:h=260:color=#22C55E:t=fill," +
      "drawbox=x=1260:y=490:w=150:h=130:color=#16A34A:t=fill," +
      "drawtext=text='Bambu Textured PEI Plate':fontcolor=#9CA3AF:fontsize=24:x=750:y=890",
    '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p',
    path.join(rawDir, '02_slicer.mp4'),
  ]);

  // 3) 03_pass.mp4 — 9:16 mô phỏng bu-lông xanh lá xoay mượt (có tiếng xoay tách tách ASMR)
  runCmd('ffmpeg', [
    '-y', '-v', 'error',
    '-f', 'lavfi', '-i', 'color=c=#C8CBCF:s=1080x1920:d=4.0:r=30',
    '-f', 'lavfi', '-i', 'sine=frequency=520:duration=4.0',
    '-filter_complex',
    "[0:v]drawbox=x=0:y=1340:w=1080:h=580:color=#23262A:t=fill," +
      "drawbox=x=300:y=880:w=480:h=170:color=#34D399:t=fill," +
      "drawbox=x=270:y=830:w=90:h=270:color=#10B981:t=fill," +
      "drawbox=x=560:y=820:w=115:h=290:color=#059669:t=fill," +
      "drawtext=text='PASS CLIP (GREEN NUT SPINS FREE)':fontcolor=white:fontsize=34:x=(w-text_w)/2:y=620[v];" +
      "[1:a]volume=0.08,aeval='val(0)*gt(mod(t,0.18),0.13)'[a]",
    '-map', '[v]', '-map', '[a]',
    '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-ar', '48000', '-ac', '2',
    path.join(rawDir, '03_pass.mp4'),
  ]);

  // 4) Copy sample manifest vào demo/reel.json
  const samplePath = path.join(ROOT, 'templates', 'basa3d-real-reel', 'reel.sample.json');
  const demoManifest = path.join(demoDir, 'reel.json');
  fs.copyFileSync(samplePath, demoManifest);
  console.log(`✅ Đã khởi tạo demo tại: ${path.relative(ROOT, demoManifest)}`);
  return demoManifest;
}

// CLI entrypoint
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  let manifestPath = null;
  let format = null;
  let voice = null;
  let out = null;
  let safeGuide = false;
  let preview = false;
  let allFormats = false;
  let initDemo = false;

  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--init-demo') initDemo = true;
    else if (a === '--format' && args[i + 1]) format = args[++i];
    else if (a === '--voice' && args[i + 1]) voice = args[++i];
    else if (a === '--out' && args[i + 1]) out = args[++i];
    else if (a === '--safe-guide') safeGuide = true;
    else if (a === '--preview') preview = true;
    else if (a === '--all-formats') allFormats = true;
    else if (!a.startsWith('--')) manifestPath = a;
  }

  if (initDemo) {
    const created = initDemoProject();
    if (!manifestPath) {
      console.log(`👉 Chạy thử ngay:\n   node scripts/build-real-reel.mjs ${path.relative(ROOT, created)} --format tiktok --voice none --safe-guide --preview`);
      process.exit(0);
    }
  }

  if (!manifestPath) {
    console.log('Dùng: node scripts/build-real-reel.mjs <reel.json> [--format tiktok|reels|shorts|universal|full] [--voice tts|file|original|none] [--safe-guide] [--preview] [--all-formats] [--out file.mp4]');
    console.log('Hoặc: node scripts/build-real-reel.mjs --init-demo');
    process.exit(1);
  }

  const formatsToRun = allFormats ? ['tiktok', 'reels', 'shorts', 'universal'] : [format || undefined];
  for (const fmt of formatsToRun) {
    await buildRealReel(manifestPath, { format: fmt, voice, out: allFormats ? undefined : out, safeGuide, preview });
  }
}

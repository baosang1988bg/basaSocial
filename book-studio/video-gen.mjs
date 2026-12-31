// Bộ sinh cảnh hoạt hình 9:16 chuẩn LumReels + gọi render MP4 & preview.jpg thật.
// Zero-dependency (Node >= 20). Tương thích 100% VideoScene.define (seek theo giây t).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadVoiceSettings } from './voice-config.mjs';
import { BUILTIN_SKETCH_MAP, pickBuiltInSketch, renderBuiltInSketchSvg, roughRectPaths } from './sketch-lib.mjs';
import { VISUAL_STYLES, buildSceneSlots } from './visual-sources.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(HERE, '..');
export const LUMREELS_DIR = path.join(REPO_ROOT, 'lumreels');
export const VIENEU_BATCH_SCRIPT = path.join(HERE, 'vieneu-batch.py');

export function getTtsPython() {
  const venvPy = process.platform === 'win32'
    ? path.join(REPO_ROOT, '.venv-tts', 'Scripts', 'python.exe')
    : path.join(REPO_ROOT, '.venv-tts', 'bin', 'python');
  if (fs.existsSync(venvPy)) return venvPy;
  return process.env.LUMREELS_PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
}

export function hasLocalVieNeu() {
  const venvDir = path.join(REPO_ROOT, '.venv-tts');
  return fs.existsSync(venvDir) && fs.existsSync(getTtsPython());
}

// Đảm bảo LumReels và VieNeu dùng đúng Python có cài vieneu + tải HTTPS không vướng hf_xet
process.env.HF_HUB_DISABLE_XET = '1';
if (!process.env.LUMREELS_PYTHON) {
  process.env.LUMREELS_PYTHON = getTtsPython();
}

export const STUDIO_TEMPLATES = [
  {
    id: '011',
    name: 'Giấy cắt dán (011)',
    desc: 'Sổ tay kẻ dòng ấm áp, nhãn nổi bật — hợp Phong tục, Xử thế, Tùy bút',
    palette: {
      bg: '#F3ECDD',
      grid: '#D8DCE3',
      margin: '#E59A9A',
      primary: '#26315C',
      accent: '#D9483B',
      gold: '#E3B94A',
      teal: '#2E9B8A',
      card: '#FFFFFF',
      text: '#1F2438',
      muted: '#5A6178',
      dark: false,
    },
  },
  {
    id: '006',
    name: 'Sử cổ giấy da (006)',
    desc: 'Tông giấy cổ & dấu sáp đỏ trang trọng — hợp Sử Việt, Dã sử, Binh pháp',
    palette: {
      bg: '#EFE4CC',
      grid: '#DFD0B2',
      margin: '#B93829',
      primary: '#3B2314',
      accent: '#A8261B',
      gold: '#C8922A',
      teal: '#2D6A5B',
      card: '#FAF4E6',
      text: '#2B1B10',
      muted: '#6E5540',
      dark: false,
    },
  },
  {
    id: '004',
    name: 'Hồ sơ bí ẩn (004)',
    desc: 'Nền tối điện ảnh, điểm nhấn vàng hổ phách — hợp Kinh điển, Trinh thám',
    palette: {
      bg: '#121520',
      grid: '#1E2436',
      margin: '#F59E0B',
      primary: '#F59E0B',
      accent: '#EF4444',
      gold: '#FBBF24',
      teal: '#34D399',
      card: '#1C2233',
      text: '#F3F4F6',
      muted: '#9CA3AF',
      dark: true,
    },
  },
  {
    id: '110',
    name: 'Sân khấu dân gian (110)',
    desc: 'Sắc đỏ son & vàng nghệ sống động — hợp Cổ tích, Thần thoại, Tiếu lâm',
    palette: {
      bg: '#FDF3E3',
      grid: '#F2DFC2',
      margin: '#C63D2F',
      primary: '#7A1C1C',
      accent: '#D9532F',
      gold: '#E6A82E',
      teal: '#247BA0',
      card: '#FFFDF8',
      text: '#2C1810',
      muted: '#7B5A49',
      dark: false,
    },
  },
];

export const STUDIO_MUSIC = [
  { id: 'chill', name: 'Chill (lofi ấm, nhẹ nhàng)' },
  { id: 'epic', name: 'Epic (điện ảnh, sử thi)' },
  { id: 'piano', name: 'Piano (cảm hứng, sâu lắng)' },
  { id: 'tense', name: 'Tense (kịch tính, bí ẩn)' },
  { id: 'playful', name: 'Playful (vui tươi, dân gian)' },
  { id: 'upbeat', name: 'Upbeat (năng động, hiện đại)' },
  { id: 'none', name: 'Không nhạc nền' },
];

export const STUDIO_VOICES = [
  { id: 'basatts:Adam Sang', name: '🎙️ BaSaTTS PC — Adam Sang (Chủ Shop BaSa3D)' },
  { id: 'Thiện Minh', name: '⭐ Thiện Minh — Nam Bắc · Truyền cảm kể chuyện (VieNeu)' },
  { id: 'Adam bựa', name: '⭐ Adam bựa — Nam Bắc · Tự nhiên vui nhộn (VieNeu #1)' },
  { id: 'Trúc Ly', name: '⭐ Trúc Ly — Nữ Bắc · Tự nhiên gần gũi (VieNeu)' },
  { id: 'Thái Sơn', name: '⭐ Thái Sơn — Nam Nam · Truyền cảm kể chuyện (VieNeu)' },
  { id: 'Hải Đăng', name: '⭐ Hải Đăng — Nam Bắc · Tự nhiên (VieNeu)' },
  { id: 'Ngọc Linh', name: '⭐ Ngọc Linh — Nữ Bắc · Kể chuyện (VieNeu)' },
  { id: 'Mỹ Duyên', name: '⭐ Mỹ Duyên — Nữ Nam · Đọc truyện (VieNeu)' },
  { id: 'Thiền Tâm Đức', name: '⭐ Thiền Tâm Đức — Nam Bắc · Trầm ấm (VieNeu)' },
  { id: 'Quỳnh Anh', name: 'Quỳnh Anh — Nữ Bắc · Đọc truyện (VieNeu)' },
  { id: 'Thục Đoan', name: 'Thục Đoan — Nữ Nam · Kể chuyện (VieNeu)' },
  { id: 'Đức Trí', name: 'Đức Trí — Nam Nam · Đọc truyện (VieNeu)' },
  { id: 'Quang Sơn', name: 'Quang Sơn — Nam Trung · Tự nhiên (VieNeu)' },
  { id: 'Ngọc Trân', name: 'Ngọc Trân — Nữ Trung · Tự nhiên (VieNeu)' },
  { id: 'eleven:default', name: '🎙️ ElevenLabs Multilingual v2 (cần API Key)' },
  { id: 'gemini:Kore', name: '✨ Gemini TTS — Kore Nữ (cần API Key)' },
  { id: 'gemini:Puck', name: '✨ Gemini TTS — Puck Nam (cần API Key)' },
  { id: 'edge:vi-VN-HoaiMyNeural', name: 'Hoài My — Edge TTS (dự phòng online)' },
  { id: 'edge:vi-VN-NamMinhNeural', name: 'Nam Minh — Edge TTS (dự phòng online)' },
  { id: 'none', name: 'Không lời đọc (chỉ nhạc + chữ)' },
];

export const VOICE_EXPRESSIVE_PRESETS = {
  expressive: { temperature: 0.88, top_k: 32, top_p: 0.95, repetition_penalty: 1.18, speed: 1.02 },
  'warm-story': { temperature: 0.85, top_k: 30, top_p: 0.95, repetition_penalty: 1.18, speed: 0.98 },
  neutral: { temperature: 0.78, top_k: 25, top_p: 0.95, repetition_penalty: 1.2, speed: 1.0 },
};

export function resolveVoiceForHost(voice) {
  const v = String(voice || '').trim();
  if (!v || v === 'auto') return hasLocalVieNeu() ? 'Thiện Minh' : 'edge:vi-VN-HoaiMyNeural';
  if (v === 'none') return 'none';
  if (v.startsWith('basatts:') || v.startsWith('eleven:') || v.startsWith('gemini:') || v.startsWith('edge:') || v.startsWith('vc-')) return v;
  // Nếu là tên giọng VieNeu (Thiện Minh, Trúc Ly, Hải Đăng...) và đã cài VieNeu local -> dùng thẳng VieNeu!
  if (hasLocalVieNeu()) return v;
  return /trúc ly|nữ|my|linh|duyên|anh|đoan|trân|huyền/i.test(v) ? 'edge:vi-VN-HoaiMyNeural' : 'edge:vi-VN-NamMinhNeural';
}

export function splitSentences(text, maxChars = 95) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const rawParts = clean.split(/(?<=[.!?…;])\s+/).map((s) => s.trim()).filter(Boolean);
  const out = [];
  for (const part of rawParts) {
    if (part.length <= maxChars) {
      out.push(part);
    } else {
      const clauses = part.split(/(?<=,|:|—|-)\s+/);
      let buf = '';
      for (const c of clauses) {
        if (buf && (buf + ' ' + c).length > maxChars) {
          out.push(buf.trim());
          buf = c;
        } else {
          buf = buf ? `${buf} ${c}` : c;
        }
      }
      if (buf.trim()) out.push(buf.trim());
    }
  }
  return out.slice(0, 6);
}

// Làm sạch câu gửi vào TTS (edge-tts hay lỗi NoAudioReceived khi gặp dấu ", :, ; hoặc —).
const VIENEU_EMOTION_RE = /\[(cười|cuoi|chuckle|thở dài|tho dai|sigh|hắng giọng|hang giong|clear throat)\]/gi;

export function sanitizeForTts(text, { keepEmotions = false } = {}) {
  const saved = [];
  let s = String(text || '');
  if (keepEmotions) {
    s = s.replace(VIENEU_EMOTION_RE, (m) => {
      saved.push(m.toLowerCase());
      return ` __EMO${saved.length - 1}__ `;
    });
  } else {
    s = s.replace(VIENEU_EMOTION_RE, ' ');
  }
  s = s
    .replace(/[“”"«»'’]/g, '')
    .replace(/[—–:;]+/g, ', ')
    .replace(/[()[\]{}]/g, ', ')
    .replace(/\s*,\s*,+/g, ', ')
    .replace(/^[\s,.;:!?-]+|[\s,;:-]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (keepEmotions && saved.length) {
    s = s.replace(/__EMO(\d+)__/g, (_, i) => saved[Number(i)] || '');
  }
  return s;
}

export function normalizeCrop(crop = null) {
  const c = crop && typeof crop === 'object' ? crop : {};
  const clampNum = (v, lo, hi, fb) => (Number.isFinite(Number(v)) ? Math.max(lo, Math.min(hi, Number(v))) : fb);
  const motion = ['ken-burns', 'static', 'zoom-out', 'ink-reveal'].includes(c.motion) ? c.motion : 'ken-burns';
  return {
    x: Number(clampNum(c.x, 0, 100, 50).toFixed(1)),
    y: Number(clampNum(c.y, 0, 100, 50).toFixed(1)),
    zoom: Number(clampNum(c.zoom, 1, 2.4, 1).toFixed(2)),
    motion,
  };
}

export function normalizeCaptionLayout(layout = null) {
  const l = layout && typeof layout === 'object' ? layout : {};
  const clampNum = (v, lo, hi, fb) => (Number.isFinite(Number(v)) ? Math.max(lo, Math.min(hi, Number(v))) : fb);
  return {
    offsetY: Math.round(clampNum(l.offsetY, -320, 220, 0)),
    scale: Number(clampNum(l.scale, 0.72, 1.38, 1).toFixed(2)),
  };
}

export function buildTimelinePlan(book, episode) {
  const durationS = Math.max(15, Math.min(90, Number(episode.durationS) || 35));
  const sb = Array.isArray(episode.storyboard) && episode.storyboard.length >= 2 ? episode.storyboard : null;

  let hook = String(episode.hook || episode.title || '').trim();
  let hookSay = null;
  let hookBadge = null;
  let rawCards = [];
  let quote = String(episode.quoteCard || `${book.title} — ${book.author || ''}`).trim();
  let quoteSay = null;
  let quoteBadge = null;
  let cta = String(episode.cta || `Lưu lại để đọc "${book.title}" nhé!`).trim();
  let ctaSay = null;
  let ctaBadge = null;

  if (sb) {
    const sbHook = sb.find((b) => b.slot === 'hook') || sb[0];
    const sbQuote = sb.find((b) => b.slot === 'quote');
    const sbCta = sb.find((b) => b.slot === 'cta');
    const sbCards = sb.filter((b) => b !== sbHook && b !== sbQuote && b !== sbCta);
    hook = String(sbHook?.text || hook).trim();
    hookSay = sbHook?.say || null;
    hookBadge = sbHook?.badgeLabel || null;
    rawCards = sbCards.length
      ? sbCards.map((c) => ({
          text: String(c.text || '').trim(),
          say: c.say || null,
          badgeLabel: c.badgeLabel || null,
          weight: Number(c.weight) || 0,
        }))
      : [{ text: 'Một điểm hay đáng suy ngẫm trong tác phẩm này.', say: null, badgeLabel: null, weight: 0 }];
    if (sbQuote) {
      quote = String(sbQuote.text || quote).trim();
      quoteSay = sbQuote.say || null;
      quoteBadge = sbQuote.badgeLabel || null;
    }
    if (sbCta) {
      cta = String(sbCta.text || cta).trim();
      ctaSay = sbCta.say || null;
      ctaBadge = sbCta.badgeLabel || null;
    }
  } else {
    const bodyLines = splitSentences(episode.script || book.description || 'Khám phá những điểm hay đắt giá nhất trong cuốn sách này.');
    rawCards = (bodyLines.length ? bodyLines : ['Một điểm hay đáng suy ngẫm trong tác phẩm này.']).map((text) => ({
      text,
      say: null,
      badgeLabel: null,
      weight: 0,
    }));
  }

  // Phân chia 4 đoạn thời gian theo độ dài chữ thực tế để lời đọc không bị chồng nhau
  const weight = (s, customW = 0) => (customW > 0 ? customW : Math.max(18, String(s || '').length));
  const wHook = weight(hook, sb?.find((b) => b.slot === 'hook')?.weight);
  const wCards = rawCards.map((c) => weight(c.text, c.weight));
  const wQuote = weight(quote, sb?.find((b) => b.slot === 'quote')?.weight);
  const wCta = weight(cta, sb?.find((b) => b.slot === 'cta')?.weight);
  const totalW = wHook + wCards.reduce((a, b) => a + b, 0) + wQuote + wCta;

  const hookDur = Math.max(3.4, (wHook / totalW) * durationS);
  const quoteDur = Math.max(4.0, (wQuote / totalW) * durationS);
  const ctaDur = Math.max(3.8, (wCta / totalW) * durationS);
  const remainingBody = Math.max(4.0, durationS - hookDur - quoteDur - ctaDur);
  const scale = durationS / (hookDur + remainingBody + quoteDur + ctaDur);

  let hookEnd = Number((hookDur * scale).toFixed(2));
  const bodySpan = remainingBody * scale;
  let quoteStart = Number((hookEnd + bodySpan).toFixed(2));
  let ctaStart = Number((quoteStart + quoteDur * scale).toFixed(2));

  const bodyWTotal = wCards.reduce((a, b) => a + b, 0) || 1;
  let cursor = hookEnd;
  let cards = rawCards.map((item, idx) => {
    const span = (wCards[idx] / bodyWTotal) * bodySpan;
    const t0 = Number(cursor.toFixed(2));
    cursor += span;
    const t1 = idx === rawCards.length - 1 ? quoteStart : Number(cursor.toFixed(2));
    return {
      index: idx + 1,
      text: item.text,
      ...(item.say ? { say: item.say } : {}),
      ...(item.badgeLabel ? { badgeLabel: item.badgeLabel } : {}),
      t0,
      t1,
    };
  });

  // Áp dụng timelineOverrides (kéo-thả trên Timeline Dock) nếu khớp cấu trúc cảnh
  const ov = episode.timelineOverrides && typeof episode.timelineOverrides === 'object' ? episode.timelineOverrides : null;
  let appliedOverrides = false;
  if (ov?.slots && typeof ov.slots === 'object') {
    const slotKeys = ['hook', ...cards.map((c) => `card-${c.index}`), 'quote', 'cta'];
    const allHaveEnd = slotKeys.every((k) => Number.isFinite(Number(ov.slots[k]?.t1)));
    if (allHaveEnd) {
      const minSpan = 1.0;
      const boundaries = [0];
      for (let i = 0; i < slotKeys.length - 1; i++) {
        const rawEnd = Number(ov.slots[slotKeys[i]].t1);
        const remainingSlots = slotKeys.length - 1 - i;
        const lo = boundaries[i] + minSpan;
        const hi = Math.max(lo, durationS - remainingSlots * minSpan);
        boundaries.push(Number(Math.max(lo, Math.min(hi, rawEnd)).toFixed(2)));
      }
      boundaries.push(durationS);
      hookEnd = boundaries[1];
      cards = cards.map((c, idx) => ({
        ...c,
        t0: boundaries[idx + 1],
        t1: boundaries[idx + 2],
      }));
      quoteStart = boundaries[cards.length + 1];
      ctaStart = boundaries[cards.length + 2];
      appliedOverrides = true;
    }
  }

  // Xây danh sách lời đọc audio.json (text giữ nguyên hiển thị, say đã làm sạch ký tự đặc biệt cho TTS)
  const makeLine = (t, text, customSay) => {
    const clean = String(text || '').trim();
    const say = typeof customSay === 'string' && customSay.trim() ? customSay.trim() : (sanitizeForTts(clean) || clean);
    return say === clean ? { t, text: clean } : { t, text: clean, say };
  };
  let voiceLines = [];
  voiceLines.push(makeLine(0.25, hook, hookSay));
  for (const c of cards) {
    voiceLines.push(makeLine(Number((c.t0 + 0.12).toFixed(2)), c.text, c.say));
  }
  voiceLines.push(makeLine(Number((quoteStart + 0.15).toFixed(2)), quote, quoteSay));
  voiceLines.push(makeLine(Number((ctaStart + 0.15).toFixed(2)), cta, ctaSay));

  if (Array.isArray(ov?.voiceLines) && ov.voiceLines.length === voiceLines.length) {
    voiceLines = voiceLines.map((line, idx) => {
      const o = ov.voiceLines[idx];
      const rawT = Number(o?.t);
      const t = Number.isFinite(rawT) ? Number(Math.max(0, Math.min(durationS - 0.25, rawT)).toFixed(2)) : line.t;
      return makeLine(t, line.text, o?.say || line.say);
    });
    appliedOverrides = true;
  }

  return {
    durationS,
    hasOverrides: appliedOverrides,
    hook: { text: hook, ...(hookBadge ? { badgeLabel: hookBadge } : {}), t0: 0, t1: hookEnd },
    cards,
    quote: { text: quote, ...(quoteBadge ? { badgeLabel: quoteBadge } : {}), t0: quoteStart, t1: ctaStart },
    cta: { text: cta, ...(ctaBadge ? { badgeLabel: ctaBadge } : {}), t0: ctaStart, t1: durationS },
    voiceLines,
  };
}

// Tự động giãn mốc lời đọc và khớp biên cảnh theo độ dài TTS thực tế (chống chồng câu tuyệt đối)
export function autoFitTimelineToVoice(book, episode, voiceMeta = []) {
  const base = buildTimelinePlan(book, { ...episode, timelineOverrides: null });
  const slotKeys = ['hook', ...base.cards.map((c) => `card-${c.index}`), 'quote', 'cta'];
  const lines = base.voiceLines;
  const gapS = 0.28;
  const leadPad = 0.14;

  // Ước lượng độ dài cho từng câu (ưu tiên độ dài thật từ TTS, fallback theo số ký tự)
  const durs = lines.map((line, idx) => {
    const real = Number(voiceMeta?.[idx]?.dur);
    if (Number.isFinite(real) && real > 0.2) return real;
    return Math.max(1.8, Math.min(9.5, (line.text.length / 15) + 0.5));
  });

  const voiceT = [];
  const slotBounds = [];
  let cursor = 0;
  for (let i = 0; i < lines.length; i++) {
    const sStart = Number(cursor.toFixed(2));
    const vStart = Number((i === 0 ? 0.2 : sStart + leadPad).toFixed(2));
    const sEnd = Number((vStart + durs[i] + gapS).toFixed(2));
    voiceT.push(vStart);
    slotBounds.push({ slot: slotKeys[i], t0: sStart, t1: sEnd });
    cursor = sEnd;
  }

  const needed = Math.ceil(cursor + 0.6);
  const durationS = Math.max(15, Math.min(90, Math.max(Number(episode.durationS) || 35, needed)));
  // Nới nhẹ cảnh cuối chạm đúng durationS
  if (slotBounds.length) {
    const scale = durationS / Math.max(1, cursor);
    if (scale < 1) {
      // Nếu tổng dài vượt quá 90s thì nén tỷ lệ đều để vẫn nằm trong khung 90s
      let c = 0;
      for (let i = 0; i < slotBounds.length; i++) {
        const span = Math.max(1.0, (slotBounds[i].t1 - slotBounds[i].t0) * scale);
        slotBounds[i].t0 = Number(c.toFixed(2));
        voiceT[i] = Number((c + (i === 0 ? 0.15 : 0.1)).toFixed(2));
        c += span;
        slotBounds[i].t1 = i === slotBounds.length - 1 ? durationS : Number(c.toFixed(2));
      }
    } else {
      slotBounds[slotBounds.length - 1].t1 = durationS;
    }
  }

  const slots = {};
  for (const sb of slotBounds) {
    slots[sb.slot] = { t0: sb.t0, t1: sb.t1 };
  }
  const voiceLines = lines.map((l, idx) => ({
    index: idx,
    t: voiceT[idx],
    ...(l.say ? { say: l.say } : {}),
  }));

  return { durationS, timelineOverrides: { slots, voiceLines } };
}

export function buildAudioJson(book, episode, timeline, { music, voice } = {}) {
  const chosenMusic = music || episode.music || (book.pillarId === 'su-viet' ? 'epic' : book.pillarId === 'dan-gian' ? 'playful' : 'chill');
  const chosenVoice = resolveVoiceForHost(voice || episode.voice);

  const sfx = [
    { t: 0.1, name: 'paper', gain: -9 },
    { t: Number(timeline.hook.t1.toFixed(2)), name: 'swipe', gain: -10 },
    ...timeline.cards.map((c) => ({ t: Number((c.t0 + 0.05).toFixed(2)), name: 'pop', gain: -10 })),
    { t: Number((timeline.quote.t0 + 0.05).toFixed(2)), name: 'stamp', gain: -6 },
    { t: Number((timeline.cta.t0 + 0.1).toFixed(2)), name: 'success', gain: -9 },
  ];

  const audio = { sfx };
  if (chosenMusic && chosenMusic !== 'none') {
    audio.music = { style: chosenMusic, gain: -11, seed: 21 };
  }
  if (chosenVoice !== 'none') {
    audio.voice = {
      speaker: chosenVoice,
      lines: timeline.voiceLines,
    };
  }
  return audio;
}

function sanitizeInlineSvg(svgRaw) {
  let s = String(svgRaw || '')
    .replace(/<\?xml[\s\S]*?\?>/gi, '')
    .replace(/<!DOCTYPE[\s\S]*?>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*')/gi, '')
    .trim();
  if (!s.includes('<svg')) return '';
  s = s.replace(/<svg\b([^>]*)>/i, (_, attrs) => {
    const cleanAttrs = attrs
      .replace(/\b(width|height)\s*=\s*(?:"[^"]*"|'[^']*')/gi, '')
      .replace(/\bclass\s*=\s*(?:"[^"]*"|'[^']*')/gi, '');
    return `<svg class="sketch-svg"${cleanAttrs}>`;
  });
  return s;
}

function splitKineticPhrases(text, wordsPerChunk = 5) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [''];
  const chunks = [];
  for (let i = 0; i < words.length; i += wordsPerChunk) {
    chunks.push(words.slice(i, i + wordsPerChunk));
  }
  // Tránh cụm cuối mồ côi chỉ 1–2 từ: gộp vào cụm trước đó
  if (chunks.length > 1 && chunks[chunks.length - 1].length <= 2) {
    const tail = chunks.pop();
    chunks[chunks.length - 1].push(...tail);
  }
  return chunks.map((c) => c.join(' '));
}

const HYBRID_ARCHETYPES = new Set([
  'split-compare',
  'collage-reveal',
  'timeline-bridge',
  'book-highlight',
  'book-anchor-cta',
]);

function resolveLocalMediaRel(localPath, sceneDir) {
  if (!localPath || !sceneDir) return '';
  const rel = String(localPath).replace(/^\.\//, '');
  const full = path.join(sceneDir, rel);
  return fs.existsSync(full) ? `./${rel}` : '';
}

function resolveSlotVisualsForScene(book, episode, timeline, sceneDir, stylePalette) {
  const slots = buildSceneSlots(timeline);
  const saved = episode.visuals && typeof episode.visuals === 'object' ? episode.visuals : {};
  const sbList = Array.isArray(episode.storyboard) ? episode.storyboard : [];
  const sbMap = {};
  for (const item of sbList) {
    if (item?.slot) sbMap[item.slot] = item;
  }
  const usedBuiltIn = new Set();

  // Lấy badgeLabel tùy biến từ timeline hoặc storyboard nếu có
  const tlBadges = {
    hook: timeline.hook?.badgeLabel,
    quote: timeline.quote?.badgeLabel,
    cta: timeline.cta?.badgeLabel,
  };
  for (const c of timeline.cards) {
    if (c.badgeLabel) tlBadges[`card-${c.index}`] = c.badgeLabel;
  }

  return slots.map((s, idx) => {
    const sbItem = sbMap[s.slot] || null;
    const v = saved[s.slot] || sbItem?.visual || null;
    const badgeLabel =
      v?.badgeLabel ||
      tlBadges[s.slot] ||
      (s.slot === 'hook'
        ? 'ĐIỂM HAY ĐÁNG CHÚ Ý'
        : s.slot === 'quote'
          ? 'TRÍCH DẪN ĐẮT GIÁ'
          : s.slot === 'cta'
            ? 'LƯU LẠI ĐỂ ĐỌC'
            : `Ý HAY ${idx} / ${timeline.cards.length}`);

    const crop = normalizeCrop(v?.crop ? { ...v.crop, motion: v.crop.motion || v.motion } : { motion: v?.motion || 'ken-burns' });

    // 0. Hybrid Editorial Motion Archetypes (split-compare, collage-reveal, timeline-bridge, book-highlight, book-anchor-cta)
    if (v && HYBRID_ARCHETYPES.has(v.kind)) {
      const payload = JSON.parse(JSON.stringify(v.payload || {}));
      if (v.kind === 'collage-reveal' && Array.isArray(payload.items)) {
        payload.items = payload.items.map((it) => {
          const src = resolveLocalMediaRel(it.localPath, sceneDir);
          return src ? { ...it, src } : it;
        });
      }
      if (v.kind === 'book-anchor-cta' && payload.coverImage) {
        const src = resolveLocalMediaRel(payload.coverImage, sceneDir);
        if (src) payload.coverSrc = src;
      }
      if (v.kind === 'timeline-bridge') {
        if (payload.from?.localPath) {
          const src = resolveLocalMediaRel(payload.from.localPath, sceneDir);
          if (src) payload.from.src = src;
        }
        if (payload.to?.localPath) {
          const src = resolveLocalMediaRel(payload.to.localPath, sceneDir);
          if (src) payload.to.src = src;
        }
      }
      return {
        ...s,
        badgeLabel,
        phrases: splitKineticPhrases(s.text, 5),
        visual: {
          kind: v.kind,
          payload,
          caption: v.caption || '',
          license: v.showSource ? (v.license || '') : '',
          motion: v.motion || 'editorial',
          crop,
        },
      };
    }

    // 1. Ảnh minh hoạ cục bộ (AI Art-Directed / Wikimedia / Upload)
    if (v && (v.kind === 'image' || v.kind === 'story-illustration') && v.localPath && sceneDir) {
      const src = resolveLocalMediaRel(v.localPath, sceneDir);
      if (src) {
        const showSource = typeof v.showSource === 'boolean'
          ? v.showSource
          : Boolean(v.license && /wikimedia|cc0|public domain/i.test(v.license) && v.source === 'wikimedia');
        return {
          ...s,
          badgeLabel,
          phrases: splitKineticPhrases(s.text, 5),
          visual: {
            kind: 'image',
            src,
            caption: v.caption || '',
            license: showSource ? (v.license || '') : '',
            paperFilter: Boolean(v.paperFilter),
            callout: v.callout || null,
            focusEnd: v.focusEnd ? normalizeCrop(v.focusEnd) : null,
            motion: crop.motion,
            crop,
            panDir: idx % 2 === 0 ? 1 : -1,
          },
        };
      }
    }

    // 2. Vector SVG vẽ tay từ CocoMaterial / Upload SVG
    if (v && v.kind === 'svg-sketch' && v.localPath && sceneDir) {
      const rel = v.localPath.replace(/^\.\//, '');
      const full = path.join(sceneDir, rel);
      if (fs.existsSync(full)) {
        const inlineSvg = sanitizeInlineSvg(fs.readFileSync(full, 'utf8'));
        if (inlineSvg) {
          return {
            ...s,
            badgeLabel,
            phrases: splitKineticPhrases(s.text, 5),
            visual: {
              kind: 'svg-sketch',
              svgHtml: inlineSvg,
              caption: v.caption || 'Phác thảo vẽ tay',
              license: v.license || 'CC0',
              motion: 'stroke-draw',
              crop,
            },
          };
        }
      }
    }

    // 3. Built-in offline Vietnamese SVG sketch (fallback tương thích ngược)
    const picked =
      v && v.svgId && BUILTIN_SKETCH_MAP[v.svgId]
        ? BUILTIN_SKETCH_MAP[v.svgId]
        : pickBuiltInSketch(s.text, book.pillarId, s.slot, usedBuiltIn);
    usedBuiltIn.add(picked.id);
    const svgHtml = renderBuiltInSketchSvg(picked, {
      stroke: stylePalette.ink,
      accent: stylePalette.accent,
      strokeWidth: 5.5,
    });
    return {
      ...s,
      badgeLabel,
      phrases: splitKineticPhrases(s.text, 5),
      visual: {
        kind: 'svg-sketch',
        svgId: picked.id,
        svgHtml,
        caption: picked.name,
        license: 'Phác thảo nét tay',
        motion: 'stroke-draw',
        crop,
      },
    };
  });
}

export function buildSceneHtml(book, episode, timeline, { sceneDir = null } = {}) {
  const tplId = episode.template || book.template || '011';
  const tpl = STUDIO_TEMPLATES.find((t) => t.id === tplId) || STUDIO_TEMPLATES[0];
  const baseP = tpl.palette;
  const layoutMode = ['visual-focus', 'editorial-card', 'fullscreen-cinematic'].includes(episode.layoutMode)
    ? episode.layoutMode
    : 'visual-focus';
  const styleObj = VISUAL_STYLES.find((s) => s.id === episode.visualStyle) || VISUAL_STYLES[0];

  // Phối màu hài hòa giữa Template (tối/sáng) và Phong cách nét vẽ (visualStyle)
  const isDark = baseP.dark || layoutMode === 'fullscreen-cinematic';
  const p = {
    bg: baseP.dark ? baseP.bg : styleObj.paperBg,
    grid: baseP.grid,
    margin: baseP.margin,
    primary: baseP.primary,
    accent: styleObj.accent || baseP.accent,
    gold: baseP.gold,
    teal: baseP.teal,
    card: baseP.dark ? baseP.card : '#FFFDF8',
    text: baseP.dark ? baseP.text : styleObj.ink,
    muted: baseP.muted,
    ink: baseP.dark ? '#F3F4F6' : styleObj.ink,
    highlight: styleObj.highlight || '#F6D365',
    dark: isDark,
  };

  const resolvedSlots = resolveSlotVisualsForScene(book, episode, timeline, sceneDir, p);
  const frameRough = roughRectPaths(14, 14, 908, layoutMode === 'editorial-card' ? 748 : 964, 19, 4.5);
  const captionLayout = normalizeCaptionLayout(episode.captionLayout);

  const sceneData = {
    duration: timeline.durationS,
    fps: 30,
    layoutMode,
    visualStyle: styleObj.id,
    bookTitle: book.title,
    bookAuthor: book.author || 'Khuyết danh',
    pillar: book.pillarShort || book.pillarName || 'Sách Hay',
    epNumber: episode.number || 1,
    epTitle: episode.title,
    palette: p,
    frameRough,
    captionLayout,
    slots: resolvedSlots,
  };

  const jsonSafe = JSON.stringify(sceneData).replace(/</g, '\\u003c');

  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=1080, height=1920" />
<link rel="stylesheet" href="./lib/fonts/fonts.css" />
<script src="./lib/vendor/gsap.min.js"></script>
<script src="./lib/runtime/scene.js"></script>
<style>
  * { box-sizing: border-box; }
  html, body {
    margin: 0; width: 1080px; height: 1920px; overflow: hidden;
    background: ${p.bg};
    font-family: 'Be Vietnam Pro', sans-serif;
    color: ${p.text};
  }
  #root {
    position: relative; width: 1080px; height: 1920px; overflow: hidden;
    background:
      linear-gradient(90deg, transparent 76px, ${p.margin}36 76px, ${p.margin}36 80px, transparent 80px),
      repeating-linear-gradient(180deg, transparent 0 64px, ${p.grid}48 64px 66px),
      ${p.bg};
  }
  #root.mode-fullscreen-cinematic {
    background: #10131C;
    color: #FFFFFF;
  }

  /* Header siêu gọn ở đỉnh */
  .top-strip {
    position: absolute; top: 58px; left: 68px; right: 68px; z-index: 20;
    display: flex; align-items: center; justify-content: space-between; gap: 16px;
    padding: 20px 28px; border-radius: 26px;
    background: ${isDark ? 'rgba(16, 19, 28, 0.78)' : 'rgba(255, 253, 248, 0.92)'};
    border: 3px solid ${isDark ? 'rgba(255,255,255,0.16)' : `${p.primary}2a`};
    box-shadow: 0 12px 28px rgba(0,0,0,0.12);
  }
  .top-left { min-width: 0; flex: 1; }
  .top-kicker {
    font-size: 28px; font-weight: 800; color: ${p.accent};
    text-transform: uppercase; letter-spacing: 0.05em;
  }
  .top-book-title {
    font-family: 'Playfair Display', serif;
    font-size: 42px; font-weight: 900; line-height: 1.15;
    color: ${isDark ? '#FFFFFF' : p.primary};
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .top-ep-pill {
    background: ${p.gold}; color: #1E1910;
    padding: 12px 24px; border-radius: 999px; font-weight: 900; font-size: 28px;
    white-space: nowrap;
  }

  /* Sân khấu cảnh (mỗi cảnh là 1 layer toàn khung, ẩn display:none khi không hiển thị để render nhanh) */
  #stage { position: absolute; inset: 0; }
  .scene-layer {
    position: absolute; inset: 0; display: none; opacity: 0;
  }

  /* ====== VISUAL BOX theo 3 chế độ bố cục ====== */
  .visual-wrap {
    position: absolute;
    top: 222px; left: 72px; right: 72px; height: 984px;
    border-radius: 36px; overflow: hidden;
    background: ${isDark ? '#181C29' : '#FFFDF8'};
    box-shadow: 0 18px 36px rgba(0,0,0,0.14);
    display: flex; align-items: center; justify-content: center;
  }
  #root.mode-editorial-card .visual-wrap {
    top: 222px; left: 72px; right: 72px; height: 768px;
  }
  #root.mode-fullscreen-cinematic .visual-wrap {
    top: 0; left: 0; right: 0; bottom: 0; height: 1920px; border-radius: 0;
    box-shadow: none; background: #10131C;
  }

  .art-img {
    width: 100%; height: 100%; object-fit: cover; display: block;
  }
  .art-img.paper-blend {
    filter: sepia(0.08) contrast(1.04) saturate(0.95);
  }
  .art-vignette {
    position: absolute; inset: 0; pointer-events: none;
    background: radial-gradient(circle at 50% 45%, transparent 56%, rgba(28, 20, 12, 0.28) 100%);
  }
  .art-callout {
    position: absolute; right: 32px; bottom: 28px; z-index: 10;
    background: rgba(255, 252, 244, 0.94); color: ${p.primary};
    border: 3px solid ${p.primary}; border-radius: 20px;
    padding: 10px 24px; font-size: 30px; font-weight: 800;
    box-shadow: 0 10px 22px rgba(0,0,0,0.16);
    display: flex; align-items: center; gap: 12px;
  }
  .art-callout-dot {
    width: 14px; height: 14px; border-radius: 50%; background: ${p.accent}; flex-shrink: 0;
  }
  #root.mode-fullscreen-cinematic .art-vignette {
    background: linear-gradient(180deg, rgba(10,12,18,0.58) 0%, rgba(10,12,18,0.12) 34%, rgba(10,12,18,0.18) 60%, rgba(10,12,18,0.88) 100%);
  }

  /* ====== HYBRID EDITORIAL STAGE (5 KHUÔN HÌNH CHỨC NĂNG) ====== */
  .ed-stage {
    position: relative; width: 100%; height: 100%;
    padding: 112px 44px 44px 44px;
    display: flex; flex-direction: column; justify-content: center; gap: 24px;
    background:
      radial-gradient(circle at 18% 18%, rgba(227, 185, 74, 0.14), transparent 48%),
      radial-gradient(circle at 84% 82%, rgba(201, 68, 53, 0.10), transparent 52%),
      repeating-linear-gradient(180deg, transparent 0 54px, ${p.grid}40 54px 56px),
      ${isDark ? '#181C29' : '#FAF3E4'};
  }
  .ed-head {
    font-family: 'Playfair Display', serif;
    font-size: 40px; font-weight: 800; line-height: 1.22;
    color: ${isDark ? '#FFFFFF' : p.primary};
    text-align: center; margin: 0 0 6px 0;
  }

  /* 1. Split Compare (2 thẻ giấy cắt dán đối lập) */
  .sc-card {
    position: relative; border-radius: 26px; padding: 28px 32px;
    border: 4px solid ${p.primary};
    box-shadow: 0 14px 26px rgba(24, 20, 14, 0.12);
    will-change: transform, opacity;
  }
  .sc-card.tone-good {
    background: #F1F9F5; border-color: #1D6F5B;
  }
  .sc-card.tone-bad {
    background: #FDF3F1; border-color: #B93829;
  }
  .sc-card.tone-neutral {
    background: #FFFDF8; border-color: ${p.primary};
  }
  .sc-tape {
    position: absolute; top: -16px; left: 50%; transform: translateX(-50%) rotate(-2deg);
    width: 144px; height: 30px; border-radius: 6px;
    background: rgba(227, 185, 74, 0.68);
  }
  .sc-card.tone-bad .sc-tape { background: rgba(217, 72, 59, 0.42); transform: translateX(-50%) rotate(2deg); }
  .sc-top { display: flex; align-items: center; gap: 18px; margin-bottom: 14px; }
  .sc-ico {
    width: 60px; height: 60px; border-radius: 50%; flex-shrink: 0;
    display: flex; align-items: center; justify-content: center;
  }
  .tone-good .sc-ico { background: #1D6F5B; color: #FFFFFF; }
  .tone-bad .sc-ico { background: #B93829; color: #FFFFFF; }
  .tone-neutral .sc-ico { background: ${p.primary}; color: #FFFFFF; }
  .sc-badge {
    font-size: 30px; font-weight: 800; letter-spacing: 0.04em; text-transform: uppercase;
  }
  .tone-good .sc-badge { color: #1D6F5B; }
  .tone-bad .sc-badge { color: #B93829; }
  .sc-title {
    font-size: 38px; font-weight: 800; line-height: 1.2; color: #1E2436;
  }
  .sc-items { display: flex; flex-direction: column; gap: 10px; margin-top: 8px; }
  .sc-item {
    font-size: 30px; font-weight: 600; line-height: 1.32; color: #363D52;
    padding-left: 24px; position: relative;
  }
  .sc-item::before {
    content: ''; position: absolute; left: 0; top: 15px;
    width: 10px; height: 10px; border-radius: 50%; background: currentColor; opacity: 0.6;
  }
  .sc-strike-svg {
    position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 4;
  }
  .sc-stamp {
    position: absolute; right: 26px; top: 24px; z-index: 5;
    padding: 8px 20px; border: 5px solid #B93829; border-radius: 14px;
    color: #B93829; background: rgba(255, 250, 248, 0.92);
    font-size: 30px; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase;
    transform: rotate(-8deg) scale(1.6); opacity: 0;
  }

  /* 2. Collage Reveal (Bảng dán Polaroid theo nhịp liệt kê) */
  .col-grid {
    display: grid; grid-template-columns: repeat(2, 1fr); gap: 28px;
    width: 100%; align-items: stretch;
  }
  .col-card {
    position: relative; background: #FFFDF8; border: 3px solid ${p.primary}38;
    border-radius: 20px; padding: 18px 18px 22px 18px;
    box-shadow: 0 14px 26px rgba(24, 20, 14, 0.14);
    display: flex; flex-direction: column; align-items: center; text-align: center;
    will-change: transform, opacity;
  }
  .col-card.span-center { grid-column: 1 / -1; width: 62%; margin: 0 auto; }
  .col-tape {
    position: absolute; top: -15px; left: 50%; transform: translateX(-50%);
    width: 106px; height: 26px; border-radius: 5px;
    background: rgba(227, 185, 74, 0.72);
  }
  .col-photo {
    width: 100%; height: 228px; border-radius: 14px; overflow: hidden;
    background: #EFE4CC; border: 2px solid ${p.primary}24;
    display: flex; align-items: center; justify-content: center;
  }
  .col-photo img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .col-label {
    margin-top: 16px; font-size: 34px; font-weight: 800; line-height: 1.2; color: ${p.primary};
  }
  .col-sub {
    margin-top: 6px; font-size: 30px; font-weight: 600; line-height: 1.25; color: ${p.muted};
  }

  /* 3. Timeline Bridge (Cầu nối mốc thời gian xưa - nay) */
  .tl-wrap {
    display: flex; flex-direction: column; align-items: center; gap: 18px; width: 100%;
  }
  .tl-node {
    width: 100%; border-radius: 26px; padding: 26px 30px;
    border: 4px solid ${p.primary};
    box-shadow: 0 14px 28px rgba(24, 20, 14, 0.12);
    display: flex; align-items: center; gap: 24px;
    will-change: transform, opacity;
  }
  .tl-node.tl-past { background: #F4E8D0; border-color: #8A5A2B; }
  .tl-node.tl-now { background: #FFFFFF; border-color: ${p.primary}; }
  .tl-thumb {
    width: 160px; height: 160px; border-radius: 18px; overflow: hidden; flex-shrink: 0;
    border: 3px solid rgba(38, 49, 92, 0.25); background: #EFE4CC;
  }
  .tl-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .tl-body { flex: 1; min-width: 0; }
  .tl-year {
    font-size: 56px; font-weight: 800; line-height: 1.05; color: ${p.accent};
  }
  .tl-node.tl-now .tl-year { color: ${p.primary}; }
  .tl-title {
    margin-top: 6px; font-size: 34px; font-weight: 800; line-height: 1.22; color: #1E2436;
  }
  .tl-sub {
    margin-top: 6px; font-size: 30px; font-weight: 600; line-height: 1.28; color: #4B5368;
  }
  .tl-bridge {
    display: flex; flex-direction: column; align-items: center; gap: 10px;
    width: 100%; position: relative;
  }
  .tl-line {
    width: 6px; height: 42px; border-radius: 99px;
    background: linear-gradient(180deg, #8A5A2B, ${p.accent});
    transform-origin: top center;
  }
  .tl-pill {
    padding: 14px 34px; border-radius: 999px;
    background: ${p.accent}; color: #FFFFFF;
    font-size: 32px; font-weight: 800; letter-spacing: 0.03em;
    box-shadow: 0 12px 24px rgba(185, 56, 41, 0.28);
  }

  /* 4. Book Highlight (Trang sách trích dẫn tô bút dạ quang) */
  .bh-page {
    position: relative; width: 100%; min-height: 760px;
    background: #FFFDF6; border-radius: 12px 28px 28px 12px;
    border: 3px solid #D8C7A8;
    box-shadow: inset 26px 0 36px -18px rgba(84, 58, 28, 0.22), 0 18px 34px rgba(24, 20, 14, 0.14);
    padding: 46px 48px 42px 66px;
    display: flex; flex-direction: column; justify-content: space-between;
  }
  .bh-meta {
    display: flex; justify-content: space-between; align-items: center;
    padding-bottom: 18px; border-bottom: 2px solid #E5D8BF;
    font-size: 30px; font-weight: 800; color: ${p.accent}; letter-spacing: 0.05em;
    text-transform: uppercase;
  }
  .bh-quote {
    font-family: 'Playfair Display', serif;
    font-size: 48px; font-weight: 800; line-height: 1.44; color: #1E2436;
    margin: 28px 0;
  }
  .bh-hl {
    background-image: linear-gradient(180deg, transparent 42%, rgba(246, 211, 101, 0.85) 42%, rgba(246, 211, 101, 0.85) 94%, transparent 94%);
    background-repeat: no-repeat;
    background-size: 0% 100%;
    padding: 2px 8px; border-radius: 8px;
  }
  .bh-foot {
    display: flex; justify-content: space-between; align-items: center; gap: 20px;
    padding-top: 22px; border-top: 2px solid #E5D8BF;
  }
  .bh-source { font-size: 30px; font-weight: 700; color: ${p.primary}; line-height: 1.3; }
  .bh-seal {
    width: 82px; height: 82px; border-radius: 50%; flex-shrink: 0;
    border: 4px solid ${p.accent}; color: ${p.accent};
    display: flex; align-items: center; justify-content: center;
    font-family: 'Playfair Display', serif; font-size: 28px; font-weight: 900;
    transform: rotate(-10deg);
  }

  /* 5. Book Anchor CTA (Mockup bìa sách 3D + câu hỏi kích bình luận) */
  .cta-stage {
    display: flex; flex-direction: column; align-items: center; justify-content: space-between;
    gap: 28px; height: 100%;
  }
  .book-3d {
    position: relative; width: 450px; height: 506px; border-radius: 8px 22px 22px 8px;
    background: linear-gradient(135deg, #26315C 0%, #1B2447 100%);
    border: 4px solid #E3B94A;
    box-shadow: -18px 18px 0 #141A33, -22px 28px 42px rgba(18, 22, 36, 0.34);
    padding: 26px 26px 26px 38px;
    display: flex; flex-direction: column; justify-content: space-between; text-align: center;
    color: #FFFDF6; overflow: hidden;
  }
  .book-3d::before {
    content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 22px;
    background: linear-gradient(90deg, rgba(255,255,255,0.28), rgba(0,0,0,0.28));
  }
  .book-3d-art {
    width: 100%; height: 220px; border-radius: 12px; overflow: hidden;
    border: 3px solid rgba(227, 185, 74, 0.7); background: #EFE4CC;
  }
  .book-3d-art img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .book-3d-title {
    font-family: 'Playfair Display', serif;
    font-size: 38px; font-weight: 800; line-height: 1.18; color: #FDF6E3;
  }
  .book-3d-author {
    font-size: 30px; font-weight: 700; color: #F6D365;
  }
  .cta-bubble {
    width: 100%; background: #FFFFFF; border: 4px solid ${p.primary};
    border-radius: 26px; padding: 24px 32px; text-align: center;
    box-shadow: 0 14px 28px rgba(24, 20, 14, 0.12);
  }
  .cta-q {
    font-size: 34px; font-weight: 800; line-height: 1.32; color: ${p.primary};
  }
  .cta-action {
    margin-top: 14px; display: inline-flex; align-items: center; gap: 12px;
    background: ${p.accent}; color: #FFFFFF;
    padding: 12px 30px; border-radius: 999px; font-size: 30px; font-weight: 800;
  }

  /* Khung vẽ tay Rough viền ngoài */
  .rough-frame {
    position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 6;
  }
  #root.mode-fullscreen-cinematic .rough-frame { display: none; }

  /* Sân khấu SVG vẽ tay tự chạy nét */
  .sketch-canvas {
    width: 84%; height: 78%; display: flex; align-items: center; justify-content: center;
    position: relative; z-index: 3;
  }
  .sketch-svg {
    width: 100%; height: 100%; max-width: 780px; max-height: 760px; overflow: visible;
  }

  /* Nhãn phân cảnh góc trên trái của sân khấu (cỡ chữ >= 28px chuẩn LumReels) */
  .scene-tag {
    position: absolute; top: 32px; left: 32px; z-index: 10;
    background: ${p.accent}; color: #FFFFFF;
    padding: 12px 26px; border-radius: 999px; font-size: 28px; font-weight: 900;
    letter-spacing: 0.04em; text-transform: uppercase;
    box-shadow: 0 8px 18px rgba(0,0,0,0.2);
  }
  #root.mode-fullscreen-cinematic .scene-tag { top: 214px; left: 68px; }

  /* Nhãn ghi nguồn tư liệu góc dưới phải ảnh */
  .source-pill {
    position: absolute; right: 24px; bottom: 22px; z-index: 10;
    background: rgba(16, 19, 28, 0.76); color: #F9FAFB;
    padding: 8px 20px; border-radius: 999px; font-size: 28px; font-weight: 700;
  }
  #root.mode-fullscreen-cinematic .source-pill { bottom: 560px; right: 64px; }

  /* ====== VÙNG PHỤ ĐỀ & THẺ CHỮ ====== */
  .caption-zone {
    position: absolute; left: 72px; right: 72px; top: 1244px; height: 472px; z-index: 15;
    display: flex; flex-direction: column; justify-content: center; align-items: center;
    text-align: center;
  }
  #root.mode-editorial-card .caption-zone {
    top: 1020px; height: 696px;
    background: ${p.card}; border: 5px solid ${p.primary}; border-radius: 34px;
    padding: 40px 44px; box-shadow: 0 18px 0 ${p.primary}20, 0 24px 40px rgba(0,0,0,0.12);
  }
  #root.mode-fullscreen-cinematic .caption-zone {
    top: auto; bottom: 176px; height: 390px;
  }

  /* Kinetic phrase display (visual-focus & fullscreen) */
  .kinetic-box {
    width: 100%; display: flex; flex-direction: column; align-items: center; gap: 22px;
  }
  .kinetic-active {
    display: inline-block; padding: 20px 34px; border-radius: 26px;
    font-size: 56px; font-weight: 900; line-height: 1.28;
    background: ${layoutMode === 'fullscreen-cinematic' ? 'rgba(16, 19, 28, 0.84)' : p.card};
    color: ${layoutMode === 'fullscreen-cinematic' ? '#FFFFFF' : p.text};
    border: 4px solid ${p.accent};
    box-shadow: 0 14px 32px rgba(0,0,0,0.16);
  }
  .kinetic-hl {
    background: linear-gradient(180deg, transparent 54%, ${p.highlight}aa 54%);
    padding: 0 8px; border-radius: 8px;
  }
  .kinetic-next {
    font-size: 34px; font-weight: 700; line-height: 1.3;
    color: ${layoutMode === 'fullscreen-cinematic' ? 'rgba(255,255,255,0.78)' : p.muted};
    max-width: 900px;
  }

  /* Editorial full text card */
  .editorial-text {
    font-size: 46px; font-weight: 800; line-height: 1.42; color: ${p.text};
  }
  .editorial-quote {
    font-family: 'Playfair Display', serif; font-style: italic;
    font-size: 50px; font-weight: 800; line-height: 1.36; color: ${p.accent};
  }

  /* Thanh tiến độ & chân trang */
  .bottom-bar {
    position: absolute; left: 72px; right: 72px; bottom: 56px; z-index: 25;
  }
  .pbar-track {
    height: 12px; background: ${isDark ? 'rgba(255,255,255,0.2)' : `${p.primary}22`};
    border-radius: 999px; overflow: hidden; margin-bottom: 14px;
  }
  .pbar-fill {
    height: 100%; width: 0%; background: linear-gradient(90deg, ${p.accent}, ${p.gold});
    border-radius: 999px;
  }
  .footer-meta {
    display: flex; justify-content: space-between; align-items: center;
    font-size: 28px; font-weight: 800;
    color: ${isDark ? 'rgba(255,255,255,0.82)' : p.muted};
  }
</style>
</head>
<body>
<div id="root" class="mode-${layoutMode}" data-composition-id="main" data-start="0" data-duration="${timeline.durationS}" data-fps="30" data-width="1080" data-height="1920">
  <div class="top-strip" id="topStrip">
    <div class="top-left">
      <div class="top-kicker" id="pillarKicker"></div>
      <div class="top-book-title" id="bookTitle"></div>
    </div>
    <div class="top-ep-pill" id="epTag"></div>
  </div>

  <div id="stage"></div>

  <div class="bottom-bar">
    <div class="pbar-track"><div class="pbar-fill" id="pbarFill"></div></div>
    <div class="footer-meta">
      <span id="footerAuthor"></span>
      <span id="timeLabel">0.0s / ${timeline.durationS}s</span>
    </div>
  </div>
</div>

<script>
(function () {
  const DATA = ${jsonSafe};
  const { clamp, ease, lerp } = VideoScene;
  const oc = ease.outCubic;
  const ob = ease.outBack;
  let layers = [];

  function escHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function iconSvg(name, color) {
    const c = color || '#26315C';
    const wrap = (body) => '<svg width="56" height="56" viewBox="0 0 48 48" fill="none" stroke="' + c + '" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>';
    if (name === 'check') return '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>';
    if (name === 'cross') return '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    if (name === 'bookmark') return '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4h12v17l-6-4-6 4V4z"/></svg>';
    if (name === 'wedding') return wrap('<path d="M8 22h32l-3 16H11L8 22z"/><path d="M6 18q18-10 36 0v4H6v-4z"/><path d="M21 12c0-4 6-4 6 0"/>');
    if (name === 'altar') return wrap('<path d="M10 38h28"/><path d="M14 38V24h20v14"/><path d="M24 24V12"/><path d="M19 16c2-5 8-5 10 0"/>');
    if (name === 'village') return wrap('<path d="M6 22q18-12 36 0"/><path d="M11 22v16M24 22v16M37 22v16"/><path d="M8 38h32"/>');
    if (name === 'betel') return wrap('<path d="M10 30q14 10 28 0"/><path d="M22 29c-8-6-9-16 0-21 9 5 8 15 0 21z"/><path d="M22 12v16"/>');
    return wrap('<path d="M8 34c6-4 12-4 16 0 4-4 10-4 16 0V12c-6-4-12-4-16 0-4-4-10-4-16 0v22z"/><path d="M24 12v22"/>');
  }

  function buildHighlightedQuoteHtml(text, highlights) {
    const raw = String(text || '');
    const list = Array.isArray(highlights) ? highlights.filter(Boolean) : [];
    if (!list.length) return '<span class="bh-hl">' + escHtml(raw) + '</span>';
    let html = escHtml(raw);
    for (let i = 0; i < list.length; i++) {
      const target = escHtml(list[i]);
      if (target && html.indexOf(target) !== -1) {
        html = html.replace(target, '<span class="bh-hl" data-hl-idx="' + i + '">' + target + '</span>');
      }
    }
    return html;
  }

  function buildHybridVisualHtml(s) {
    const kind = s.visual.kind;
    const pl = s.visual.payload || {};

    if (kind === 'split-compare') {
      const L = pl.left || {};
      const R = pl.right || {};
      const renderCard = (side, sideKey, defaultTone) => {
        const tone = side.tone || defaultTone;
        const ico = tone === 'bad' ? iconSvg('cross') : iconSvg('check');
        const items = Array.isArray(side.items) ? side.items.map((it) => '<div class="sc-item">' + escHtml(it) + '</div>').join('') : '';
        const strike = side.strike
          ? '<svg class="sc-strike-svg" viewBox="0 0 820 320" preserveAspectRatio="none"><path class="sc-strike-path" d="M 38 286 L 782 34" stroke="#B93829" stroke-width="11" stroke-linecap="round" opacity="0.82"/></svg>' +
            (side.stamp ? '<div class="sc-stamp">' + escHtml(side.stamp) + '</div>' : '')
          : '';
        return (
          '<div class="sc-card tone-' + escHtml(tone) + '" data-sc-side="' + sideKey + '">' +
          '<div class="sc-tape"></div>' +
          '<div class="sc-top">' +
          '<div class="sc-ico">' + ico + '</div>' +
          '<div>' +
          (side.badge ? '<div class="sc-badge">' + escHtml(side.badge) + '</div>' : '') +
          '<div class="sc-title">' + escHtml(side.heading || '') + '</div>' +
          '</div></div>' +
          '<div class="sc-items">' + items + '</div>' +
          strike +
          '</div>'
        );
      };
      return (
        '<div class="ed-stage" data-archetype="split-compare">' +
        (pl.title ? '<div class="ed-head">' + escHtml(pl.title) + '</div>' : '') +
        renderCard(L, 'left', 'good') +
        renderCard(R, 'right', 'bad') +
        '</div>'
      );
    }

    if (kind === 'collage-reveal') {
      const items = Array.isArray(pl.items) ? pl.items : [];
      const cardsHtml = items
        .map((it, idx) => {
          const isOddLast = items.length === 3 && idx === 2;
          const rot = Number.isFinite(Number(it.rotate)) ? Number(it.rotate) : (idx % 2 === 0 ? -2.2 : 2.1);
          const photo = it.src
            ? '<img src="' + escHtml(it.src) + '" style="object-position:' + escHtml(it.cropPos || '50% 50%') + ';" alt="" />'
            : iconSvg(it.icon || 'book', it.accent || DATA.palette.primary);
          return (
            '<div class="col-card' + (isOddLast ? ' span-center' : '') + '" data-col-idx="' + idx + '" data-col-rot="' + rot + '" data-col-at="' + (Number.isFinite(Number(it.at)) ? Number(it.at) : (idx / Math.max(1, items.length)) * 0.78) + '">' +
            '<div class="col-tape"></div>' +
            '<div class="col-photo">' + photo + '</div>' +
            '<div class="col-label">' + escHtml(it.label || '') + '</div>' +
            (it.sub ? '<div class="col-sub">' + escHtml(it.sub) + '</div>' : '') +
            '</div>'
          );
        })
        .join('');
      return (
        '<div class="ed-stage" data-archetype="collage-reveal">' +
        (pl.title ? '<div class="ed-head">' + escHtml(pl.title) + '</div>' : '') +
        '<div class="col-grid">' + cardsHtml + '</div>' +
        '</div>'
      );
    }

    if (kind === 'timeline-bridge') {
      const from = pl.from || {};
      const to = pl.to || {};
      const renderNode = (node, cls, role) =>
        '<div class="tl-node ' + cls + '" data-tl-role="' + role + '">' +
        (node.src ? '<div class="tl-thumb"><img src="' + escHtml(node.src) + '" alt="" /></div>' : '') +
        '<div class="tl-body">' +
        '<div class="tl-year">' + escHtml(node.year || '') + '</div>' +
        '<div class="tl-title">' + escHtml(node.title || '') + '</div>' +
        (node.sub ? '<div class="tl-sub">' + escHtml(node.sub) + '</div>' : '') +
        '</div></div>';
      return (
        '<div class="ed-stage" data-archetype="timeline-bridge">' +
        (pl.title ? '<div class="ed-head">' + escHtml(pl.title) + '</div>' : '') +
        '<div class="tl-wrap">' +
        renderNode(from, 'tl-past', 'from') +
        '<div class="tl-bridge">' +
        '<div class="tl-line" data-tl-role="line1"></div>' +
        '<div class="tl-pill" data-tl-role="pill">' + escHtml(pl.bridgeLabel || 'VẪN NGUYÊN GIÁ TRỊ') + '</div>' +
        '<div class="tl-line" data-tl-role="line2"></div>' +
        '</div>' +
        renderNode(to, 'tl-now', 'to') +
        '</div></div>'
      );
    }

    if (kind === 'book-highlight') {
      const quoteText = pl.quote || s.text;
      return (
        '<div class="ed-stage" data-archetype="book-highlight">' +
        '<div class="bh-page">' +
        '<div class="bh-meta"><span>' + escHtml(pl.chapter || DATA.bookTitle) + '</span><span>' + escHtml(pl.pageLabel || 'TRÍCH LỤC') + '</span></div>' +
        '<div class="bh-quote">' + buildHighlightedQuoteHtml(quoteText, pl.highlights) + '</div>' +
        '<div class="bh-foot">' +
        '<div class="bh-source">' + escHtml(pl.source || (DATA.bookTitle + ' · ' + DATA.bookAuthor)) + '</div>' +
        '<div class="bh-seal">' + escHtml(pl.sealText || 'SÁCH') + '</div>' +
        '</div></div></div>'
      );
    }

    if (kind === 'book-anchor-cta') {
      return (
        '<div class="ed-stage" data-archetype="book-anchor-cta">' +
        '<div class="cta-stage">' +
        '<div class="book-3d" data-cta-role="book">' +
        (pl.coverSrc ? '<div class="book-3d-art"><img src="' + escHtml(pl.coverSrc) + '" alt="" /></div>' : '') +
        '<div class="book-3d-title">' + escHtml(pl.bookTitle || DATA.bookTitle) + '</div>' +
        '<div class="book-3d-author">' + escHtml(pl.bookAuthor || DATA.bookAuthor) + '</div>' +
        '</div>' +
        '<div class="cta-bubble" data-cta-role="bubble">' +
        '<div class="cta-q">' + escHtml(pl.question || s.text) + '</div>' +
        '<div class="cta-action" data-cta-role="btn">' + iconSvg('bookmark') + '<span>' + escHtml(pl.actionLabel || 'LƯU LẠI ĐỂ TÌM ĐỌC') + '</span></div>' +
        '</div></div></div>'
      );
    }

    return '';
  }

  function setup() {
    document.getElementById('pillarKicker').textContent = DATA.pillar + ' · ' + DATA.bookAuthor;
    document.getElementById('bookTitle').textContent = DATA.bookTitle;
    document.getElementById('epTag').textContent = 'TẬP #' + DATA.epNumber;
    document.getElementById('footerAuthor').textContent = 'MỖI NGÀY 1 TRANG SÁCH';

    const stage = document.getElementById('stage');
    stage.innerHTML = '';
    layers = [];

    const frameH = DATA.layoutMode === 'editorial-card' ? 776 : 992;
    const roughSvgHtml =
      '<svg class="rough-frame" viewBox="0 0 936 ' + frameH + '" preserveAspectRatio="none">' +
      '<path d="' + DATA.frameRough[0] + '" fill="none" stroke="' + DATA.palette.ink + '" stroke-width="5" opacity="0.72" stroke-linecap="round"/>' +
      '<path d="' + DATA.frameRough[1] + '" fill="none" stroke="' + DATA.palette.accent + '" stroke-width="3" opacity="0.55" stroke-linecap="round"/>' +
      '</svg>';

    for (let i = 0; i < DATA.slots.length; i++) {
      const s = DATA.slots[i];
      const layer = document.createElement('div');
      layer.className = 'scene-layer';
      layer.dataset.slot = s.slot;

      let visualInner = '';
      if (s.visual.kind === 'image') {
        const cls = s.visual.paperFilter ? 'art-img paper-blend' : 'art-img';
        const calloutHtml = s.visual.callout
          ? '<div class="art-callout"><span class="art-callout-dot"></span><span>' + escHtml(s.visual.callout) + '</span></div>'
          : '';
        visualInner =
          '<img class="' + cls + '" src="' + escHtml(s.visual.src) + '" alt="" />' +
          '<div class="art-vignette"></div>' +
          calloutHtml;
      } else if (['split-compare', 'collage-reveal', 'timeline-bridge', 'book-highlight', 'book-anchor-cta'].includes(s.visual.kind)) {
        visualInner = buildHybridVisualHtml(s);
      } else {
        visualInner = '<div class="sketch-canvas">' + s.visual.svgHtml + '</div>';
      }

      const srcLabel = s.visual.license ? '<div class="source-pill">' + escHtml(s.visual.license) + '</div>' : '';

      let captionInner = '';
      if (DATA.layoutMode === 'editorial-card') {
        const cls = s.slot === 'quote' ? 'editorial-quote' : 'editorial-text';
        captionInner = '<div class="' + cls + '">' + escHtml(s.text) + '</div>';
      } else {
        captionInner =
          '<div class="kinetic-box">' +
          '<div class="kinetic-active"><span class="kinetic-hl"></span></div>' +
          '<div class="kinetic-next"></div>' +
          '</div>';
      }

      layer.innerHTML =
        '<div class="visual-wrap">' +
        '<div class="scene-tag">' + escHtml(s.badgeLabel) + '</div>' +
        visualInner +
        srcLabel +
        roughSvgHtml +
        '</div>' +
        '<div class="caption-zone">' + captionInner + '</div>';

      stage.appendChild(layer);

      // Đo tổng chiều dài các nét SVG để chạy hiệu ứng tự vẽ tay (stroke-dashoffset)
      const drawablePaths = [];
      if (s.visual.kind === 'svg-sketch') {
        const nodes = layer.querySelectorAll('.sketch-svg path, .sketch-svg line, .sketch-svg polyline, .sketch-svg polygon, .sketch-svg circle, .sketch-svg rect');
        nodes.forEach((node) => {
          let len = 300;
          try { if (typeof node.getTotalLength === 'function') len = Math.max(20, node.getTotalLength()); } catch {}
          if (!node.getAttribute('stroke') || node.getAttribute('stroke') === 'none') {
            node.setAttribute('stroke', DATA.palette.ink);
            if (!node.getAttribute('stroke-width')) node.setAttribute('stroke-width', '3.5');
          }
          const origFill = node.getAttribute('fill') || 'none';
          node.dataset.origFill = origFill;
          node.setAttribute('stroke-dasharray', len.toFixed(1));
          node.setAttribute('stroke-dashoffset', len.toFixed(1));
          drawablePaths.push({ el: node, len, origFill });
        });
      }

      // Chuẩn bị phần tử tương tác cho Hybrid Archetypes
      const hybridEls = {
        scLeft: layer.querySelector('[data-sc-side="left"]'),
        scRight: layer.querySelector('[data-sc-side="right"]'),
        scStrike: layer.querySelector('.sc-strike-path'),
        scStamp: layer.querySelector('.sc-stamp'),
        colCards: Array.from(layer.querySelectorAll('.col-card')),
        tlFrom: layer.querySelector('[data-tl-role="from"]'),
        tlLine1: layer.querySelector('[data-tl-role="line1"]'),
        tlPill: layer.querySelector('[data-tl-role="pill"]'),
        tlLine2: layer.querySelector('[data-tl-role="line2"]'),
        tlTo: layer.querySelector('[data-tl-role="to"]'),
        bhMarks: Array.from(layer.querySelectorAll('.bh-hl')),
        ctaBook: layer.querySelector('[data-cta-role="book"]'),
        ctaBubble: layer.querySelector('[data-cta-role="bubble"]'),
        ctaBtn: layer.querySelector('[data-cta-role="btn"]'),
      };
      if (hybridEls.scStrike) {
        let slen = 840;
        try { if (typeof hybridEls.scStrike.getTotalLength === 'function') slen = hybridEls.scStrike.getTotalLength(); } catch {}
        hybridEls.scStrikeLen = slen;
        hybridEls.scStrike.setAttribute('stroke-dasharray', slen.toFixed(1));
        hybridEls.scStrike.setAttribute('stroke-dashoffset', slen.toFixed(1));
      }

      layers.push({
        el: layer,
        slot: s.slot,
        t0: s.t0,
        t1: s.t1,
        text: s.text,
        phrases: s.phrases,
        visual: s.visual,
        imgEl: layer.querySelector('.art-img'),
        sketchWrap: layer.querySelector('.sketch-canvas'),
        hybridEls,
        captionZone: layer.querySelector('.caption-zone'),
        editorialEl: layer.querySelector('.editorial-text, .editorial-quote'),
        drawablePaths,
        hlEl: layer.querySelector('.kinetic-hl'),
        nextEl: layer.querySelector('.kinetic-next'),
      });
    }
  }

  let lastT = 0;

  function render(t) {
    lastT = t;
    const dur = DATA.duration;
    const pct = clamp(t / dur, 0, 1);

    const topStrip = document.getElementById('topStrip');
    topStrip.style.opacity = '1';

    for (let i = 0; i < layers.length; i++) {
      const L = layers[i];
      const isFirst = i === 0;
      const isLast = i === layers.length - 1;
      const inRange = t >= L.t0 - 0.04 && (isLast ? t <= dur + 0.5 : t < L.t1);
      if (!inRange) {
        L.el.style.display = 'none';
        L.el.style.opacity = '0';
        continue;
      }
      L.el.style.display = 'block';

      const span = Math.max(0.5, L.t1 - L.t0);
      const local = clamp((t - L.t0) / span, 0, 1);
      // Cảnh đầu tiên (Hook) hiển thị rõ ngay ở t=0.0s để làm thumbnail video sắc nét
      const enter = isFirst ? 1 : oc(clamp((t - L.t0) / 0.3, 0, 1));
      const exit = isLast ? 0 : oc(clamp((t - (L.t1 - 0.22)) / 0.22, 0, 1));
      L.el.style.opacity = (enter * (1 - exit)).toFixed(3);

      // 1. Chuyển động Ảnh + Pan/Zoom Crop điểm lấy nét (hỗ trợ 2-point focusEnd)
      const crop = (L.visual && L.visual.crop) || { x: 50, y: 50, zoom: 1, motion: 'ken-burns' };
      if (L.imgEl) {
        const fEnd = L.visual && L.visual.focusEnd;
        const fx = fEnd ? lerp(crop.x, fEnd.x, oc(local)) : crop.x;
        const fy = fEnd ? lerp(crop.y, fEnd.y, oc(local)) : crop.y;
        L.imgEl.style.objectPosition = fx.toFixed(1) + '% ' + fy.toFixed(1) + '%';
        L.imgEl.style.transformOrigin = fx.toFixed(1) + '% ' + fy.toFixed(1) + '%';
        const baseZ = Math.max(1, Number(crop.zoom) || 1);
        let sc = baseZ;
        let tx = 0;
        let ty = 0;
        if (fEnd) {
          sc = lerp(baseZ, Math.max(1, Number(fEnd.zoom) || baseZ * 1.12), oc(local));
        } else if (crop.motion === 'static') {
          sc = baseZ;
        } else if (crop.motion === 'zoom-out') {
          sc = lerp(baseZ * 1.1, baseZ, local);
          tx = lerp(12 * L.visual.panDir, -12 * L.visual.panDir, local);
        } else {
          sc = lerp(baseZ, baseZ * 1.09, local);
          tx = lerp(-16 * L.visual.panDir, 16 * L.visual.panDir, local);
          ty = lerp(-8, 8, local);
        }
        L.imgEl.style.transform = 'translate(' + tx.toFixed(1) + 'px, ' + ty.toFixed(1) + 'px) scale(' + sc.toFixed(4) + ')';
      }

      // 1.5. Chuyển động Hybrid Editorial Motion Archetypes (deterministic theo local 0..1)
      const H = L.hybridEls;
      if (H && L.visual.kind === 'split-compare') {
        const rev = Number.isFinite(Number(L.visual.payload?.revealAt)) ? Number(L.visual.payload.revealAt) : 0.42;
        const pL = oc(clamp(local / 0.10, 0, 1));
        const pR = oc(clamp((local - rev) / 0.14, 0, 1));
        if (H.scLeft) {
          H.scLeft.style.opacity = pL.toFixed(3);
          H.scLeft.style.transform = 'translateY(' + lerp(20, 0, pL).toFixed(1) + 'px)';
        }
        if (H.scRight) {
          H.scRight.style.opacity = pR.toFixed(3);
          H.scRight.style.transform = 'translateY(' + lerp(24, 0, pR).toFixed(1) + 'px)';
        }
        if (H.scStrike && H.scStrikeLen) {
          const pS = oc(clamp((local - (rev + 0.16)) / 0.18, 0, 1));
          H.scStrike.setAttribute('stroke-dashoffset', (H.scStrikeLen * (1 - pS)).toFixed(1));
        }
        if (H.scStamp) {
          const pSt = clamp((local - (rev + 0.24)) / 0.14, 0, 1);
          H.scStamp.style.opacity = oc(pSt).toFixed(3);
          H.scStamp.style.transform = 'rotate(-8deg) scale(' + lerp(1.65, 1, ob(pSt)).toFixed(3) + ')';
        }
      } else if (H && L.visual.kind === 'collage-reveal') {
        for (let k = 0; k < H.colCards.length; k++) {
          const card = H.colCards[k];
          const at = Number(card.dataset.colAt) || 0;
          const rot = Number(card.dataset.colRot) || 0;
          const p = clamp((local - at) / 0.18, 0, 1);
          const e = ob(p);
          card.style.opacity = oc(p).toFixed(3);
          card.style.transform = 'translateY(' + lerp(36, 0, e).toFixed(1) + 'px) rotate(' + lerp(rot * 2.2, rot, e).toFixed(2) + 'deg) scale(' + lerp(0.84, 1, e).toFixed(3) + ')';
        }
      } else if (H && L.visual.kind === 'timeline-bridge') {
        const pFrom = oc(clamp(local / 0.16, 0, 1));
        const pL1 = oc(clamp((local - 0.14) / 0.14, 0, 1));
        const pPill = clamp((local - 0.26) / 0.18, 0, 1);
        const pL2 = oc(clamp((local - 0.40) / 0.14, 0, 1));
        const pTo = oc(clamp((local - 0.48) / 0.18, 0, 1));
        if (H.tlFrom) {
          H.tlFrom.style.opacity = pFrom.toFixed(3);
          H.tlFrom.style.transform = 'translateY(' + lerp(-22, 0, pFrom).toFixed(1) + 'px)';
        }
        if (H.tlLine1) H.tlLine1.style.transform = 'scaleY(' + pL1.toFixed(3) + ')';
        if (H.tlPill) {
          H.tlPill.style.opacity = oc(pPill).toFixed(3);
          H.tlPill.style.transform = 'scale(' + lerp(0.75, 1, ob(pPill)).toFixed(3) + ')';
        }
        if (H.tlLine2) H.tlLine2.style.transform = 'scaleY(' + pL2.toFixed(3) + ')';
        if (H.tlTo) {
          H.tlTo.style.opacity = pTo.toFixed(3);
          H.tlTo.style.transform = 'translateY(' + lerp(28, 0, pTo).toFixed(1) + 'px)';
        }
      } else if (H && L.visual.kind === 'book-highlight') {
        const marks = H.bhMarks || [];
        const n = Math.max(1, marks.length);
        for (let k = 0; k < marks.length; k++) {
          const seg0 = 0.08 + (k / n) * 0.72;
          const seg1 = seg0 + (0.72 / n);
          const p = oc(clamp((local - seg0) / Math.max(0.08, seg1 - seg0), 0, 1));
          marks[k].style.backgroundSize = (p * 100).toFixed(1) + '% 100%';
        }
      } else if (H && L.visual.kind === 'book-anchor-cta') {
        const pBook = oc(clamp(local / 0.22, 0, 1));
        const pBub = oc(clamp((local - 0.18) / 0.22, 0, 1));
        const bob = Math.sin((t - L.t0) * 2.2) * 6;
        if (H.ctaBook) {
          H.ctaBook.style.opacity = pBook.toFixed(3);
          H.ctaBook.style.transform = 'translateY(' + (lerp(24, 0, pBook) + bob).toFixed(1) + 'px) rotate(' + lerp(-4, -2, pBook).toFixed(2) + 'deg)';
        }
        if (H.ctaBubble) {
          H.ctaBubble.style.opacity = pBub.toFixed(3);
          H.ctaBubble.style.transform = 'translateY(' + lerp(28, 0, pBub).toFixed(1) + 'px)';
        }
        if (H.ctaBtn) {
          const pulse = 1 + Math.sin((t - L.t0) * 4.2) * 0.025;
          H.ctaBtn.style.transform = 'scale(' + pulse.toFixed(3) + ')';
        }
      }

      // 2. Chuyển động Vector vẽ tay: tự vẽ từng nét liên tục (stroke-dashoffset) trong ~2.2s đầu
      if (L.drawablePaths.length) {
        const drawWindow = Math.min(2.4, span * 0.62);
        const drawProg = clamp((t - L.t0) / drawWindow, 0, 1);
        const totalN = L.drawablePaths.length;
        for (let k = 0; k < totalN; k++) {
          const dp = L.drawablePaths[k];
          const segStart = k / totalN;
          const segEnd = Math.min(1, (k + 1.35) / totalN);
          const kp = clamp((drawProg - segStart) / Math.max(0.05, segEnd - segStart), 0, 1);
          dp.el.setAttribute('stroke-dashoffset', (dp.len * (1 - oc(kp))).toFixed(1));
          if (dp.origFill && dp.origFill !== 'none') {
            dp.el.style.fillOpacity = kp > 0.75 ? ((kp - 0.75) / 0.25).toFixed(2) : '0';
          }
        }
        if (L.sketchWrap) {
          const bob = crop.motion === 'static' ? 0 : Math.sin((t - L.t0) * 2.1) * 7;
          const baseZ = Math.max(0.7, Number(crop.zoom) || 1);
          const sc = lerp(0.92 * baseZ, baseZ, ob(clamp((t - L.t0) / 0.45, 0, 1)));
          const ox = ((crop.x - 50) / 50) * 140;
          const oy = ((crop.y - 50) / 50) * 140;
          L.sketchWrap.style.transform = 'translate(' + ox.toFixed(1) + 'px, ' + (oy + bob).toFixed(1) + 'px) scale(' + sc.toFixed(3) + ')';
        }
      }

      // 3. Vị trí & cỡ phụ đề (captionLayout) + Phụ đề Kinetic
      if (L.captionZone && DATA.captionLayout) {
        const cy = Number(DATA.captionLayout.offsetY) || 0;
        const cs = Number(DATA.captionLayout.scale) || 1;
        L.captionZone.style.transform = 'translateY(' + cy + 'px) scale(' + cs + ')';
      }
      if (L.hlEl && L.phrases.length) {
        const pIdx = Math.min(L.phrases.length - 1, Math.floor(local * L.phrases.length));
        L.hlEl.textContent = L.phrases[pIdx];
        if (L.nextEl) {
          L.nextEl.textContent = pIdx + 1 < L.phrases.length ? L.phrases[pIdx + 1] : '';
        }
      } else if (L.editorialEl) {
        L.editorialEl.textContent = L.text;
      }
    }

    document.getElementById('pbarFill').style.width = (pct * 100).toFixed(2) + '%';
    document.getElementById('timeLabel').textContent = t.toFixed(1) + 's / ' + dur + 's';
  }

  // Cầu nối nhẹ cho chế độ Sửa trực tiếp 60fps trên Book Studio (không ảnh hưởng bản render LumReels)
  window.__sceneStudio = {
    getActiveLayer(t) {
      const cur = Number.isFinite(t) ? t : lastT;
      for (let i = 0; i < layers.length; i++) {
        const L = layers[i];
        const isLast = i === layers.length - 1;
        if (cur >= L.t0 - 0.04 && (isLast ? cur <= DATA.duration + 0.5 : cur < L.t1)) {
          return { slot: L.slot, t0: L.t0, t1: L.t1, text: L.text, kind: L.visual.kind, crop: L.visual.crop };
        }
      }
      return layers[0] ? { slot: layers[0].slot, t0: layers[0].t0, t1: layers[0].t1, text: layers[0].text, kind: layers[0].visual.kind, crop: layers[0].visual.crop } : null;
    },
    setSlotCrop(slot, crop) {
      const L = layers.find((x) => x.slot === slot);
      if (!L) return false;
      L.visual.crop = Object.assign({}, L.visual.crop || {}, crop);
      render(lastT);
      return true;
    },
    setCaptionLayout(layout) {
      DATA.captionLayout = Object.assign({}, DATA.captionLayout || { offsetY: 0, scale: 1 }, layout);
      render(lastT);
      return true;
    },
    setSlotText(slot, text) {
      const L = layers.find((x) => x.slot === slot);
      if (!L) return false;
      L.text = String(text || '');
      const words = L.text.trim().split(/\s+/).filter(Boolean);
      const chunks = [];
      for (let i = 0; i < words.length; i += 5) chunks.push(words.slice(i, i + 5));
      if (chunks.length > 1 && chunks[chunks.length - 1].length <= 2) chunks[chunks.length - 2].push(...chunks.pop());
      L.phrases = chunks.length ? chunks.map((c) => c.join(' ')) : [''];
      render(lastT);
      return true;
    },
  };

  VideoScene.define({
    duration: DATA.duration,
    fps: DATA.fps,
    width: 1080,
    height: 1920,
    setup,
    render,
  });
})();
</script>
</body>
</html>
`;
}

export function episodeSceneDir(baseDir, bookId, epId) {
  return path.join(baseDir, 'renders', bookId, epId);
}

export function generateEpisodeSceneFiles({ baseDir, book, episode, music, voice }) {
  const dir = episodeSceneDir(baseDir, book.id, episode.id);
  const sceneDir = path.join(dir, 'scene');
  fs.mkdirSync(sceneDir, { recursive: true });

  const timeline = buildTimelinePlan(book, episode);
  const html = buildSceneHtml(book, episode, timeline, { sceneDir });
  const audioJson = buildAudioJson(book, episode, timeline, { music, voice });

  fs.writeFileSync(path.join(sceneDir, 'index.html'), html, 'utf8');
  fs.writeFileSync(path.join(sceneDir, 'audio.json'), JSON.stringify(audioJson, null, 2) + '\n', 'utf8');
  fs.writeFileSync(
    path.join(dir, 'brief.json'),
    JSON.stringify(
      {
        bookId: book.id,
        bookTitle: book.title,
        episodeId: episode.id,
        episodeTitle: episode.title,
        template: episode.template || book.template || '011',
        visualCombo: episode.visualCombo || 'auto-smart',
        layoutMode: episode.layoutMode || 'visual-focus',
        visualStyle: episode.visualStyle || 'ink-watercolor',
        durationS: timeline.durationS,
        generatedAt: new Date().toISOString(),
      },
      null,
      2,
    ) + '\n',
    'utf8',
  );

  return { dir, sceneDir, timeline, audioJson };
}

function buildAtempoFilter(speed) {
  let s = Math.max(0.6, Math.min(1.5, Number(speed) || 1));
  if (Math.abs(s - 1) < 0.015) return null;
  const parts = [];
  while (s > 2.0) { parts.push('atempo=2.0'); s /= 2.0; }
  while (s < 0.5) { parts.push('atempo=0.5'); s /= 0.5; }
  parts.push(`atempo=${s.toFixed(3)}`);
  return parts.join(',');
}

async function toMono48kNormalized(srcFile, dstWav, dspMod, { speed = 1 } = {}) {
  const af = buildAtempoFilter(speed);
  await runCmd(
    'ffmpeg',
    ['-y', '-v', 'error', '-i', srcFile, ...(af ? ['-af', af] : []), '-ac', '1', '-ar', '48000', '-c:a', 'pcm_s16le', dstWav],
    { cwd: REPO_ROOT },
  );
  const { chans } = dspMod.readWav(dstWav);
  const x = chans[0];
  const th = 0.01;
  const pad = Math.round(0.03 * dspMod.SR);
  let a = 0;
  let b = x.length - 1;
  while (a < x.length && Math.abs(x[a]) < th) a++;
  while (b > a && Math.abs(x[b]) < th) b--;
  const trimmed = x.slice(Math.max(0, a - pad), Math.min(x.length, b + pad));
  dspMod.normalizeRms([trimmed], -16, -1);
  dspMod.writeWav(dstWav, [trimmed]);
  return Number((trimmed.length / dspMod.SR).toFixed(2));
}

async function synthBasaTtsLine(text, speaker, outWav, settings, dspMod, { speed = 1 } = {}) {
  const host = String(settings.basattsHostUrl || 'http://localhost:7860').trim().replace(/\/+$/, '');
  const voiceName = speaker.replace(/^basatts:/, '').trim() || 'Adam Sang';
  const clean = sanitizeForTts(text, { keepEmotions: true }) || String(text || '').trim();
  const res = await fetch(`${host}/tts`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text: clean, voice: voiceName, speed: Math.max(0.6, Math.min(1.5, Number(speed) || 1)) }),
    signal: AbortSignal.timeout(45000),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`BaSaTTS PC Host HTTP ${res.status}: ${errText.slice(0, 180)}`);
  }
  const rawWav = outWav.replace(/\.wav$/, '.basa.wav');
  fs.writeFileSync(rawWav, Buffer.from(await res.arrayBuffer()));
  const dur = await toMono48kNormalized(rawWav, outWav, dspMod); // speed đã xử lý trên PC Host
  fs.rmSync(rawWav, { force: true });
  return dur;
}

async function synthElevenLabsLine(text, speaker, outWav, settings, dspMod) {
  if (!settings.elevenlabsApiKey) {
    throw new Error('Chưa nhập ELEVENLABS_API_KEY — hãy bấm nút "⚙️ Giọng đọc" trên thanh công cụ để dán API key.');
  }
  const voiceId = speaker === 'eleven:default' ? settings.elevenlabsVoiceId : speaker.slice(7);
  const mp3 = outWav.replace(/\.wav$/, '.mp3');
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`, {
    method: 'POST',
    headers: {
      'xi-api-key': settings.elevenlabsApiKey,
      'content-type': 'application/json',
      accept: 'audio/mpeg',
    },
    body: JSON.stringify({
      text: sanitizeForTts(text) || text,
      model_id: settings.elevenlabsModelId || 'eleven_multilingual_v2',
      voice_settings: { stability: 0.45, similarity_boost: 0.78, style: 0.25 },
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`ElevenLabs HTTP ${res.status}: ${errText.slice(0, 220)}`);
  }
  fs.writeFileSync(mp3, Buffer.from(await res.arrayBuffer()));
  const dur = await toMono48kNormalized(mp3, outWav, dspMod);
  fs.rmSync(mp3, { force: true });
  return dur;
}

async function synthGeminiTtsLine(text, speaker, outWav, settings, dspMod) {
  if (!settings.geminiApiKey) {
    throw new Error('Chưa nhập GEMINI_API_KEY — hãy bấm nút "⚙️ Giọng đọc" trên thanh công cụ để dán API key.');
  }
  const voiceName = speaker.slice(7) || settings.geminiVoiceName || 'Kore';
  const prompt = `${settings.geminiStylePrompt || 'Đọc tiếng Việt tự nhiên:'} ${sanitizeForTts(text) || text}`;
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(settings.geminiApiKey)}`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } },
        },
      }),
    },
  );
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gemini TTS HTTP ${res.status}: ${errText.slice(0, 220)}`);
  }
  const data = await res.json();
  const b64 = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!b64) throw new Error('Gemini TTS không trả dữ liệu âm thanh');
  const pcm = Buffer.from(b64, 'base64');
  const rawPcm = outWav.replace(/\.wav$/, '.pcm');
  fs.writeFileSync(rawPcm, pcm);
  const rawWav = outWav.replace(/\.wav$/, '.raw.wav');
  await runCmd('ffmpeg', ['-y', '-v', 'error', '-f', 's16le', '-ar', '24000', '-ac', '1', '-i', rawPcm, rawWav], { cwd: REPO_ROOT });
  const dur = await toMono48kNormalized(rawWav, outWav, dspMod);
  fs.rmSync(rawPcm, { force: true });
  fs.rmSync(rawWav, { force: true });
  return dur;
}

async function synthEdgeLine(text, speaker, outWav, dspMod) {
  const clean = sanitizeForTts(text) || String(text || '').trim();
  const edgeVoice = speaker.startsWith('edge:')
    ? speaker.slice(5)
    : /trúc ly|nữ|my|linh/i.test(speaker)
      ? 'vi-VN-HoaiMyNeural'
      : 'vi-VN-NamMinhNeural';
  const mp3 = outWav.replace(/\.wav$/, '.mp3');
  const py = getTtsPython();

  let lastErr = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      await runCmd(py, ['-m', 'edge_tts', '--voice', edgeVoice, '--text', clean, '--write-media', mp3], { cwd: REPO_ROOT });
      if (fs.existsSync(mp3) && fs.statSync(mp3).size > 200) {
        const dur = await toMono48kNormalized(mp3, outWav, dspMod);
        fs.rmSync(mp3, { force: true });
        return dur;
      }
      lastErr = new Error('edge-tts trả file rỗng');
    } catch (err) {
      lastErr = err;
    } finally {
      fs.rmSync(mp3, { force: true });
    }
  }
  throw lastErr || new Error('Edge TTS thất bại');
}

async function synthVieNeuBatch(todoItems, speaker, workDir, dspMod, { preset = 'expressive', temperature, top_k, speed = 1 } = {}) {
  if (!todoItems.length) return;
  const p = VOICE_EXPRESSIVE_PRESETS[preset] || VOICE_EXPRESSIVE_PRESETS.expressive;
  const effTemp = Number.isFinite(Number(temperature)) ? Number(temperature) : p.temperature;
  const effTopK = Number.isFinite(Number(top_k)) ? Number(top_k) : p.top_k;
  const jobsFile = path.join(workDir, `vieneu-jobs-${Date.now()}.json`);
  const jobs = todoItems.map((it) => ({
    text: sanitizeForTts(it.spoken, { keepEmotions: true }) || it.spoken,
    voice: speaker,
    temperature: effTemp,
    top_k: effTopK,
    top_p: p.top_p,
    repetition_penalty: p.repetition_penalty,
    out: it.wavFile.replace(/\.wav$/, '.raw.wav'),
  }));
  fs.writeFileSync(jobsFile, JSON.stringify(jobs, null, 2), 'utf8');
  try {
    await runCmd(getTtsPython(), [VIENEU_BATCH_SCRIPT, jobsFile], { cwd: REPO_ROOT });
    for (let i = 0; i < todoItems.length; i++) {
      const raw = jobs[i].out;
      if (!fs.existsSync(raw)) throw new Error(`VieNeu không xuất được file cho câu ${i + 1}`);
      await toMono48kNormalized(raw, todoItems[i].wavFile, dspMod, { speed });
      fs.rmSync(raw, { force: true });
    }
  } finally {
    fs.rmSync(jobsFile, { force: true });
  }
}

// Bộ trộn âm thanh dùng chung cho cả Book Studio lẫn Kênh & BASA3D (giọng BaSaTTS / VieNeu / ElevenLabs / Gemini / Edge + nhạc nền + SFX tự động nén theo lời)
export async function mixAudioFromJson({ workDir, outWav, metaPath, durationS, audioJson, settings = {}, force = false }) {
  const duration = Math.max(5, Number(durationS) || 25);
  const voicePreset = audioJson.voice?.preset || settings.voicePreset || 'expressive';
  const voiceEqPreset = audioJson.voice?.eq || settings.voiceEqPreset || 'auto';
  const presetCfg = VOICE_EXPRESSIVE_PRESETS[voicePreset] || VOICE_EXPRESSIVE_PRESETS.expressive;
  const voiceSpeed = Number.isFinite(Number(audioJson.voice?.speed))
    ? Math.max(0.6, Math.min(1.5, Number(audioJson.voice.speed)))
    : Number.isFinite(Number(settings.voiceSpeed))
      ? Math.max(0.6, Math.min(1.5, Number(settings.voiceSpeed)))
      : presetCfg.speed;

  const dspMod = await import(pathToFileURL(path.join(LUMREELS_DIR, 'engine', 'audio', 'dsp.mjs')).href);
  const musicMod = await import(pathToFileURL(path.join(LUMREELS_DIR, 'engine', 'audio', 'music.mjs')).href);
  const sfxMod = await import(pathToFileURL(path.join(LUMREELS_DIR, 'engine', 'audio', 'sfx.mjs')).href);
  const voiceMod = await import(pathToFileURL(path.join(LUMREELS_DIR, 'engine', 'audio', 'voice.mjs')).href);

  const speaker = resolveVoiceForHost(audioJson.voice?.speaker || 'none');
  const voiceLangCode = speaker === 'none' ? 'vi' : voiceMod.voiceLang(speaker);
  const normalizedLines = Array.isArray(audioJson.voice?.lines)
    ? audioJson.voice.lines.map((line) => ({
        ...line,
        spoken: voiceMod.toSpeech(line.say || line.text, voiceLangCode),
      }))
    : [];

  const hash = crypto
    .createHash('sha1')
    .update(JSON.stringify({
      durationS: duration,
      audioJson,
      spokenLines: normalizedLines.map((l) => l.spoken),
      voicePreset,
      voiceEqPreset,
      voiceSpeed,
      basaHost: settings.basattsHostUrl,
      elV: settings.elevenlabsVoiceId,
      gmP: settings.geminiStylePrompt,
      mixVer: 3, // Từ điển phát âm BASA3D + EQ khử đục & sáng thoại tiktok-bright/studio-warm
    }))
    .digest('hex')
    .slice(0, 12);

  if (!force && fs.existsSync(outWav) && fs.existsSync(metaPath)) {
    try {
      const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
      if (meta.hash === hash) {
        return { wavPath: outWav, cached: true, ...meta };
      }
    } catch {}
  }

  fs.mkdirSync(workDir, { recursive: true });
  const warnings = [];

  const inputs = [];
  const chains = [];
  const mixLabels = [];
  const addInput = (file) => {
    inputs.push('-i', file);
    return inputs.length / 2 - 1;
  };
  const fmt = 'aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo';

  // 1. Giọng đọc từng câu (đã qua từ điển phát âm + cache theo speaker + preset + speed + nội dung)
  const voiceItems = [];
  if (speaker !== 'none' && normalizedLines.length) {
    const prosodyKey = `${voicePreset}|${voiceSpeed.toFixed(2)}`;
    const prepared = normalizedLines.map((line) => {
      const spoken = line.spoken;
      const cacheKey = speaker.startsWith('eleven:')
        ? `${speaker}|${settings.elevenlabsVoiceId}|${spoken}`
        : speaker.startsWith('gemini:')
          ? `${speaker}|${settings.geminiStylePrompt}|${spoken}`
          : speaker.startsWith('basatts:')
            ? `${speaker}|${settings.basattsHostUrl}|${voiceSpeed.toFixed(2)}|${spoken}`
            : `${speaker}|${prosodyKey}|${spoken}`;
      const lh = crypto.createHash('sha1').update(cacheKey).digest('hex').slice(0, 12);
      return { ...line, spoken, wavFile: path.join(workDir, `v-${lh}.wav`) };
    });

    const todo = prepared.filter((it) => !fs.existsSync(it.wavFile));
    if (todo.length) {
      if (speaker.startsWith('basatts:')) {
        let fallbackToLocal = false;
        for (const it of todo) {
          try {
            await synthBasaTtsLine(it.spoken, speaker, it.wavFile, settings, dspMod, { speed: voiceSpeed });
          } catch (err) {
            warnings.push(`BaSaTTS PC Host chưa bật (${err.message}) — đã tự chuyển sang VieNeu Local ("Thiện Minh").`);
            fallbackToLocal = true;
            break;
          }
        }
        if (fallbackToLocal) {
          const remain = todo.filter((it) => !fs.existsSync(it.wavFile));
          if (hasLocalVieNeu()) {
            await synthVieNeuBatch(remain, 'Thiện Minh', workDir, dspMod, { preset: voicePreset, speed: voiceSpeed });
          } else {
            for (const it of remain) await synthEdgeLine(it.spoken, 'edge:vi-VN-NamMinhNeural', it.wavFile, dspMod);
          }
        }
      } else if (speaker.startsWith('eleven:')) {
        for (const it of todo) await synthElevenLabsLine(it.spoken, speaker, it.wavFile, settings, dspMod);
      } else if (speaker.startsWith('gemini:')) {
        for (const it of todo) await synthGeminiTtsLine(it.spoken, speaker, it.wavFile, settings, dspMod);
      } else if (speaker.startsWith('edge:')) {
        for (const it of todo) await synthEdgeLine(it.spoken, speaker, it.wavFile, dspMod);
      } else if (hasLocalVieNeu()) {
        await synthVieNeuBatch(todo, speaker, workDir, dspMod, { preset: voicePreset, speed: voiceSpeed });
      } else {
        for (const it of todo) await synthEdgeLine(it.spoken, speaker, it.wavFile, dspMod);
      }
    }

    for (const it of prepared) {
      const { chans } = dspMod.readWav(it.wavFile);
      const dur = Number((chans[0].length / dspMod.SR).toFixed(2));
      voiceItems.push({ t: Number(it.t) || 0, text: it.text, file: it.wavFile, dur });
    }

    voiceItems.forEach((v, i) => {
      const end = v.t + v.dur;
      const next = i + 1 < voiceItems.length ? voiceItems[i + 1].t : duration;
      if (end > next + 0.15) {
        warnings.push(`Câu ${i + 1} đọc hết ${v.dur.toFixed(1)}s (tới ${end.toFixed(1)}s), hơi lấn mốc ${next.toFixed(1)}s — hãy kéo giãn trên Timeline hoặc bấm "Tự giãn".`);
      }
    });
  }

  const vLabels = voiceItems.map((v, i) => {
    const k = addInput(v.file);
    chains.push(`[${k}:a]${fmt},adelay=${Math.round(v.t * 1000)}:all=1,volume=1dB[v${i}]`);
    return `[v${i}]`;
  });

  const validSfx = (audioJson.sfx || []).filter((s) => s.t < duration && sfxMod.SFX_NAMES.includes(s.name));
  const hasMusic = Boolean(audioJson.music?.style && musicMod.MUSIC_STYLES.includes(audioJson.music.style));
  const hasSfx = validSfx.length > 0;
  const VOICE_MASTER_EQ = voiceMod.resolveVoiceEqFilter({ speaker, eqPreset: voiceEqPreset });

  if (vLabels.length) {
    const splitOuts = ['[vbus]'];
    if (hasMusic) splitOuts.push('[vkey_m]');
    if (hasSfx) splitOuts.push('[vkey_s]');
    const vRaw = vLabels.length === 1
      ? `${vLabels[0]}apad=whole_dur=${duration.toFixed(3)},atrim=0:${duration.toFixed(3)},${VOICE_MASTER_EQ}`
      : `${vLabels.join('')}amix=inputs=${vLabels.length}:normalize=0:duration=longest,apad=whole_dur=${duration.toFixed(3)},atrim=0:${duration.toFixed(3)},${VOICE_MASTER_EQ}`;
    if (splitOuts.length === 1) {
      chains.push(`${vRaw}[vbus]`);
    } else {
      chains.push(`${vRaw},asplit=${splitOuts.length}${splitOuts.join('')}`);
    }
    mixLabels.push('[vbus]');
  }

  // 2. Nhạc nền LumReels (tự hạ nhỏ khi có giọng đọc)
  let musicFile = null;
  if (hasMusic) {
    const seed = audioJson.music.seed ?? 21;
    const mf = path.join(workDir, `music-${audioJson.music.style}-${seed}-${duration}.wav`);
    if (!fs.existsSync(mf)) musicMod.writeMusic(audioJson.music.style, mf, duration, seed);
    musicFile = mf;
    const k = addInput(mf);
    const gain = vLabels.length ? -13 : -6;
    chains.push(`[${k}:a]${fmt},volume=${gain}dB,apad=whole_dur=${duration.toFixed(3)},atrim=0:${duration.toFixed(3)}[mus]`);
    if (vLabels.length) {
      chains.push(`[mus][vkey_m]sidechaincompress=threshold=0.05:ratio=3:attack=25:release=400:makeup=1[musd]`);
      mixLabels.push('[musd]');
    } else {
      mixLabels.push('[mus]');
    }
  }

  // 3. Hiệu ứng SFX LumReels (tự động nén sidechain dưới giọng đọc để không bao giờ lấn át lời thoại)
  const sfxItems = [];
  if (hasSfx) {
    const sLabels = validSfx.map((s, i) => {
      const sf = path.join(workDir, `sfx-${s.name}-${i + 1}.wav`);
      if (!fs.existsSync(sf)) sfxMod.writeSfx(s.name, sf, i + 1);
      sfxItems.push({ t: s.t, name: s.name, file: sf, gain: s.gain ?? -8 });
      const k = addInput(sf);
      chains.push(`[${k}:a]${fmt},adelay=${Math.round(s.t * 1000)}:all=1,volume=${s.gain ?? -8}dB[s${i}]`);
      return `[s${i}]`;
    });
    const sfxTrim = sLabels.length === 1
      ? `${sLabels[0]}apad=whole_dur=${duration.toFixed(3)},atrim=0:${duration.toFixed(3)}`
      : `${sLabels.join('')}amix=inputs=${sLabels.length}:normalize=0:duration=longest,apad=whole_dur=${duration.toFixed(3)},atrim=0:${duration.toFixed(3)}`;
    if (vLabels.length) {
      chains.push(`${sfxTrim},volume=-3dB[sfxraw]`);
      chains.push(`[sfxraw][vkey_s]sidechaincompress=threshold=0.03:ratio=4.5:attack=10:release=220:makeup=1[sfxd]`);
      mixLabels.push('[sfxd]');
    } else {
      chains.push(`${sfxTrim}[sfxraw]`);
      mixLabels.push('[sfxraw]');
    }
  }

  if (!mixLabels.length) {
    throw new Error('Cần bật ít nhất giọng đọc hoặc nhạc nền để nghe preview.');
  }

  const finalMix = mixLabels.length === 1
    ? `${mixLabels[0]}apad=whole_dur=${duration.toFixed(3)},atrim=0:${duration.toFixed(3)},alimiter=limit=0.95[out]`
    : `${mixLabels.join('')}amix=inputs=${mixLabels.length}:normalize=0:duration=longest,apad=whole_dur=${duration.toFixed(3)},atrim=0:${duration.toFixed(3)},alimiter=limit=0.95[out]`;
  const graph = [
    ...chains,
    finalMix,
  ].join(';');

  const tmpWav = `${outWav}.tmp.wav`;
  await runCmd(
    'ffmpeg',
    ['-y', '-hide_banner', '-v', 'error', ...inputs, '-filter_complex', graph, '-map', '[out]', '-t', duration.toFixed(3), '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', tmpWav],
    { cwd: REPO_ROOT },
  );
  fs.renameSync(tmpWav, outWav);

  const meta = {
    hash,
    durationS: duration,
    warnings,
    voice: voiceItems.map(({ t, text, dur, file }) => ({ t, text, dur, file })),
    musicFile,
    sfx: sfxItems,
    speaker,
    music: audioJson.music?.style || 'none',
    generatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2) + '\n', 'utf8');
  return { wavPath: outWav, cached: false, ...meta };
}

// Tạo file WAV trộn sẵn (giọng đọc VieNeu / ElevenLabs / Gemini / Edge + nhạc nền + SFX) để nghe trực tiếp trong Live Preview.
export async function generateAudioPreview({ baseDir, book, episode, music, voice, force = false }) {
  const { dir, timeline, audioJson } = generateEpisodeSceneFiles({ baseDir, book, episode, music, voice });
  const settings = loadVoiceSettings(baseDir);
  return mixAudioFromJson({
    workDir: path.join(dir, 'audio-work'),
    outWav: path.join(dir, 'preview-audio.wav'),
    metaPath: path.join(dir, 'preview-audio.meta.json'),
    durationS: timeline.durationS,
    audioJson,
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

// Chạy render thật bằng LumReels (tạo job -> chép scene + audio -> render MP4 + preview.jpg)
export async function renderWithLumReels({
  baseDir,
  book,
  episode,
  quality = 'draft',
  music,
  voice,
  onProgress,
}) {
  const log = (msg, pct) => onProgress?.({ msg, pct });

  if (!fs.existsSync(path.join(LUMREELS_DIR, 'cli.mjs'))) {
    throw new Error('Không tìm thấy lumreels/cli.mjs trong workspace.');
  }

  log('1/4 Đang tạo scene hoạt hình 9:16 & kịch bản âm thanh...', 10);
  const { dir, sceneDir, timeline, audioJson } = generateEpisodeSceneFiles({ baseDir, book, episode, music, voice });

  const tpl = episode.template || book.template || '011';
  const musicStyle = audioJson.music?.style || 'none';
  const voiceSpeaker = audioJson.voice?.speaker || 'none';

  log(`2/4 Đang khởi tạo job LumReels (mẫu ${tpl}, ${timeline.durationS}s)...`, 25);
  const makeArgs = [
    'cli.mjs',
    'make',
    '--template', tpl,
    '--content', `${book.title} — ${episode.title}`,
    '--duration', String(timeline.durationS),
    '--mode', 'manual',
    '--music', musicStyle,
    '--voice', voiceSpeaker,
    '--json',
  ];
  const makeRes = await runCmd(process.execPath, makeArgs, { cwd: LUMREELS_DIR });
  const jsonMatch = makeRes.stdout.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('Không đọc được jobId từ lumreels make');
  const made = JSON.parse(jsonMatch[0]);
  const jobId = made.id || made.job?.id;
  if (!jobId) throw new Error('LumReels không trả về jobId');

  const jobDir = path.join(LUMREELS_DIR, 'jobs', jobId);
  const jobSceneDir = path.join(jobDir, 'scene');
  fs.mkdirSync(jobSceneDir, { recursive: true });

  // Chép scene/index.html, scene/audio.json, thư mục scene/media/ (ảnh/SVG cục bộ vượt CSP offline) và brief.json
  fs.copyFileSync(path.join(sceneDir, 'index.html'), path.join(jobSceneDir, 'index.html'));
  fs.copyFileSync(path.join(sceneDir, 'audio.json'), path.join(jobSceneDir, 'audio.json'));
  const srcMediaDir = path.join(sceneDir, 'media');
  if (fs.existsSync(srcMediaDir)) {
    fs.cpSync(srcMediaDir, path.join(jobSceneDir, 'media'), { recursive: true });
  }
  fs.copyFileSync(path.join(dir, 'brief.json'), path.join(jobDir, 'brief.json'));

  // Cập nhật job.json đảm bảo audio.voice bật nếu có lời đọc
  const jobJsonPath = path.join(jobDir, 'job.json');
  if (fs.existsSync(jobJsonPath)) {
    const jobCfg = JSON.parse(fs.readFileSync(jobJsonPath, 'utf8'));
    jobCfg.audio = {
      music: musicStyle,
      voice: voiceSpeaker === 'none' ? 'none' : voiceSpeaker,
      sfx: true,
    };
    fs.writeFileSync(jobJsonPath, JSON.stringify(jobCfg, null, 2) + '\n', 'utf8');
  }

  // Trộn sẵn file audio (hỗ trợ cả mac:Linh offline lẫn Edge TTS có fallback) để ghép trực tiếp khi render MP4
  let prebuiltAudioWav = null;
  if (musicStyle !== 'none' || voiceSpeaker !== 'none') {
    log('2.5/4 Đang trộn giọng đọc + nhạc nền + SFX...', 35);
    const mixed = await generateAudioPreview({ baseDir, book, episode, music, voice });
    prebuiltAudioWav = mixed.wavPath;
  }

  log(`3/4 Đang dựng video MP4 + ghép âm thanh (job ${jobId})...`, 48);
  const qFlag = ['draft', 'looks', 'delivery'].includes(quality) ? quality : 'draft';
  const renderArgs = ['cli.mjs', 'render', jobId, '--quality', qFlag];
  if (prebuiltAudioWav && fs.existsSync(prebuiltAudioWav)) {
    renderArgs.push('--audio', prebuiltAudioWav);
  }
  await runCmd(process.execPath, renderArgs, {
    cwd: LUMREELS_DIR,
    onLine: (line) => log(line, 70),
  });

  log('4/4 Đang lưu file MP4 & ảnh lưới 16 khung hình vào Book Studio...', 90);
  const srcMp4 = path.join(jobDir, 'out.mp4');
  const srcPreview = path.join(jobDir, 'preview.jpg');
  const destMp4 = path.join(dir, 'out.mp4');
  const destPreview = path.join(dir, 'preview.jpg');

  if (!fs.existsSync(srcMp4)) {
    throw new Error(`Render hoàn tất nhưng không tìm thấy ${srcMp4}`);
  }
  fs.copyFileSync(srcMp4, destMp4);
  if (fs.existsSync(srcPreview)) {
    fs.copyFileSync(srcPreview, destPreview);
  }

  log('✅ Hoàn tất render MP4!', 100);
  return {
    jobId,
    mp4Path: destMp4,
    previewPath: fs.existsSync(destPreview) ? destPreview : null,
    durationS: timeline.durationS,
  };
}

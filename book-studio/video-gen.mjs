// Bộ sinh cảnh hoạt hình 9:16 chuẩn LumReels + gọi render MP4 & preview.jpg thật.
// Zero-dependency (Node >= 20). Tương thích 100% VideoScene.define (seek theo giây t).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadVoiceSettings } from './voice-config.mjs';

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
  { id: 'Thiện Minh', name: '⭐ Thiện Minh — Nam Bắc · Kể chuyện (VieNeu Local)' },
  { id: 'Trúc Ly', name: '⭐ Trúc Ly — Nữ Bắc · Tự nhiên (VieNeu Local)' },
  { id: 'Hải Đăng', name: '⭐ Hải Đăng — Nam Bắc · Tự nhiên (VieNeu Local)' },
  { id: 'Ngọc Linh', name: '⭐ Ngọc Linh — Nữ Bắc · Kể chuyện (VieNeu Local)' },
  { id: 'Mỹ Duyên', name: '⭐ Mỹ Duyên — Nữ Nam · Đọc truyện (VieNeu Local)' },
  { id: 'Thái Sơn', name: '⭐ Thái Sơn — Nam Nam · Kể chuyện (VieNeu Local)' },
  { id: 'Thiền Tâm Đức', name: '⭐ Thiền Tâm Đức — Nam Bắc · Trầm ấm (VieNeu Local)' },
  { id: 'Quỳnh Anh', name: 'Quỳnh Anh — Nữ Bắc · Đọc truyện (VieNeu Local)' },
  { id: 'Thục Đoan', name: 'Thục Đoan — Nữ Nam · Kể chuyện (VieNeu Local)' },
  { id: 'Đức Trí', name: 'Đức Trí — Nam Nam · Đọc truyện (VieNeu Local)' },
  { id: 'Quang Sơn', name: 'Quang Sơn — Nam Trung · Tự nhiên (VieNeu Local)' },
  { id: 'Ngọc Trân', name: 'Ngọc Trân — Nữ Trung · Tự nhiên (VieNeu Local)' },
  { id: 'Adam bựa', name: 'Adam bựa — Nam Bắc · Vui nhộn (VieNeu Local)' },
  { id: 'eleven:default', name: '🎙️ ElevenLabs Multilingual v2 (cần API Key)' },
  { id: 'gemini:Kore', name: '✨ Gemini TTS — Kore Nữ (cần API Key)' },
  { id: 'gemini:Puck', name: '✨ Gemini TTS — Puck Nam (cần API Key)' },
  { id: 'edge:vi-VN-HoaiMyNeural', name: 'Hoài My — Edge TTS (dự phòng online)' },
  { id: 'edge:vi-VN-NamMinhNeural', name: 'Nam Minh — Edge TTS (dự phòng online)' },
  { id: 'none', name: 'Không lời đọc (chỉ nhạc + chữ)' },
];

export function resolveVoiceForHost(voice) {
  const v = String(voice || '').trim();
  if (!v || v === 'auto') return hasLocalVieNeu() ? 'Thiện Minh' : 'edge:vi-VN-HoaiMyNeural';
  if (v === 'none') return 'none';
  if (v.startsWith('eleven:') || v.startsWith('gemini:') || v.startsWith('edge:') || v.startsWith('vc-')) return v;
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
export function sanitizeForTts(text) {
  return String(text || '')
    .replace(/[“”"«»'’]/g, '')
    .replace(/[—–:;]+/g, ', ')
    .replace(/[()[\]{}]/g, ', ')
    .replace(/\s*,\s*,+/g, ', ')
    .replace(/^[\s,.;:!?-]+|[\s,;:-]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildTimelinePlan(book, episode) {
  const durationS = Math.max(15, Math.min(90, Number(episode.durationS) || 35));
  const hook = String(episode.hook || episode.title || '').trim();
  const bodyLines = splitSentences(episode.script || book.description || 'Khám phá những điểm hay đắt giá nhất trong cuốn sách này.');
  const quote = String(episode.quoteCard || `${book.title} — ${book.author || ''}`).trim();
  const cta = String(episode.cta || `Lưu lại để đọc "${book.title}" nhé!`).trim();

  // Phân chia 4 đoạn thời gian theo độ dài chữ thực tế để lời đọc không bị chồng nhau
  const rawCards = bodyLines.length ? bodyLines : ['Một điểm hay đáng suy ngẫm trong tác phẩm này.'];
  const weight = (s) => Math.max(18, String(s || '').length);
  const wHook = weight(hook);
  const wCards = rawCards.map(weight);
  const wQuote = weight(quote);
  const wCta = weight(cta);
  const totalW = wHook + wCards.reduce((a, b) => a + b, 0) + wQuote + wCta;

  const hookDur = Math.max(3.4, (wHook / totalW) * durationS);
  const quoteDur = Math.max(4.0, (wQuote / totalW) * durationS);
  const ctaDur = Math.max(3.8, (wCta / totalW) * durationS);
  const remainingBody = Math.max(4.0, durationS - hookDur - quoteDur - ctaDur);
  const scale = durationS / (hookDur + remainingBody + quoteDur + ctaDur);

  const hookEnd = Number((hookDur * scale).toFixed(2));
  const bodySpan = remainingBody * scale;
  const quoteStart = Number((hookEnd + bodySpan).toFixed(2));
  const ctaStart = Number((quoteStart + quoteDur * scale).toFixed(2));

  const bodyWTotal = wCards.reduce((a, b) => a + b, 0) || 1;
  let cursor = hookEnd;
  const cards = rawCards.map((text, idx) => {
    const span = (wCards[idx] / bodyWTotal) * bodySpan;
    const t0 = Number(cursor.toFixed(2));
    cursor += span;
    const t1 = idx === rawCards.length - 1 ? quoteStart : Number(cursor.toFixed(2));
    return { index: idx + 1, text, t0, t1 };
  });

  // Xây danh sách lời đọc audio.json (text giữ nguyên hiển thị, say đã làm sạch ký tự đặc biệt cho TTS)
  const makeLine = (t, text) => {
    const clean = String(text || '').trim();
    const say = sanitizeForTts(clean) || clean;
    return say === clean ? { t, text: clean } : { t, text: clean, say };
  };
  const voiceLines = [];
  voiceLines.push(makeLine(0.25, hook));
  for (const c of cards) {
    voiceLines.push(makeLine(Number((c.t0 + 0.12).toFixed(2)), c.text));
  }
  voiceLines.push(makeLine(Number((quoteStart + 0.15).toFixed(2)), quote));
  voiceLines.push(makeLine(Number((ctaStart + 0.15).toFixed(2)), cta));

  return {
    durationS,
    hook: { text: hook, t0: 0, t1: hookEnd },
    cards,
    quote: { text: quote, t0: quoteStart, t1: ctaStart },
    cta: { text: cta, t0: ctaStart, t1: durationS },
    voiceLines,
  };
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

export function buildSceneHtml(book, episode, timeline) {
  const tplId = episode.template || book.template || '011';
  const tpl = STUDIO_TEMPLATES.find((t) => t.id === tplId) || STUDIO_TEMPLATES[0];
  const p = tpl.palette;

  const sceneData = {
    duration: timeline.durationS,
    fps: 30,
    bookTitle: book.title,
    bookAuthor: book.author || 'Khuyết danh',
    pillar: book.pillarShort || book.pillarName || 'Sách Hay',
    epNumber: episode.number || 1,
    epTitle: episode.title,
    formula: episode.formula || 'A',
    palette: p,
    timeline,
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
    font-family: 'Be Vietnam Pro', -apple-system, BlinkMacSystemFont, sans-serif;
    color: ${p.text};
  }
  #root {
    position: relative; width: 1080px; height: 1920px; overflow: hidden;
    background:
      linear-gradient(90deg, transparent 84px, ${p.margin}44 84px, ${p.margin}44 88px, transparent 88px),
      repeating-linear-gradient(180deg, transparent 0 64px, ${p.grid}55 64px 66px),
      ${p.bg};
  }
  .frame-border {
    position: absolute; inset: 34px; border: 3px solid ${p.primary}22; border-radius: 36px; pointer-events: none;
  }
  .top-bar {
    position: absolute; top: 82px; left: 72px; right: 72px;
    display: flex; align-items: center; justify-content: space-between;
  }
  .pill {
    display: inline-flex; align-items: center; gap: 12px;
    background: ${p.primary}; color: ${p.dark ? '#11131A' : '#FFFDF8'};
    padding: 16px 32px; border-radius: 999px; font-weight: 800; font-size: 32px;
    letter-spacing: 0.04em; text-transform: uppercase;
    box-shadow: 0 12px 24px rgba(0,0,0,0.16);
  }
  .ep-tag {
    background: ${p.gold}; color: #1E1910;
    padding: 14px 28px; border-radius: 999px; font-weight: 900; font-size: 30px;
    box-shadow: 0 10px 20px rgba(0,0,0,0.12);
  }
  .book-header {
    position: absolute; top: 190px; left: 72px; right: 72px;
    background: ${p.card}; border: 4px solid ${p.primary}; border-radius: 32px;
    padding: 36px 42px;
    box-shadow: 0 16px 0 ${p.primary}22, 0 26px 40px rgba(0,0,0,0.12);
  }
  .book-kicker {
    font-size: 28px; font-weight: 800; color: ${p.accent}; text-transform: uppercase; letter-spacing: 0.06em;
  }
  .book-title {
    margin: 10px 0 6px; font-family: 'Playfair Display', Georgia, serif;
    font-size: 58px; font-weight: 900; line-height: 1.15; color: ${p.dark ? '#FFFFFF' : p.primary};
  }
  .book-author {
    font-size: 30px; font-weight: 600; color: ${p.muted};
  }
  .stage {
    position: absolute; top: 530px; left: 72px; right: 72px; height: 930px;
    display: flex; align-items: center; justify-content: center;
  }
  .stage-layer {
    position: absolute; inset: 0; display: flex; flex-direction: column;
    align-items: center; justify-content: center; opacity: 0;
    will-change: transform, opacity;
  }
  .hook-card {
    width: 100%; background: ${p.accent}; color: #FFFFFF;
    border-radius: 40px; padding: 64px 56px;
    box-shadow: 0 22px 0 ${p.primary}33, 0 34px 54px rgba(0,0,0,0.22);
    text-align: center;
  }
  .hook-badge {
    display: inline-block; background: ${p.gold}; color: #1E1910;
    font-size: 30px; font-weight: 900; padding: 12px 30px; border-radius: 999px;
    margin-bottom: 34px; letter-spacing: 0.06em; text-transform: uppercase;
  }
  .hook-text {
    font-size: 56px; font-weight: 800; line-height: 1.32;
  }
  .story-card {
    width: 100%; background: ${p.card}; border: 5px solid ${p.teal};
    border-radius: 38px; padding: 56px 52px;
    box-shadow: 0 20px 0 ${p.teal}28, 0 30px 48px rgba(0,0,0,0.14);
  }
  .story-step {
    display: inline-flex; align-items: center; gap: 14px;
    font-size: 30px; font-weight: 900; color: ${p.teal}; margin-bottom: 28px;
    text-transform: uppercase; letter-spacing: 0.04em;
  }
  .story-step-dot {
    width: 48px; height: 48px; border-radius: 50%; background: ${p.teal}; color: #fff;
    display: inline-flex; align-items: center; justify-content: center; font-size: 28px;
  }
  .story-text {
    font-size: 50px; font-weight: 700; line-height: 1.42; color: ${p.text};
  }
  .quote-card {
    width: 100%; background: ${p.dark ? '#1F263B' : p.primary}; color: #FFFDF8;
    border: 6px solid ${p.gold}; border-radius: 42px; padding: 66px 56px;
    box-shadow: 0 24px 0 ${p.gold}44, 0 36px 56px rgba(0,0,0,0.25);
    text-align: center;
  }
  .quote-mark {
    font-family: 'Playfair Display', serif; font-size: 130px; line-height: 0.65;
    color: ${p.gold}; margin-bottom: 20px;
  }
  .quote-text {
    font-family: 'Playfair Display', Georgia, serif; font-size: 54px; font-weight: 800;
    line-height: 1.35; color: #FFFDF8;
  }
  .quote-src {
    margin-top: 34px; font-size: 30px; font-weight: 700; color: ${p.gold};
  }
  .cta-card {
    width: 100%; background: ${p.card}; border: 6px solid ${p.accent};
    border-radius: 40px; padding: 62px 54px; text-align: center;
    box-shadow: 0 22px 0 ${p.accent}33, 0 32px 50px rgba(0,0,0,0.18);
  }
  .cta-pill {
    display: inline-block; background: ${p.accent}; color: #fff;
    font-size: 32px; font-weight: 900; padding: 14px 36px; border-radius: 999px;
    margin-bottom: 32px; text-transform: uppercase;
  }
  .cta-text {
    font-size: 50px; font-weight: 800; line-height: 1.36; color: ${p.text};
  }
  .cta-sub {
    margin-top: 30px; font-size: 32px; font-weight: 700; color: ${p.teal};
  }
  .progress-wrap {
    position: absolute; left: 72px; right: 72px; bottom: 132px;
  }
  .subtitle-bar {
    background: rgba(18, 21, 32, 0.86); color: #FFFFFF; border-radius: 22px;
    padding: 22px 30px; font-size: 34px; font-weight: 700; line-height: 1.35;
    text-align: center; margin-bottom: 26px; min-height: 92px;
    display: flex; align-items: center; justify-content: center;
  }
  .pbar-track {
    height: 14px; background: ${p.primary}26; border-radius: 999px; overflow: hidden;
  }
  .pbar-fill {
    height: 100%; width: 0%; background: linear-gradient(90deg, ${p.accent}, ${p.gold});
    border-radius: 999px;
  }
  .footer-brand {
    position: absolute; left: 72px; right: 72px; bottom: 62px;
    display: flex; justify-content: space-between; align-items: center;
    font-size: 28px; font-weight: 800; color: ${p.muted};
  }
  .book-icon {
    position: absolute; right: 64px; top: 472px; width: 120px; height: 120px; opacity: 0.92;
  }
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${timeline.durationS}" data-fps="30" data-width="1080" data-height="1920">
  <div class="frame-border"></div>

  <div class="top-bar" id="topBar">
    <div class="pill" id="pillarPill"></div>
    <div class="ep-tag" id="epTag"></div>
  </div>

  <div class="book-header" id="bookHeader">
    <div class="book-kicker">Cái hay trong sách</div>
    <div class="book-title" id="bookTitle"></div>
    <div class="book-author" id="bookAuthor"></div>
  </div>

  <svg class="book-icon" id="bookIcon" viewBox="0 0 120 120" fill="none">
    <rect x="16" y="16" width="88" height="92" rx="14" fill="${p.gold}" stroke="${p.primary}" stroke-width="5"/>
    <rect x="26" y="16" width="14" height="92" fill="${p.accent}"/>
    <line x1="50" y1="42" x2="88" y2="42" stroke="${p.primary}" stroke-width="6" stroke-linecap="round"/>
    <line x1="50" y1="60" x2="84" y2="60" stroke="${p.primary}" stroke-width="6" stroke-linecap="round"/>
    <line x1="50" y1="78" x2="74" y2="78" stroke="${p.primary}" stroke-width="6" stroke-linecap="round"/>
  </svg>

  <div class="stage" id="stage"></div>

  <div class="progress-wrap">
    <div class="subtitle-bar" id="subtitleBar"></div>
    <div class="pbar-track"><div class="pbar-fill" id="pbarFill"></div></div>
  </div>

  <div class="footer-brand">
    <span>MỖI NGÀY 1 TRANG SÁCH</span>
    <span id="timeLabel">0.0s / ${timeline.durationS}s</span>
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

  function setup() {
    document.getElementById('pillarPill').textContent = '📚 ' + DATA.pillar;
    document.getElementById('epTag').textContent = 'TẬP #' + DATA.epNumber;
    document.getElementById('bookTitle').textContent = DATA.bookTitle;
    document.getElementById('bookAuthor').textContent = 'Tác giả: ' + DATA.bookAuthor + ' · ' + DATA.epTitle;

    const stage = document.getElementById('stage');
    stage.innerHTML = '';
    layers = [];

    // 1. Hook layer
    const hookEl = document.createElement('div');
    hookEl.className = 'stage-layer';
    hookEl.innerHTML = '<div class="hook-card"><div class="hook-badge">⚡ ĐIỂM HAY ĐÁNG CHÚ Ý</div><div class="hook-text">' + escHtml(DATA.timeline.hook.text) + '</div></div>';
    stage.appendChild(hookEl);
    layers.push({ el: hookEl, t0: DATA.timeline.hook.t0, t1: DATA.timeline.hook.t1, text: DATA.timeline.hook.text, kind: 'hook' });

    // 2. Story cards
    const totalCards = DATA.timeline.cards.length;
    for (const c of DATA.timeline.cards) {
      const cardEl = document.createElement('div');
      cardEl.className = 'stage-layer';
      cardEl.innerHTML =
        '<div class="story-card">' +
        '<div class="story-step"><span class="story-step-dot">' + c.index + '</span> Ý HAY ' + c.index + ' / ' + totalCards + '</div>' +
        '<div class="story-text">' + escHtml(c.text) + '</div>' +
        '</div>';
      stage.appendChild(cardEl);
      layers.push({ el: cardEl, t0: c.t0, t1: c.t1, text: c.text, kind: 'card' });
    }

    // 3. Quote Card
    const qEl = document.createElement('div');
    qEl.className = 'stage-layer';
    qEl.innerHTML =
      '<div class="quote-card">' +
      '<div class="quote-mark">“</div>' +
      '<div class="quote-text">' + escHtml(DATA.timeline.quote.text) + '</div>' +
      '<div class="quote-src">— ' + escHtml(DATA.bookTitle) + ' (' + escHtml(DATA.bookAuthor) + ')</div>' +
      '</div>';
    stage.appendChild(qEl);
    layers.push({ el: qEl, t0: DATA.timeline.quote.t0, t1: DATA.timeline.quote.t1, text: DATA.timeline.quote.text, kind: 'quote' });

    // 4. CTA Card
    const ctaEl = document.createElement('div');
    ctaEl.className = 'stage-layer';
    ctaEl.innerHTML =
      '<div class="cta-card">' +
      '<div class="cta-pill">🔖 LƯU LẠI ĐỂ ĐỌC</div>' +
      '<div class="cta-text">' + escHtml(DATA.timeline.cta.text) + '</div>' +
      '<div class="cta-sub">Theo dõi kênh để xem cuốn sách tiếp theo!</div>' +
      '</div>';
    stage.appendChild(ctaEl);
    layers.push({ el: ctaEl, t0: DATA.timeline.cta.t0, t1: DATA.timeline.cta.t1 + 0.5, text: DATA.timeline.cta.text, kind: 'cta' });
  }

  function render(t) {
    const dur = DATA.duration;
    const pct = clamp(t / dur, 0, 1);

    // Header entrance
    const kh = oc(clamp(t / 0.45, 0, 1));
    const header = document.getElementById('bookHeader');
    header.style.opacity = kh.toFixed(3);
    header.style.transform = 'translateY(' + lerp(-40, 0, kh).toFixed(1) + 'px)';

    // Floating book icon
    const icon = document.getElementById('bookIcon');
    const bob = Math.sin(t * 2.4) * 9;
    const rot = Math.sin(t * 1.6) * 4;
    icon.style.transform = 'translateY(' + bob.toFixed(1) + 'px) rotate(' + rot.toFixed(1) + 'deg)';

    // Active layer animation
    let activeText = DATA.timeline.hook.text;
    for (const L of layers) {
      const inRange = t >= L.t0 - 0.05 && t < L.t1;
      if (!inRange) {
        L.el.style.opacity = '0';
        L.el.style.pointerEvents = 'none';
        continue;
      }
      activeText = L.text;
      const enter = ob(clamp((t - L.t0) / 0.42, 0, 1));
      const exit = L.kind === 'cta' ? 0 : oc(clamp((t - (L.t1 - 0.28)) / 0.28, 0, 1));
      const alpha = clamp(enter, 0, 1) * (1 - exit);
      const y = lerp(65, 0, clamp(enter, 0, 1)) - exit * 45;
      const sc = lerp(0.92, 1, clamp(enter, 0, 1)) * (1 - exit * 0.04);
      L.el.style.opacity = alpha.toFixed(3);
      L.el.style.transform = 'translateY(' + y.toFixed(1) + 'px) scale(' + sc.toFixed(3) + ')';
    }

    document.getElementById('subtitleBar').textContent = activeText;
    document.getElementById('pbarFill').style.width = (pct * 100).toFixed(2) + '%';
    document.getElementById('timeLabel').textContent = t.toFixed(1) + 's / ' + dur + 's';
  }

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
  const html = buildSceneHtml(book, episode, timeline);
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

async function toMono48kNormalized(srcFile, dstWav, dspMod) {
  await runCmd('ffmpeg', ['-y', '-v', 'error', '-i', srcFile, '-ac', '1', '-ar', '48000', '-c:a', 'pcm_s16le', dstWav], { cwd: REPO_ROOT });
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

async function synthVieNeuBatch(todoItems, speaker, workDir, dspMod) {
  if (!todoItems.length) return;
  const jobsFile = path.join(workDir, `vieneu-jobs-${Date.now()}.json`);
  const jobs = todoItems.map((it) => ({
    text: sanitizeForTts(it.spoken) || it.spoken,
    voice: speaker,
    out: it.wavFile.replace(/\.wav$/, '.raw.wav'),
  }));
  fs.writeFileSync(jobsFile, JSON.stringify(jobs, null, 2), 'utf8');
  try {
    await runCmd(getTtsPython(), [VIENEU_BATCH_SCRIPT, jobsFile], { cwd: REPO_ROOT });
    for (let i = 0; i < todoItems.length; i++) {
      const raw = jobs[i].out;
      if (!fs.existsSync(raw)) throw new Error(`VieNeu không xuất được file cho câu ${i + 1}`);
      await toMono48kNormalized(raw, todoItems[i].wavFile, dspMod);
      fs.rmSync(raw, { force: true });
    }
  } finally {
    fs.rmSync(jobsFile, { force: true });
  }
}

// Tạo file WAV trộn sẵn (giọng đọc VieNeu / ElevenLabs / Gemini / Edge + nhạc nền + SFX) để nghe trực tiếp trong Live Preview.
export async function generateAudioPreview({ baseDir, book, episode, music, voice, force = false }) {
  const { dir, timeline, audioJson } = generateEpisodeSceneFiles({ baseDir, book, episode, music, voice });
  const settings = loadVoiceSettings(baseDir);
  const hash = crypto
    .createHash('sha1')
    .update(JSON.stringify({ durationS: timeline.durationS, audioJson, elV: settings.elevenlabsVoiceId, gmP: settings.geminiStylePrompt }))
    .digest('hex')
    .slice(0, 12);

  const outWav = path.join(dir, 'preview-audio.wav');
  const metaPath = path.join(dir, 'preview-audio.meta.json');

  if (!force && fs.existsSync(outWav) && fs.existsSync(metaPath)) {
    try {
      const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
      if (meta.hash === hash) {
        return { wavPath: outWav, cached: true, ...meta };
      }
    } catch {}
  }

  const workDir = path.join(dir, 'audio-work');
  fs.mkdirSync(workDir, { recursive: true });
  const warnings = [];
  const duration = timeline.durationS;

  const dspMod = await import(pathToFileURL(path.join(LUMREELS_DIR, 'engine', 'audio', 'dsp.mjs')).href);
  const musicMod = await import(pathToFileURL(path.join(LUMREELS_DIR, 'engine', 'audio', 'music.mjs')).href);
  const sfxMod = await import(pathToFileURL(path.join(LUMREELS_DIR, 'engine', 'audio', 'sfx.mjs')).href);

  const inputs = [];
  const chains = [];
  const mixLabels = [];
  const addInput = (file) => {
    inputs.push('-i', file);
    return inputs.length / 2 - 1;
  };
  const fmt = 'aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo';

  // 1. Giọng đọc từng câu (cache theo speaker + nội dung)
  const voiceItems = [];
  const speaker = audioJson.voice?.speaker || 'none';
  if (speaker !== 'none' && Array.isArray(audioJson.voice?.lines)) {
    const prepared = audioJson.voice.lines.map((line) => {
      const spoken = line.say || line.text;
      const cacheKey = speaker.startsWith('eleven:')
        ? `${speaker}|${settings.elevenlabsVoiceId}|${spoken}`
        : speaker.startsWith('gemini:')
          ? `${speaker}|${settings.geminiStylePrompt}|${spoken}`
          : `${speaker}|${spoken}`;
      const lh = crypto.createHash('sha1').update(cacheKey).digest('hex').slice(0, 12);
      return { ...line, spoken, wavFile: path.join(workDir, `v-${lh}.wav`) };
    });

    const todo = prepared.filter((it) => !fs.existsSync(it.wavFile));
    if (todo.length) {
      if (speaker.startsWith('eleven:')) {
        for (const it of todo) await synthElevenLabsLine(it.spoken, speaker, it.wavFile, settings, dspMod);
      } else if (speaker.startsWith('gemini:')) {
        for (const it of todo) await synthGeminiTtsLine(it.spoken, speaker, it.wavFile, settings, dspMod);
      } else if (speaker.startsWith('edge:')) {
        for (const it of todo) await synthEdgeLine(it.spoken, speaker, it.wavFile, dspMod);
      } else if (hasLocalVieNeu()) {
        // VieNeu-TTS v3 Turbo local — nạp model 1 lần cho toàn bộ câu cần tạo!
        await synthVieNeuBatch(todo, speaker, workDir, dspMod);
      } else {
        for (const it of todo) await synthEdgeLine(it.spoken, speaker, it.wavFile, dspMod);
      }
    }

    for (const it of prepared) {
      const { chans } = dspMod.readWav(it.wavFile);
      const dur = Number((chans[0].length / dspMod.SR).toFixed(2));
      voiceItems.push({ t: it.t, text: it.text, file: it.wavFile, dur });
    }

    voiceItems.forEach((v, i) => {
      const end = v.t + v.dur;
      const next = i + 1 < voiceItems.length ? voiceItems[i + 1].t : duration;
      if (end > next + 0.15) {
        warnings.push(`Câu ${i + 1} đọc hết ${v.dur.toFixed(1)}s (tới ${end.toFixed(1)}s), hơi lấn mốc ${next.toFixed(1)}s — nên tăng thời lượng hoặc rút gọn nhẹ.`);
      }
    });
  }

  const vLabels = voiceItems.map((v, i) => {
    const k = addInput(v.file);
    chains.push(`[${k}:a]${fmt},adelay=${Math.round(v.t * 1000)}:all=1,volume=1dB[v${i}]`);
    return `[v${i}]`;
  });

  // 2. Nhạc nền LumReels (tự hạ nhỏ khi có giọng đọc)
  if (audioJson.music?.style && musicMod.MUSIC_STYLES.includes(audioJson.music.style)) {
    const seed = audioJson.music.seed ?? 21;
    const mf = path.join(workDir, `music-${audioJson.music.style}-${seed}-${duration}.wav`);
    if (!fs.existsSync(mf)) musicMod.writeMusic(audioJson.music.style, mf, duration, seed);
    const k = addInput(mf);
    const gain = vLabels.length ? -13 : -6;
    chains.push(`[${k}:a]${fmt},volume=${gain}dB,apad,atrim=0:${duration.toFixed(3)}[mus]`);
    if (vLabels.length) {
      chains.push(`${vLabels.join('')}amix=inputs=${vLabels.length}:normalize=0:duration=longest,apad,atrim=0:${duration.toFixed(3)},asplit=2[vbus][vkey]`);
      chains.push(`[mus][vkey]sidechaincompress=threshold=0.05:ratio=3:attack=25:release=400:makeup=1[musd]`);
      mixLabels.push('[musd]', '[vbus]');
    } else {
      mixLabels.push('[mus]');
    }
  } else if (vLabels.length) {
    mixLabels.push(...vLabels);
  }

  // 3. Hiệu ứng SFX LumReels
  (audioJson.sfx || []).forEach((s, i) => {
    if (s.t >= duration || !sfxMod.SFX_NAMES.includes(s.name)) return;
    const sf = path.join(workDir, `sfx-${s.name}-${i + 1}.wav`);
    if (!fs.existsSync(sf)) sfxMod.writeSfx(s.name, sf, i + 1);
    const k = addInput(sf);
    chains.push(`[${k}:a]${fmt},adelay=${Math.round(s.t * 1000)}:all=1,volume=${s.gain ?? -8}dB[s${i}]`);
    mixLabels.push(`[s${i}]`);
  });

  if (!mixLabels.length) {
    throw new Error('Cần bật ít nhất giọng đọc hoặc nhạc nền để nghe preview.');
  }

  const graph = [
    ...chains,
    `${mixLabels.join('')}amix=inputs=${mixLabels.length}:normalize=0:duration=longest,apad,atrim=0:${duration.toFixed(3)},alimiter=limit=0.95[out]`,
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
    voice: voiceItems.map(({ t, text, dur }) => ({ t, text, dur })),
    speaker,
    music: audioJson.music?.style || 'none',
    generatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2) + '\n', 'utf8');
  return { wavPath: outWav, cached: false, ...meta };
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

  // Chép scene/index.html, scene/audio.json và brief.json vào job của LumReels
  fs.copyFileSync(path.join(sceneDir, 'index.html'), path.join(jobSceneDir, 'index.html'));
  fs.copyFileSync(path.join(sceneDir, 'audio.json'), path.join(jobSceneDir, 'audio.json'));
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

// Visual Director chạy 100% cục bộ (0 dependency, 0 API key) cho chế độ Hybrid Editorial Paper-Stage.
// Tự phân loại câu thoại tiếng Việt -> chọn đúng 1 trong 6 khuôn hình chức năng + gợi ý payload chi tiết.
import fs from 'node:fs';
import path from 'node:path';
import { sceneMediaDir, buildAiPromptForScene } from './visual-sources.mjs';

export const HYBRID_ARCHETYPES_META = [
  {
    id: 'split-compare',
    name: '⚖️ So sánh 2 vế (Xanh vs Đỏ)',
    desc: 'Hợp câu đối lập: nên giữ vs nên bỏ, nói nhiều vs nói ít, xưa vs nay — có nét gạch chéo + đóng dấu.',
  },
  {
    id: 'collage-reveal',
    name: '🗂️ Bảng dán Polaroid (3–4 thẻ)',
    desc: 'Hợp câu liệt kê 3–4 sự vật, phong tục, ví dụ — từng thẻ dán bật lên theo đúng nhịp giọng đọc.',
  },
  {
    id: 'timeline-bridge',
    name: '⏳ Cầu nối thời gian (Xưa → Nay)',
    desc: 'Hợp câu có mốc năm, chiều dài lịch sử hoặc quy trình 2 đầu (vd 1915 → Hôm nay, 3 giây suy nghĩ).',
  },
  {
    id: 'book-highlight',
    name: '📖 Trang sách tô bút dạ quang',
    desc: 'Hợp Quote Card hoặc câu nguyên lý đắt giá — vệt bút dạ quang vàng kéo chạy theo giọng đọc.',
  },
  {
    id: 'book-anchor-cta',
    name: '📕 Bìa sách 3D & Câu hỏi CTA',
    desc: 'Hợp đoạn kết: mockup bìa sách 3D (có ảnh bìa thật) + bong bóng câu hỏi kích bình luận.',
  },
  {
    id: 'story-illustration',
    name: '🎨 Tranh minh họa Editorial + Nhãn mốc',
    desc: 'Hợp cảnh mở đầu (Hook) hoặc bối cảnh nhân vật — hỗ trợ ảnh sẵn trong tập, nhãn góc callout & hòa màu giấy dó.',
  },
];

const MEDIA_EXT_RE = /\.(png|jpe?g|webp|gif)$/i;

export function listEpisodeMediaFiles(baseDir, bookId, epId) {
  const dir = sceneMediaDir(baseDir, bookId, epId);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => MEDIA_EXT_RE.test(f) && !f.startsWith('.'))
    .sort((a, b) => {
      const ha = a.startsWith('hybrid-') ? 0 : 1;
      const hb = b.startsWith('hybrid-') ? 0 : 1;
      return ha - hb || a.localeCompare(b);
    })
    .map((file) => ({
      file,
      localPath: `./media/${file}`,
      url: `/api/books/${encodeURIComponent(bookId)}/episodes/${encodeURIComponent(epId)}/scene/media/${encodeURIComponent(file)}`,
    }));
}

function cleanClause(s) {
  return String(s || '')
    .replace(/^[\s,.;:—–-]+|[\s,.;:—–-]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function capFirst(s) {
  const t = cleanClause(s);
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : '';
}

function shortPhrase(s, maxWords = 8) {
  const words = cleanClause(s).split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) return words.join(' ');
  return words.slice(0, maxWords).join(' ') + '…';
}

// Tách các câu trọn ý thay vì cắt ngang dấu phẩy ở 95 ký tự
export function splitMeaningfulBeats(scriptText) {
  const clean = String(scriptText || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const sentences = clean
    .split(/(?<=[.!?…])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const beats = [];
  for (const s of sentences) {
    // Nếu 1 câu quá dài (> 165 ký tự) và có dấu chấm phẩy / gạch dài thì tách nhẹ ở đúng ranh giới mệnh đề
    if (s.length > 165 && /[;—:]/.test(s)) {
      const parts = s.split(/(?<=[;—:])\s+/).map((x) => x.trim()).filter(Boolean);
      if (parts.length === 2 && parts[0].length >= 35 && parts[1].length >= 35) {
        beats.push(parts[0], parts[1]);
        continue;
      }
    }
    beats.push(s);
  }
  return beats.slice(0, 5);
}

function extractHighlightsForQuote(quoteText) {
  const raw = String(quoteText || '').trim();
  const afterColon = raw.includes(':') ? raw.split(':').slice(1).join(':').trim() : raw;
  const parts = afterColon
    .split(/[—–,;.!?]+/)
    .map((x) => x.trim())
    .filter((x) => x.length >= 6);
  if (parts.length >= 2) return parts.slice(0, 3);
  const words = afterColon.split(/\s+/).filter(Boolean);
  if (words.length >= 6) {
    const mid = Math.floor(words.length / 2);
    return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
  }
  return afterColon ? [afterColon] : [];
}

function detectCompareBeat(text) {
  const s = String(text || '');
  const hasContrast =
    /(không chỉ[\s\S]+mà|nhưng|mặt trái|khen[\s\S]+chê|giữ[\s\S]+bỏ|công[\s\S]+tội|thịnh[\s\S]+suy|nói nhiều[\s\S]+nói ít|nói quá nhiều|lấy yếu thắng mạnh|trước[\s\S]+năm\s+\d{4}|thay vì|tối giản[\s\S]+phô trương|hưng thịnh[\s\S]+suy yếu)/i.test(
      s,
    );
  if (!hasContrast) return null;

  // Thử tách 2 vế rõ nghĩa
  let leftText = '';
  let rightText = '';
  const mBut = s.match(/^([\s\S]{15,}?)(?:,\s*nhưng|nhưng|;\s*còn|,\s*còn|—\s*|mà ở cuối[\s\S]*?—\s*)([\s\S]{15,})$/i);
  const mKhenChe = s.match(/(khen[^,;—.]+)[,;—\s]+(chê[^.]+)/i);
  const mGiuBo = s.match(/(giữ[^,;—.]+)[,;—\s]+(?:còn\s+)?([^.]+(?:bỏ|phô trương|rườm rà)[^.]*)/i);

  if (mKhenChe) {
    leftText = mKhenChe[1];
    rightText = mKhenChe[2];
  } else if (mGiuBo) {
    leftText = mGiuBo[1];
    rightText = mGiuBo[2];
  } else if (mBut) {
    leftText = mBut[1];
    rightText = mBut[2];
  } else {
    const clauses = s.split(/[,;—:]+/).map(cleanClause).filter((c) => c.length >= 10);
    leftText = clauses[0] || s;
    rightText = clauses.slice(1).join(', ') || s;
  }

  const leftIsNegative = /(nói quá nhiều|lộ sơ hở|chữ hán|rời rạc|rườm rà|sai lầm|bẫy|đối đầu trực diện)/i.test(leftText);
  const goodSide = leftIsNegative ? rightText : leftText;
  const badSide = leftIsNegative ? leftText : rightText;

  return {
    kind: 'split-compare',
    source: 'editorial-hybrid',
    caption: 'So sánh 2 vế đối lập',
    payload: {
      title: 'Hai Mặt Cần Nhìn Rõ',
      revealAt: 0.46,
      left: {
        tone: 'good',
        badge: 'ĐIỂM ĐẮT GIÁ · NÊN GIỮ',
        heading: capFirst(shortPhrase(goodSide, 7)),
        items: [capFirst(shortPhrase(goodSide, 14))],
      },
      right: {
        tone: 'bad',
        badge: 'MẶT TRÁI · CẦN TRÁNH',
        heading: capFirst(shortPhrase(badSide, 7)),
        items: [capFirst(shortPhrase(badSide, 14))],
        strike: true,
        stamp: 'CẦN BỎ',
      },
    },
  };
}

function detectTimelineBeat(text, book, mediaFiles = []) {
  const s = String(text || '');
  const yearMatch = s.match(/\b(1[0-9]{3}|20[0-2][0-9])\b/);
  const spanMatch = s.match(/\b(\d[\d.,]*)\s*(năm|thế kỷ|giây|bước)\b/i);
  const hasBridge = /(hôm nay|hiện đại|bây giờ|đến nay|nguyên giá trị|trúng phóc|suy nghĩ\s*3\s*giây|từ\s+[\p{L}\s]+\s+đến\s+cận đại)/iu.test(s);
  if (!yearMatch && !spanMatch && !hasBridge) return null;

  const year = yearMatch ? yearMatch[1] : (spanMatch && /giây/i.test(spanMatch[2]) ? `${spanMatch[1]} GIÂY` : 'NGÀY XƯA');
  const bridgeLabel = spanMatch
    ? `${spanMatch[1].toUpperCase()} ${spanMatch[2].toUpperCase()} · VẪN ĐÚNG`
    : 'VẪN NGUYÊN GIÁ TRỊ';

  const pastImg = mediaFiles.find((m) => /author|1915|1920|past|old|hook/i.test(m.file))?.localPath || '';
  const nowImg = mediaFiles.find((m) => /today|now|modern/i.test(m.file))?.localPath || '';

  return {
    kind: 'timeline-bridge',
    source: 'editorial-hybrid',
    caption: `Cầu nối thời gian (${year} → Hôm nay)`,
    payload: {
      title: 'Từ Trang Sách Xưa Đến Hôm Nay',
      bridgeLabel,
      from: {
        year,
        title: book?.title || 'Gốc rễ trong sách',
        sub: capFirst(shortPhrase(s, 11)),
        ...(pastImg ? { localPath: pastImg } : {}),
      },
      to: {
        year: /giây/i.test(year) ? 'TRỌNG TÂM' : 'HÔM NAY',
        title: /giây/i.test(year) ? 'Chỉ nói 1–2 câu trúng đích' : 'Ứng dụng vào đời sống hiện đại',
        sub: /giây/i.test(year) ? 'Điềm tĩnh tạo uy tín vượt trội' : 'Đọc lại vẫn thấy trúng phóc chuyện hôm nay',
        ...(nowImg ? { localPath: nowImg } : {}),
      },
    },
  };
}

function detectCollageBeat(text, mediaFiles = []) {
  const s = String(text || '');
  const listMatch = s.match(/(?:từ|gồm|như|:)\s*([^.!?]{18,})/i);
  const candidate = listMatch ? listMatch[1] : s;
  const rawItems = candidate
    .split(/(?:,\s*|\s+đến\s+|\s+và\s+|\s+hay\s+)/i)
    .map(cleanClause)
    .filter((x) => x.length >= 4 && x.length <= 48);

  if (rawItems.length < 3) return null;
  const picked = rawItems.slice(0, 4);
  const icons = ['wedding', 'altar', 'village', 'betel'];
  const ats = picked.length === 3 ? [0.02, 0.28, 0.54] : [0.0, 0.16, 0.34, 0.52];
  const rots = [-2.4, 2.1, -1.8, 2.3];
  const extraMedia = mediaFiles.filter((m) => !/hook|author|today/i.test(m.file));

  return {
    kind: 'collage-reveal',
    source: 'editorial-hybrid',
    caption: `Bảng dán ${picked.length} điểm nổi bật`,
    payload: {
      title: 'Những Chi Tiết Nổi Bật',
      items: picked.map((raw, idx) => ({
        label: capFirst(shortPhrase(raw, 4)),
        sub: raw.split(/\s+/).length > 4 ? capFirst(shortPhrase(raw, 7)) : 'Chi tiết trong sách',
        icon: icons[idx % icons.length],
        ...(extraMedia[idx] ? { localPath: extraMedia[idx].localPath } : {}),
        rotate: rots[idx % rots.length],
        at: ats[idx],
      })),
    },
  };
}

export function buildHybridVisualForSlot({ book, episode, slot, text, existingMedia = [], style = 'ink-watercolor', usedArchetypes = new Set() }) {
  const bookTitle = book?.title || 'Sách Hay';
  const bookAuthor = book?.author || 'Khuyết danh';
  const hookCover =
    existingMedia.find((m) => /hook/i.test(m.file))?.localPath ||
    episode?.visuals?.hook?.localPath ||
    existingMedia[0]?.localPath ||
    '';

  if (slot === 'quote') {
    const cleanQ = String(text || episode?.quoteCard || bookTitle).trim();
    const displayQuote = cleanQ.includes(':') ? cleanQ.split(':').slice(1).join(':').trim() : cleanQ;
    return {
      kind: 'book-highlight',
      source: 'editorial-hybrid',
      caption: 'Trang sách trích dẫn tô dạ quang',
      payload: {
        chapter: bookTitle.toUpperCase(),
        pageLabel: 'TRÍCH DẪN',
        quote: displayQuote || cleanQ,
        highlights: extractHighlightsForQuote(displayQuote || cleanQ),
        source: `${bookTitle} · ${bookAuthor}`,
        sealText: 'SÁCH',
      },
    };
  }

  if (slot === 'cta') {
    const cleanCta = String(text || episode?.cta || '').trim();
    const qMatch = cleanCta.match(/[^!.]+[?]/);
    const question = qMatch ? qMatch[0].trim() : cleanCta || `Bạn ấn tượng nhất điều gì trong "${bookTitle}"?`;
    return {
      kind: 'book-anchor-cta',
      source: 'editorial-hybrid',
      caption: `Bìa sách 3D ${bookTitle} + CTA`,
      payload: {
        ...(hookCover ? { coverImage: hookCover } : {}),
        bookTitle,
        bookAuthor,
        question,
        actionLabel: 'LƯU LẠI & BÌNH LUẬN',
      },
    };
  }

  if (slot === 'hook') {
    const hookImg =
      existingMedia.find((m) => /hook/i.test(m.file))?.localPath ||
      (episode?.visuals?.hook?.localPath && ['image', 'story-illustration'].includes(episode.visuals.hook.kind)
        ? episode.visuals.hook.localPath
        : '');
    if (hookImg) {
      return {
        kind: 'story-illustration',
        source: episode?.visuals?.hook?.source || 'ai-hybrid',
        localPath: hookImg,
        caption: `Tranh mở đầu — ${bookTitle}`,
        paperFilter: true,
        showSource: false,
        callout: `${bookTitle}`,
        crop: { x: 50, y: 54, zoom: 1.04, motion: 'ken-burns' },
        focusEnd: { x: 50, y: 40, zoom: 1.15 },
      };
    }
    return {
      kind: 'book-highlight',
      source: 'editorial-hybrid',
      caption: `Mở sách — ${bookTitle}`,
      payload: {
        chapter: bookTitle.toUpperCase(),
        pageLabel: 'MỞ ĐẦU',
        quote: String(text || episode?.hook || episode?.title || ''),
        highlights: extractHighlightsForQuote(text || episode?.hook || ''),
        source: `${bookTitle} · ${bookAuthor}`,
        sealText: 'HAY',
      },
    };
  }

  // Các cảnh thân bài (card-1..N): ưu tiên phân loại ngữ nghĩa chính xác, tránh lặp 2 khuôn liên tiếp
  const comp = !usedArchetypes.has('split-compare') ? detectCompareBeat(text) : null;
  if (comp) {
    usedArchetypes.add('split-compare');
    return comp;
  }

  const col = !usedArchetypes.has('collage-reveal') ? detectCollageBeat(text, existingMedia) : null;
  if (col) {
    usedArchetypes.add('collage-reveal');
    return col;
  }

  const tl = !usedArchetypes.has('timeline-bridge') ? detectTimelineBeat(text, book, existingMedia) : null;
  if (tl) {
    usedArchetypes.add('timeline-bridge');
    return tl;
  }

  // Nếu có sẵn tranh minh họa chưa dùng trong scene/media -> gán vào story-illustration
  const unusedImg = existingMedia.find((m) => !/hook|today/i.test(m.file) && !usedArchetypes.has(`img:${m.file}`));
  if (unusedImg) {
    usedArchetypes.add(`img:${unusedImg.file}`);
    return {
      kind: 'story-illustration',
      source: 'ai-hybrid',
      localPath: unusedImg.localPath,
      caption: shortPhrase(text, 6),
      paperFilter: true,
      showSource: false,
      callout: bookAuthor,
      crop: { x: 50, y: 48, zoom: 1.02, motion: 'ken-burns' },
      focusEnd: { x: 48, y: 52, zoom: 1.13 },
    };
  }

  // Fallback cuối vẫn là khuôn Editorial sắc nét (không rơi về icon 10 nét trống trơn!)
  if (!usedArchetypes.has('split-compare')) {
    usedArchetypes.add('split-compare');
    return {
      kind: 'split-compare',
      source: 'editorial-hybrid',
      caption: 'Điểm nhấn đối chiếu',
      payload: {
        title: shortPhrase(bookTitle, 5),
        revealAt: 0.45,
        left: {
          tone: 'good',
          badge: 'ĐIỂM CỐT LÕI',
          heading: capFirst(shortPhrase(text, 7)),
          items: [capFirst(shortPhrase(text, 14))],
        },
        right: {
          tone: 'neutral',
          badge: 'ÁP DỤNG HÔM NAY',
          heading: 'Bài học rút ra từ sách',
          items: [`Ghi nhớ ý này khi đọc ${bookTitle}`],
        },
      },
    };
  }

  return {
    kind: 'book-highlight',
    source: 'editorial-hybrid',
    caption: 'Trang ghi chú ý hay',
    payload: {
      chapter: bookTitle.toUpperCase(),
      pageLabel: 'Ý CHÍNH',
      quote: String(text || ''),
      highlights: extractHighlightsForQuote(text || ''),
      source: `${bookTitle} · ${bookAuthor}`,
      sealText: 'NOTE',
    },
  };
}

export function buildHybridEpisodePlan({ baseDir, book, episode, style = 'ink-watercolor' }) {
  const existingMedia = listEpisodeMediaFiles(baseDir, book.id, episode.id);
  const usedArchetypes = new Set();

  const hookText = String(episode.hook || episode.title || '').trim();
  const bodyBeats = splitMeaningfulBeats(episode.script || book.description || '');
  const quoteText = String(episode.quoteCard || `${book.title} — ${book.author || ''}`).trim();
  const ctaText = String(episode.cta || `Lưu lại để đọc "${book.title}" nhé!`).trim();

  const storyboard = [];
  const visuals = {};

  const addBeat = (slot, badgeLabel, text) => {
    const visual = buildHybridVisualForSlot({
      book,
      episode,
      slot,
      text,
      existingMedia,
      style,
      usedArchetypes,
    });
    storyboard.push({
      slot,
      badgeLabel,
      text,
      visual,
      suggestedPrompt: buildAiPromptForScene(book, text, style),
    });
    visuals[slot] = visual;
  };

  addBeat('hook', 'SÁCH ĐÁNG ĐỌC', hookText);
  bodyBeats.forEach((bText, idx) => {
    const label = idx === 0 ? 'BỐI CẢNH & Ý CHÍNH' : idx === bodyBeats.length - 1 ? 'GIÁ TRỊ HÔM NAY' : `ĐIỂM ĐẮT GIÁ ${idx + 1}`;
    addBeat(`card-${idx + 1}`, label, bText);
  });
  addBeat('quote', 'TRÍCH DẪN ĐẮT GIÁ', quoteText);
  addBeat('cta', 'LƯU LẠI ĐỂ ĐỌC', ctaText);

  return { storyboard, visuals, mediaFiles: existingMedia };
}

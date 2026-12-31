// Bộ phân tích & chấm điểm tiềm năng video cho 150 đầu sách từ danh mục công khai LaziBook.
// Không phụ thuộc gói ngoài (Node >= 20).

export const PILLARS = [
  {
    id: 'su-viet',
    name: 'Sử Việt & Dã sử',
    shortName: 'Sử Việt',
    color: '#d97706',
    template: '006',
    voice: 'Thiện Minh',
    durationS: 40,
    desc: 'Chính sử, dã sử, danh nhân — nối trực tiếp tệp kênh Sử Việt 30s.',
  },
  {
    id: 'van-hoa',
    name: 'Văn hoá, Phong tục & Ẩm thực',
    shortName: 'Văn hoá',
    color: '#059669',
    template: '011',
    voice: 'Trúc Ly',
    durationS: 40,
    desc: 'Phong tục, tập quán, ẩm thực, tùy bút — gần gũi đời sống, dễ viral.',
  },
  {
    id: 'xu-the',
    name: 'Xử thế, Binh pháp & Triết lý',
    shortName: 'Xử thế & Mưu lược',
    color: '#2563eb',
    template: '011',
    voice: 'Hải Đăng',
    durationS: 40,
    desc: 'Bài học ứng xử, binh pháp, tư duy — dễ lưu/share và gắn affiliate sách giấy.',
  },
  {
    id: 'dan-gian',
    name: 'Cổ tích, Thần thoại & Tiếu lâm',
    shortName: 'Dân gian',
    color: '#7c3aed',
    template: '110',
    voice: 'Trúc Ly',
    durationS: 35,
    desc: 'Truyện cổ, giai thoại dân gian, tiếu lâm — storytelling ngắn cực cuốn.',
  },
  {
    id: 'kinh-dien',
    name: 'Kinh điển, Tiểu thuyết & Trinh thám',
    shortName: 'Kinh điển',
    color: '#e11d48',
    template: '004',
    voice: 'Thiện Minh',
    durationS: 45,
    desc: 'Phân tích nhân vật, tầng nghĩa ẩn, 1 câu nói đắt giá trong tác phẩm lớn.',
  },
];

export const PILLAR_MAP = Object.fromEntries(PILLARS.map((p) => [p.id, p]));

// 10 cuốn "Mỏ vàng" ưu tiên Pha 1 (cân bằng giữa lượt tải, độ dễ bóc ý hay và độ an toàn bản quyền)
export const PHASE1_PRIORITY_IDS = [
  'viet-nam-phong-tuc',
  'viet-nam-su-luoc',
  'thuat-xu-the-cua-nguoi-xua',
  'mieng-ngon-ha-noi',
  'so-do',
  'binh-phap-ton-tu-va-hon-200-tran-danh-noi-tieng-trong-lich-su-trung-quoc',
  'linh-nam-chich-quai',
  'viet-nam-kho-tang-da-su',
  'tam-quoc-dien-nghia',
  'luan-ly-giao-khoa-thu',
];

export const BOOK_STATUSES = [
  { id: 'todo', label: 'Chưa làm', order: 0 },
  { id: 'researching', label: 'Đang nghiên cứu', order: 1 },
  { id: 'extracted', label: 'Đã trích lục', order: 2 },
  { id: 'scripted', label: 'Đã viết kịch bản', order: 3 },
  { id: 'rendered', label: 'Đã render MP4', order: 4 },
  { id: 'published', label: 'Đã đăng', order: 5 },
];

export const EPISODE_STATUSES = [
  { id: 'idea', label: 'Ý tưởng' },
  { id: 'scripted', label: 'Đã viết kịch bản' },
  { id: 'exported', label: 'Đã xuất LumReels' },
  { id: 'rendered', label: 'Đã render MP4' },
  { id: 'published', label: 'Đã đăng' },
];

export const CHECKLIST_ITEMS = [
  { key: 'catalogChecked', label: 'Đã kiểm mục lục & bản quyền' },
  { key: 'dossierWritten', label: 'Đã viết Hồ sơ trích lục (dossier.md)' },
  { key: 'nuggetsSelected', label: 'Đã chọn ≥ 3 "hạt nhân cái hay"' },
  { key: 'scriptsReady', label: 'Đã hoàn thiện kịch bản video' },
  { key: 'lumreelsExported', label: 'Đã xuất brief sang LumReels' },
  { key: 'renderedMp4', label: 'Đã render & QA MP4 (VieNeu)' },
  { key: 'published', label: 'Đã đăng đa nền tảng' },
];

export const VIDEO_FORMULAS = {
  A: { id: 'A', name: '1 Chi tiết ít ai biết', durationS: 35, desc: 'Hook gây bất ngờ → Bóc chi tiết đắt → Chốt tên sách & câu hỏi' },
  B: { id: 'B', name: '1 Quy tắc / Bài học đắt giá', durationS: 40, desc: 'Nỗi đau hiện đại → Người xưa giải quyết → Đúc kết & CTA lưu' },
  C: { id: 'C', name: 'Giải mã ẩn ý / Nhân vật', durationS: 45, desc: 'Nhận định ngược → 2 dẫn chứng trong sách → Thông điệp thật' },
  D: { id: 'D', name: 'Tổng quan "Vì sao đáng đọc?"', durationS: 45, desc: '1 câu định vị mạnh → 3 cái hay nhất → Ai nên đọc cuốn này' },
};

const PUBLIC_DOMAIN_AUTHORS = [
  'trần trọng kim', 'phan kế bính', 'vũ trọng phụng', 'thạch lam',
  'lê văn hưu', 'ngô sĩ liên', 'lê quý đôn', 'quốc sử quán',
  'ngô thì sĩ', 'phan bội châu', 'hồ xuân hương', 'đặng trần côn',
  'trần thế pháp', 'dương văn an', 'phạm đình hổ', 'hồ nguyên trừng',
  'vũ phương đề', 'lê ngô cát', 'khuyết danh', 'arthur conan doyle',
  'maurice leblanc',
];

export function classifyPillar(book) {
  const genres = (book.genres || []).map((g) => g.toLowerCase());
  const title = (book.title || '').toLowerCase();
  const has = (...keys) => keys.some((k) => genres.some((g) => g.includes(k)));

  if (has('văn hoá', 'phong tục', 'tùy bút', 'tùy bút, ký') || /phong tục|thờ cúng|miếng ngon|món lạ|phố phường|vân đài/i.test(title)) {
    return 'van-hoa';
  }
  if (has('kỹ năng', 'xử thế', 'binh pháp', 'mưu lược', 'triết học', 'tôn giáo', 'khoa học', 'y học')) {
    return 'xu-the';
  }
  if (has('cổ tích', 'thần thoại', 'tiếu lâm')) {
    return 'dan-gian';
  }
  if (has('lịch sử') && !has('tiểu thuyết lịch sử', 'kiếm hiệp', 'tiên hiệp')) {
    return 'su-viet';
  }
  return 'kinh-dien';
}

export function classifyRightsTier(book) {
  const rights = (book.rights || '').trim();
  const genres = (book.genres || []).map((g) => g.toLowerCase());
  const author = (book.author || '').toLowerCase();

  if (/phạm vi công cộng|hết thời hạn bảo hộ|public domain/i.test(rights)) {
    return {
      tier: 'public-domain',
      label: 'Phạm vi công cộng',
      guidance: 'An toàn bản quyền tác phẩm gốc. Trích dẫn đối chiếu từ Wikisource/bản công cộng, không sao chép file EPUB LaziBook.',
    };
  }
  if (/người chia sẻ giữ quyền|được phép phân phối|sự cho phép|nguyễn kim vỹ/i.test(rights)) {
    return {
      tier: 'review-only',
      label: 'Chỉ review / bình luận',
      guidance: 'Bản dịch hoặc tác phẩm có quyền riêng. Chỉ phân tích bằng lời tự viết (transformative), không đọc nguyên văn.',
    };
  }
  if (genres.some((g) => g.includes('tiên hiệp') || g.includes('kiếm hiệp') || g.includes('ngôn tình'))) {
    return {
      tier: 'review-only',
      label: 'Chỉ review / bình luận',
      guidance: 'Tác phẩm hiện đại / truyện mạng. Chỉ làm review phân tích nhân vật & ý tưởng, không trích đoạn dài.',
    };
  }
  if (PUBLIC_DOMAIN_AUTHORS.some((a) => author.includes(a))) {
    return {
      tier: 'public-domain',
      label: 'Phạm vi công cộng',
      guidance: 'Tác giả cổ điển/kinh điển đã hết thời hạn bảo hộ. Đối chiếu bản mở (Wikisource) khi trích câu ngắn.',
    };
  }
  return {
    tier: 'verify-needed',
    label: 'Cần xác minh bản dịch',
    guidance: 'Kiểm tra năm mất dịch giả trước khi trích nguyên văn; hoàn toàn có thể làm video phân tích/tóm tắt ý tưởng.',
  };
}

export function scoreBook(book, pillarId, rightsInfo, maxDownloads = 1533) {
  // 1. Độ quan tâm thực tế từ lượt tải + tăng trưởng tuần (tối đa 35 điểm)
  const dlRatio = Math.log10((book.downloads || 0) + 1) / Math.log10(maxDownloads + 1);
  const weekBoost = Math.min(8, Math.round(((book.week || 0) / 150) * 8));
  const popularity = Math.min(35, Math.round(dlRatio * 27) + weekBoost);

  // 2. Độ thuận lợi tách tập ngắn (số chương vừa phải, nội dung phong phú — tối đa 25 điểm)
  const ch = book.chapters || 1;
  let structure = 15;
  if (ch >= 10 && ch <= 250) structure = 25;
  else if (ch >= 5 && ch <= 400) structure = 20;
  else if (ch > 600) structure = 12; // truyện quá dài cần chọn arc kỹ

  // 3. Độ an toàn bản quyền để trích lục (tối đa 20 điểm)
  const rights = rightsInfo.tier === 'public-domain' ? 20 : rightsInfo.tier === 'verify-needed' ? 14 : 9;

  // 4. Độ khớp hệ sinh thái BaSaSocial / viral ngắn (tối đa 20 điểm)
  const synergyMap = {
    'van-hoa': 20,
    'su-viet': 19,
    'xu-the': 19,
    'dan-gian': 17,
    'kinh-dien': 15,
  };
  let synergy = synergyMap[pillarId] ?? 15;
  const isVN = (book.genres || []).some((g) => /việt nam/i.test(g));
  if (isVN && synergy < 20) synergy = Math.min(20, synergy + 1);

  const total = Math.min(100, popularity + structure + rights + synergy);
  return {
    score: total,
    breakdown: { popularity, structure, rights, synergy },
  };
}

export function suggestAngles(book, pillarId) {
  const title = book.title;
  switch (pillarId) {
    case 'su-viet':
      return [
        `Tổng quan: Vì sao "${title}" là cuốn sử nên đọc ít nhất 1 lần?`,
        `1 chi tiết ít người biết ghi trong "${title}"`,
        `Bài học chiến lược / trị quốc rút ra từ "${title}"`,
      ];
    case 'van-hoa':
      return [
        `Giải mã 1 tập tục / nét văn hoá bất ngờ trong "${title}"`,
        `So sánh đời sống người Việt xưa trong "${title}" với hôm nay`,
        `Đoạn miêu tả đắt giá nhất khiến độc giả nhớ mãi "${title}"`,
      ];
    case 'xu-the':
      return [
        `1 quy tắc xử thế / mưu lược sắc bén nhất trong "${title}"`,
        `Áp dụng bài học từ "${title}" vào công việc & giao tiếp hôm nay`,
        `Sai lầm nhiều người mắc phải mà "${title}" đã cảnh báo từ xưa`,
      ];
    case 'dan-gian':
      return [
        `Kể lại trong 35 giây câu chuyện thú vị nhất của "${title}"`,
        `Ý nghĩa châm biếm / nhân văn ẩn sau "${title}"`,
        `Phiên bản gốc trong "${title}" khác gì lời kể truyền miệng?`,
      ];
    default:
      return [
        `3 điểm hay nhất làm nên sức sống của "${title}"`,
        `1 nhân vật / tình tiết bị hiểu nhầm nhiều nhất trong "${title}"`,
        `1 câu nói đắt giá trong "${title}" và góc nhìn hiện đại`,
      ];
  }
}

export function analyzeCatalog(rawBooks) {
  const books = Array.isArray(rawBooks) ? rawBooks : [];
  const maxDownloads = Math.max(1, ...books.map((b) => b.downloads || 0));

  const enriched = books.map((book) => {
    const pillarId = classifyPillar(book);
    const pillar = PILLAR_MAP[pillarId];
    const rightsInfo = classifyRightsTier(book);
    const { score, breakdown } = scoreBook(book, pillarId, rightsInfo, maxDownloads);
    const targetVideos = PHASE1_PRIORITY_IDS.includes(book.id)
      ? 4
      : score >= 78
        ? 4
        : 3;

    return {
      ...book,
      pillarId,
      pillarName: pillar.name,
      pillarShort: pillar.shortName,
      rightsTier: rightsInfo.tier,
      rightsLabel: rightsInfo.label,
      rightsGuidance: rightsInfo.guidance,
      score,
      scoreBreakdown: breakdown,
      recommendedTemplate: pillar.template,
      recommendedVoice: pillar.voice,
      recommendedDurationS: pillar.durationS,
      targetVideos,
      suggestedAngles: suggestAngles(book, pillarId),
    };
  });

  // Xác định Pha: Pha 1 = 10 cuốn ưu tiên; Pha 2 = 20 cuốn điểm cao kế tiếp; Pha 3 = phần còn lại
  const phase1Set = new Set(PHASE1_PRIORITY_IDS);
  const nonP1 = enriched
    .filter((b) => !phase1Set.has(b.id))
    .sort((a, b) => b.score - a.score || (b.downloads || 0) - (a.downloads || 0));
  const phase2Set = new Set(nonP1.slice(0, 20).map((b) => b.id));

  for (const b of enriched) {
    if (phase1Set.has(b.id)) {
      b.recommendedPhase = 'phase-1';
      b.priorityRank = PHASE1_PRIORITY_IDS.indexOf(b.id) + 1;
    } else if (phase2Set.has(b.id)) {
      b.recommendedPhase = 'phase-2';
      b.priorityRank = 10 + nonP1.findIndex((x) => x.id === b.id) + 1;
    } else {
      b.recommendedPhase = 'phase-3';
      b.priorityRank = 10 + nonP1.findIndex((x) => x.id === b.id) + 1;
    }
  }

  return enriched;
}

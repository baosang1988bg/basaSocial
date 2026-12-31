// Kho 14 tranh phác thảo nét mực Việt hoá chạy 100% offline (tự vẽ từng nét bằng stroke-dashoffset)
// + bộ tạo nét Rough.js tối giản 0 dependency.

export const BUILTIN_SKETCHES = [
  {
    id: 'cuon-sach',
    name: 'Cuốn sách mở & Tia sáng',
    tags: ['sách', 'đọc', 'kiến thức', 'tri thức', 'quốc ngữ', 'tổng quan', 'chương', 'tác giả', 'văn học', 'giáo dục'],
    pillars: ['van-hoa', 'su-viet', 'xu-the', 'dan-gian', 'kinh-dien'],
    viewBox: '0 0 400 340',
    accentFill: '#E3B94A',
    paths: [
      'M 200 250 C 155 232, 95 232, 48 248 L 48 118 C 95 100, 155 102, 200 124 Z',
      'M 200 250 C 245 232, 305 232, 352 248 L 352 118 C 305 100, 245 102, 200 124 Z',
      'M 200 124 L 200 252',
      'M 38 258 C 102 240, 160 245, 200 264 C 240 245, 298 240, 362 258',
      'M 78 148 Q 130 138 176 152',
      'M 78 176 Q 130 166 176 180',
      'M 78 204 Q 130 194 172 206',
      'M 224 152 Q 270 138 322 148',
      'M 224 180 Q 270 166 322 176',
      'M 228 206 Q 270 194 322 204',
      'M 200 32 L 200 84',
      'M 136 52 L 166 90',
      'M 264 52 L 234 90',
      'M 98 92 L 136 106',
      'M 302 92 L 264 106',
    ],
  },
  {
    id: 'coi-trau',
    name: 'Cơi trầu & Cau cánh phượng',
    tags: ['trầu', 'cau', 'miếng trầu', 'phong tục', 'giao tiếp', 'cưới', 'lễ', 'lịch sự', 'mở đầu'],
    pillars: ['van-hoa', 'dan-gian'],
    viewBox: '0 0 400 340',
    accentFill: '#2E9B8A',
    paths: [
      'M 74 218 Q 200 278 326 218 L 304 268 Q 200 306 96 268 Z',
      'M 88 214 Q 200 246 312 214',
      'M 188 216 C 145 184, 122 132, 160 76 C 204 106, 212 162, 188 216 Z',
      'M 164 96 Q 178 152 186 210',
      'M 152 138 Q 172 148 182 144',
      'M 156 168 Q 174 176 184 172',
      'M 218 214 C 258 184, 286 134, 250 82 C 208 112, 200 164, 218 214 Z',
      'M 244 102 Q 230 154 220 208',
      'M 266 196 C 282 166, 318 164, 326 194 C 316 214, 284 218, 266 196 Z',
      'M 118 198 C 102 172, 74 178, 76 204 C 92 220, 114 218, 118 198 Z',
    ],
  },
  {
    id: 'dinh-lang',
    name: 'Mái đình làng & Hương ước',
    tags: ['đình', 'làng', 'lệ làng', 'hương ước', 'cộng đồng', 'phép vua', 'xã', 'hội', 'quê'],
    pillars: ['van-hoa', 'su-viet', 'dan-gian'],
    viewBox: '0 0 400 340',
    accentFill: '#D9483B',
    paths: [
      'M 42 152 Q 200 92 358 152 Q 382 138 386 122',
      'M 42 152 Q 18 138 14 122',
      'M 72 118 Q 200 58 328 118 Q 348 106 352 94',
      'M 72 118 Q 52 106 48 94',
      'M 140 82 L 260 82',
      'M 196 58 Q 200 44 204 58',
      'M 96 146 L 96 276',
      'M 158 144 L 158 276',
      'M 242 144 L 242 276',
      'M 304 146 L 304 276',
      'M 64 276 L 336 276',
      'M 48 294 L 352 294',
      'M 176 276 L 176 214 L 224 214 L 224 276',
      'M 112 184 L 288 184',
    ],
  },
  {
    id: 'chien-thuyen',
    name: 'Chiến thuyền & Bãi cọc sông sử',
    tags: ['bạch đằng', 'sông', 'thuyền', 'chiến', 'trận', 'ngô quyền', 'quân', 'giữ nước', 'lịch sử', 'triều đại', 'nam tiến'],
    pillars: ['su-viet'],
    viewBox: '0 0 400 340',
    accentFill: '#26315C',
    paths: [
      'M 70 218 Q 195 256 328 214 L 352 178 Q 200 202 52 182 Z',
      'M 192 188 L 192 64',
      'M 192 72 Q 272 112 260 176 Q 222 170 192 176 Z',
      'M 192 84 Q 124 118 128 176 Q 162 172 192 176',
      'M 192 56 L 236 66 L 192 76',
      'M 36 254 Q 82 238 128 254 T 220 254 T 312 254 T 372 254',
      'M 52 282 Q 102 266 152 282 T 252 282 T 352 282',
      'M 94 252 L 106 216 L 116 252',
      'M 278 250 L 292 212 L 304 250',
      'M 164 264 L 174 232 L 184 264',
    ],
  },
  {
    id: 'kiem-binh-phap',
    name: 'Cuộn binh thư & Thanh kiếm mưu lược',
    tags: ['binh pháp', 'mưu lược', 'chiến lược', 'tôn tử', 'đối thủ', 'kiếm', 'tam quốc', 'trịnh', 'nguyễn', 'trận đánh'],
    pillars: ['su-viet', 'xu-the', 'kinh-dien'],
    viewBox: '0 0 400 340',
    accentFill: '#A8261B',
    paths: [
      'M 102 92 L 296 92 C 312 92, 316 116, 296 122 L 102 122 C 86 118, 86 96, 102 92 Z',
      'M 114 122 L 114 234 L 286 234 L 286 122',
      'M 102 234 L 296 234 C 312 234, 316 258, 296 264 L 102 264 C 86 260, 86 238, 102 234 Z',
      'M 142 152 L 258 152',
      'M 142 180 L 236 180',
      'M 142 208 L 248 208',
      'M 72 284 L 312 56 L 334 52 L 328 74 L 90 302 Z',
      'M 98 228 L 154 282',
      'M 64 294 C 54 304, 68 318, 80 308',
    ],
  },
  {
    id: 'bat-pho',
    name: 'Bát phở bốc khói & Đôi đũa',
    tags: ['phở', 'ăn', 'món', 'ẩm thực', 'hà nội', 'miếng ngon', 'bánh', 'cốm', 'quê hương', 'nhớ'],
    pillars: ['van-hoa'],
    viewBox: '0 0 400 340',
    accentFill: '#D97706',
    paths: [
      'M 76 176 Q 200 198 324 176',
      'M 76 176 C 84 268, 136 296, 200 296 C 264 296, 316 268, 324 176',
      'M 148 294 L 144 314 L 256 314 L 252 294',
      'M 96 172 Q 146 154 200 166 Q 254 154 304 172',
      'M 218 164 L 348 84',
      'M 234 172 L 360 104',
      'M 142 134 C 132 108, 158 94, 146 66',
      'M 196 126 C 186 98, 214 84, 202 52',
      'M 248 134 C 238 108, 264 96, 252 70',
    ],
  },
  {
    id: 'tra-dao',
    name: 'Ấm trà đối ẩm & Chuyện xử thế',
    tags: ['trà', 'nói', 'nói ít', 'im lặng', 'uy', 'xử thế', 'giao tiếp', 'bạn', 'cãi', 'hòa khí', 'cuộc họp'],
    pillars: ['xu-the', 'van-hoa'],
    viewBox: '0 0 400 340',
    accentFill: '#2D6A5B',
    paths: [
      'M 110 184 C 110 128, 232 128, 232 184 C 232 246, 110 246, 110 184 Z',
      'M 136 138 Q 171 118 206 138',
      'M 164 118 C 164 106, 178 106, 178 118',
      'M 112 162 C 74 158, 72 214, 114 212',
      'M 232 174 C 262 162, 272 140, 286 142 C 276 164, 260 188, 230 198',
      'M 272 224 L 334 224 L 326 268 Q 303 280 280 268 Z',
      'M 258 274 Q 303 290 348 274',
      'M 294 202 C 288 184, 306 176, 298 158',
      'M 314 202 C 308 186, 324 178, 316 162',
    ],
  },
  {
    id: 'can-cong-ly',
    name: 'Cán cân Lợi ích & Bản chất',
    tags: ['lợi ích', 'tiền', 'quyền lực', 'công tâm', 'lời bàn', 'thịnh', 'suy', 'nhìn người', 'phép thử', 'nguyên tắc', 'kết quả'],
    pillars: ['xu-the', 'su-viet', 'kinh-dien'],
    viewBox: '0 0 400 340',
    accentFill: '#E3B94A',
    paths: [
      'M 200 66 L 200 288',
      'M 136 288 L 264 288',
      'M 156 274 L 244 274',
      'M 86 116 L 314 96',
      'M 192 106 C 192 94, 208 94, 208 106',
      'M 96 116 L 68 206',
      'M 96 116 L 128 206',
      'M 58 206 Q 98 242 138 206 Z',
      'M 304 98 L 274 188',
      'M 304 98 L 334 188',
      'M 264 188 Q 304 224 344 188 Z',
    ],
  },
  {
    id: 'cuoi-hoi',
    name: 'Tráp lễ cưới hỏi & Trọn nghĩa',
    tags: ['cưới', 'hôn nhân', 'dạm ngõ', 'ăn hỏi', 'rước dâu', 'gia đình', 'vợ', 'chồng', 'nghĩa', 'lễ nghi'],
    pillars: ['van-hoa'],
    viewBox: '0 0 400 340',
    accentFill: '#D9483B',
    paths: [
      'M 96 176 L 304 176 L 292 274 L 108 274 Z',
      'M 84 148 Q 200 104 316 148 L 316 176 L 84 176 Z',
      'M 186 118 C 186 100, 214 100, 214 118',
      'M 142 204 L 258 204',
      'M 164 236 L 236 236',
      'M 142 82 C 132 60, 160 44, 174 66 C 188 44, 216 60, 206 82 C 196 98, 174 110, 174 110 C 174 110, 152 98, 142 82 Z',
      'M 226 86 C 218 68, 240 56, 252 72 C 264 56, 286 68, 278 86 C 270 98, 252 108, 252 108 C 252 108, 234 98, 226 86 Z',
    ],
  },
  {
    id: 'den-dau',
    name: 'Đèn dầu cổ & Bút lông viết sử',
    tags: ['viết', 'chép sử', 'tác phẩm', 'biên niên', 'từ năm', '1915', '1920', 'bản đồ', 'học giả', 'cổ nhân'],
    pillars: ['su-viet', 'van-hoa', 'kinh-dien'],
    viewBox: '0 0 400 340',
    accentFill: '#F59E0B',
    paths: [
      'M 122 282 L 214 282 L 200 226 L 136 226 Z',
      'M 144 226 C 136 188, 148 156, 168 148 C 188 156, 200 188, 192 226',
      'M 168 146 C 154 124, 164 96, 168 82 C 174 96, 184 124, 168 146 Z',
      'M 168 48 L 168 68',
      'M 124 72 L 142 86',
      'M 212 72 L 194 86',
      'M 236 276 L 326 88 L 340 94 L 252 284 Z',
      'M 232 286 L 246 270 L 254 284 Z',
      'M 84 294 L 332 294',
    ],
  },
  {
    id: 'nhan-vat-suy-tu',
    name: 'Nhân vật suy ngẫm & Bong bóng ý tưởng',
    tags: ['người', 'nhân vật', 'suy ngẫm', 'bản lĩnh', 'tâm', 'khôn', 'trí tuệ', 'xuân tóc đỏ', 'phông bạt', 'cười'],
    pillars: ['xu-the', 'kinh-dien', 'dan-gian'],
    viewBox: '0 0 400 340',
    accentFill: '#2563EB',
    paths: [
      'M 156 142 C 156 106, 208 106, 208 142 C 208 178, 156 178, 156 142 Z',
      'M 116 284 C 120 218, 146 196, 182 196 C 218 196, 244 218, 248 284',
      'M 172 138 L 176 138',
      'M 192 138 L 196 138',
      'M 174 158 Q 184 166 196 156',
      'M 250 118 C 236 96, 256 66, 286 72 C 304 56, 344 72, 336 100 C 354 114, 342 146, 314 144 C 296 156, 262 146, 250 118 Z',
      'M 234 150 C 230 144, 242 140, 244 148',
      'M 222 162 C 220 158, 228 156, 228 162',
      'M 282 104 L 314 104',
      'M 282 122 L 306 122',
    ],
  },
  {
    id: 'dong-ho-cat',
    name: 'Đồng hồ cát & Dòng chảy lịch sử',
    tags: ['năm', 'thời gian', 'thế kỷ', '4000 năm', '100 năm', 'quá khứ', 'hôm nay', 'quy luật', 'chờ'],
    pillars: ['su-viet', 'xu-the', 'van-hoa'],
    viewBox: '0 0 400 340',
    accentFill: '#C8922A',
    paths: [
      'M 122 64 L 278 64',
      'M 122 276 L 278 276',
      'M 142 64 C 142 132, 188 156, 200 170 C 212 156, 258 132, 258 64',
      'M 142 276 C 142 208, 188 184, 200 170 C 212 184, 258 208, 258 276',
      'M 164 112 Q 200 124 236 112',
      'M 200 170 L 200 248',
      'M 156 266 Q 200 232 244 266 Z',
    ],
  },
  {
    id: 'dau-trien',
    name: 'Dấu ấn triện đỏ & Quote đắt giá',
    tags: ['quote', 'trích dẫn', 'chốt', 'câu nói', 'đúc kết', 'bài học', 'giá trị'],
    pillars: ['su-viet', 'van-hoa', 'xu-the', 'dan-gian', 'kinh-dien'],
    viewBox: '0 0 400 340',
    accentFill: '#D9483B',
    paths: [
      'M 110 74 L 290 74 L 290 254 L 110 254 Z',
      'M 124 88 L 276 88 L 276 240 L 124 240 Z',
      'M 152 132 L 248 132',
      'M 200 106 L 200 222',
      'M 152 174 L 248 174',
      'M 164 214 L 236 214',
      'M 152 132 L 152 214',
      'M 248 132 L 248 214',
      'M 96 280 Q 200 264 304 282',
    ],
  },
  {
    id: 'bong-den',
    name: 'Bóng đèn Ý tưởng & Nút Lưu',
    tags: ['lưu lại', 'theo dõi', 'comment', 'bình luận', 'ý tưởng', 'cta', 'kết', 'áp dụng', 'khám phá'],
    pillars: ['xu-the', 'van-hoa', 'kinh-dien', 'dan-gian', 'su-viet'],
    viewBox: '0 0 400 340',
    accentFill: '#F59E0B',
    paths: [
      'M 200 72 C 146 72, 118 118, 134 166 C 144 192, 160 206, 164 232 L 236 232 C 240 206, 256 192, 266 166 C 282 118, 254 72, 200 72 Z',
      'M 168 250 L 232 250',
      'M 174 268 L 226 268',
      'M 184 286 L 216 286',
      'M 182 192 L 192 152 L 208 174 L 218 144',
      'M 200 28 L 200 54',
      'M 102 68 L 122 86',
      'M 298 68 L 278 86',
      'M 78 142 L 106 142',
      'M 322 142 L 294 142',
    ],
  },
];

export const BUILTIN_SKETCH_MAP = Object.fromEntries(BUILTIN_SKETCHES.map((s) => [s.id, s]));

export function searchBuiltInSketches(query = '', pillarId = null) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) {
    if (!pillarId) return BUILTIN_SKETCHES;
    return [...BUILTIN_SKETCHES].sort((a, b) => {
      const am = a.pillars.includes(pillarId) ? 0 : 1;
      const bm = b.pillars.includes(pillarId) ? 0 : 1;
      return am - bm;
    });
  }
  return BUILTIN_SKETCHES.filter((s) =>
    s.name.toLowerCase().includes(q) ||
    s.id.includes(q) ||
    s.tags.some((t) => t.includes(q) || q.includes(t)),
  );
}

export function pickBuiltInSketch(text, pillarId, slot = 'card', usedIds = new Set()) {
  if (slot === 'quote') return BUILTIN_SKETCH_MAP['dau-trien'];
  if (slot === 'cta') return BUILTIN_SKETCH_MAP['bong-den'];

  const lower = String(text || '').toLowerCase();
  let best = null;
  let bestScore = -1;

  for (const s of BUILTIN_SKETCHES) {
    let score = 0;
    for (const tag of s.tags) {
      if (lower.includes(tag)) score += tag.length >= 5 ? 6 : 4;
    }
    if (pillarId && s.pillars.includes(pillarId)) score += 2;
    if (usedIds.has(s.id)) score -= 5;
    if (score > bestScore) {
      bestScore = score;
      best = s;
    }
  }
  return best || BUILTIN_SKETCH_MAP['cuon-sach'];
}

export function renderBuiltInSketchSvg(sketch, { stroke = '#26315C', accent = null, strokeWidth = 5.5 } = {}) {
  const s = typeof sketch === 'string' ? BUILTIN_SKETCH_MAP[sketch] || BUILTIN_SKETCHES[0] : sketch;
  const fillCol = accent || s.accentFill || '#E3B94A';
  const pathsHtml = s.paths
    .map(
      (d, i) =>
        `<path class="sketch-path" data-idx="${i}" d="${d}" fill="${i === 0 ? `${fillCol}26` : 'none'}" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" />`,
    )
    .join('\n  ');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${s.viewBox}" class="sketch-svg">\n  ${pathsHtml}\n</svg>`;
}

// Tạo đường SVG vẽ tay kiểu Rough (2 nét run nhẹ deterministically theo seed)
export function roughRectPaths(x, y, w, h, seed = 7, jitter = 3.2) {
  let st = (seed >>> 0) || 1;
  const rand = () => {
    st = (st + 0x6d2b79f5) >>> 0;
    let t = Math.imul(st ^ (st >>> 15), 1 | st);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const j = () => (rand() - 0.5) * 2 * jitter;
  const makeOne = () => {
    const x0 = x + j(), y0 = y + j();
    const x1 = x + w + j(), y1 = y + j();
    const x2 = x + w + j(), y2 = y + h + j();
    const x3 = x + j(), y3 = y + h + j();
    return `M ${x0.toFixed(1)} ${y0.toFixed(1)} L ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)} L ${x3.toFixed(1)} ${y3.toFixed(1)} Z`;
  };
  return [makeOne(), makeOne()];
}

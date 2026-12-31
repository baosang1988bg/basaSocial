// Quản lý 6 Combo Minh hoạ, 3 Bố cục 9:16, 4 Phong cách nét vẽ
// + Kết nối Wikimedia Commons (Tranh cổ VN Public Domain), CocoMaterial (3.386 SVG vẽ tay CC0),
// AI Sketch (Pollinations 0-key / Gemini 2.5 Flash Image) và lưu cục bộ vào scene/media/ (vượt CSP offline LumReels).
import fs from 'node:fs';
import path from 'node:path';
import { loadVoiceSettings } from './voice-config.mjs';
import { BUILTIN_SKETCHES, BUILTIN_SKETCH_MAP, pickBuiltInSketch, renderBuiltInSketchSvg, searchBuiltInSketches } from './sketch-lib.mjs';

export const VISUAL_COMBOS = [
  {
    id: 'editorial-hybrid',
    name: '⭐ Hybrid Giấy Cắt Dán (Khuyên dùng)',
    recommended: true,
    desc: 'Kết hợp Tranh minh hoạ Editorial + 5 khuôn Infographic động (So sánh 2 vế, Polaroid, Timeline, Trang sách dạ quang, Bìa 3D) khớp 100% lời thoại.',
  },
  {
    id: 'auto-smart',
    name: '📚 Tự phối Tư liệu & Phác thảo',
    desc: 'Sử/Phong tục/Cổ tích dùng Tranh cổ Wikimedia + Phác thảo mực; Xử thế/Binh pháp/Kinh điển dùng Vector vẽ tay tự chạy nét.',
  },
  {
    id: 'whiteboard-sketch',
    name: '✏️ 100% Phác thảo Whiteboard (Vẽ tay)',
    desc: 'Thuần nét vẽ tay CocoMaterial + SVG Việt hoá tự chạy từng nét theo giọng đọc — tốc độ siêu nhanh.',
  },
  {
    id: 'wikimedia-heritage',
    name: '🏛️ 100% Tranh cổ & Khắc gỗ VN (Wikimedia)',
    desc: 'Tư liệu tranh khắc gỗ Henri Oger 1909, Tranh Đông Hồ, Mộc bản triều Nguyễn (Public Domain).',
  },
  {
    id: 'ai-watercolor',
    name: '🎨 100% Tranh AI Phác thảo Màu nước',
    desc: 'AI vẽ trọn bộ 5–7 tranh đồng nhất phong cách mực & màu nước cho cả tập (miễn phí Pollinations hoặc Gemini Image).',
  },
  {
    id: 'hybrid-woodblock',
    name: '🪵 Tranh khắc gỗ dân gian + Nét vẽ Rough',
    desc: 'Phối tranh khắc gỗ dân gian Việt Nam với khung giấy dó & dấu ấn triện đỏ.',
  },
  {
    id: 'custom',
    name: '🛠️ Tự phối thủ công từng cảnh',
    desc: 'Giữ nguyên từng ảnh/SVG bạn tự chọn cho mỗi cảnh trên thanh Storyboard.',
  },
];

export const LAYOUT_MODES = [
  {
    id: 'visual-focus',
    name: '⭐ Hình to 60% + Phụ đề Kinetic (Khuyên dùng)',
    recommended: true,
    desc: 'Khung hình minh hoạ chiếm 60% màn hình, phụ đề 2 dòng highlight cụm từ chạy đúng nhịp giọng đọc.',
  },
  {
    id: 'editorial-card',
    name: '📖 Sách minh hoạ 50/50 (Đọc rõ nguyên câu)',
    desc: 'Nửa trên tranh minh hoạ, nửa dưới thẻ văn bản đầy đủ rõ ràng + Quote Card trang trọng.',
  },
  {
    id: 'fullscreen-cinematic',
    name: '🎬 Toàn màn hình điện ảnh (Full-bleed)',
    desc: 'Ảnh minh hoạ tràn khung 9:16 chạy Ken Burns mượt + phụ đề lớn nổi bật ở 1/3 dưới.',
  },
];

export const VISUAL_STYLES = [
  {
    id: 'ink-watercolor',
    name: '🖌️ Phác thảo mực tàu + Màu nước ấm',
    recommended: true,
    promptPrefix: 'Hand-drawn black ink sketch with soft warm watercolor wash on vintage cream paper, editorial book illustration, clean expressive lines, no text, no watermark, vertical composition',
    paperBg: '#F4EDE0',
    ink: '#22283A',
    accent: '#C94435',
    highlight: '#F6D365',
  },
  {
    id: 'pencil-sketch',
    name: '✏️ Phác thảo bút chì sổ tay',
    promptPrefix: 'Detailed graphite pencil sketch illustration on warm notebook paper, subtle shading, whiteboard explainer aesthetic, clean focal subject, no text, no letters, vertical 9:16',
    paperBg: '#F7F5EE',
    ink: '#2A2D34',
    accent: '#2563EB',
    highlight: '#FDE047',
  },
  {
    id: 'woodblock-vn',
    name: '🪵 Tranh khắc gỗ dân gian Việt Nam',
    promptPrefix: 'Traditional Vietnamese Dong Ho woodblock print illustration on handmade do paper, bold black outlines, warm cinnabar red, ochre gold and indigo tones, folk art editorial style, no text, vertical',
    paperBg: '#EFE3C6',
    ink: '#2E1B12',
    accent: '#B52B1D',
    highlight: '#E6A82E',
  },
  {
    id: 'minimal-line',
    name: '✒️ Nét mực tối giản (Whiteboard)',
    promptPrefix: 'Minimalist New Yorker style black ink line art illustration on crisp ivory paper with one warm amber accent color, ultra clean storytelling drawing, no text, vertical',
    paperBg: '#FAF9F5',
    ink: '#171923',
    accent: '#D97706',
    highlight: '#FDBA74',
  },
];

export const WIKIMEDIA_PRESETS = [
  { id: 'annamite', label: 'Kỹ thuật người An Nam (1909 · 4.000+ tranh nét)', category: 'Category:Technique_du_peuple_Annamite' },
  { id: 'dongho', label: 'Tranh Đông Hồ dân gian', category: 'Category:Dong_Ho_paintings' },
  { id: 'nguyen-woodblocks', label: 'Mộc bản triều Nguyễn (UNESCO)', category: 'Category:Woodblocks_of_the_Nguyễn_Dynasty' },
  { id: 'nguyen-paintings', label: 'Hội hoạ & Nhân vật triều Nguyễn', category: 'Category:Paintings_of_the_Nguyễn_Dynasty' },
];

const VI_TO_EN_HINTS = [
  [/trầu|cau/i, 'betel leaf tea tray traditional vietnam'],
  [/cưới|hôn nhân|rước dâu|dạm ngõ/i, 'wedding ceremony lantern traditional'],
  [/đình|làng|lệ làng|hương ước/i, 'vietnam village pagoda temple'],
  [/phở|món ngon|ẩm thực|ăn|bánh/i, 'noodle bowl steam chopsticks food'],
  [/bạch đằng|thuyền|sông|chiến/i, 'ancient wooden warship river battle'],
  [/binh pháp|kiếm|tôn tử|mưu lược|trận/i, 'sword strategy scroll chess map'],
  [/vua|triều đại|hoàng đế|lịch sử|sử/i, 'ancient crown history scroll'],
  [/sách|đọc|quốc ngữ|tác giả|viết/i, 'open book quill pen reading'],
  [/trà|nói ít|xử thế|giao tiếp|hòa khí/i, 'teapot cup conversation calm'],
  [/lợi ích|tiền|quyền lực|công tâm|nguyên tắc/i, 'balance scale decision wisdom'],
  [/người|nhân vật|tâm|khôn|trí tuệ|suy ngẫm/i, 'thinking person lightbulb portrait'],
  [/thời gian|100 năm|4000 năm|thế kỷ/i, 'hourglass clock history timeline'],
  [/lưu lại|theo dõi|bình luận/i, 'bookmark star lightbulb'],
];

export function translateQueryForCoco(viText) {
  const s = String(viText || '').trim();
  if (!s) return 'book';
  if (/^[a-z0-9\s-]+$/i.test(s)) return s;
  for (const [re, en] of VI_TO_EN_HINTS) {
    if (re.test(s)) return en.split(' ')[0];
  }
  return 'book';
}

export function buildAiPromptForScene(book, sceneText, styleId = 'ink-watercolor') {
  const style = VISUAL_STYLES.find((s) => s.id === styleId) || VISUAL_STYLES[0];
  const lower = `${book?.title || ''} ${sceneText || ''}`;
  let subject = 'classic Vietnamese book scene, cultural storytelling vignette';
  for (const [re, en] of VI_TO_EN_HINTS) {
    if (re.test(lower)) {
      subject = `${en}, Vietnamese cultural historical mood`;
      break;
    }
  }
  return `${style.promptPrefix}. Scene depicting: ${subject}.`;
}

export async function searchWikimedia({ query = '', category = '', limit = 12, fetchImpl = fetch } = {}) {
  const params = new URLSearchParams({
    action: 'query',
    prop: 'imageinfo',
    iiprop: 'url|extmetadata',
    iiurlwidth: '960',
    format: 'json',
  });

  if (category) {
    params.set('generator', 'categorymembers');
    params.set('gcmtitle', category);
    params.set('gcmtype', 'file');
    params.set('gcmlimit', String(Math.min(24, limit)));
  } else {
    const q = query.trim() || 'Vietnam traditional illustration painting';
    params.set('generator', 'search');
    params.set('gsrsearch', `filetype:bitmap ${q}`);
    params.set('gsrnamespace', '6');
    params.set('gsrlimit', String(Math.min(24, limit)));
  }

  const url = `https://commons.wikimedia.org/w/api.php?${params.toString()}`;
  const res = await fetchImpl(url, {
    headers: { 'user-agent': 'BaSaSocial-BookStudio/1.0 (https://github.com/BaSaSocial; educational)' },
  });
  if (!res.ok) throw new Error(`Wikimedia HTTP ${res.status}`);
  const data = await res.json();
  const pages = Object.values(data?.query?.pages || {});

  const items = [];
  for (const p of pages) {
    const ii = (p.imageinfo || [])[0];
    if (!ii) continue;
    const thumbUrl = ii.thumburl || ii.url;
    const fullUrl = ii.thumburl || ii.url;
    if (!thumbUrl || /\.(svg|tif|tiff|pdf|ogv|webm)$/i.test(p.title || '')) continue;
    const meta = ii.extmetadata || {};
    const license = meta.LicenseShortName?.value || 'Wikimedia Commons';
    const rawTitle = String(p.title || '').replace(/^File:/i, '').replace(/\.[^.]+$/, '').replace(/_/g, ' ');
    items.push({
      id: `wm-${p.pageid}`,
      title: rawTitle,
      thumbUrl,
      fullUrl,
      license,
      source: 'wikimedia',
      kind: 'image',
    });
  }
  // Ưu tiên Public domain / CC0 lên đầu
  items.sort((a, b) => {
    const pa = /public domain|cc0/i.test(a.license) ? 0 : 1;
    const pb = /public domain|cc0/i.test(b.license) ? 0 : 1;
    return pa - pb;
  });
  return items.slice(0, limit);
}

export async function searchCocoMaterial({ query = 'book', limit = 12, fetchImpl = fetch } = {}) {
  const enQ = translateQueryForCoco(query);
  const url = `https://cocomaterial.com/api/vectors/?q=${encodeURIComponent(enQ)}`;
  const res = await fetchImpl(url, { headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error(`CocoMaterial HTTP ${res.status}`);
  const data = await res.json();
  const results = Array.isArray(data.results) ? data.results : [];
  return results.slice(0, limit).map((r) => ({
    id: `coco-${r.id}`,
    title: r.name || `Sketch #${r.id}`,
    tags: r.tags || '',
    svgUrl: r.svg || '',
    svgContent: r.svgContent || '',
    license: 'CC0',
    source: 'cocomaterial',
    kind: 'svg-sketch',
  }));
}

export function searchVisualLibrary({ source = 'builtin', query = '', category = '', pillarId = null, limit = 12, fetchImpl = fetch } = {}) {
  if (source === 'wikimedia') return searchWikimedia({ query, category, limit, fetchImpl });
  if (source === 'cocomaterial') return searchCocoMaterial({ query, limit, fetchImpl });
  const list = searchBuiltInSketches(query, pillarId);
  return Promise.resolve(
    list.map((s) => ({
      id: s.id,
      title: s.name,
      tags: s.tags.join(', '),
      svgContent: renderBuiltInSketchSvg(s),
      license: 'Built-in Offline',
      source: 'builtin',
      kind: 'builtin-sketch',
    })),
  );
}

export function sceneMediaDir(baseDir, bookId, epId) {
  return path.join(baseDir, 'renders', bookId, epId, 'scene', 'media');
}

function safeSlotName(slot) {
  const clean = String(slot || 'hook').replace(/[^a-z0-9_-]/gi, '').toLowerCase();
  return clean || 'hook';
}

export async function saveSceneVisualAsset({
  baseDir,
  bookId,
  epId,
  slot,
  asset,
  fetchImpl = fetch,
}) {
  const mediaDir = sceneMediaDir(baseDir, bookId, epId);
  fs.mkdirSync(mediaDir, { recursive: true });
  const slotSafe = safeSlotName(slot);

  // 0. Hybrid Editorial Motion Archetypes (không cần tải URL ngoài, render trực tiếp HTML/SVG/GSAP trên LumReels)
  const HYBRID_KINDS = new Set([
    'split-compare',
    'collage-reveal',
    'timeline-bridge',
    'book-highlight',
    'book-anchor-cta',
  ]);
  if (HYBRID_KINDS.has(asset.kind)) {
    return {
      kind: asset.kind,
      source: asset.source || 'editorial-hybrid',
      badgeLabel: asset.badgeLabel || undefined,
      caption: asset.caption || asset.title || asset.kind,
      payload: asset.payload && typeof asset.payload === 'object' ? asset.payload : {},
      motion: 'editorial',
    };
  }

  // 0.5. Chọn lại ảnh đã có sẵn trong scene/media/ (dùng cho story-illustration hoặc image)
  if ((asset.kind === 'story-illustration' || asset.kind === 'image') && asset.localPath && !asset.dataUrl && !asset.fullUrl && !asset.url && !asset.thumbUrl) {
    const rel = String(asset.localPath).replace(/^\.\//, '');
    const full = path.join(path.dirname(mediaDir), rel);
    if (!fs.existsSync(full)) throw new Error(`Không tìm thấy file ảnh cục bộ: ${asset.localPath}`);
    return {
      kind: asset.kind === 'story-illustration' ? 'story-illustration' : 'image',
      source: asset.source || 'ai-hybrid',
      localPath: `./${rel}`,
      caption: asset.caption || asset.title || 'Tranh minh hoạ Editorial',
      paperFilter: asset.paperFilter !== false,
      showSource: Boolean(asset.showSource),
      callout: asset.callout || '',
      crop: asset.crop || { x: 50, y: 50, zoom: 1.02, motion: asset.motion || 'ken-burns' },
      ...(asset.focusEnd ? { focusEnd: asset.focusEnd } : {}),
      motion: asset.motion || 'ken-burns',
    };
  }

  // 1. Built-in offline SVG sketch
  if (asset.kind === 'builtin-sketch' || asset.source === 'builtin') {
    const sketch = BUILTIN_SKETCH_MAP[asset.svgId || asset.id] || BUILTIN_SKETCHES[0];
    return {
      kind: 'builtin-sketch',
      source: 'builtin',
      svgId: sketch.id,
      localPath: '',
      caption: sketch.name,
      license: 'Built-in Offline',
      motion: asset.motion || 'stroke-draw',
    };
  }

  // 2. CocoMaterial / custom SVG content -> lưu thành ./media/scene-<slot>.svg để dùng offline & animate nét
  if (asset.kind === 'svg-sketch' || asset.svgContent) {
    let svgText = asset.svgContent || '';
    if (!svgText && asset.svgUrl) {
      const r = await fetchImpl(asset.svgUrl);
      if (!r.ok) throw new Error(`Không tải được SVG (${r.status})`);
      svgText = await r.text();
    }
    if (!svgText.includes('<svg')) throw new Error('Nội dung SVG không hợp lệ');
    const fileName = `scene-${slotSafe}.svg`;
    fs.writeFileSync(path.join(mediaDir, fileName), svgText, 'utf8');
    return {
      kind: 'svg-sketch',
      source: asset.source || 'cocomaterial',
      localPath: `./media/${fileName}`,
      caption: asset.title || asset.caption || 'Phác thảo CC0',
      license: asset.license || 'CC0',
      motion: asset.motion || 'stroke-draw',
    };
  }

  // 3. Upload base64 dataURL từ máy tính
  if (asset.dataUrl && String(asset.dataUrl).startsWith('data:')) {
    const m = String(asset.dataUrl).match(/^data:(image\/[a-z0-9+.-]+);base64,([\s\S]+)$/i);
    if (!m) throw new Error('Dữ liệu ảnh tải lên không hợp lệ');
    const mime = m[1].toLowerCase();
    const ext = mime.includes('png') ? 'png' : mime.includes('svg') ? 'svg' : mime.includes('webp') ? 'webp' : 'jpg';
    const fileName = `scene-${slotSafe}.${ext}`;
    fs.writeFileSync(path.join(mediaDir, fileName), Buffer.from(m[2], 'base64'));
    return {
      kind: ext === 'svg' ? 'svg-sketch' : 'image',
      source: 'upload',
      localPath: `./media/${fileName}`,
      caption: asset.title || asset.caption || 'Ảnh tải lên',
      license: 'Người dùng tải lên',
      motion: asset.motion || (ext === 'svg' ? 'stroke-draw' : 'ken-burns'),
    };
  }

  // 4. Ảnh từ URL (Wikimedia Commons / URL hợp lệ) -> tải về lưu cục bộ vào scene/media/
  const imgUrl = asset.fullUrl || asset.url || asset.thumbUrl;
  if (!imgUrl) throw new Error('Thiếu URL hoặc dữ liệu hình ảnh');
  const r = await fetchImpl(imgUrl, {
    headers: { 'user-agent': 'BaSaSocial-BookStudio/1.0' },
  });
  if (!r.ok) throw new Error(`Tải ảnh thất bại (HTTP ${r.status})`);
  const ct = (r.headers.get('content-type') || '').toLowerCase();
  const ext = ct.includes('png') ? 'png' : ct.includes('webp') ? 'webp' : 'jpg';
  const fileName = `scene-${slotSafe}.${ext}`;
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length < 100) throw new Error('File ảnh tải về quá nhỏ hoặc hỏng');
  fs.writeFileSync(path.join(mediaDir, fileName), buf);

  return {
    kind: 'image',
    source: asset.source || 'wikimedia',
    localPath: `./media/${fileName}`,
    caption: asset.title || asset.caption || '',
    license: asset.license || 'Public domain',
    motion: asset.motion || 'ken-burns',
  };
}

export async function generateAiSketchAsset({
  baseDir,
  bookId,
  epId,
  slot,
  prompt,
  style = 'ink-watercolor',
  provider = 'auto',
  seed = 42,
  fetchImpl = fetch,
}) {
  const mediaDir = sceneMediaDir(baseDir, bookId, epId);
  fs.mkdirSync(mediaDir, { recursive: true });
  const slotSafe = safeSlotName(slot);
  const settings = loadVoiceSettings(baseDir);

  const chosenProvider = provider === 'auto'
    ? (settings.imageProvider === 'gemini' && settings.geminiApiKey ? 'gemini' : 'pollinations')
    : provider;

  const finalPrompt = String(prompt || '').trim();
  if (!finalPrompt) throw new Error('Thiếu mô tả (prompt) cho tranh phác thảo AI');

  if (chosenProvider === 'gemini') {
    if (!settings.geminiApiKey) {
      throw new Error('Chưa nhập GEMINI_API_KEY trong ⚙️ Cài đặt — hoặc hãy chọn Pollinations (miễn phí 0 key).');
    }
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${encodeURIComponent(settings.geminiApiKey)}`;
    const res = await fetchImpl(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: finalPrompt }] }],
        generationConfig: { responseModalities: ['IMAGE'] },
      }),
    });
    if (!res.ok) throw new Error(`Gemini Image HTTP ${res.status}`);
    const data = await res.json();
    const imgPart = (data?.candidates?.[0]?.content?.parts || []).find((p) => p.inlineData?.data);
    if (!imgPart) throw new Error('Gemini Image không trả dữ liệu ảnh');
    const mime = imgPart.inlineData.mimeType || 'image/png';
    const ext = mime.includes('jpeg') || mime.includes('jpg') ? 'jpg' : 'png';
    const fileName = `scene-${slotSafe}.${ext}`;
    fs.writeFileSync(path.join(mediaDir, fileName), Buffer.from(imgPart.inlineData.data, 'base64'));
    return {
      kind: 'image',
      source: 'ai-gemini',
      localPath: `./media/${fileName}`,
      prompt: finalPrompt,
      caption: `AI Phác thảo (${style})`,
      license: 'AI Generated (Gemini)',
      motion: 'ken-burns',
    };
  }

  // Pollinations.ai — miễn phí 0 API key
  const pollUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(finalPrompt)}?width=768&height=1024&nologo=true&seed=${encodeURIComponent(seed)}`;
  const res = await fetchImpl(pollUrl, { headers: { 'user-agent': 'BaSaSocial-BookStudio/1.0' } });
  if (!res.ok) throw new Error(`Pollinations HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 500) throw new Error('Pollinations trả ảnh rỗng');
  const fileName = `scene-${slotSafe}.jpg`;
  fs.writeFileSync(path.join(mediaDir, fileName), buf);
  return {
    kind: 'image',
    source: 'ai-pollinations',
    localPath: `./media/${fileName}`,
    prompt: finalPrompt,
    caption: `AI Phác thảo (${style})`,
    license: 'AI Generated (Pollinations)',
    motion: 'ken-burns',
  };
}

// Danh sách slot chuẩn của 1 tập từ timeline
export function buildSceneSlots(timeline) {
  const slots = [
    { slot: 'hook', label: 'Hook', text: timeline.hook.text, t0: timeline.hook.t0, t1: timeline.hook.t1 },
  ];
  for (const c of timeline.cards) {
    slots.push({ slot: `card-${c.index}`, label: `Ý ${c.index}`, text: c.text, t0: c.t0, t1: c.t1 });
  }
  slots.push({ slot: 'quote', label: 'Quote', text: timeline.quote.text, t0: timeline.quote.t0, t1: timeline.quote.t1 });
  slots.push({ slot: 'cta', label: 'Kết', text: timeline.cta.text, t0: timeline.cta.t0, t1: timeline.cta.t1 });
  return slots;
}

// 1-click Tự ghép minh hoạ cho toàn bộ các cảnh của tập theo Combo đã chọn
export async function autoFillEpisodeVisuals({
  baseDir,
  book,
  episode,
  timeline,
  combo = 'auto-smart',
  style = 'ink-watercolor',
  fetchImpl = fetch,
}) {
  const slots = buildSceneSlots(timeline);
  const visuals = { ...(episode.visuals || {}) };
  if (combo === 'custom') return visuals;

  const isHeritagePillar = ['su-viet', 'van-hoa', 'dan-gian'].includes(book.pillarId);
  const usedBuiltIn = new Set();

  // Tải sẵn 1 lô tranh Wikimedia nếu combo cần dùng tranh cổ
  let wmPool = [];
  const needsWm =
    combo === 'wikimedia-heritage' ||
    combo === 'hybrid-woodblock' ||
    (combo === 'auto-smart' && isHeritagePillar);
  if (needsWm) {
    const cat =
      book.pillarId === 'su-viet'
        ? 'Category:Paintings_of_the_Nguyễn_Dynasty'
        : book.pillarId === 'dan-gian' || combo === 'hybrid-woodblock'
          ? 'Category:Dong_Ho_paintings'
          : 'Category:Technique_du_peuple_Annamite';
    try {
      wmPool = await searchWikimedia({ category: cat, limit: 12, fetchImpl });
    } catch {
      wmPool = [];
    }
  }

  let wmCursor = 0;

  for (let i = 0; i < slots.length; i++) {
    const s = slots[i];

    // Quote & CTA ưu tiên phác thảo đóng dấu / bóng đèn nổi bật (trừ khi 100% AI watercolor)
    if ((s.slot === 'quote' || s.slot === 'cta') && combo !== 'ai-watercolor') {
      const sk = pickBuiltInSketch(s.text, book.pillarId, s.slot, usedBuiltIn);
      usedBuiltIn.add(sk.id);
      visuals[s.slot] = await saveSceneVisualAsset({
        baseDir,
        bookId: book.id,
        epId: episode.id,
        slot: s.slot,
        asset: { kind: 'builtin-sketch', svgId: sk.id },
        fetchImpl,
      });
      continue;
    }

    if (combo === 'whiteboard-sketch') {
      let saved = null;
      try {
        const coco = await searchCocoMaterial({ query: s.text, limit: 3, fetchImpl });
        const pick = coco.find((x) => x.svgContent);
        if (pick) {
          saved = await saveSceneVisualAsset({ baseDir, bookId: book.id, epId: episode.id, slot: s.slot, asset: pick, fetchImpl });
        }
      } catch {}
      if (!saved) {
        const sk = pickBuiltInSketch(s.text, book.pillarId, s.slot, usedBuiltIn);
        usedBuiltIn.add(sk.id);
        saved = await saveSceneVisualAsset({ baseDir, bookId: book.id, epId: episode.id, slot: s.slot, asset: { kind: 'builtin-sketch', svgId: sk.id }, fetchImpl });
      }
      visuals[s.slot] = saved;
      continue;
    }

    if (combo === 'wikimedia-heritage' || combo === 'hybrid-woodblock') {
      const pick = wmPool[wmCursor++];
      if (pick) {
        try {
          visuals[s.slot] = await saveSceneVisualAsset({
            baseDir,
            bookId: book.id,
            epId: episode.id,
            slot: s.slot,
            asset: { ...pick, motion: combo === 'hybrid-woodblock' ? 'ink-reveal' : 'ken-burns' },
            fetchImpl,
          });
          continue;
        } catch {}
      }
      const sk = pickBuiltInSketch(s.text, book.pillarId, s.slot, usedBuiltIn);
      usedBuiltIn.add(sk.id);
      visuals[s.slot] = await saveSceneVisualAsset({ baseDir, bookId: book.id, epId: episode.id, slot: s.slot, asset: { kind: 'builtin-sketch', svgId: sk.id }, fetchImpl });
      continue;
    }

    if (combo === 'ai-watercolor') {
      const prompt = buildAiPromptForScene(book, s.text, style);
      try {
        visuals[s.slot] = await generateAiSketchAsset({
          baseDir,
          bookId: book.id,
          epId: episode.id,
          slot: s.slot,
          prompt,
          style,
          seed: 100 + i * 17,
          fetchImpl,
        });
        continue;
      } catch {
        const sk = pickBuiltInSketch(s.text, book.pillarId, s.slot, usedBuiltIn);
        usedBuiltIn.add(sk.id);
        visuals[s.slot] = await saveSceneVisualAsset({ baseDir, bookId: book.id, epId: episode.id, slot: s.slot, asset: { kind: 'builtin-sketch', svgId: sk.id }, fetchImpl });
        continue;
      }
    }

    // Mặc định: auto-smart (Tự phối thông minh: xen kẽ Tranh cổ Wikimedia / Vector vẽ tay tự chạy nét để mỗi cảnh luôn mới mẻ!)
    const useImageThisSlot = isHeritagePillar && (i % 2 === 0) && wmPool[wmCursor];
    if (useImageThisSlot) {
      const pick = wmPool[wmCursor++];
      try {
        visuals[s.slot] = await saveSceneVisualAsset({
          baseDir,
          bookId: book.id,
          epId: episode.id,
          slot: s.slot,
          asset: { ...pick, motion: 'ken-burns' },
          fetchImpl,
        });
        continue;
      } catch {}
    }

    // Cảnh xen kẽ hoặc sách Xử thế / Kinh điển -> Vector vẽ tay tự chạy nét (CocoMaterial -> fallback Built-in Việt hoá)
    if (!isHeritagePillar && i % 2 === 0) {
      try {
        const coco = await searchCocoMaterial({ query: s.text, limit: 3, fetchImpl });
        const pick = coco.find((x) => x.svgContent);
        if (pick) {
          visuals[s.slot] = await saveSceneVisualAsset({ baseDir, bookId: book.id, epId: episode.id, slot: s.slot, asset: pick, fetchImpl });
          continue;
        }
      } catch {}
    }

    const sk = pickBuiltInSketch(s.text, book.pillarId, s.slot, usedBuiltIn);
    usedBuiltIn.add(sk.id);
    visuals[s.slot] = await saveSceneVisualAsset({
      baseDir,
      bookId: book.id,
      epId: episode.id,
      slot: s.slot,
      asset: { kind: 'builtin-sketch', svgId: sk.id },
      fetchImpl,
    });
  }

  return visuals;
}

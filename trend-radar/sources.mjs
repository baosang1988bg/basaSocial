// Printables GraphQL live fetcher + MakerWorld quick-radar presets + Less-Voice scorer.
// Zero-dependency Node >= 20 ESM.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(HERE, 'data');
const CACHE_FILE = path.join(DATA_DIR, 'cache.json');
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

const PRINTABLES_GQL = 'https://api.printables.com/graphql/';
const PRINTABLES_MEDIA = 'https://media.printables.com/';
const BROWSER_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

export const PRINTABLES_ORDERINGS = [
  { id: '-likes_count_7_days', label: '🔥 Hot 7 ngày', short: 'Hot 7 ngày' },
  { id: '-makes_count_7_days', label: '🛠️ Được in nhiều 7 ngày', short: 'In nhiều 7 ngày' },
  { id: '-likes_count_30_days', label: '📈 Hot 30 ngày', short: 'Hot 30 ngày' },
  { id: '-first_publish', label: '✨ Mới đăng', short: 'Mới đăng' },
];

export const PRINTABLES_CATEGORIES = [
  { id: '', label: 'Tất cả' },
  { id: '30', label: 'Đồ chơi & Fidget' },
  { id: '21', label: 'Tiện ích (Gadgets)' },
  { id: '3', label: 'Gia dụng' },
  { id: '50', label: 'Sắp xếp (Organizers)' },
  { id: '1', label: 'Nâng cấp máy in' },
  { id: '136', label: 'Phụ kiện Bambu Lab' },
  { id: '12', label: 'Mẫu Test & Kỹ thuật' },
  { id: '48', label: 'Công cụ & DIY' },
  { id: '65', label: 'Mùa lễ hội' },
];

export const MAKERWORLD_PRESETS = [
  {
    id: 'mw-trending-7d',
    label: '🔥 Trending 7 ngày',
    desc: 'Top mẫu tăng tải nhanh nhất tuần (Bản Quốc tế)',
    url: 'https://makerworld.com/en/3d-models?orderBy=hotScore&designCreateSince=7',
  },
  {
    id: 'mw-fidget',
    label: '🎯 Fidget & ASMR',
    desc: 'Đồ chơi bấm/xoay cực hợp quay 15s không lời',
    url: 'https://makerworld.com/en/search/models?keyword=fidget&orderBy=hotScore&designCreateSince=30',
  },
  {
    id: 'mw-gadgets',
    label: '⚡ Tiện ích & Gia dụng',
    desc: 'Món thực dụng dễ bán cho khách không có máy',
    url: 'https://makerworld.com/en/3d-models/400-household?orderBy=hotScore&designCreateSince=30',
  },
  {
    id: 'mw-print-in-place',
    label: '🧩 Print-in-Place',
    desc: 'In nguyên khối không cần lắp ráp',
    url: 'https://makerworld.com/en/search/models?keyword=print+in+place&orderBy=hotScore&designCreateSince=30',
  },
  {
    id: 'mw-bambu-upgrades',
    label: '🛠️ Nâng cấp & Kỹ thuật',
    desc: 'Test Ironing, Calibration, phụ kiện máy in',
    url: 'https://makerworld.com/en/search/models?keyword=calibration+test&orderBy=hotScore',
  },
  {
    id: 'mw-contests',
    label: '🏆 Cuộc thi Global',
    desc: 'Nguồn ý tưởng độc lạ đi trước trend 2–3 tuần',
    url: 'https://makerworld.com/en/contests',
  },
];

export const MAKERWORLD_CN_PRESETS = [
  {
    id: 'mwcn-trending-7d',
    label: '🔥 Hot 7 ngày (Bản Trung)',
    desc: 'Bảng xếp hạng nóng nhất 7 ngày trên makerworld.com.cn',
    url: 'https://makerworld.com.cn/zh/3d-models?orderBy=hotScore&designCreateSince=7',
  },
  {
    id: 'mwcn-fidget',
    label: '🎯 Xả stress / Fidget (解压)',
    desc: 'Đồ chơi bấm, trượt, xoay ASMR cực đa dạng bản Trung',
    url: 'https://makerworld.com.cn/zh/search/models?keyword=%E8%A7%A3%E5%8E%8B&orderBy=hotScore&designCreateSince=30',
  },
  {
    id: 'mwcn-practical',
    label: '🏠 Gia dụng thực dụng (实用)',
    desc: 'Món tiện ích đời sống ít người VN biết, cực dễ bán',
    url: 'https://makerworld.com.cn/zh/search/models?keyword=%E5%AE%9E%E7%94%A8&orderBy=hotScore&designCreateSince=30',
  },
  {
    id: 'mwcn-pip',
    label: '🧩 In nguyên khối (一体打印)',
    desc: 'Print-in-Place không cần lắp ráp, ít lỗi in',
    url: 'https://makerworld.com.cn/zh/search/models?keyword=%E4%B8%80%E4%BD%93%E6%89%93%E5%8D%B0&orderBy=hotScore&designCreateSince=30',
  },
  {
    id: 'mwcn-nosupport',
    label: '✨ Không cần Support (免支撑)',
    desc: 'In nhanh, sạch đẹp, tiết kiệm nhựa cho người mới',
    url: 'https://makerworld.com.cn/zh/search/models?keyword=%E5%85%8D%E6%94%AF%E6%92%91&orderBy=hotScore&designCreateSince=30',
  },
  {
    id: 'mwcn-street',
    label: '💰 Đồ bán chạy / Bày bán (摆摊)',
    desc: 'Nhóm mẫu giá rẻ, in nhanh, chuyên bán hội chợ & shop online',
    url: 'https://makerworld.com.cn/zh/search/models?keyword=%E6%91%86%E6%91%8A&orderBy=hotScore',
  },
  {
    id: 'mwcn-organizer',
    label: '📦 Sắp xếp bàn (收纳)',
    desc: 'Hộp ngăn kéo, khay để bàn, móc treo cực thẩm mỹ',
    url: 'https://makerworld.com.cn/zh/search/models?keyword=%E6%94%B6%E7%BA%B3&orderBy=hotScore&designCreateSince=30',
  },
  {
    id: 'mwcn-magnet',
    label: '🧲 Gắn nam châm (磁吸)',
    desc: 'Đồ hít tủ lạnh, slider nam châm, giá đỡ cực bắt mắt',
    url: 'https://makerworld.com.cn/zh/search/models?keyword=%E7%A3%81%E5%90%B8&orderBy=hotScore&designCreateSince=30',
  },
  {
    id: 'mwcn-tech',
    label: '🛠️ Test máy & Ironing (熨烫/校准)',
    desc: 'Mẫu test độ mịn, sai số, nâng cấp kỹ thuật in',
    url: 'https://makerworld.com.cn/zh/search/models?keyword=%E6%A0%A1%E5%87%86&orderBy=hotScore',
  },
  {
    id: 'mwcn-contests',
    label: '🏆 Cuộc thi Bản Trung',
    desc: 'Kho mẫu độc quyền bản Trung ít bị trùng idea nhất',
    url: 'https://makerworld.com.cn/zh/contests',
  },
];

const memCache = new Map();

function loadDiskCache() {
  try {
    if (!fs.existsSync(CACHE_FILE)) return {};
    return JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8'));
  } catch {
    return {};
  }
}

function saveDiskCache(obj) {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    // Keep at most 24 cache entries on disk
    const entries = Object.entries(obj)
      .sort((a, b) => (b[1]?.fetchedAt || 0) - (a[1]?.fetchedAt || 0))
      .slice(0, 24);
    fs.writeFileSync(CACHE_FILE, JSON.stringify(Object.fromEntries(entries), null, 2));
  } catch {
    // Non-fatal cache write error
  }
}

function parseLicense(license) {
  const name = license?.name || 'Chưa rõ giấy phép';
  const lower = name.toLowerCase();
  let commercialOk = null;
  if (lower.includes('noncommercial') || lower.includes('non-commercial') || /\bnc\b/.test(lower)) {
    commercialOk = false;
  } else if (
    lower.includes('public domain') ||
    lower.includes('cc0') ||
    lower.includes('bsd') ||
    lower.includes('mit') ||
    lower.includes('gnu') ||
    lower.includes('creative commons')
  ) {
    commercialOk = true;
  }
  return { licenseName: name, commercialOk };
}

function pickBestDuration(gcodes) {
  if (!Array.isArray(gcodes) || gcodes.length === 0) return { durationSec: null, weightGrams: null };
  let minDur = null;
  let minWeight = null;
  for (const g of gcodes) {
    if (typeof g?.printDuration === 'number' && g.printDuration > 0) {
      if (minDur === null || g.printDuration < minDur) minDur = g.printDuration;
    }
    if (typeof g?.weight === 'number' && g.weight > 0) {
      if (minWeight === null || g.weight < minWeight) minWeight = g.weight;
    }
  }
  return { durationSec: minDur, weightGrams: minWeight };
}

export function formatDuration(sec) {
  if (!sec || sec <= 0) return null;
  const mins = Math.round(sec / 60);
  if (mins < 60) return `${mins} phút`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h${String(m).padStart(2, '0')}p` : `${h}h`;
}

export function scoreModelForLessVoice(model) {
  const text = [
    model.name || '',
    model.summary || '',
    ...(model.tags || []),
    model.categoryName || '',
  ]
    .join(' ')
    .toLowerCase();

  let score = 42;
  const highlights = [];

  if (/no\s*supports?|nosupports?|support[\s-]*free|supportless/.test(text)) {
    score += 14;
    highlights.push('Không cần support');
  }
  if (/print[\s-]*in[\s-]*place|printinplace|articulated|flexi/.test(text)) {
    score += 15;
    highlights.push('Print-in-Place');
  }
  if (/fidget|click|clicker|slider|spinner|spiral|vortex|gyro|passthrou|gear|snap|clip|latch|hinge/.test(text)) {
    score += 14;
    highlights.push('Hợp ASMR / chuyển động');
  }
  if (/functional|organizer|holder|opener|cutter|dispenser|kitchen|desk|cable|gadget|tool|jig/.test(text)) {
    score += 10;
    highlights.push('Công dụng rõ 2s');
  }
  if (/calibrat|ironing|tolerance|test|benchmark|upgrade|bambu|nozzle/.test(text)) {
    score += 10;
    highlights.push('Mẹo / Nâng cấp kỹ thuật');
  }

  if (model.durationSec && model.durationSec <= 90 * 60) {
    score += 12;
    highlights.push(`In nhanh (${formatDuration(model.durationSec)})`);
  } else if (model.durationSec && model.durationSec <= 180 * 60) {
    score += 5;
  }

  if (model.commercialOk === true) {
    score += 8;
    highlights.push('Thương mại OK');
  }

  if ((model.likes || 0) >= 300 || (model.downloads || 0) >= 800) {
    score += 8;
  } else if ((model.likes || 0) >= 100 || (model.downloads || 0) >= 250) {
    score += 4;
  }

  const finalScore = Math.max(20, Math.min(99, score));
  return { lessVoiceScore: finalScore, highlights: highlights.slice(0, 4) };
}

function normalizePrintablesItem(raw) {
  const tags = Array.isArray(raw.tags) ? raw.tags.map((t) => t?.name).filter(Boolean) : [];
  const catPath = Array.isArray(raw.category?.path)
    ? raw.category.path.map((c) => c?.name).filter(Boolean)
    : [];
  const categoryName = catPath.join(' › ') || '3D Model';
  const { licenseName, commercialOk } = parseLicense(raw.license);
  const { durationSec, weightGrams } = pickBestDuration(raw.gcodes);

  const base = {
    id: `printables-${raw.id}`,
    rawId: String(raw.id),
    source: 'printables',
    name: raw.name || 'Untitled',
    summary: (raw.summary || '').trim(),
    url: `https://www.printables.com/model/${raw.id}-${raw.slug || ''}`,
    thumbnail: raw.image?.filePath ? `${PRINTABLES_MEDIA}${raw.image.filePath}` : '',
    author: raw.user?.publicUsername || raw.user?.handle || 'Maker',
    likes: Number(raw.likesCount || 0),
    downloads: Number(raw.downloadCount || 0),
    makes: Number(raw.makesCount || 0),
    publishedAt: raw.datePublished || null,
    categoryId: raw.category?.id ? String(raw.category.id) : '',
    categoryName,
    tags: tags.slice(0, 12),
    licenseName,
    commercialOk,
    durationSec,
    durationText: formatDuration(durationSec),
    weightGrams: weightGrams ? Math.round(weightGrams) : null,
  };

  const { lessVoiceScore, highlights } = scoreModelForLessVoice(base);
  return { ...base, lessVoiceScore, highlights };
}

async function graphqlRequest(query, variables = {}) {
  const res = await fetch(PRINTABLES_GQL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': BROWSER_UA,
      Accept: 'application/json',
    },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(15000),
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Printables HTTP ${res.status}: ${text.slice(0, 180)}`);
  }
  const json = JSON.parse(text);
  if (json.errors?.length) {
    throw new Error(`Printables GraphQL error: ${json.errors[0].message}`);
  }
  return json.data;
}

const PRINT_FIELDS = `
  id
  name
  slug
  summary
  likesCount
  downloadCount
  makesCount
  datePublished
  license { id name disallowRemixing }
  category { id path { id name } }
  tags { name }
  gcodes { printDuration weight }
  image { filePath }
  user { publicUsername handle }
`;

export async function fetchPrintablesTrends({
  ordering = '-likes_count_7_days',
  categoryId = '',
  q = '',
  limit = 24,
  cursor = '',
  force = false,
} = {}) {
  const safeLimit = Math.max(6, Math.min(48, Number(limit) || 24));
  const cleanCursor = String(cursor || '').trim();
  const cleanQ = String(q || '').trim();
  const cleanCat = String(categoryId || '').trim();
  const validOrd = PRINTABLES_ORDERINGS.some((o) => o.id === ordering)
    ? ordering
    : '-likes_count_7_days';

  const cacheKey = `printables|${validOrd}|${cleanCat}|${cleanQ}|${safeLimit}|${cleanCursor}`;
  const now = Date.now();

  if (!force) {
    const memHit = memCache.get(cacheKey);
    if (memHit && now - memHit.fetchedAt < CACHE_TTL_MS) {
      return { ...memHit, cached: true };
    }
    const disk = loadDiskCache();
    const diskHit = disk[cacheKey];
    if (diskHit && now - diskHit.fetchedAt < CACHE_TTL_MS) {
      memCache.set(cacheKey, diskHit);
      return { ...diskHit, cached: true };
    }
  }

  let rawItems = [];
  let nextCursor = '';
  if (cleanQ) {
    const query = `
      query SearchPrints($query: String!, $limit: Int!) {
        searchPrints2(query: $query, limit: $limit) {
          items { ${PRINT_FIELDS} }
        }
      }
    `;
    const data = await graphqlRequest(query, {
      query: cleanQ,
      limit: Math.max(safeLimit, 36),
    });
    rawItems = data?.searchPrints2?.items || [];
  } else {
    const argDefs = ['$limit: Int!', '$ordering: String'];
    const argPass = ['limit: $limit', 'ordering: $ordering'];
    const vars = { limit: safeLimit, ordering: validOrd };
    if (cleanCat) {
      argDefs.push('$categoryId: ID');
      argPass.push('categoryId: $categoryId');
      vars.categoryId = cleanCat;
    }
    if (cleanCursor) {
      argDefs.push('$cursor: String');
      argPass.push('cursor: $cursor');
      vars.cursor = cleanCursor;
    }
    const query = `
      query MorePrints(${argDefs.join(', ')}) {
        morePrints(${argPass.join(', ')}) {
          cursor
          items { ${PRINT_FIELDS} }
        }
      }
    `;
    const data = await graphqlRequest(query, vars);
    rawItems = data?.morePrints?.items || [];
    nextCursor = data?.morePrints?.cursor || '';
  }

  const items = rawItems.map(normalizePrintablesItem);
  const payload = {
    source: 'printables',
    ordering: validOrd,
    categoryId: cleanCat,
    query: cleanQ,
    nextCursor,
    fetchedAt: now,
    cached: false,
    items,
  };

  memCache.set(cacheKey, payload);
  const disk = loadDiskCache();
  disk[cacheKey] = payload;
  saveDiskCache(disk);
  return payload;
}

export async function fetchPrintablesContests({ force = false } = {}) {
  const cacheKey = 'printables|contests';
  const now = Date.now();
  if (!force) {
    const hit = memCache.get(cacheKey);
    if (hit && now - hit.fetchedAt < CACHE_TTL_MS * 3) return hit;
  }
  const query = `{ competitions(limit: 6) { id name slug } }`;
  const data = await graphqlRequest(query);
  const items = (data?.competitions || []).map((c) => ({
    id: String(c.id),
    name: c.name,
    url: `https://www.printables.com/contest/${c.id}-${c.slug || ''}`,
  }));
  const payload = { fetchedAt: now, items };
  memCache.set(cacheKey, payload);
  return payload;
}

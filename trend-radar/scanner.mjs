// Multi-signal 3D printing trend scanner & analytics engine for BASA3D Trend Radar.
// Scans Printables (multi-chart GraphQL in 1 call) + Bilibili China 3D trends (via local `bili` CLI)
// + merges any user-imported MakerWorld China snapshots, then computes Opportunity Scores,
// Trend Clusters, license breakdown, and scan-over-scan deltas.
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { formatDuration } from './sources.mjs';

const execFileAsync = promisify(execFile);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(HERE, 'data');
const LATEST_SCAN_FILE = path.join(DATA_DIR, 'scan-latest.json');
const HISTORY_FILE = path.join(DATA_DIR, 'scan-history.json');
const MWCN_IMPORT_FILE = path.join(DATA_DIR, 'mwcn-imported.json');

const PRINTABLES_GQL = 'https://api.printables.com/graphql/';
const PRINTABLES_MEDIA = 'https://media.printables.com/';
const BROWSER_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

export const TREND_CLUSTERS = [
  {
    id: 'fidget',
    label: '🎯 Fidget / Xả stress / ASMR',
    short: 'Fidget & ASMR',
    regex: /fidget|clicker|slider|spinner|spiral|vortex|gyro|passthrou|flexi|articulated|解压|玩具|推牌|指尖|摆件/,
  },
  {
    id: 'organizer',
    label: '📦 Sắp xếp & Desk Setup',
    short: 'Sắp xếp & Desk',
    regex: /organiz|gridfinity|drawer|tray|box|storage|desk|cable|holder|rack|stand|收纳|抽屉|桌面|理线|支架|挂架/,
  },
  {
    id: 'household',
    label: '🏠 Gia dụng thực dụng',
    short: 'Gia dụng',
    regex: /kitchen|bathroom|household|opener|dispenser|toothbrush|hair\s*dryer|bottle|cup|planter|watering|实用|家居|日用|牙刷|牙膏|开瓶|吹风机/,
  },
  {
    id: 'tech',
    label: '🛠️ Nâng cấp máy & Kỹ thuật',
    short: 'Kỹ thuật & Mod',
    regex: /calibrat|ironing|tolerance|nozzle|bambu|ams|poop|filament|spool|upgrade|test\s*model|jig|solder|校准|熨烫|切片|耗材|拓竹|技巧|避坑|精度|填充|强度/,
  },
  {
    id: 'clip',
    label: '📎 Kẹp / Móc / Khớp gài',
    short: 'Kẹp & Móc',
    regex: /\bclip\b|clips|hook|latch|hinge|clamp|mount|bracket|snap|fastener|夹|挂钩|卡扣|旋钮/,
  },
  {
    id: 'business',
    label: '💰 Đồ bán chạy / Quà tặng',
    short: 'Bán chạy / Quà',
    regex: /keychain|wallet|card\s*holder|comb|gift|miniature|earring|jewelry|摆摊|爆款|钥匙扣|卡包|梳子|手办|赚钱|礼物/,
  },
  {
    id: 'magnet',
    label: '🧲 Nam châm / Cơ khí',
    short: 'Nam châm & Cơ khí',
    regex: /magnet|gear|mechanical|spring|mechanism|lock|puzzle|hinge|磁吸|齿轮|弹簧|机械|机关/,
  },
  {
    id: 'seasonal',
    label: '🎄 Lễ hội & Decor',
    short: 'Lễ hội & Decor',
    regex: /christmas|xmas|holiday|winter|lantern|lamp|vase|ornament|tree|decor|santa|snowman|圣诞|灯|花瓶|装饰/,
  },
];

const BILI_QUERIES = [
  { key: 'mw_hot', query: '拓竹 热门 模型', tag: 'MakerWorld TQ', count: 8 },
  { key: 'practical', query: '3D打印 实用好物', tag: 'Gia dụng TQ', count: 8 },
  { key: 'street', query: '3D打印 摆摊 爆款', tag: 'Bán chạy TQ', count: 8 },
  { key: 'tech', query: '3D打印 技巧 避坑', tag: 'Kỹ thuật TQ', count: 8 },
];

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

function ensureDir() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readJsonSafe(file, fallback) {
  try {
    if (!fs.existsSync(file)) return fallback;
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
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

function classifyClusters(text) {
  const lower = String(text || '').toLowerCase();
  const matched = [];
  for (const c of TREND_CLUSTERS) {
    if (c.regex.test(lower)) matched.push(c.id);
  }
  return matched.length ? matched : ['household'];
}

function computePrintablesScore(item) {
  const text = [item.name, item.summary, ...(item.tags || []), item.categoryName].join(' ').toLowerCase();
  const badges = [];

  // 1. Hotness / Velocity (0-30)
  let hotness = 6;
  if (item.likes >= 1000 || item.downloads >= 3000) hotness += 18;
  else if (item.likes >= 400 || item.downloads >= 1200) hotness += 14;
  else if (item.likes >= 150 || item.downloads >= 400) hotness += 10;
  else if (item.likes >= 50 || item.downloads >= 120) hotness += 6;
  if ((item.chartHits?.length || 1) >= 2) {
    hotness += Math.min(8, (item.chartHits.length - 1) * 4);
    badges.push(`Đa bảng (${item.chartHits.length})`);
  }
  hotness = Math.min(30, hotness);

  // 2. Real Print Proof (0-25)
  let proof = 4;
  const makeRatio = item.downloads > 0 ? item.makes / item.downloads : 0;
  if (item.makes >= 50) proof += 16;
  else if (item.makes >= 15) proof += 12;
  else if (item.makes >= 5) proof += 8;
  else if (item.makes >= 1) proof += 4;
  if (makeRatio >= 0.02) proof += 5;
  else if (makeRatio >= 0.008) proof += 3;
  proof = Math.min(25, proof);

  // 3. Less-Voice & Easy Print (0-30)
  let production = 6;
  let easyPrint = false;
  if (/no\s*supports?|nosupports?|support[\s-]*free|supportless/.test(text)) {
    production += 8;
    easyPrint = true;
    badges.push('Không Support');
  }
  if (/print[\s-]*in[\s-]*place|printinplace|articulated|flexi/.test(text)) {
    production += 8;
    easyPrint = true;
    badges.push('Print-in-Place');
  }
  if (/fidget|click|slider|spinner|spiral|vortex|gear|snap|clip|latch|hinge/.test(text)) {
    production += 7;
    badges.push('ASMR / Chuyển động');
  }
  if (/functional|organizer|holder|opener|cutter|dispenser|kitchen|desk|cable|gadget|tool|jig/.test(text)) {
    production += 5;
    badges.push('Công dụng rõ 2s');
  }
  if (item.durationSec && item.durationSec <= 90 * 60) {
    production += 7;
    easyPrint = true;
    badges.push(`In nhanh ${formatDuration(item.durationSec)}`);
  } else if (item.durationSec && item.durationSec <= 180 * 60) {
    production += 3;
  }
  production = Math.min(30, production);

  // 4. License Safety (0-15)
  let licenseScore = 6;
  if (item.commercialOk === true) licenseScore = 15;
  else if (item.commercialOk === false) licenseScore = 4;

  const opportunityScore = Math.max(15, Math.min(99, hotness + proof + production + licenseScore));

  return {
    opportunityScore,
    easyPrint,
    makeRatio: Number((makeRatio * 100).toFixed(2)),
    scoreBreakdown: { hotness, proof, production, license: licenseScore },
    badges: badges.slice(0, 4),
  };
}

function computeBilibiliScore(item) {
  const badges = [];
  if (item.queryTag) badges.push(item.queryTag);

  // 1. Views / Hotness (0-30)
  let hotness = 6;
  if (item.views >= 100000) hotness = 30;
  else if (item.views >= 30000) hotness = 25;
  else if (item.views >= 10000) hotness = 20;
  else if (item.views >= 3000) hotness = 14;
  else if (item.views >= 1000) hotness = 10;

  // 2. Save/Bookmark Proof (0-25)
  let proof = 6;
  const saveRatio = item.likes > 0 ? item.bookmarks / item.likes : 0;
  if (saveRatio >= 1.5) {
    proof = 25;
    badges.push(`Lưu/Like ${saveRatio.toFixed(1)}×`);
  } else if (saveRatio >= 0.8) {
    proof = 20;
    badges.push(`Lưu/Like ${saveRatio.toFixed(1)}×`);
  } else if (item.bookmarks >= 200) {
    proof = 18;
  } else if (item.bookmarks >= 50) {
    proof = 12;
  }

  // 3. Less-Voice / Format relevance (0-30)
  let production = 12;
  const dur = item.videoDurationSec || 0;
  if (dur > 0 && dur <= 95) {
    production += 10;
    badges.push(`Clip ngắn ${item.durationText}`);
  } else if (dur > 0 && dur <= 210) {
    production += 5;
  }
  const title = (item.name || '').toLowerCase();
  if (/拓竹|makerworld|\bmw\b/.test(title)) {
    production += 8;
    badges.push('Nhắc MakerWorld');
  } else if (/摆摊|爆款|实用|好物|解压/.test(title)) {
    production += 6;
  } else if (/熨烫|校准|技巧|避坑|精度|耗材/.test(title)) {
    production += 6;
    badges.push('Kỹ thuật in');
  }
  production = Math.min(30, production);

  // 4. Reference / Inspiration safety (0-15) -> Always treat as reference study (10)
  const licenseScore = 10;

  const opportunityScore = Math.max(20, Math.min(99, hotness + proof + production + licenseScore));
  return {
    opportunityScore,
    easyPrint: dur > 0 && dur <= 120,
    saveRatio: Number(saveRatio.toFixed(2)),
    scoreBreakdown: { hotness, proof, production, license: licenseScore },
    badges: badges.slice(0, 4),
  };
}

async function scanPrintablesMultiSignal() {
  const query = `{
    hot7: morePrints(limit: 24, ordering: "-likes_count_7_days") { items { ${PRINT_FIELDS} } }
    makes7: morePrints(limit: 20, ordering: "-makes_count_7_days") { items { ${PRINT_FIELDS} } }
    fidget: morePrints(limit: 16, ordering: "-likes_count_7_days", categoryId: 30) { items { ${PRINT_FIELDS} } }
    gadgets: morePrints(limit: 16, ordering: "-likes_count_7_days", categoryId: 21) { items { ${PRINT_FIELDS} } }
    household: morePrints(limit: 16, ordering: "-likes_count_7_days", categoryId: 3) { items { ${PRINT_FIELDS} } }
    organizers: morePrints(limit: 12, ordering: "-likes_count_7_days", categoryId: 50) { items { ${PRINT_FIELDS} } }
    bambu: morePrints(limit: 10, ordering: "-likes_count_7_days", categoryId: 136) { items { ${PRINT_FIELDS} } }
    tests: morePrints(limit: 10, ordering: "-likes_count_7_days", categoryId: 12) { items { ${PRINT_FIELDS} } }
  }`;

  const res = await fetch(PRINTABLES_GQL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': BROWSER_UA,
      Accept: 'application/json',
    },
    body: JSON.stringify({ query }),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`Printables scan HTTP ${res.status}`);
  const json = await res.json();
  if (json.errors?.length) throw new Error(`Printables GraphQL: ${json.errors[0].message}`);

  const chartLabels = {
    hot7: 'Hot 7 ngày',
    makes7: 'In nhiều 7 ngày',
    fidget: 'Fidget & Đồ chơi',
    gadgets: 'Gadgets',
    household: 'Gia dụng',
    organizers: 'Organizers',
    bambu: 'Bambu Lab',
    tests: 'Mẫu Test',
  };

  const merged = new Map();
  for (const [alias, label] of Object.entries(chartLabels)) {
    const list = json.data?.[alias]?.items || [];
    for (const raw of list) {
      const id = `printables-${raw.id}`;
      if (merged.has(id)) {
        const existing = merged.get(id);
        if (!existing.chartHits.includes(label)) existing.chartHits.push(label);
        continue;
      }
      const tags = Array.isArray(raw.tags) ? raw.tags.map((t) => t?.name).filter(Boolean) : [];
      const catPath = Array.isArray(raw.category?.path)
        ? raw.category.path.map((c) => c?.name).filter(Boolean)
        : [];
      const categoryName = catPath.join(' › ') || '3D Model';
      const { licenseName, commercialOk } = parseLicense(raw.license);
      const { durationSec, weightGrams } = pickBestDuration(raw.gcodes);

      merged.set(id, {
        id,
        rawId: String(raw.id),
        source: 'printables',
        sourceLabel: 'Printables STL',
        name: raw.name || 'Untitled',
        summary: (raw.summary || '').trim(),
        url: `https://www.printables.com/model/${raw.id}-${raw.slug || ''}`,
        thumbnail: raw.image?.filePath ? `${PRINTABLES_MEDIA}${raw.image.filePath}` : '',
        author: raw.user?.publicUsername || raw.user?.handle || 'Maker',
        likes: Number(raw.likesCount || 0),
        downloads: Number(raw.downloadCount || 0),
        makes: Number(raw.makesCount || 0),
        views: 0,
        bookmarks: 0,
        publishedAt: raw.datePublished || null,
        categoryName,
        tags: tags.slice(0, 12),
        licenseName,
        commercialOk,
        durationSec,
        durationText: formatDuration(durationSec) || '',
        weightGrams: weightGrams ? Math.round(weightGrams) : null,
        chartHits: [label],
      });
    }
  }

  return Array.from(merged.values()).map((it) => {
    const clusters = classifyClusters([it.name, it.summary, ...it.tags, it.categoryName].join(' '));
    const scored = computePrintablesScore(it);
    return { ...it, clusters, ...scored };
  });
}

function findBiliBinary() {
  const candidates = [
    path.join(process.env.HOME || '', '.local', 'bin', 'bili'),
    '/opt/homebrew/bin/bili',
    '/usr/local/bin/bili',
    'bili',
  ];
  for (const c of candidates) {
    if (c === 'bili' || fs.existsSync(c)) return c;
  }
  return null;
}

function getCertEnv() {
  const certCandidates = [
    '/Library/Frameworks/Python.framework/Versions/3.11/lib/python3.11/site-packages/certifi/cacert.pem',
    '/etc/ssl/cert.pem',
  ];
  const cert = certCandidates.find((p) => fs.existsSync(p));
  const env = { ...process.env };
  if (cert) {
    env.SSL_CERT_FILE = cert;
    env.REQUESTS_CA_BUNDLE = cert;
  }
  return env;
}

function parseDurationStr(str) {
  const parts = String(str || '').split(':').map(Number);
  if (parts.some(Number.isNaN)) return 0;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
}

async function fetchBilibiliViewMeta(biliBin, env, bvid) {
  try {
    const { stdout } = await execFileAsync(biliBin, ['video', bvid, '--json'], {
      env,
      timeout: 12000,
    });
    const json = JSON.parse(stdout);
    const v = json?.data?.video;
    if (!v) return null;
    return {
      pic: '',
      desc: (v.description || '').trim(),
      likes: Number(v.stats?.like || 0),
      bookmarks: Number(v.stats?.favorite || 0),
      views: Number(v.stats?.view || 0),
      shares: Number(v.stats?.share || 0),
      pubdate: null,
      durationSec: Number(v.duration_seconds || 0),
    };
  } catch {
    return null;
  }
}

async function scanBilibiliChinaTrends() {
  const biliBin = findBiliBinary();
  if (!biliBin) return { items: [], warning: 'Không tìm thấy bili CLI' };
  const env = getCertEnv();

  const settled = await Promise.allSettled(
    BILI_QUERIES.map(async (q) => {
      const { stdout } = await execFileAsync(
        biliBin,
        ['search', q.query, '--type', 'video', '-n', String(q.count), '--json'],
        { env, timeout: 15000 }
      );
      const parsed = JSON.parse(stdout);
      return { q, rows: Array.isArray(parsed.data) ? parsed.data : [] };
    })
  );

  const byBv = new Map();
  for (const res of settled) {
    if (res.status !== 'fulfilled') continue;
    const { q, rows } = res.value;
    for (const r of rows) {
      const bvid = r.bvid || r.id;
      if (!bvid) continue;
      if (byBv.has(bvid)) {
        const ex = byBv.get(bvid);
        if (!ex.chartHits.includes(q.tag)) ex.chartHits.push(q.tag);
        continue;
      }
      const durSec = parseDurationStr(r.duration);
      byBv.set(bvid, {
        id: `bilibili-${bvid}`,
        rawId: bvid,
        source: 'bilibili',
        sourceLabel: '🇨🇳 Trend TQ (Bilibili)',
        name: String(r.title || '').trim(),
        summary: '',
        url: `https://www.bilibili.com/video/${bvid}`,
        thumbnail: '',
        author: r.author || 'UP主',
        views: Number(r.play || 0),
        likes: 0,
        bookmarks: 0,
        downloads: 0,
        makes: 0,
        publishedAt: null,
        categoryName: q.tag,
        queryTag: q.tag,
        tags: [q.tag, 'Trung Quốc'],
        licenseName: 'Video tham khảo ý tưởng / kỹ thuật',
        commercialOk: null,
        durationSec: null,
        videoDurationSec: durSec,
        durationText: r.duration || '',
        weightGrams: null,
        chartHits: [q.tag],
      });
    }
  }

  // Enrich top 10 highest-view videos via `bili video --json` in 2 batches of 5
  const list = Array.from(byBv.values()).sort((a, b) => b.views - a.views);
  const toEnrich = list.slice(0, 10);
  for (let i = 0; i < toEnrich.length; i += 5) {
    const batch = toEnrich.slice(i, i + 5);
    await Promise.allSettled(
      batch.map(async (item) => {
        const meta = await fetchBilibiliViewMeta(biliBin, env, item.rawId);
        if (!meta) return;
        item.summary = meta.desc.slice(0, 180);
        item.likes = meta.likes;
        item.bookmarks = meta.bookmarks;
        if (meta.views > item.views) item.views = meta.views;
        if (meta.durationSec) item.videoDurationSec = meta.durationSec;
      })
    );
  }

  const items = list.map((it) => {
    const clusters = classifyClusters([it.name, it.summary, it.queryTag].join(' '));
    const scored = computeBilibiliScore(it);
    return { ...it, clusters, ...scored };
  });

  return { items, warning: null };
}

export function loadImportedMwCn() {
  const raw = readJsonSafe(MWCN_IMPORT_FILE, { items: [] });
  return Array.isArray(raw.items) ? raw.items : [];
}

export function importMwCnModels(rawItems) {
  ensureDir();
  const existing = loadImportedMwCn();
  const byUrl = new Map(existing.map((it) => [it.url || it.name, it]));
  let added = 0;

  for (const r of rawItems) {
    const name = String(r.name || '').trim();
    const url = String(r.url || '').trim();
    if (!name && !url) continue;
    const key = url || name;
    const likes = Number(r.likes || 0);
    const downloads = Number(r.downloads || 0);
    const makes = Number(r.makes || 0);
    const base = {
      id: `mwcn-${Buffer.from(key).toString('base64url').slice(0, 16)}`,
      rawId: key,
      source: 'mw-cn',
      sourceLabel: '🇨🇳 MakerWorld CN',
      name: name || url.split('/').pop() || 'MakerWorld CN Model',
      summary: String(r.summary || 'Mẫu nạp từ MakerWorld China (ít đụng hàng)').trim(),
      url: url || 'https://makerworld.com.cn/zh/3d-models',
      thumbnail: String(r.thumbnail || '').trim(),
      author: String(r.author || 'Maker CN').trim(),
      likes,
      downloads,
      makes,
      views: 0,
      bookmarks: Number(r.bookmarks || 0),
      publishedAt: new Date().toISOString(),
      categoryName: 'MakerWorld China',
      tags: Array.isArray(r.tags) ? r.tags : ['MakerWorld CN'],
      licenseName: r.licenseName || 'Kiểm tra trên MakerWorld CN',
      commercialOk: r.commercialOk ?? null,
      durationSec: null,
      durationText: String(r.durationText || '').trim(),
      weightGrams: null,
      chartHits: ['MakerWorld China'],
    };
    const clusters = classifyClusters([base.name, base.summary, ...base.tags].join(' '));
    const scored = computePrintablesScore(base);
    if (!byUrl.has(key)) added += 1;
    byUrl.set(key, { ...base, clusters, ...scored });
  }

  const next = Array.from(byUrl.values());
  fs.writeFileSync(MWCN_IMPORT_FILE, JSON.stringify({ updatedAt: Date.now(), items: next }, null, 2));

  // Also refresh cached latest scan if present so stats update immediately
  const latest = readJsonSafe(LATEST_SCAN_FILE, null);
  if (latest && Array.isArray(latest.items)) {
    const nonMw = latest.items.filter((x) => x.source !== 'mw-cn');
    const combined = [...next, ...nonMw].sort((a, b) => b.opportunityScore - a.opportunityScore);
    const updatedScan = buildAnalyticsPayload(combined, latest.meta, readJsonSafe(HISTORY_FILE, []));
    fs.writeFileSync(LATEST_SCAN_FILE, JSON.stringify(updatedScan, null, 2));
  }

  return { total: next.length, added };
}

function buildAnalyticsPayload(items, meta, history) {
  const prevSnap = history.length >= 2 ? history[history.length - 2] : history[history.length - 1] || null;
  const prevMap = new Map((prevSnap?.itemMetrics || []).map((m) => [m.id, m]));

  // Attach scan-over-scan deltas
  let newItemsCount = 0;
  for (const it of items) {
    const prev = prevMap.get(it.id);
    if (!prev) {
      it.isNewSinceLastScan = Boolean(prevSnap);
      if (prevSnap) newItemsCount += 1;
      it.deltaLikes = 0;
      it.deltaDownloads = 0;
    } else {
      it.isNewSinceLastScan = false;
      it.deltaLikes = Math.max(0, (it.likes || 0) - (prev.likes || 0));
      it.deltaDownloads = Math.max(0, (it.downloads || 0) - (prev.downloads || 0));
    }
  }

  // Cluster analytics
  const clusterStats = TREND_CLUSTERS.map((c) => {
    const group = items.filter((it) => it.clusters?.includes(c.id));
    const prCount = group.filter((it) => it.source === 'printables').length;
    const cnCount = group.filter((it) => it.source === 'bilibili' || it.source === 'mw-cn').length;
    const avgScore = group.length
      ? Math.round(group.reduce((s, it) => s + (it.opportunityScore || 0), 0) / group.length)
      : 0;
    const commercialCount = group.filter((it) => it.commercialOk === true).length;
    return {
      id: c.id,
      label: c.label,
      short: c.short,
      count: group.length,
      prCount,
      cnCount,
      hasChinaWave: cnCount >= 2,
      avgScore,
      commercialCount,
    };
  }).sort((a, b) => b.count - a.count || b.avgScore - a.avgScore);

  const printablesItems = items.filter((i) => i.source === 'printables');
  const bilibiliItems = items.filter((i) => i.source === 'bilibili');
  const mwcnItems = items.filter((i) => i.source === 'mw-cn');

  const highOpp = items.filter((i) => i.opportunityScore >= 75);
  const commercialOkItems = items.filter((i) => i.commercialOk === true);
  const easyPrintItems = items.filter((i) => i.easyPrint);
  const multiChartItems = items.filter((i) => (i.chartHits?.length || 0) >= 2);

  const scoreTiers = {
    sTier: items.filter((i) => i.opportunityScore >= 80).length,
    aTier: items.filter((i) => i.opportunityScore >= 65 && i.opportunityScore < 80).length,
    bTier: items.filter((i) => i.opportunityScore < 65).length,
  };

  const licenseBreakdown = {
    commercialOk: commercialOkItems.length,
    nonCommercial: items.filter((i) => i.commercialOk === false).length,
    referenceOrUnknown: items.filter((i) => i.commercialOk === null).length,
  };

  // Top 5 immediate action picks (mix of top Printables commercial/easy + top CN inspiration)
  const topPicks = [
    ...printablesItems.slice(0, 3),
    ...mwcnItems.slice(0, 1),
    ...bilibiliItems.slice(0, 2),
  ]
    .sort((a, b) => b.opportunityScore - a.opportunityScore)
    .slice(0, 5);

  return {
    scannedAt: meta.scannedAt,
    durationMs: meta.durationMs,
    warnings: meta.warnings || [],
    summary: {
      totalItems: items.length,
      printablesCount: printablesItems.length,
      bilibiliCount: bilibiliItems.length,
      mwcnCount: mwcnItems.length,
      highOpportunityCount: highOpp.length,
      commercialOkCount: commercialOkItems.length,
      easyPrintCount: easyPrintItems.length,
      multiChartCount: multiChartItems.length,
      newSinceLastScan: newItemsCount,
      historyCount: history.length,
    },
    clusters: clusterStats,
    scoreTiers,
    licenseBreakdown,
    topPicks,
    items,
  };
}

export function getLatestScan() {
  return readJsonSafe(LATEST_SCAN_FILE, null);
}

export function getScanHistory() {
  const hist = readJsonSafe(HISTORY_FILE, []);
  return hist.map((h) => ({
    scannedAt: h.scannedAt,
    totalItems: h.totalItems,
    highOpportunityCount: h.highOpportunityCount,
    commercialOkCount: h.commercialOkCount,
    topCluster: h.topCluster,
  }));
}

export async function runFullRadarScan() {
  ensureDir();
  const t0 = Date.now();
  const warnings = [];

  const [prRes, biliRes] = await Promise.allSettled([
    scanPrintablesMultiSignal(),
    scanBilibiliChinaTrends(),
  ]);

  let prItems = [];
  if (prRes.status === 'fulfilled') {
    prItems = prRes.value;
  } else {
    warnings.push(`Printables: ${prRes.reason?.message || 'Lỗi kết nối'}`);
  }

  let biliItems = [];
  if (biliRes.status === 'fulfilled') {
    biliItems = biliRes.value.items || [];
    if (biliRes.value.warning) warnings.push(biliRes.value.warning);
  } else {
    warnings.push(`Bilibili TQ: ${biliRes.reason?.message || 'Lỗi kết nối'}`);
  }

  const mwcnItems = loadImportedMwCn();
  const combined = [...mwcnItems, ...prItems, ...biliItems].sort(
    (a, b) => b.opportunityScore - a.opportunityScore || (b.likes + b.views) - (a.likes + a.views)
  );

  const scannedAt = Date.now();
  const durationMs = scannedAt - t0;

  const history = readJsonSafe(HISTORY_FILE, []);
  const payload = buildAnalyticsPayload(
    combined,
    { scannedAt, durationMs, warnings },
    history
  );

  // Save compact history snapshot (last 20 scans)
  const snapshot = {
    scannedAt,
    totalItems: payload.summary.totalItems,
    highOpportunityCount: payload.summary.highOpportunityCount,
    commercialOkCount: payload.summary.commercialOkCount,
    topCluster: payload.clusters[0]?.short || '',
    itemMetrics: combined.slice(0, 150).map((it) => ({
      id: it.id,
      likes: it.likes || 0,
      downloads: it.downloads || 0,
      views: it.views || 0,
    })),
  };
  history.push(snapshot);
  const trimmedHistory = history.slice(-20);
  fs.writeFileSync(HISTORY_FILE, JSON.stringify(trimmedHistory, null, 2));
  fs.writeFileSync(LATEST_SCAN_FILE, JSON.stringify(payload, null, 2));

  return payload;
}

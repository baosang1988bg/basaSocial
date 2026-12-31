// BASA3D Trend Radar — Local HTTP API & Web UI server.
// Zero-dependency Node >= 20, listens on 127.0.0.1 only.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PRINTABLES_ORDERINGS,
  PRINTABLES_CATEGORIES,
  MAKERWORLD_PRESETS,
  MAKERWORLD_CN_PRESETS,
  fetchPrintablesTrends,
  fetchPrintablesContests,
} from './sources.mjs';
import {
  QUEUE_STATUSES,
  listSaved,
  saveModel,
  updateSaved,
  deleteSaved,
  exportSavedMarkdown,
} from './store.mjs';
import {
  TREND_CLUSTERS,
  runFullRadarScan,
  getLatestScan,
  getScanHistory,
  importMwCnModels,
} from './scanner.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WEB_DIR = path.join(HERE, 'web');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (c) => {
      total += c.length;
      if (total > 1024 * 1024) {
        reject(new Error('Body too large'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function serveStatic(req, res, pathname) {
  const rel = pathname === '/' ? '/index.html' : pathname;
  const full = path.resolve(WEB_DIR, '.' + rel);
  if (!full.startsWith(WEB_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  if (!fs.existsSync(full) || fs.statSync(full).isDirectory()) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  const ext = path.extname(full).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': 'no-store',
  });
  fs.createReadStream(full).pipe(res);
}

export function createServer() {
  return http.createServer(async (req, res) => {
    try {
      const urlObj = new URL(req.url, 'http://127.0.0.1');
      const { pathname, searchParams } = urlObj;

      if (req.method === 'GET' && pathname === '/api/health') {
        return sendJson(res, 200, { ok: true, app: 'basa3d-trend-radar', time: Date.now() });
      }

      if (req.method === 'GET' && pathname === '/api/meta') {
        return sendJson(res, 200, {
          orderings: PRINTABLES_ORDERINGS,
          categories: PRINTABLES_CATEGORIES,
          makerworldPresets: MAKERWORLD_PRESETS,
          makerworldCnPresets: MAKERWORLD_CN_PRESETS,
          queueStatuses: QUEUE_STATUSES,
          clusters: TREND_CLUSTERS.map(({ id, label, short }) => ({ id, label, short })),
        });
      }

      if (req.method === 'GET' && pathname === '/api/scan/latest') {
        let data = getLatestScan();
        if (!data) {
          data = await runFullRadarScan();
        }
        return sendJson(res, 200, data);
      }

      if (req.method === 'POST' && pathname === '/api/scan') {
        const data = await runFullRadarScan();
        return sendJson(res, 200, data);
      }

      if (req.method === 'GET' && pathname === '/api/scan/history') {
        return sendJson(res, 200, { history: getScanHistory() });
      }

      if (req.method === 'POST' && pathname === '/api/import-mwcn') {
        const body = await readJsonBody(req);
        let items = [];
        if (Array.isArray(body.items)) {
          items = body.items;
        } else if (typeof body.text === 'string' && body.text.trim()) {
          const raw = body.text.trim();
          if (raw.startsWith('[') || raw.startsWith('{')) {
            const parsed = JSON.parse(raw);
            items = Array.isArray(parsed) ? parsed : Array.isArray(parsed.items) ? parsed.items : [parsed];
          } else {
            // Parse pasted lines: "Title | URL" or plain MakerWorld URLs
            items = raw
              .split(/\r?\n/)
              .map((line) => line.trim())
              .filter(Boolean)
              .map((line) => {
                const urlMatch = line.match(/https?:\/\/\S+/);
                const url = urlMatch ? urlMatch[0] : '';
                const name = line
                  .replace(url, '')
                  .replace(/^[\-\*\d\.\)\|\s]+/, '')
                  .replace(/[\|\-\s]+$/, '')
                  .trim();
                return { name: name || url, url };
              });
          }
        }
        if (!items.length) return sendJson(res, 400, { error: 'Không có dữ liệu hợp lệ để nạp' });
        const result = importMwCnModels(items);
        return sendJson(res, 200, { ...result, latest: getLatestScan() });
      }

      if (req.method === 'GET' && pathname === '/api/trends') {
        const ordering = searchParams.get('ordering') || '-likes_count_7_days';
        const categoryId = searchParams.get('categoryId') || '';
        const q = searchParams.get('q') || '';
        const limit = Number(searchParams.get('limit') || 24);
        const cursor = searchParams.get('cursor') || '';
        const force = searchParams.get('force') === '1';
        const onlyCommercial = searchParams.get('onlyCommercial') === '1';
        const sortBy = searchParams.get('sortBy') || 'default';

        const data = await fetchPrintablesTrends({ ordering, categoryId, q, limit, cursor, force });
        let items = [...data.items];
        if (onlyCommercial) {
          items = items.filter((it) => it.commercialOk === true);
        }
        if (sortBy === 'lessVoice') {
          items.sort((a, b) => b.lessVoiceScore - a.lessVoiceScore || b.likes - a.likes);
        } else if (sortBy === 'downloads') {
          items.sort((a, b) => b.downloads - a.downloads);
        }

        return sendJson(res, 200, { ...data, items, totalReturned: items.length });
      }

      if (req.method === 'GET' && pathname === '/api/contests') {
        const force = searchParams.get('force') === '1';
        const data = await fetchPrintablesContests({ force });
        return sendJson(res, 200, data);
      }

      if (req.method === 'GET' && pathname === '/api/saved') {
        return sendJson(res, 200, { items: listSaved(), statuses: QUEUE_STATUSES });
      }

      if (req.method === 'GET' && pathname === '/api/saved/export.md') {
        const md = exportSavedMarkdown();
        res.writeHead(200, {
          'Content-Type': 'text/markdown; charset=utf-8',
          'Content-Disposition': 'attachment; filename="basa3d-ke-hoach-in-quay.md"',
        });
        res.end(md);
        return;
      }

      if (req.method === 'POST' && pathname === '/api/saved') {
        const body = await readJsonBody(req);
        const result = saveModel(body);
        return sendJson(res, result.existed ? 200 : 201, result);
      }

      if (pathname.startsWith('/api/saved/')) {
        const id = decodeURIComponent(pathname.slice('/api/saved/'.length));
        if (req.method === 'PATCH') {
          const body = await readJsonBody(req);
          const updated = updateSaved(id, body);
          if (!updated) return sendJson(res, 404, { error: 'Not found' });
          return sendJson(res, 200, { item: updated });
        }
        if (req.method === 'DELETE') {
          const ok = deleteSaved(id);
          if (!ok) return sendJson(res, 404, { error: 'Not found' });
          return sendJson(res, 200, { ok: true });
        }
      }

      if (req.method === 'GET') {
        return serveStatic(req, res, pathname);
      }

      sendJson(res, 405, { error: 'Method not allowed' });
    } catch (err) {
      sendJson(res, 500, { error: err?.message || 'Internal Server Error' });
    }
  });
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const port = Number(process.env.TREND_RADAR_PORT) || 7800;
  const server = createServer();
  server.listen(port, '127.0.0.1', () => {
    console.log(`BASA3D Trend Radar running at http://127.0.0.1:${port}`);
  });
}

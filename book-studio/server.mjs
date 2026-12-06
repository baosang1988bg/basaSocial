// HTTP API + SSE + phục vụ Web UI cho Book Studio (Trích Lục Sách → Video Ngắn).
// Zero-dependency (Node >= 20), chỉ lắng nghe 127.0.0.1.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  bus,
  getBooksDir,
  getOverview,
  getPlan,
  listBooks,
  getBookDetail,
  updateBook,
  saveDossier,
  generateDossierTemplate,
  addEpisode,
  updateEpisode,
  deleteEpisode,
  exportEpisodeToLumReels,
  listEpisodes,
  listUpdates,
  addUpdate,
} from '../books/store.mjs';
import { syncCatalog } from '../scripts/books-sync.mjs';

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
};

function send(res, code, body) {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 5e6) throw new Error('Body quá lớn');
  }
  if (!raw.trim()) return {};
  try {
    return JSON.parse(raw);
  } catch {
    const err = new Error('JSON không hợp lệ');
    err.status = 400;
    throw err;
  }
}

export function createBookStudioServer({ baseDir, syncImpl = syncCatalog } = {}) {
  const dir = () => baseDir || getBooksDir();
  const routes = [];
  const route = (method, pattern, fn) =>
    routes.push({ method, re: new RegExp('^' + pattern.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$'), fn });

  route('GET', '/api/overview', (req, res) => send(res, 200, getOverview(dir())));
  route('GET', '/api/plan', (req, res) => send(res, 200, getPlan(dir())));

  route('GET', '/api/books', (req, res, p, q) => {
    const items = listBooks(
      {
        q: q.get('q') || '',
        pillar: q.get('pillar') || 'all',
        phase: q.get('phase') || 'all',
        status: q.get('status') || 'all',
        rightsTier: q.get('rightsTier') || 'all',
        sort: q.get('sort') || 'priority',
      },
      dir(),
    );
    send(res, 200, { total: items.length, books: items });
  });

  route('GET', '/api/books/:id', (req, res, p) => {
    const detail = getBookDetail(p.id, dir());
    detail ? send(res, 200, detail) : send(res, 404, { error: 'Không tìm thấy sách' });
  });

  route('PATCH', '/api/books/:id', async (req, res, p) => {
    const body = await readBody(req);
    const updated = updateBook(p.id, body, dir());
    updated ? send(res, 200, updated) : send(res, 404, { error: 'Không tìm thấy sách' });
  });

  route('POST', '/api/books/:id/dossier/template', (req, res, p) => {
    const detail = getBookDetail(p.id, dir());
    if (!detail) return send(res, 404, { error: 'Không tìm thấy sách' });
    send(res, 200, { template: generateDossierTemplate(detail) });
  });

  route('PUT', '/api/books/:id/dossier', async (req, res, p) => {
    const body = await readBody(req);
    if (typeof body.content !== 'string') return send(res, 400, { error: 'Thiếu trường content (string)' });
    const updated = saveDossier(p.id, body.content, dir());
    updated ? send(res, 200, updated) : send(res, 404, { error: 'Không tìm thấy sách' });
  });

  route('POST', '/api/books/:id/episodes', async (req, res, p) => {
    const body = await readBody(req);
    try {
      const ep = addEpisode(p.id, body, dir());
      ep ? send(res, 201, ep) : send(res, 404, { error: 'Không tìm thấy sách' });
    } catch (err) {
      send(res, 400, { error: err.message });
    }
  });

  route('PATCH', '/api/books/:id/episodes/:epId', async (req, res, p) => {
    const body = await readBody(req);
    const ep = updateEpisode(p.id, p.epId, body, dir());
    ep ? send(res, 200, ep) : send(res, 404, { error: 'Không tìm thấy tập video' });
  });

  route('DELETE', '/api/books/:id/episodes/:epId', (req, res, p) => {
    const ok = deleteEpisode(p.id, p.epId, dir());
    ok ? send(res, 200, { ok: true }) : send(res, 404, { error: 'Không tìm thấy tập video' });
  });

  route('POST', '/api/books/:id/episodes/:epId/export', (req, res, p) => {
    const result = exportEpisodeToLumReels(p.id, p.epId, dir());
    result ? send(res, 200, result) : send(res, 404, { error: 'Không tìm thấy tập video' });
  });

  route('GET', '/api/episodes', (req, res, p, q) => {
    const items = listEpisodes(
      {
        status: q.get('status') || 'all',
        pillar: q.get('pillar') || 'all',
        q: q.get('q') || '',
      },
      dir(),
    );
    send(res, 200, { total: items.length, episodes: items });
  });

  route('GET', '/api/updates', (req, res) => send(res, 200, { updates: listUpdates(dir()) }));

  route('POST', '/api/updates', async (req, res) => {
    const body = await readBody(req);
    try {
      const item = addUpdate(body, dir());
      send(res, 201, item);
    } catch (err) {
      send(res, 400, { error: err.message });
    }
  });

  route('POST', '/api/catalog/sync', async (req, res) => {
    try {
      const r = await syncImpl({ baseDir: dir() });
      send(res, 200, r);
    } catch (err) {
      send(res, 502, { error: err.message });
    }
  });

  route('GET', '/api/events', (req, res) => {
    res.writeHead(200, {
      'content-type': 'text/event-stream',
      'cache-control': 'no-store',
      connection: 'keep-alive',
    });
    res.write('retry: 2000\n\n');
    const onChange = (payload) => res.write(`event: change\ndata: ${JSON.stringify(payload)}\n\n`);
    bus.on('change', onChange);
    const ping = setInterval(() => res.write(': ping\n\n'), 20000);
    req.on('close', () => {
      clearInterval(ping);
      bus.off('change', onChange);
    });
  });

  function serveStatic(req, res, pathname) {
    if (!fs.existsSync(WEB_DIR)) {
      return send(res, 404, { error: 'Chưa có thư mục book-studio/web' });
    }
    const clean = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    let target = path.normalize(path.join(WEB_DIR, clean));
    if (!target.startsWith(WEB_DIR) || !fs.existsSync(target) || fs.statSync(target).isDirectory()) {
      target = path.join(WEB_DIR, 'index.html');
    }
    if (!fs.existsSync(target)) {
      return send(res, 404, { error: 'Not found' });
    }
    res.writeHead(200, {
      'content-type': MIME[path.extname(target)] || 'application/octet-stream',
      'cache-control': 'no-cache',
    });
    fs.createReadStream(target).pipe(res);
  }

  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    // Chống CSRF từ origin ngoài localhost
    const origin = req.headers.origin;
    if (origin && !/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(origin)) {
      return send(res, 403, { error: 'Origin không được phép' });
    }

    if (url.pathname.startsWith('/api/')) {
      for (const r of routes) {
        if (r.method !== req.method) continue;
        const m = url.pathname.match(r.re);
        if (!m) continue;
        try {
          await r.fn(req, res, m.groups || {}, url.searchParams);
        } catch (err) {
          send(res, err.status || 500, { error: err.message || 'Lỗi máy chủ' });
        }
        return;
      }
      return send(res, 404, { error: 'API không tồn tại' });
    }

    serveStatic(req, res, url.pathname);
  });
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isCli) {
  const port = Number(process.env.BOOK_STUDIO_PORT) || 7799;
  const server = createBookStudioServer();
  server.listen(port, '127.0.0.1', () => {
    console.log(`📚 Book Studio Web UI đang chạy tại http://127.0.0.1:${port}`);
  });
}

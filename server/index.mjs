// HTTP API + SSE + phục vụ Web UI tĩnh. Không phụ thuộc gói ngoài.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { config, APP_DIR } from './config.mjs';
import { bus, listTasks, getTask, getEvents, updateTask, deleteTask, createTask, addEvent, flush } from './store.mjs';
import { submitTask, performAction } from './pipeline.mjs';
import { scanProjects, togglePin } from './projects.mjs';
import { health, autoTuneAgy, worktreeReport, cleanupWorktree } from './health.mjs';

const WEB_DIR = path.join(APP_DIR, 'web');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json' };
const alerts = []; // cảnh báo từ hooks (lỗi liên tiếp, StopFailure)

function send(res, code, body) {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  let s = '';
  for await (const c of req) { s += c; if (s.length > 5e6) throw new Error('Body quá lớn'); }
  return s ? JSON.parse(s) : {};
}

function pushAlert(a) {
  const item = { id: Date.now() + Math.random().toString(16).slice(2, 6), at: new Date().toISOString(), ...a };
  alerts.unshift(item); alerts.length = Math.min(alerts.length, 50);
  bus.emit('alert', item);
  return item;
}

const routes = [];
const route = (method, pattern, fn) => routes.push({ method, re: new RegExp('^' + pattern.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$'), fn });

route('GET', '/api/tasks', (req, res, p, q) => send(res, 200, listTasks({ project: q.get('project') || undefined, cwd: q.get('cwd') || undefined, status: q.get('status') || undefined })));
route('POST', '/api/tasks', async (req, res) => {
  const b = await readBody(req);
  const t = submitTask({ ...b, source: b.source || 'web' }, { autostart: b.autostart !== false });
  send(res, 201, t);
});
route('GET', '/api/tasks/:id', (req, res, p) => {
  const t = getTask(p.id);
  t ? send(res, 200, { task: t, events: getEvents(p.id) }) : send(res, 404, { error: 'not found' });
});
route('PATCH', '/api/tasks/:id', async (req, res, p) => {
  const t = getTask(p.id);
  if (!t) return send(res, 404, { error: 'not found' });
  if (t.busy) return send(res, 409, { error: 'Task đang chạy' });
  const b = await readBody(req);
  const allowed = Object.fromEntries(Object.entries(b).filter(([k]) => ['brief', 'prompt', 'model', 'mode', 'pipeline', 'title'].includes(k)));
  send(res, 200, updateTask(p.id, allowed));
});
route('DELETE', '/api/tasks/:id', (req, res, p) => {
  const t = getTask(p.id);
  if (!t) return send(res, 404, { error: 'not found' });
  if (t.busy) return send(res, 409, { error: 'Task đang chạy' });
  if (t.worktreePath && fs.existsSync(t.worktreePath)) return send(res, 409, { error: 'Task còn worktree. Hãy Abort (dọn worktree) trước khi xoá.' });
  deleteTask(p.id); send(res, 200, { ok: true });
});
route('POST', '/api/tasks/:id/actions', async (req, res, p) => {
  const b = await readBody(req);
  const r = await performAction(p.id, b.action, { notes: b.notes || '', wait: false, deleteBranch: b.deleteBranch !== false });
  send(res, 200, r);
});
route('GET', '/api/tasks/:id/events', (req, res, p) => send(res, 200, getEvents(p.id)));

route('GET', '/api/projects', (req, res) => send(res, 200, scanProjects()));
route('POST', '/api/projects/pin', async (req, res) => { const b = await readBody(req); send(res, 200, togglePin(b.name)); });

route('GET', '/api/health', async (req, res, p, q) => send(res, 200, await health({ deep: q.get('deep') === '1' })));
route('POST', '/api/health/autotune', async (req, res) => send(res, 200, await autoTuneAgy()));
route('GET', '/api/worktrees', async (req, res) => send(res, 200, await worktreeReport()));
route('POST', '/api/worktrees/cleanup', async (req, res) => { const b = await readBody(req); send(res, 200, await cleanupWorktree(b.repo, b.path, b.branch)); });

route('GET', '/api/alerts', (req, res) => send(res, 200, alerts));
// Hook PostToolUseFailure: đã vượt ngưỡng lỗi liên tiếp
route('POST', '/api/hooks/tool-failure', async (req, res) => {
  const b = await readBody(req);
  pushAlert({ kind: 'tool-failure', sessionId: b.session_id, cwd: b.cwd, count: b.count, tool: b.tool_name, error: String(b.error || '').slice(0, 1500) });
  send(res, 200, { ok: true });
});
// Hook StopFailure: Claude dừng vì lỗi API/limit → tạo task chờ "Resume with agy"
route('POST', '/api/hooks/stop-failure', async (req, res) => {
  const b = await readBody(req);
  const cwd = b.cwd && fs.existsSync(b.cwd) ? b.cwd : config.projectsRoot;
  const t = createTask({
    prompt: b.lastPrompt || '(không đọc được prompt cuối từ transcript)',
    context: [`Claude Code dừng do lỗi: ${b.error_type || b.error || 'unknown'}`, b.gitStatus ? `git status lúc dừng:\n${b.gitStatus}` : ''].join('\n\n'),
    cwd, project: path.basename(cwd), source: 'hook', pipeline: 'agy', mode: 'worktree-write',
    title: `[StopFailure] ${(b.lastPrompt || '').split('\n')[0].slice(0, 70)}`,
    flags: { stopFailure: true, sessionId: b.session_id, errorType: b.error_type || b.error || 'unknown' },
  });
  addEvent(t.id, 'hook', 'info', `StopFailure (${t.flags.errorType}) từ session ${b.session_id || '?'} — bấm "Resume with agy" để giao cho Antigravity làm tiếp.`);
  pushAlert({ kind: 'stop-failure', sessionId: b.session_id, cwd, taskId: t.id, error: t.flags.errorType });
  send(res, 200, { ok: true, taskId: t.id });
});

// SSE: task cập nhật + log realtime + cảnh báo
route('GET', '/api/events', (req, res) => {
  res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' });
  res.write('retry: 2000\n\n');
  const w = (type) => (data) => res.write(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`);
  const handlers = { task: w('task'), log: w('log'), alert: w('alert'), 'task-deleted': w('task-deleted') };
  for (const [k, h] of Object.entries(handlers)) bus.on(k, h);
  const ping = setInterval(() => res.write(': ping\n\n'), 20000);
  req.on('close', () => { clearInterval(ping); for (const [k, h] of Object.entries(handlers)) bus.off(k, h); });
});

function serveStatic(req, res, pathname) {
  let f = path.normalize(path.join(WEB_DIR, pathname === '/' ? 'index.html' : pathname));
  if (!f.startsWith(WEB_DIR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(WEB_DIR, 'index.html');
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' });
  fs.createReadStream(f).pipe(res);
}

export function createServer() {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    // Chỉ nhận request từ chính máy này (chống CSRF từ trang web khác)
    const origin = req.headers.origin;
    if (origin && !/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(origin)) return send(res, 403, { error: 'origin bị chặn' });
    if (!url.pathname.startsWith('/api/')) return serveStatic(req, res, url.pathname);
    for (const r of routes) {
      if (r.method !== req.method) continue;
      const m = url.pathname.match(r.re);
      if (!m) continue;
      try { return await r.fn(req, res, m.groups || {}, url.searchParams); } catch (e) { return send(res, 400, { error: e.message }); }
    }
    send(res, 404, { error: 'route not found' });
  });
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(APP_DIR, 'server', 'index.mjs');
if (isMain) {
  const server = createServer();
  server.on('error', (e) => {
    if (e.code === 'EADDRINUSE') { console.error(`Cổng ${config.port} đang bận — có thể orchestrator đã chạy rồi: http://${config.host}:${config.port}`); process.exit(1); }
    throw e;
  });
  server.listen(config.port, config.host, () => console.log(`Claude × agy Orchestrator: http://${config.host}:${config.port}  (projects: ${config.projectsRoot})`));
  const bye = () => { flush(); process.exit(0); };
  process.on('SIGINT', bye); process.on('SIGTERM', bye);
}

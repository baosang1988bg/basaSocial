// Test end-to-end với agent giả: node --test test/
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FAKE = path.join(ROOT, 'test', 'fixtures', 'fake-agent.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'orch-'));
const projects = path.join(tmp, 'AOO');
const repo = path.join(projects, 'demo');
const port = 17000 + Math.floor(Math.random() * 2000);

Object.assign(process.env, {
  // giả lập máy chưa cấu hình git identity
  GIT_CONFIG_GLOBAL: path.join(tmp, 'gitconfig-empty'), GIT_CONFIG_NOSYSTEM: '1',
  ORCH_DATA_DIR: path.join(tmp, 'data'),
  ORCH_PORT: String(port),
  ORCH_PROJECTS_ROOT: projects,
  ORCH_AGY_CMD: JSON.stringify([process.execPath, FAKE, 'agy']),
  ORCH_CLAUDE_CMD: JSON.stringify([process.execPath, FAKE, 'claude']),
});

const g = (cwd, ...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd, encoding: 'utf8' });
let server;
const base = `http://127.0.0.1:${port}`;
const api = async (m, p, b) => { const r = await fetch(base + p, { method: m, headers: { 'content-type': 'application/json' }, body: b && JSON.stringify(b) }); return { status: r.status, body: await r.json() }; };
async function waitIdle(id, ms = 20000) {
  const end = Date.now() + ms;
  for (;;) { const { body } = await api('GET', `/api/tasks/${id}`); if (!body.task.busy) return body.task; if (Date.now() > end) throw new Error('timeout'); await new Promise((r) => setTimeout(r, 200)); }
}

before(async () => {
  fs.mkdirSync(repo, { recursive: true });
  fs.writeFileSync(path.join(repo, 'package.json'), JSON.stringify({ name: 'demo', scripts: { test: 'node -e "process.exit(0)"', lint: 'node -e "process.exit(0)"' } }));
  fs.writeFileSync(path.join(repo, '.gitignore'), 'node_modules/\n');
  fs.mkdirSync(path.join(repo, 'node_modules', 'x'), { recursive: true });
  g(repo, 'init', '-q', '-b', 'main'); g(repo, 'add', '-A'); g(repo, 'commit', '-qm', 'init');
  fs.mkdirSync(path.join(projects, 'notgit'));
  const { createServer } = await import('../server/index.mjs');
  server = createServer();
  await new Promise((r) => server.listen(port, '127.0.0.1', r));
});
after(async () => { server?.close(); (await import('../server/store.mjs')).flush(); fs.rmSync(tmp, { recursive: true, force: true }); });

test('projects scan', async () => {
  const { body } = await api('GET', '/api/projects');
  const names = body.projects.map((p) => p.name);
  assert.ok(names.includes('demo') && names.includes('notgit'));
  assert.equal(body.projects.find((p) => p.name === 'demo').git, true);
});

test('agy pipeline → review → approve_merge', async () => {
  const { body: t0 } = await api('POST', '/api/tasks', { prompt: 'tạo hello.txt', cwd: repo, pipeline: 'agy' });
  const t = await waitIdle(t0.id);
  assert.equal(t.status, 'review', t.lastError);
  assert.equal(t.exitCode, 0);
  assert.equal(t.summary, 'Đã tạo hello.txt', 'đọc được kết quả từ event "result" của agy');
  assert.ok(t.agyDiff.files.some((f) => f.path === 'hello.txt'));
  assert.ok(!t.agyDiff.files.some((f) => f.path.startsWith('node_modules')), 'junction node_modules không được vào diff');
  assert.equal(t.reviewReport.checks.allPassed, true);
  assert.deepEqual(t.reviewReport.checks.results.map((c) => c.name).sort(), ['lint', 'test']);
  assert.ok(fs.existsSync(t.worktreePath));
  const { body: ev } = await api('GET', `/api/tasks/${t.id}/events`);
  assert.ok(ev.some((e) => e.type === 'json') && ev.some((e) => e.type === 'stdout'));

  const { status, body: done } = await api('POST', `/api/tasks/${t.id}/actions`, { action: 'approve_merge' });
  assert.equal(status, 200, JSON.stringify(done));
  assert.equal(done.status, 'done');
  assert.equal(fs.readFileSync(path.join(repo, 'hello.txt'), 'utf8'), 'hello from agy\n');
  assert.ok(!fs.existsSync(t.worktreePath));
  assert.ok(fs.existsSync(path.join(repo, 'node_modules', 'x')), 'node_modules thật còn nguyên');
  assert.ok(!g(repo, 'branch').includes(`agy/${t.id}`));
});

test('auto pipeline: Claude plan → agy → Claude review & edit', async () => {
  const { body: t0 } = await api('POST', '/api/tasks', { prompt: 'làm gì đó', cwd: repo, pipeline: 'auto' });
  const t = await waitIdle(t0.id);
  assert.equal(t.status, 'review', t.lastError);
  assert.match(t.brief, /hello\.txt/);
  assert.equal(t.reviewReport.claude.verdict, 'approve');
  assert.match(t.finalDiff.diff, /reviewed by claude/);
  assert.doesNotMatch(t.agyDiff.diff, /reviewed by claude/);
  await api('POST', `/api/tasks/${t.id}/actions`, { action: 'abort' });
  const { body } = await api('GET', `/api/tasks/${t.id}`);
  assert.equal(body.task.flags.aborted, true);
  assert.ok(!fs.existsSync(t.worktreePath));
});

test('rework + claude_fix actions', async () => {
  const { body: t0 } = await api('POST', '/api/tasks', { prompt: 'x', cwd: repo });
  let t = await waitIdle(t0.id);
  await api('POST', `/api/tasks/${t.id}/actions`, { action: 'rework', notes: 'thêm nữa' });
  t = await waitIdle(t.id);
  assert.equal(t.round, 2);
  assert.match(t.finalDiff.diff, /rework done/);
  await api('POST', `/api/tasks/${t.id}/actions`, { action: 'claude_fix' });
  t = await waitIdle(t.id);
  assert.match(t.finalDiff.diff, /reviewed by claude/);
  await api('POST', `/api/tasks/${t.id}/actions`, { action: 'abort' });
});

test('read-only mode không tạo worktree; repo không phải git bị chặn khi write', async () => {
  const { body: r } = await api('POST', '/api/tasks', { prompt: 'research', cwd: repo, mode: 'read-only' });
  const t = await waitIdle(r.id);
  assert.equal(t.worktreePath, null);
  assert.equal(t.status, 'done', 'read-only thành công → tự Xong');
  assert.equal(t.flags.readOnlyViolation, true, 'phát hiện agent sửa file khi read-only');
  g(repo, 'checkout', '--', 'hello.txt');
  const { body: w } = await api('POST', '/api/tasks', { prompt: 'x', cwd: path.join(projects, 'notgit') });
  const t2 = await waitIdle(w.id);
  assert.match(t2.lastError, /git repo/);
});

test('hook stop-failure tạo task chờ Resume with agy', async () => {
  const { body } = await api('POST', '/api/hooks/stop-failure', { session_id: 's1', cwd: repo, error_type: 'rate_limit', lastPrompt: 'sửa bug login' });
  const { body: d } = await api('GET', `/api/tasks/${body.taskId}`);
  assert.equal(d.task.status, 'inbox');
  assert.equal(d.task.flags.stopFailure, true);
  await api('POST', `/api/tasks/${body.taskId}/actions`, { action: 'resume_with_agy' });
  const t = await waitIdle(body.taskId);
  assert.equal(t.status, 'review');
  await api('POST', `/api/tasks/${t.id}/actions`, { action: 'abort' });
});

test('chặn request từ origin lạ', async () => {
  const r = await fetch(base + '/api/tasks', { headers: { origin: 'https://evil.example' } });
  assert.equal(r.status, 403);
});

test('MCP stdio: initialize → tools/list → delegate_to_agy → approve_merge', async () => {
  const mcp = spawn(process.execPath, [path.join(ROOT, 'server', 'mcp.mjs')], { cwd: repo, env: { ...process.env, CLAUDE_PROJECT_DIR: repo } });
  let buf = '';
  const pending = new Map();
  mcp.stdout.on('data', (d) => {
    buf += d; let i;
    while ((i = buf.indexOf('\n')) >= 0) { const m = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1); pending.get(m.id)?.(m); }
  });
  let n = 0;
  const call = (method, params) => new Promise((res) => { const id = ++n; pending.set(id, res); mcp.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'); });
  try {
    const init = await call('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } });
    assert.equal(init.result.serverInfo.name, 'claude-agy-orchestrator');
    mcp.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
    const tl = await call('tools/list', {});
    assert.deepEqual(tl.result.tools.map((t) => t.name), ['delegate_to_agy', 'get_orchestrator_task', 'review_and_merge_agy_task', 'list_orchestrator_tasks']);
    const d = await call('tools/call', { name: 'delegate_to_agy', arguments: { task: 'tạo file mcp', wait_seconds: 20 } });
    const text = d.result.content[0].text;
    assert.ok(!d.result.isError, text);
    assert.match(text, /status: review/);
    assert.match(text, /hello\.txt/);
    assert.match(text, /PASS test/);
    const id = text.match(/taskId: (\S+)/)[1];
    const list = await call('tools/call', { name: 'list_orchestrator_tasks', arguments: {} });
    assert.match(list.result.content[0].text, new RegExp(id));
    const m = await call('tools/call', { name: 'review_and_merge_agy_task', arguments: { taskId: id, action: 'approve_merge', reviewNotes: 'ok' } });
    assert.match(m.result.content[0].text, /status: done/, m.result.content[0].text);
    const { body } = await api('GET', `/api/tasks/${id}`);
    assert.equal(body.task.source, 'ide');
    assert.equal(body.task.flags.merged, true);
  } finally { mcp.kill(); }
});

test('không tìm thấy agent → báo lỗi rõ, không chuyển sang review', async () => {
  const { config } = await import('../server/config.mjs');
  const saved = config.agy.command;
  config.agy.command = ['agy-khong-ton-tai-xyz'];
  try {
    const { body } = await api('POST', '/api/tasks', { prompt: 'x', cwd: repo });
    const t = await waitIdle(body.id);
    assert.equal(t.status, 'executing');
    assert.match(t.lastError, /Không tìm thấy lệnh "agy-khong-ton-tai-xyz"/);
    await api('POST', `/api/tasks/${t.id}/actions`, { action: 'abort' });
  } finally { config.agy.command = saved; }
});

test('project làm clip: link asset vào worktree, merge khi repo chính đang sửa dở, chép video về', async () => {
  const clip = path.join(projects, 'clipdemo');
  fs.mkdirSync(path.join(clip, 'assets'), { recursive: true });
  fs.writeFileSync(path.join(clip, '.gitignore'), 'projects/*/output/\n');
  fs.writeFileSync(path.join(clip, 'notes.md'), 'v1\n');
  fs.writeFileSync(path.join(clip, '.agy-orchestrator.json'), JSON.stringify({ link: ['assets'], copyBack: ['projects/*/output'], exclude: ['*.mp4'], checks: {} }));
  g(clip, 'init', '-q', '-b', 'main'); g(clip, 'add', '-A'); g(clip, 'commit', '-qm', 'init');
  fs.writeFileSync(path.join(clip, 'assets', 'logo.txt'), 'LOGO'); // asset KHÔNG nằm trong git
  const { body: t0 } = await api('POST', '/api/tasks', { prompt: 'MEDIA làm clip p1', cwd: clip });
  const t = await waitIdle(t0.id);
  assert.equal(t.status, 'review', t.lastError);
  const paths = t.agyDiff.files.map((f) => f.path);
  assert.ok(paths.includes('projects/p1/script.md'));
  assert.ok(!paths.some((p) => p.startsWith('assets') || p.endsWith('.mp4')), 'link/media không vào git: ' + paths);
  assert.match(t.agyDiff.diff, /asset: LOGO/, 'agent đọc được asset mượn từ repo chính');

  fs.writeFileSync(path.join(clip, 'notes.md'), 'v2 đang sửa dở\n'); // repo chính đang dở việc khác
  const { status, body: done } = await api('POST', `/api/tasks/${t.id}/actions`, { action: 'approve_merge' });
  assert.equal(status, 200, JSON.stringify(done));
  assert.equal(done.flags.merged, true);
  assert.deepEqual(done.flags.copiedBack, ['projects/p1/output']);
  assert.equal(fs.readFileSync(path.join(clip, 'projects/p1/output/final.mp4'), 'utf8'), 'FAKE-MP4');
  assert.ok(fs.existsSync(path.join(clip, 'projects/p1/script.md')));
  assert.equal(fs.readFileSync(path.join(clip, 'notes.md'), 'utf8'), 'v2 đang sửa dở\n', 'thay đổi dở được trả lại (autostash)');
  assert.equal(g(clip, 'stash', 'list').trim(), '', 'không để lại stash');
  assert.equal(fs.readFileSync(path.join(clip, 'assets', 'logo.txt'), 'utf8'), 'LOGO', 'asset thật còn nguyên');
  const { body: pj } = await api('GET', '/api/projects');
  assert.equal(pj.projects.find((p) => p.name === 'clipdemo').stashes, 0);

  // Sửa dở ĐÚNG file mà task thay đổi → dừng, báo rõ file trùng
  const { body: t1 } = await api('POST', '/api/tasks', { prompt: 'MEDIA lần 2', cwd: clip });
  await waitIdle(t1.id);
  g(clip, 'commit', '-qam', 'notes v2');
  fs.writeFileSync(path.join(clip, 'projects/p1/script.md'), 'sửa tay\n');
  const r2 = await api('POST', `/api/tasks/${t1.id}/actions`, { action: 'approve_merge' });
  assert.equal(r2.status, 400);
  assert.match(r2.body.error, /projects\/p1\/script\.md/);
  g(clip, 'checkout', '--', 'projects/p1/script.md');
  await api('POST', `/api/tasks/${t1.id}/actions`, { action: 'abort' });
});

test('install.mjs không phụ thuộc tên thư mục; cài lại không nhân đôi hook; gỡ sạch', () => {
  const cc = path.join(tmp, 'claude-cfg');
  fs.mkdirSync(cc, { recursive: true });
  const orig = { env: { A: '1' }, hooks: { PreToolUse: [{ hooks: [{ type: 'command', command: 'rtk hook' }] }] } };
  fs.writeFileSync(path.join(cc, 'settings.json'), JSON.stringify(orig));
  const other = path.join(tmp, 'BaSaSocial'); // bản sao với tên thư mục khác
  fs.cpSync(ROOT, other, { recursive: true, filter: (s) => !s.includes(`${path.sep}.git`) });
  const inst = (...a) => execFileSync(process.execPath, [path.join(other, 'scripts', 'install.mjs'), '--skip-mcp', ...a], { env: { ...process.env, CLAUDE_CONFIG_DIR: cc }, encoding: 'utf8' });
  inst(); inst();
  const s = JSON.parse(fs.readFileSync(path.join(cc, 'settings.json'), 'utf8'));
  assert.equal(s.hooks.PostToolUseFailure.length, 1);
  assert.equal(s.hooks.StopFailure.length, 1);
  assert.match(s.hooks.StopFailure[0].hooks[0].command, /BaSaSocial\/hooks\/stop-failure\.mjs/);
  inst('--uninstall');
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(cc, 'settings.json'), 'utf8')), orig);
});

test('khởi động lại server: task đang chạy dở không bị kẹt "busy"', () => {
  const d = path.join(tmp, 'data-restart');
  fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, 'tasks.json'), JSON.stringify([{ id: 'x1', busy: true, running: true, updatedAt: 'z' }]));
  const out = execFileSync(process.execPath, ['--input-type=module', '-e', `const s = await import(${JSON.stringify(new URL('../server/store.mjs', import.meta.url).href)}); const t = s.getTask('x1'); console.log(JSON.stringify([t.busy, t.running]));`], { env: { ...process.env, ORCH_DATA_DIR: d }, encoding: 'utf8' });
  assert.deepEqual(JSON.parse(out), [false, false]);
});

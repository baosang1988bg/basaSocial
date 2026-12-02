#!/usr/bin/env node
// Audit môi trường: node/git/claude/agy, cờ agy, MCP, cấu hình ~/.claude hiện có.
//   node scripts/doctor.mjs          kiểm tra nhanh
//   node scripts/doctor.mjs --tune   tự chỉnh args agy theo `agy --help`
//   node scripts/doctor.mjs --smoke  chạy thử agy -p thật (cần đã đăng nhập Google)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { health, autoTuneAgy } from '../server/health.mjs';
import { runAgent } from '../server/runner.mjs';
import { config } from '../server/config.mjs';
import { getEvents, createTask, deleteTask } from '../server/store.mjs';

const ok = (b) => (b ? '✔' : '✘');
const h = await health({ deep: true });
console.log(`OS        : ${os.platform()} ${os.release()} (${os.arch()})`);
console.log(`node      : ${ok(true)} ${h.node.out}`);
console.log(`git       : ${ok(h.git.ok)} ${h.git.out}`);
console.log(`claude    : ${ok(h.claude.ok)} ${h.claude.out}  [${h.claude.bin}]`);
console.log(`agy       : ${ok(h.agy.ok)} ${h.agy.out}  [${h.agy.bin}]`);
if (!h.agy.ok) {
  console.log(`\n→ Chưa có agy. Cài (PowerShell):  irm https://antigravity.google/cli/install.ps1 | iex
  macOS/Linux:  curl -fsSL https://antigravity.google/cli/install.sh | bash
  Sau đó chạy "agy" một lần trong terminal để đăng nhập Google OAuth.`);
}
console.log(`agy flags : ${Object.entries(h.agyFlags).map(([k, v]) => `${k}=${v ? 'có' : 'không'}`).join(' · ')}`);
console.log(`agy args  : ${JSON.stringify(config.agy.args)} + write ${JSON.stringify(config.agy.writeArgs)}`);
console.log(`MCP       : ${h.mcp.checked ? ok(h.mcp.registered) + (h.mcp.registered ? ' đã đăng ký' : ' chưa đăng ký → npm run install:claude') : 'không kiểm tra được (thiếu claude CLI)'}`);

const cdir = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
try {
  const s = JSON.parse(fs.readFileSync(path.join(cdir, 'settings.json'), 'utf8'));
  const hooks = Object.entries(s.hooks || {}).map(([k, v]) => `${k}(${v.reduce((n, g) => n + (g.hooks?.length || 0), 0)})`);
  console.log(`settings  : hooks ${hooks.join(', ') || '—'} · keys: ${Object.keys(s).join(', ')}`);
} catch (e) { console.log(`settings  : ${fs.existsSync(path.join(cdir, 'settings.json')) ? '✘ lỗi JSON: ' + e.message : 'chưa có'}`); }
try {
  const md = fs.readFileSync(path.join(cdir, 'CLAUDE.md'), 'utf8');
  console.log(`CLAUDE.md : ${md.split('\n').length} dòng · imports: ${(md.match(/^@\S+/gm) || []).join(', ') || '—'} · khối orchestrator: ${md.includes('agy-orchestrator:start') ? 'có' : 'chưa'}`);
} catch { console.log('CLAUDE.md : chưa có'); }
console.log(`skill     : ${fs.existsSync(path.join(cdir, 'skills', 'antigravity-agents', 'SKILL.md')) ? 'đã cài' : 'chưa cài'}`);

if (process.argv.includes('--tune')) {
  const r = await autoTuneAgy();
  console.log('\nĐã chỉnh args agy →', JSON.stringify(r.applied));
}

if (process.argv.includes('--smoke')) {
  if (!h.agy.ok) process.exit(1);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-smoke-'));
  const t = createTask({ prompt: 'smoke', cwd: dir, title: '[doctor] smoke test agy' });
  console.log(`\nChạy thử: agy -p trong ${dir} (tối đa ${config.agy.timeoutMinutes} phút)...`);
  const r = await runAgent(t.id, 'agy', { prompt: 'Reply with exactly the text AGY_OK and nothing else. Do not create or modify any files.', cwd: dir, mode: 'read-only' });
  const ev = getEvents(t.id);
  const jsonLines = ev.filter((e) => e.type === 'json').length;
  console.log(`exit=${r.exitCode} · dòng stream-json=${jsonLines} · dòng text=${ev.filter((e) => e.type === 'stdout').length}`);
  console.log(`output: ${(r.summary || '').slice(0, 500)}`);
  const stderr = ev.filter((e) => e.type === 'stderr').map((e) => e.payload).join('\n');
  if (stderr) console.log(`stderr: ${stderr.slice(0, 1500)}`);
  console.log(/AGY_OK/.test(r.summary) ? '✔ agy -p hoạt động' : '✘ agy chưa trả đúng — xem stderr (có thể chưa đăng nhập: chạy "agy" một lần)');
  deleteTask(t.id);
  process.exitCode = /AGY_OK/.test(r.summary) ? 0 : 1;
}

#!/usr/bin/env node
// Fallback khi Claude dừng do lỗi API/limit: đọc ~/.claude-agy/last-failure.json và giao cho agy làm tiếp.
// Dùng: npm run resume            (giao cho agy qua orchestrator, theo dõi trên Web UI)
//       npm run resume -- --show  (chỉ in thông tin lần lỗi gần nhất)
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { DATA_DIR, APP_DIR, baseUrl } from '../server/config.mjs';

const f = path.join(DATA_DIR, 'last-failure.json');
if (!fs.existsSync(f)) { console.log('Chưa có lần StopFailure nào được ghi lại.'); process.exit(0); }
const rec = JSON.parse(fs.readFileSync(f, 'utf8'));
console.log(`Lần lỗi: ${rec.at} · ${rec.error_type}\ncwd: ${rec.cwd}\nPrompt cuối:\n${rec.lastPrompt || '(trống)'}\n`);
if (process.argv.includes('--show')) process.exit(0);
if (!rec.lastPrompt) { console.error('Không có prompt để giao tiếp. Tạo task thủ công trên Web UI.'); process.exit(1); }

const api = async (m, p, b) => {
  const r = await fetch(baseUrl() + p, { method: m, headers: { 'content-type': 'application/json' }, body: b && JSON.stringify(b) });
  const j = await r.json(); if (!r.ok) throw new Error(j.error); return j;
};
try { await api('GET', '/api/alerts'); } catch {
  spawn(process.execPath, [path.join(APP_DIR, 'server', 'index.mjs')], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
  for (let i = 0; i < 40; i++) { await new Promise((r) => setTimeout(r, 250)); try { await api('GET', '/api/alerts'); break; } catch { /* chờ */ } }
}
const { taskId } = await api('POST', '/api/hooks/stop-failure', rec);
await api('POST', `/api/tasks/${taskId}/actions`, { action: 'resume_with_agy' });
console.log(`Đã giao cho agy. Theo dõi: ${baseUrl()}/#task=${taskId}`);

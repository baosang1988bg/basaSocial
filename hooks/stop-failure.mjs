#!/usr/bin/env node
// Hook StopFailure: Claude dừng vì lỗi API / rate limit / hết quota.
// Lưu prompt cuối + git status → ~/.claude-agy/last-failure.json và tạo task "Resume with agy" trên Web UI.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { DATA_DIR, baseUrl } from '../server/config.mjs';

function lastUserPrompt(transcriptPath) {
  try {
    const lines = fs.readFileSync(transcriptPath, 'utf8').trim().split('\n');
    for (let i = lines.length - 1; i >= 0; i--) {
      let o; try { o = JSON.parse(lines[i]); } catch { continue; }
      if (o.type !== 'user' || o.isMeta) continue;
      const c = o.message?.content;
      if (typeof c === 'string' && c.trim() && !c.startsWith('<')) return c;
      if (Array.isArray(c)) {
        const txt = c.filter((x) => x.type === 'text').map((x) => x.text).join('\n').trim();
        if (txt && !txt.startsWith('<')) return txt;
      }
    }
  } catch { /* không đọc được transcript */ }
  return '';
}

async function main() {
  let raw = '';
  for await (const c of process.stdin) raw += c;
  const ev = JSON.parse(raw || '{}');
  let gitStatus = '';
  try { gitStatus = execFileSync('git', ['status', '--short', '--branch'], { cwd: ev.cwd, encoding: 'utf8', timeout: 4000, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] }).slice(0, 4000); } catch { /* không phải repo */ }
  const record = {
    at: new Date().toISOString(),
    session_id: ev.session_id,
    cwd: ev.cwd,
    transcript_path: ev.transcript_path,
    error_type: ev.error_type || ev.error?.type || ev.matcher || (typeof ev.error === 'string' ? ev.error : 'unknown'),
    error: ev.error ?? null,
    lastPrompt: lastUserPrompt(ev.transcript_path),
    gitStatus,
  };
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(path.join(DATA_DIR, 'last-failure.json'), JSON.stringify(record, null, 2));
  await fetch(baseUrl() + '/api/hooks/stop-failure', {
    method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(1500), body: JSON.stringify(record),
  }).catch(() => { /* backend tắt → dùng: npm run resume */ });
}

main().catch(() => {});

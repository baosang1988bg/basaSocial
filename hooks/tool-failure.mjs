#!/usr/bin/env node
// Hook PostToolUseFailure: đếm lỗi tool trong session; vượt ngưỡng → nhắc Claude chuyển phần việc kẹt sang agy.
// Không bao giờ làm hỏng phiên Claude: mọi lỗi đều nuốt, luôn exit 0.
import fs from 'node:fs';
import path from 'node:path';
import { config, DATA_DIR, baseUrl } from '../server/config.mjs';

async function main() {
  let raw = '';
  for await (const c of process.stdin) raw += c;
  const ev = JSON.parse(raw || '{}');
  const tool = ev.tool_name || '';
  if (tool.startsWith('mcp__claude-agy-orchestrator__')) return; // tránh vòng lặp

  const dir = path.join(DATA_DIR, 'hook-state');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${String(ev.session_id || 'unknown').replace(/[^\w-]/g, '_')}.json`);
  let st = { failures: [] };
  try { st = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* mới */ }

  const now = Date.now();
  const windowMs = (config.failureWindowMinutes || 15) * 60000;
  const err = typeof ev.error === 'string' ? ev.error : JSON.stringify(ev.error ?? ev.tool_response ?? '');
  st.failures = st.failures.filter((f) => now - f.at < windowMs);
  st.failures.push({ at: now, tool, error: err.slice(0, 500) });

  const threshold = config.failureThreshold || 3;
  if (st.failures.length >= threshold) {
    const recent = st.failures.slice(-threshold);
    st.failures = []; // reset để không nhắc liên tục
    fs.writeFileSync(file, JSON.stringify(st));
    const ctx = [
      `[agy-orchestrator] ${threshold} lần gọi tool thất bại trong ${config.failureWindowMinutes || 15} phút gần đây của phiên này:`,
      ...recent.map((f) => `- ${f.tool}: ${f.error.replace(/\s+/g, ' ').slice(0, 200)}`),
      'Theo quy tắc auto-handoff trong CLAUDE.md: nếu vẫn kẹt cùng một vấn đề, phần việc này đủ điều kiện giao cho Antigravity qua MCP tool delegate_to_agy (brief tự đủ, đưa các lỗi trên vào context), sau đó Claude review kết quả trước khi merge.',
    ].join('\n');
    process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUseFailure', additionalContext: ctx } }));
    await fetch(baseUrl() + '/api/hooks/tool-failure', {
      method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(800),
      body: JSON.stringify({ session_id: ev.session_id, cwd: ev.cwd, tool_name: tool, count: threshold, error: recent.map((f) => `${f.tool}: ${f.error}`).join('\n') }),
    }).catch(() => {});
    return;
  }
  fs.writeFileSync(file, JSON.stringify(st));
}

main().catch(() => {});

#!/usr/bin/env node
// MCP server (stdio, JSON-RPC 2.0) cho Claude Code. Gọi sang backend HTTP để mọi task hiện chung trên Web UI.
// Backend chưa chạy → tự khởi động ngầm.
import { spawn } from 'node:child_process';
import path from 'node:path';
import readline from 'node:readline';
import { APP_DIR, baseUrl } from './config.mjs';

const SERVER_INFO = { name: 'claude-agy-orchestrator', version: '0.1.0' };
const DEFAULT_WAIT = 300; // giây; quá hạn → trả taskId để Claude gọi get_orchestrator_task tiếp
const MAX_DIFF = 40000;

const TOOLS = [
  {
    name: 'delegate_to_agy',
    description: 'Giao một task cho Google Antigravity (agy/Gemini) chạy headless. mode="worktree-write" chạy trong git worktree cô lập (branch agy/<taskId>) — an toàn với code đang sửa; mode="read-only" để research/review/phân tích. Trả về summary, worktreePath, branch, gitDiff, exitCode và kết quả typecheck/lint/test. SAU KHI NHẬN KẾT QUẢ BẮT BUỘC REVIEW (đọc diff, chạy test, sửa lỗi nhỏ trong worktreePath) rồi gọi review_and_merge_agy_task. Brief phải tự đủ: agy không thấy hội thoại này.',
    inputSchema: {
      type: 'object',
      properties: {
        task: { type: 'string', description: 'Brief tự đủ: mục tiêu, file liên quan, bước làm, ràng buộc, tiêu chí hoàn thành.' },
        cwd: { type: 'string', description: 'Thư mục project (mặc định: project hiện tại của Claude Code).' },
        mode: { type: 'string', enum: ['read-only', 'worktree-write'], default: 'worktree-write' },
        model: { type: 'string', description: 'Model cho agy (tuỳ chọn).' },
        context: { type: 'string', description: 'Ngữ cảnh thêm: lỗi đã gặp, những gì đã thử, log...' },
        wait_seconds: { type: 'number', description: `Chờ tối đa bao lâu (mặc định ${DEFAULT_WAIT}). Hết giờ → trả taskId để theo dõi.` },
      },
      required: ['task'],
    },
  },
  {
    name: 'get_orchestrator_task',
    description: 'Xem trạng thái/kết quả 1 task (có thể chờ thêm tới khi xong). Dùng khi delegate_to_agy trả về "still running".',
    inputSchema: { type: 'object', properties: { taskId: { type: 'string' }, wait_seconds: { type: 'number', default: 0 }, include_diff: { type: 'boolean', default: true } }, required: ['taskId'] },
  },
  {
    name: 'review_and_merge_agy_task',
    description: 'Ghi kết quả review của Claude cho task agy. approve_merge: commit worktree + merge branch agy/<taskId> vào branch hiện tại của repo chính + dọn worktree (chỉ dùng khi diff đã đọc và test đã pass). request_rework: gửi reviewNotes để agy làm lại trên cùng worktree (chờ kết quả mới). abort: huỷ task và xoá worktree.',
    inputSchema: {
      type: 'object',
      properties: {
        taskId: { type: 'string' },
        action: { type: 'string', enum: ['approve_merge', 'request_rework', 'abort'] },
        reviewNotes: { type: 'string', description: 'Nhận xét review / những gì Claude đã tự sửa / yêu cầu làm lại.' },
        wait_seconds: { type: 'number' },
      },
      required: ['taskId', 'action'],
    },
  },
  {
    name: 'list_orchestrator_tasks',
    description: 'Liệt kê task trong orchestrator (mặc định của project hiện tại). Trạng thái: inbox, planning, executing, review, done.',
    inputSchema: { type: 'object', properties: { cwd: { type: 'string' }, status: { type: 'string' }, all_projects: { type: 'boolean', default: false } } },
  },
];

// ---------- HTTP tới backend ----------
async function api(method, p, body) {
  const r = await fetch(baseUrl() + p, { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
  return j;
}

let starting = null;
async function ensureBackend() {
  try { await api('GET', '/api/alerts'); return; } catch { /* chưa chạy */ }
  if (!starting) {
    starting = (async () => {
      const child = spawn(process.execPath, [path.join(APP_DIR, 'server', 'index.mjs')], { cwd: APP_DIR, detached: true, stdio: 'ignore', windowsHide: true });
      child.unref();
      for (let i = 0; i < 40; i++) {
        await new Promise((r) => setTimeout(r, 250));
        try { await api('GET', '/api/alerts'); return; } catch { /* chờ */ }
      }
      throw new Error(`Không khởi động được backend orchestrator ở ${baseUrl()}`);
    })().finally(() => { starting = null; });
  }
  return starting;
}

async function waitTask(id, seconds) {
  const until = Date.now() + seconds * 1000;
  for (;;) {
    const { task } = await api('GET', `/api/tasks/${id}`);
    if (!task.busy || Date.now() > until) return task;
    await new Promise((r) => setTimeout(r, 2000));
  }
}

function formatTask(t, includeDiff = true) {
  const d = t.finalDiff || t.agyDiff;
  const checks = t.reviewReport?.checks;
  const lines = [
    `taskId: ${t.id}`,
    `status: ${t.status}${t.busy ? ' (STILL RUNNING — gọi get_orchestrator_task với wait_seconds để chờ tiếp)' : ''}`,
    `exitCode: ${t.exitCode}`,
    t.lastError ? `lastError: ${t.lastError}` : null,
    `mode: ${t.mode} · round: ${t.round}`,
    t.branch ? `branch: ${t.branch}` : null,
    t.worktreePath ? `worktreePath: ${t.worktreePath}` : null,
    t.baseRef ? `baseRef: ${t.baseRef}` : null,
    `dashboard: ${baseUrl()}/#task=${t.id}`,
    '', '## agy summary', (t.summary || '(trống)').slice(-6000),
  ];
  if (checks) {
    lines.push('', `## Checks (${checks.allPassed ? 'ALL PASS' : 'CÓ LỖI'})`);
    for (const c of checks.results) lines.push(`- ${c.ok ? 'PASS' : 'FAIL'} ${c.name}: \`${c.cmd}\`${c.ok ? '' : '\n```\n' + c.tail.slice(-1500) + '\n```'}`);
    if (!checks.results.length) lines.push('- (không phát hiện lệnh typecheck/lint/test — hãy tự kiểm tra)');
  }
  if (d && includeDiff) {
    lines.push('', '## Files', ...d.files.map((f) => `${f.status}\t${f.path}`));
    lines.push('', '## gitDiff', '```diff', d.diff.length > MAX_DIFF ? d.diff.slice(0, MAX_DIFF) + `\n... [cắt bớt — xem đầy đủ: git -C "${t.worktreePath}" diff ${t.baseRef}]` : d.diff, '```');
  }
  if (t.status === 'review' && !t.busy && t.mode === 'worktree-write') {
    lines.push('', 'NEXT (Review Gate bắt buộc): đọc diff ở trên, chạy test/typecheck trong worktreePath, tự sửa lỗi nhỏ trực tiếp trong worktreePath, rồi gọi review_and_merge_agy_task (approve_merge | request_rework | abort).');
  }
  return lines.filter((x) => x != null).join('\n');
}

async function callTool(name, a = {}) {
  await ensureBackend();
  const defCwd = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  switch (name) {
    case 'delegate_to_agy': {
      const t = await api('POST', '/api/tasks', { prompt: a.task, brief: a.task, cwd: a.cwd || defCwd, mode: a.mode || 'worktree-write', model: a.model, context: a.context, pipeline: 'agy', source: 'ide' });
      return formatTask(await waitTask(t.id, a.wait_seconds ?? DEFAULT_WAIT));
    }
    case 'get_orchestrator_task':
      return formatTask(await waitTask(a.taskId, a.wait_seconds ?? 0), a.include_diff !== false);
    case 'review_and_merge_agy_task': {
      const action = { approve_merge: 'approve_merge', request_rework: 'rework', abort: 'abort' }[a.action];
      if (!action) throw new Error('action phải là approve_merge | request_rework | abort');
      await api('POST', `/api/tasks/${a.taskId}/actions`, { action, notes: a.reviewNotes ? `[Claude IDE] ${a.reviewNotes}` : '' });
      const t = action === 'rework' ? await waitTask(a.taskId, a.wait_seconds ?? DEFAULT_WAIT) : (await api('GET', `/api/tasks/${a.taskId}`)).task;
      return formatTask(t, action === 'rework');
    }
    case 'list_orchestrator_tasks': {
      const q = new URLSearchParams();
      if (!a.all_projects) q.set('cwd', a.cwd || defCwd);
      if (a.status) q.set('status', a.status);
      const list = await api('GET', `/api/tasks?${q}`);
      if (!list.length) return 'Không có task nào.';
      return list.slice(0, 50).map((t) => `${t.id} | ${t.status}${t.busy ? '*' : ''} | ${t.project} | ${t.source} | ${t.title}`).join('\n') + '\n(* = đang chạy)';
    }
    default: throw new Error(`Tool không tồn tại: ${name}`);
  }
}

// ---------- JSON-RPC stdio ----------
const out = (msg) => process.stdout.write(JSON.stringify(msg) + '\n');
const rl = readline.createInterface({ input: process.stdin });
rl.on('line', async (line) => {
  if (!line.trim()) return;
  let msg;
  try { msg = JSON.parse(line); } catch { return out({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }); }
  const { id, method, params } = msg;
  if (id === undefined) return; // notification
  try {
    if (method === 'initialize') {
      return out({ jsonrpc: '2.0', id, result: { protocolVersion: params?.protocolVersion || '2025-06-18', capabilities: { tools: {} }, serverInfo: SERVER_INFO } });
    }
    if (method === 'ping') return out({ jsonrpc: '2.0', id, result: {} });
    if (method === 'tools/list') return out({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
    if (method === 'tools/call') {
      try {
        const text = await callTool(params.name, params.arguments || {});
        return out({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text }] } });
      } catch (e) {
        return out({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: `Lỗi: ${e.message}` }], isError: true } });
      }
    }
    if (method === 'resources/list') return out({ jsonrpc: '2.0', id, result: { resources: [] } });
    if (method === 'prompts/list') return out({ jsonrpc: '2.0', id, result: { prompts: [] } });
    out({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } });
  } catch (e) {
    out({ jsonrpc: '2.0', id, error: { code: -32603, message: e.message } });
  }
});

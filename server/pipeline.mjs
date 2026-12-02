// Điều phối: Claude Plan → agy Execute → Checks → Claude Review & Edit → (người/Claude IDE) Approve & Merge.
import fs from 'node:fs';
import path from 'node:path';
import { config, DATA_DIR } from './config.mjs';
import { getTask, updateTask, addEvent, createTask } from './store.mjs';
import { runAgent, stopAgent, isRunning } from './runner.mjs';
import { git, isRepo, repoRoot, createWorktree, worktreeDiff, commitAll, mergeBranch, removeWorktree, copyBack, stashCount } from './git.mjs';
import { runChecks } from './checks.mjs';

const MAX_AUTO_REWORK = 2;
const BRIEF_DIR = path.join(DATA_DIR, 'briefs');
const MAX_ARG_PROMPT = 20000; // giới hạn dòng lệnh Windows ~32k ký tự

const log = (t, msg, agent = 'orchestrator') => addEvent(t.id, agent, 'info', msg);

/** Tạo task mới và (tuỳ chọn) chạy ngay. */
export function submitTask(input, { autostart = true } = {}) {
  const cwd = path.resolve(input.cwd || process.cwd());
  if (!fs.existsSync(cwd)) throw new Error(`Thư mục không tồn tại: ${cwd}`);
  const t = createTask({
    prompt: input.prompt || input.task || '',
    brief: input.brief || '',
    context: input.context || '',
    cwd,
    project: input.project || path.basename(cwd),
    mode: input.mode === 'read-only' ? 'read-only' : 'worktree-write',
    pipeline: ['auto', 'agy', 'claude'].includes(input.pipeline) ? input.pipeline : 'agy',
    source: input.source || 'web',
    model: input.model || null,
    title: input.title,
    flags: input.flags || {},
  });
  addEvent(t.id, 'orchestrator', 'info', `Task tạo từ ${t.source} · pipeline=${t.pipeline} · mode=${t.mode}`);
  if (autostart) startPipeline(t.id);
  return t;
}

export function startPipeline(id) {
  const t = updateTask(id, { busy: true, lastError: null });
  const job = t.pipeline === 'auto' ? autoPipeline(id)
    : t.pipeline === 'claude' ? execute(id, 'claude').then(() => finishExecution(id))
      : execute(id, 'agy').then(() => finishExecution(id));
  return guard(id, job);
}

// busy = cả chuỗi job đang chạy (khác running = 1 agent đang chạy)
function guard(id, promise) {
  return promise.catch((e) => {
    addEvent(id, 'orchestrator', 'error', { message: e.message });
    updateTask(id, { running: false, activeAgent: null, lastError: e.message });
  }).finally(() => updateTask(id, { busy: false }));
}

async function autoPipeline(id) {
  await plan(id);
  if (!getTask(id).brief) throw new Error('Claude không tạo được brief');
  await execute(id, 'agy');
  await reviewLoop(id);
}

// ---------- Pha 1: Claude Plan ----------
async function plan(id) {
  let t = updateTask(id, { status: 'planning', running: true, activeAgent: 'claude' });
  log(t, 'Claude đang lập kế hoạch và viết brief cho agy');
  const prompt = [
    'Bạn là PLANNER. Đọc codebase ở thư mục hiện tại (chỉ đọc, không sửa).',
    'Viết một BRIEF tự đủ (self-contained) để giao cho một agent khác (Antigravity/Gemini) thực thi yêu cầu bên dưới.',
    'Brief phải có: Mục tiêu, Bối cảnh & file liên quan (đường dẫn cụ thể), Các bước thực hiện, Ràng buộc (không làm gì), Tiêu chí hoàn thành (lệnh test/typecheck cần pass).',
    'CHỈ in ra nội dung brief dạng markdown, không thêm lời dẫn.',
    '', '### Yêu cầu của người dùng', t.prompt,
    t.context ? `\n### Ngữ cảnh thêm\n${t.context}` : '',
  ].join('\n');
  const r = await runAgent(id, 'claude', { prompt, cwd: t.cwd, model: null, mode: 'read-only' });
  if (r.spawnError) throw new Error(r.spawnError);
  if (r.stopped) throw new Error('Đã dừng ở pha Planning');
  if (r.exitCode !== 0) throw new Error(`Claude planning lỗi (exit ${r.exitCode})`);
  updateTask(id, { brief: r.summary.trim(), running: false, activeAgent: null });
}

// ---------- Pha 2: Execute (agy hoặc claude) ----------
export async function execute(id, agent, extraNotes = '') {
  let t = getTask(id);
  const write = t.mode === 'worktree-write';
  let execDir = t.cwd;

  if (write) {
    if (!(await isRepo(t.cwd))) throw new Error('Chế độ worktree-write cần git repo. Hãy `git init` và commit trước (hoặc chọn read-only).');
    if (!t.worktreePath || !fs.existsSync(t.worktreePath)) {
      const wt = await createWorktree(t.cwd, t.id, t.project);
      t = updateTask(id, { worktreePath: wt.worktreePath, execDir: wt.execDir, branch: wt.branch, baseRef: wt.baseRef, baseBranch: wt.baseBranch, repoRoot: wt.repoRoot });
      log(t, `Tạo worktree ${wt.worktreePath} (branch ${wt.branch}, base ${wt.baseRef.slice(0, 8)})`);
    }
    execDir = t.execDir || t.worktreePath;
  }

  const round = t.round + 1;
  t = updateTask(id, { status: 'executing', running: true, activeAgent: agent, round, lastError: null });
  let prompt = buildExecPrompt(t, agent, extraNotes, execDir);
  if (prompt.length > MAX_ARG_PROMPT) {
    fs.mkdirSync(BRIEF_DIR, { recursive: true });
    const f = path.join(BRIEF_DIR, `${id}-r${round}.md`);
    fs.writeFileSync(f, prompt);
    prompt = `Đọc file brief sau và thực hiện ĐẦY ĐỦ mọi yêu cầu trong đó: ${f}`;
  }
  const snap = !write && (await isRepo(execDir)) ? await statusSnapshot(execDir) : null;
  const r = await runAgent(id, agent, { prompt, cwd: execDir, model: t.model, mode: t.mode });
  if (snap != null && (await statusSnapshot(execDir)) !== snap) {
    addEvent(id, 'orchestrator', 'error', { message: '⚠ Chế độ read-only nhưng agent ĐÃ SỬA file trong repo chính! Kiểm tra `git status` ngay.' });
    updateTask(id, { flags: { ...getTask(id).flags, readOnlyViolation: true } });
  }
  updateTask(id, { exitCode: r.exitCode, summary: r.summary.slice(-8000), running: false, activeAgent: null });
  if (r.spawnError) throw new Error(r.spawnError);
  if (r.exitCode !== 0 && !r.stopped && !r.summary.trim()) throw new Error(`${agent} thoát với exit ${r.exitCode} và không có output — xem tab Live Logs (stderr).`);
  if (r.stopped) { updateTask(id, { lastError: 'Đã dừng thủ công' }); throw new Error('Đã dừng thủ công'); }
  if (write) {
    const d = await worktreeDiff(t.worktreePath, t.baseRef);
    const patch = { finalDiff: d };
    if (agent === 'agy') patch.agyDiff = d;
    updateTask(id, patch);
    log(t, `${agent} xong (exit ${r.exitCode}) · ${d.files.length} file thay đổi`);
  } else {
    log(t, `${agent} xong (exit ${r.exitCode}) · chế độ chỉ đọc`);
  }
  return r;
}

async function statusSnapshot(dir) {
  const r = await git(dir, ['status', '--porcelain', '-uall']);
  const d = await git(dir, ['diff', 'HEAD']);
  return r.stdout + '\n' + d.stdout;
}

function buildExecPrompt(t, agent, extraNotes, execDir) {
  const body = t.brief || t.prompt;
  const parts = [];
  if (t.mode === 'worktree-write') {
    parts.push(`Bạn đang làm việc trong một git worktree CÔ LẬP tại: ${execDir}`,
      'Quy tắc: chỉ sửa file trong thư mục này; KHÔNG push, KHÔNG đổi branch, KHÔNG xoá lịch sử git. Có thể để thay đổi ở trạng thái chưa commit.');
  } else {
    parts.push('Chế độ CHỈ ĐỌC: không sửa bất kỳ file nào. Chỉ phân tích/nghiên cứu và báo cáo.');
  }
  parts.push('', '## Nhiệm vụ', body);
  if (t.context && !t.brief) parts.push('', '## Ngữ cảnh', t.context);
  if (extraNotes) parts.push('', '## Phản hồi từ reviewer (BẮT BUỘC xử lý hết)', extraNotes);
  parts.push('', 'Khi xong: in ra tóm tắt ngắn gọn những gì đã thay đổi (file nào, vì sao) và những gì CHƯA làm được.');
  return parts.join('\n');
}

/** Sau execute: chạy checks và chuyển sang cột Review. */
async function finishExecution(id) {
  const t = getTask(id);
  if (t.mode === 'worktree-write' && t.worktreePath) {
    const checks = await runChecks(t.execDir || t.worktreePath, t.worktreePath, (m) => log(t, m, 'checks'));
    updateTask(id, { reviewReport: { ...(t.reviewReport || {}), checks } });
  }
  const now = getTask(id);
  const readOnlyOk = now.mode === 'read-only' && now.exitCode === 0 && (now.summary || '').trim();
  updateTask(id, { status: readOnlyOk ? 'done' : 'review', running: false, activeAgent: null });
}

// ---------- Pha 3: Claude Review & Edit ----------
export async function claudeReview(id, humanNotes = '') {
  let t = getTask(id);
  if (!t.worktreePath) {
    // Task read-only: Claude chỉ nhận xét
    t = updateTask(id, { status: 'review', running: true, activeAgent: 'claude' });
    const r = await runAgent(id, 'claude', { prompt: `Đánh giá kết quả sau của agent khác cho yêu cầu: ${t.prompt}\n\n---\n${t.summary}`, cwd: t.cwd, mode: 'read-only' });
    updateTask(id, { running: false, activeAgent: null, reviewReport: { ...(t.reviewReport || {}), claude: { verdict: 'n/a', notes: r.summary } } });
    return { verdict: 'n/a' };
  }
  const execDir = t.execDir || t.worktreePath;
  const before = await runChecks(execDir, t.worktreePath, (m) => log(t, m, 'checks'));
  t = updateTask(id, { status: 'review', running: true, activeAgent: 'claude', reviewReport: { ...(t.reviewReport || {}), checks: before } });
  const failing = before.results.filter((x) => !x.ok).map((x) => `- ${x.name} (\`${x.cmd}\`) FAIL:\n${x.tail.slice(-1500)}`).join('\n');
  const prompt = [
    'Bạn là REVIEWER nghiêm khắc. Một agent khác (Antigravity/Gemini) vừa làm task dưới đây trong worktree này.',
    `1. Chạy \`git diff ${t.baseRef}\` (kể cả file chưa commit) và đọc kỹ toàn bộ thay đổi.`,
    '2. Chạy typecheck/lint/test của project.',
    '3. Lỗi nhỏ (typo, import, type, test hỏng do thay đổi) → TỰ SỬA TRỰC TIẾP. Sai kiến trúc / thiếu phần lớn yêu cầu → KHÔNG tự viết lại, hãy yêu cầu rework.',
    '4. Không commit, không push, không đổi branch.',
    'Dòng CUỐI CÙNG của câu trả lời phải đúng định dạng (1 dòng JSON):',
    'REVIEW_JSON: {"verdict":"approve"|"rework","notes":"<nhận xét + việc agy cần làm lại nếu rework>","fixed":["<những gì bạn đã tự sửa>"]}',
    '', '## Yêu cầu gốc', t.prompt,
    t.brief ? `\n## Brief đã giao cho agy\n${t.brief}` : '',
    `\n## Tóm tắt agy tự báo\n${(t.summary || '').slice(-3000)}`,
    failing ? `\n## Checks đang FAIL\n${failing}` : '\n## Checks: tất cả đang PASS (hoặc không có).',
    humanNotes ? `\n## Ghi chú của người dùng\n${humanNotes}` : '',
  ].join('\n');
  const r = await runAgent(id, 'claude', { prompt, cwd: execDir, model: null, mode: 'worktree-write' });
  if (r.spawnError) throw new Error(r.spawnError);
  if (r.stopped) throw new Error('Đã dừng ở pha Review');
  const verdict = parseReview(r.summary);
  const d = await worktreeDiff(t.worktreePath, t.baseRef);
  const after = await runChecks(execDir, t.worktreePath, (m) => log(t, m, 'checks'));
  t = getTask(id);
  updateTask(id, {
    finalDiff: d, running: false, activeAgent: null,
    reviewReport: { ...(t.reviewReport || {}), checks: after, checksBeforeReview: before, claude: { ...verdict, raw: r.summary.slice(-6000), at: new Date().toISOString() } },
    reviewNotes: [...t.reviewNotes, { by: 'claude', at: new Date().toISOString(), verdict: verdict.verdict, notes: verdict.notes }],
  });
  log(t, `Claude review: ${verdict.verdict} · checks ${after.allPassed ? 'PASS' : 'FAIL'}`, 'claude');
  return verdict;
}

export function parseReview(text = '') {
  const m = text.match(/REVIEW_JSON:\s*(\{[\s\S]*\})\s*$/m) || text.match(/REVIEW_JSON:\s*(\{.*\})/);
  if (m) { try { const j = JSON.parse(m[1]); return { verdict: j.verdict === 'approve' ? 'approve' : 'rework', notes: j.notes || '', fixed: j.fixed || [] }; } catch { /* rơi xuống */ } }
  return { verdict: 'unknown', notes: text.slice(-2000), fixed: [] };
}

async function reviewLoop(id) {
  for (let i = 0; i <= MAX_AUTO_REWORK; i++) {
    const v = await claudeReview(id);
    if (v.verdict !== 'rework' || i === MAX_AUTO_REWORK) break;
    log(getTask(id), `Claude yêu cầu rework (vòng ${i + 1}/${MAX_AUTO_REWORK})`);
    await execute(id, 'agy', v.notes);
  }
  const fin = getTask(id);
  if (fin.mode === 'read-only' && fin.exitCode === 0) { updateTask(id, { status: 'done', running: false, activeAgent: null }); return; }
  updateTask(id, { status: 'review', running: false, activeAgent: null });
  log(fin, 'Chờ bạn quyết định: Chấp nhận & gộp / Làm lại / Nhờ Claude sửa / Bỏ');
}

// ---------- Actions (Web UI + MCP) ----------
export async function performAction(id, action, { notes = '', wait = false, deleteBranch = true } = {}) {
  const t = getTask(id);
  if (!t) throw new Error(`Không tìm thấy task ${id}`);
  if (action === 'stop') return { stopped: stopAgent(id) };
  if (t.busy || t.running || isRunning(id)) throw new Error('Task đang chạy. Hãy Stop trước.');
  if (['handoff', 'resume_with_agy', 'rework', 'claude_fix'].includes(action)) updateTask(id, { busy: true, lastError: null });
  if (notes) updateTask(id, { reviewNotes: [...t.reviewNotes, { by: 'reviewer', at: new Date().toISOString(), notes }] });

  let job;
  switch (action) {
    case 'start':
      job = startPipeline(id); break;
    case 'handoff': // Force Handoff to agy
    case 'resume_with_agy':
      job = guard(id, execute(id, 'agy', notes).then(() => finishExecution(id))); break;
    case 'rework':  // Send Back for Rework (agy làm lại trên cùng worktree)
      job = guard(id, execute(id, 'agy', notes || 'Reviewer yêu cầu làm lại, xem các ghi chú review trước đó.').then(() => finishExecution(id))); break;
    case 'claude_fix': // Let Claude Fix
      job = guard(id, claudeReview(id, notes).then(() => updateTask(id, { status: 'review' }))); break;
    case 'approve_merge':
      return approveMerge(id, notes, deleteBranch);
    case 'abort':
      if (t.worktreePath) await removeWorktree(t.repoRoot || t.cwd, t.worktreePath, t.branch);
      return updateTask(id, { status: 'done', flags: { ...t.flags, aborted: true }, worktreePath: null });
    case 'approve_no_merge': // read-only task hoặc chấp nhận kết quả không cần merge
      return updateTask(id, { status: 'done', flags: { ...t.flags, approved: true } });
    default:
      throw new Error(`Action không hợp lệ: ${action}`);
  }
  if (wait) await job;
  return getTask(id);
}

async function approveMerge(id, notes, deleteBranch) {
  const t = getTask(id);
  if (t.mode !== 'worktree-write' || !t.worktreePath) return updateTask(id, { status: 'done', flags: { ...t.flags, approved: true } });
  const root = t.repoRoot || (await repoRoot(t.cwd));
  const committed = await commitAll(t.worktreePath, `agy(${t.id}): ${t.title}\n\nReviewed-by: Claude Code\n${notes || ''}`.trim());
  addEvent(id, 'orchestrator', 'info', committed ? 'Đã commit thay đổi trong worktree' : 'Không có thay đổi mới để commit');
  const stashBefore = await stashCount(root);
  const out = await mergeBranch(root, t.branch, `Merge ${t.branch}: ${t.title}`);
  addEvent(id, 'orchestrator', 'info', `Merge OK:\n${out}`);
  // File không nằm trong git (video/audio/asset mới…) → chép về repo chính trước khi dọn worktree
  const copied = copyBack(root, t.worktreePath);
  if (copied.length) addEvent(id, 'orchestrator', 'info', `Đã chép về project (copyBack):\n${copied.map((c) => '  ' + c).join('\n')}`);
  await removeWorktree(root, t.worktreePath, t.branch, { deleteBranch });
  const stashAfter = await stashCount(root);
  if (stashAfter > 0) {
    addEvent(id, 'orchestrator', 'error', { message: `⚠ Repo ${path.basename(root)} đang có ${stashAfter} mục git stash${stashAfter > stashBefore ? ' (vừa tạo khi trả lại thay đổi dở bị xung đột)' : ''}. Code cất trong stash KHÔNG được dùng — kiểm tra bằng \`git stash list\` rồi \`git stash pop\`.` });
  }
  return updateTask(id, { status: 'done', flags: { ...t.flags, merged: true, ...(copied.length ? { copiedBack: copied } : {}), ...(stashAfter ? { stashWarning: stashAfter } : {}) }, worktreePath: null });
}

/** Chờ task rời trạng thái chạy (dùng cho MCP delegate_to_agy). */
export function waitForIdle(id, timeoutMs) {
  return new Promise((resolve) => {
    const start = Date.now();
    const tick = () => {
      const t = getTask(id);
      if (!t || !t.busy) return resolve({ t, timedOut: false });
      if (Date.now() - start > timeoutMs) return resolve({ t, timedOut: true });
      setTimeout(tick, 1000);
    };
    tick();
  });
}

// Kiểm tra sức khoẻ: CLI claude/agy/git, cờ stream-json của agy, MCP đã đăng ký chưa, worktrees.
import fs from 'node:fs';
import path from 'node:path';
import { config, saveConfigPatch, CONFIG_FILE } from './config.mjs';
import { run, listWorktrees, removeWorktree } from './git.mjs';
import { resolveBin } from './runner.mjs';
import { scanProjects } from './projects.mjs';
import { listTasks, updateTask, samePath } from './store.mjs';

async function cli(cmdArr, args, timeoutMs = 15000) {
  const [c, ...fixed] = cmdArr;
  const bin = resolveBin(c);
  const shell = process.platform === 'win32' && /\.(cmd|bat)$/i.test(bin);
  const r = await run(shell ? `"${bin}"` : bin, [...fixed, ...args], { timeoutMs, shell });
  return { ok: r.code === 0, bin, out: (r.stdout || r.stderr).trim() };
}

export async function health({ deep = false } = {}) {
  const [node, gitV, claude, agy] = await Promise.all([
    Promise.resolve({ ok: true, out: process.version }),
    cli(['git'], ['--version']),
    cli(config.claude.command, ['--version']),
    cli(config.agy.command, ['--version']),
  ]);
  const agyHelp = agy.ok ? await cli(config.agy.command, ['--help']) : { ok: false, out: '' };
  const h = agyHelp.out;
  const agyFlags = {
    outputFormat: /--output-format/.test(h),
    streamJson: /stream-json/.test(h),
    print: /(^|\s)-p[,\s]|--print/.test(h),
    model: /--model/.test(h),
    skipPermissions: /--dangerously-skip-permissions|--yolo/.test(h),
  };
  let mcp = { checked: false };
  if (deep && claude.ok) {
    const l = await cli(config.claude.command, ['mcp', 'list'], 60000);
    mcp = { checked: true, registered: /claude-agy-orchestrator/.test(l.out), out: l.out.slice(0, 3000) };
  }
  return { node, git: gitV, claude, agy, agyFlags, agyHelp: h.slice(0, 6000), mcp, config: { file: CONFIG_FILE, agy: config.agy, claude: config.claude, projectsRoot: config.projectsRoot, worktreesDir: config.worktreesDir } };
}

/** Điều chỉnh args agy theo những cờ thật sự có (gọi từ doctor / nút trên UI). */
export async function autoTuneAgy() {
  const hh = await health();
  if (!hh.agy.ok) throw new Error('Không chạy được agy --version. Kiểm tra cài đặt/PATH.');
  const f = hh.agyFlags;
  const args = ['-p', '{prompt}'];
  if (f.outputFormat && f.streamJson) args.push('--output-format', 'stream-json');
  const patch = { agy: { args, modelArgs: f.model ? ['--model', '{model}'] : [], writeArgs: f.skipPermissions ? [/--yolo/.test(hh.agyHelp) && !/--dangerously-skip-permissions/.test(hh.agyHelp) ? '--yolo' : '--dangerously-skip-permissions'] : [] } };
  saveConfigPatch(patch);
  Object.assign(config.agy, patch.agy);
  return { flags: f, applied: patch.agy };
}

export async function worktreeReport() {
  const { projects } = scanProjects();
  const tasks = listTasks();
  const out = [];
  for (const p of projects.filter((x) => x.git)) {
    const wts = (await listWorktrees(p.path)).slice(1); // bỏ worktree chính
    for (const w of wts) {
      const task = tasks.find((t) => t.worktreePath && samePath(t.worktreePath, w.path));
      out.push({ project: p.name, repo: p.path, ...w, managed: w.path && samePath(path.dirname(path.dirname(w.path)), config.worktreesDir), taskId: task?.id || null, taskStatus: task?.status || null, exists: !!w.path && fs.existsSync(w.path) });
    }
  }
  return out;
}

export async function cleanupWorktree(repo, wtPath, branch) {
  const task = listTasks().find((t) => t.worktreePath && samePath(t.worktreePath, wtPath));
  if (task?.busy) throw new Error(`Worktree đang được task ${task.id} sử dụng`);
  await removeWorktree(repo, wtPath, branch?.startsWith('agy/') ? branch : null, { deleteBranch: !!branch?.startsWith('agy/') });
  if (task) updateTask(task.id, { worktreePath: null, flags: { ...task.flags, worktreeRemoved: true } });
  return { ok: true };
}

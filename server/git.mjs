// Tiện ích git: worktree cô lập, diff, commit, merge, dọn dẹp.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { config } from './config.mjs';

export function run(cmd, args, { cwd, timeoutMs = 120000, shell = false, input } = {}) {
  return new Promise((resolve) => {
    let stdout = '', stderr = '';
    let child;
    try {
      child = spawn(cmd, args, { cwd, shell, windowsHide: true, env: process.env });
    } catch (e) { return resolve({ code: -1, stdout: '', stderr: String(e) }); }
    const timer = setTimeout(() => { stderr += `\n[timeout ${timeoutMs}ms]`; child.kill(); }, timeoutMs);
    child.stdout.on('data', (d) => { stdout += d; });
    child.stderr.on('data', (d) => { stderr += d; });
    child.on('error', (e) => { stderr += String(e); });
    child.on('close', (code) => { clearTimeout(timer); resolve({ code: code ?? -1, stdout, stderr }); });
    if (input != null) child.stdin.end(input); else child.stdin.end();
  });
}

export const git = (cwd, args, opts = {}) => run('git', args, { cwd, ...opts });

async function gitOk(cwd, args) {
  const r = await git(cwd, args);
  if (r.code !== 0) throw new Error(`git ${args.join(' ')} thất bại: ${(r.stderr || r.stdout).trim()}`);
  return r.stdout.trim();
}

export async function isRepo(cwd) {
  const r = await git(cwd, ['rev-parse', '--is-inside-work-tree']);
  return r.code === 0 && r.stdout.trim() === 'true';
}

export async function repoRoot(cwd) { return gitOk(cwd, ['rev-parse', '--show-toplevel']); }

export async function currentBranch(cwd) {
  const r = await git(cwd, ['rev-parse', '--abbrev-ref', 'HEAD']);
  return r.code === 0 ? r.stdout.trim() : null;
}

/** Tạo worktree + branch agy/<taskId> từ HEAD hiện tại của repo chính. */
export async function createWorktree(cwd, taskId, projectName) {
  const root = await repoRoot(cwd);
  const baseRef = await gitOk(root, ['rev-parse', 'HEAD']);
  const baseBranch = await currentBranch(root);
  const branch = `agy/${taskId}`;
  const wt = path.join(config.worktreesDir, safeName(projectName || path.basename(root)), taskId);
  fs.mkdirSync(path.dirname(wt), { recursive: true });
  await gitOk(root, ['worktree', 'add', '-b', branch, wt, baseRef]);
  // Nếu thư mục con (cwd) nằm sâu trong repo thì agy chạy đúng thư mục con đó trong worktree
  const rel = path.relative(root, path.resolve(cwd));
  const execDir = rel && !rel.startsWith('..') ? path.join(wt, rel) : wt;
  await prepareWorktree(root, wt);
  return { worktreePath: wt, execDir, branch, baseRef, baseBranch, repoRoot: root };
}

/** Link node_modules (junction trên Windows) + chạy lệnh setup trong .agy-orchestrator.json nếu có. */
async function prepareWorktree(root, wt) {
  const pc = readProjectConfig(root);
  if (pc.linkNodeModules !== false) {
    const src = path.join(root, 'node_modules');
    const dst = path.join(wt, 'node_modules');
    if (fs.existsSync(src) && !fs.existsSync(dst)) {
      try {
        fs.symlinkSync(src, dst, process.platform === 'win32' ? 'junction' : 'dir');
        // Symlink không khớp pattern "node_modules/" → loại trừ tường minh để không bị git add
        const common = (await git(root, ['rev-parse', '--git-common-dir'])).stdout.trim();
        const excl = path.resolve(root, common, 'info', 'exclude');
        fs.mkdirSync(path.dirname(excl), { recursive: true });
        const cur = fs.existsSync(excl) ? fs.readFileSync(excl, 'utf8') : '';
        if (!/^\/?node_modules$/m.test(cur)) fs.appendFileSync(excl, `${cur.endsWith('\n') || !cur ? '' : '\n'}/node_modules\n`);
      } catch { /* bỏ qua, không bắt buộc */ }
    }
  }
  if (pc.setup) await run(pc.setup, [], { cwd: wt, shell: true, timeoutMs: 600000 });
}

/** Stage toàn bộ thay đổi trong worktree và trả về diff so với baseRef. */
export async function worktreeDiff(wt, baseRef, maxChars = 400000) {
  await git(wt, ['add', '-A']);
  const stat = (await git(wt, ['diff', '--cached', '--stat', baseRef])).stdout;
  const files = (await git(wt, ['diff', '--cached', '--name-status', baseRef])).stdout
    .trim().split('\n').filter(Boolean).map((l) => { const [s, ...p] = l.split('\t'); return { status: s, path: p.join(' → ') }; });
  let diff = (await git(wt, ['diff', '--cached', baseRef])).stdout;
  const truncated = diff.length > maxChars;
  if (truncated) diff = diff.slice(0, maxChars) + '\n... [diff bị cắt bớt]';
  return { stat, files, diff, truncated };
}

export async function commitAll(wt, message) {
  await git(wt, ['add', '-A']);
  const staged = await git(wt, ['diff', '--cached', '--quiet']);
  if (staged.code === 0) return false;
  await gitOk(wt, ['-c', 'user.name=agy-orchestrator', '-c', 'user.email=agy@localhost', 'commit', '-m', message, '--no-verify']);
  return true;
}

/** Merge branch worktree vào branch hiện tại của repo chính. Lỗi → tự abort. */
export async function mergeBranch(root, branch, message) {
  const dirty = (await git(root, ['status', '--porcelain', '--untracked-files=no'])).stdout.trim();
  if (dirty) throw new Error('Repo chính đang có thay đổi chưa commit. Hãy commit/stash trước khi merge.\n' + dirty);
  // Máy chưa cấu hình git identity → dùng identity dự phòng chỉ cho commit merge này
  const hasId = (await git(root, ['config', 'user.email'])).stdout.trim();
  const idArgs = hasId ? [] : ['-c', 'user.name=agy-orchestrator', '-c', 'user.email=agy@localhost'];
  const r = await git(root, [...idArgs, 'merge', '--no-ff', '-m', message, branch]);
  if (r.code !== 0) {
    await git(root, ['merge', '--abort']);
    throw new Error('Merge thất bại (đã abort): ' + (r.stdout + r.stderr).trim());
  }
  return r.stdout.trim();
}

export async function removeWorktree(root, wt, branch, { deleteBranch = true } = {}) {
  const out = [];
  if (wt && fs.existsSync(wt)) {
    // Gỡ junction node_modules trước để git không đụng vào node_modules thật
    const nm = path.join(wt, 'node_modules');
    try { if (fs.lstatSync(nm).isSymbolicLink()) fs.unlinkSync(nm); } catch { /* ok */ }
    out.push(await git(root, ['worktree', 'remove', '--force', wt]));
  }
  await git(root, ['worktree', 'prune']);
  if (deleteBranch && branch) out.push(await git(root, ['branch', '-D', branch]));
  return out;
}

export async function listWorktrees(root) {
  const r = await git(root, ['worktree', 'list', '--porcelain']);
  if (r.code !== 0) return [];
  return r.stdout.trim().split('\n\n').map((block) => {
    const o = {};
    for (const line of block.split('\n')) {
      const [k, ...v] = line.split(' ');
      o[k] = v.join(' ') || true;
    }
    return { path: o.worktree, head: o.HEAD, branch: (o.branch || '').replace('refs/heads/', ''), locked: !!o.locked, prunable: !!o.prunable };
  });
}

export function readProjectConfig(root) {
  try { return JSON.parse(fs.readFileSync(path.join(root, '.agy-orchestrator.json'), 'utf8')); } catch { return {}; }
}

export function safeName(s) { return String(s).replace(/[^\w.-]+/g, '_'); }

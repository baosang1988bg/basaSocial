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

/** Mở rộng pattern kiểu "projects/<dấu sao>/assets" (mỗi đoạn hỗ trợ dấu sao và ?, không hỗ trợ 2 dấu sao). Trả về đường dẫn tương đối dùng "/". */
export function expandGlob(base, pattern) {
  const segs = String(pattern).replace(/\\/g, '/').split('/').filter((x) => x && x !== '.');
  if (!segs.length || segs.includes('..')) return [];
  let cur = [''];
  for (const seg of segs) {
    const next = [];
    if (!/[*?]/.test(seg)) {
      for (const c of cur) { const r = c ? `${c}/${seg}` : seg; if (fs.existsSync(path.join(base, r))) next.push(r); }
    } else {
      const re = new RegExp('^' + seg.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$');
      for (const c of cur) {
        let ents = [];
        try { ents = fs.readdirSync(path.join(base, c), { withFileTypes: true }); } catch { continue; }
        for (const e of ents) if (re.test(e.name) && e.name !== '.git') next.push(c ? `${c}/${e.name}` : e.name);
      }
    }
    cur = next;
  }
  return cur.filter(Boolean);
}

async function addExcludes(root, lines) {
  if (!lines.length) return;
  const common = (await git(root, ['rev-parse', '--git-common-dir'])).stdout.trim();
  const excl = path.resolve(root, common, 'info', 'exclude');
  fs.mkdirSync(path.dirname(excl), { recursive: true });
  let cur = fs.existsSync(excl) ? fs.readFileSync(excl, 'utf8') : '';
  const have = new Set(cur.split(/\r?\n/).map((l) => l.trim()));
  const add = lines.filter((l) => !have.has(l));
  if (!add.length) return;
  if (cur && !cur.endsWith('\n')) cur += '\n';
  fs.writeFileSync(excl, cur + add.join('\n') + '\n');
}

/** Danh sách đường dẫn cần "mượn" từ repo chính vào worktree (node_modules, .venv, assets…). */
function linkPatterns(pc) {
  const pats = Array.isArray(pc.link) ? [...pc.link] : [];
  if (pc.linkNodeModules !== false) pats.unshift('node_modules');
  return pats;
}

/**
 * Chuẩn bị worktree:
 * - link: thư mục/file KHÔNG có trong git (node_modules, .venv, assets media, bgm…) được nối (junction/symlink)
 *   từ repo chính sang worktree để agent dùng được ngay. Các link này tự được loại khỏi git.
 * - exclude: thêm pattern vào .git/info/exclude (vd file media) để không bị commit nhầm.
 * - setup: lệnh chạy thêm trong worktree.
 */
async function prepareWorktree(root, wt) {
  const pc = readProjectConfig(root);
  const linked = [];
  for (const pat of linkPatterns(pc)) {
    for (const rel of expandGlob(root, pat)) {
      const src = path.join(root, rel);
      const dst = path.join(wt, rel);
      if (fs.existsSync(dst)) continue; // đã có trong git → giữ bản của worktree
      try {
        fs.mkdirSync(path.dirname(dst), { recursive: true });
        if (fs.statSync(src).isDirectory()) fs.symlinkSync(src, dst, process.platform === 'win32' ? 'junction' : 'dir');
        else { try { fs.linkSync(src, dst); } catch { fs.copyFileSync(src, dst); } }
        linked.push(rel);
      } catch { /* bỏ qua, không bắt buộc */ }
    }
  }
  const excludes = [...linked.map((r) => '/' + r), ...(Array.isArray(pc.exclude) ? pc.exclude : [])];
  try { await addExcludes(root, excludes); } catch { /* ok */ }
  if (pc.setup) await run(pc.setup, [], { cwd: wt, shell: true, timeoutMs: 600000 });
  return linked;
}

/** Gỡ các link đã tạo trong worktree (để git/xoá worktree không đụng vào dữ liệu thật). */
export function unlinkShared(root, wt) {
  const pc = readProjectConfig(root);
  for (const pat of linkPatterns(pc)) {
    for (const rel of expandGlob(wt, pat)) {
      const p = path.join(wt, rel);
      try { if (fs.lstatSync(p).isSymbolicLink()) fs.unlinkSync(p); } catch { /* ok */ }
    }
  }
}

/**
 * Chép file KHÔNG nằm trong git (video, audio, asset mới…) từ worktree về repo chính theo pattern "copyBack".
 * Bỏ qua các link (vốn là dữ liệu của repo chính). Trả về danh sách đã chép.
 */
export function copyBack(root, wt) {
  const pc = readProjectConfig(root);
  const pats = Array.isArray(pc.copyBack) ? pc.copyBack : [];
  const copied = [];
  for (const pat of pats) {
    for (const rel of expandGlob(wt, pat)) {
      const src = path.join(wt, rel);
      let st; try { st = fs.lstatSync(src); } catch { continue; }
      if (st.isSymbolicLink()) continue;
      const dst = path.join(root, rel);
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.cpSync(src, dst, { recursive: true, force: true, verbatimSymlinks: true, filter: (s) => { try { return !fs.lstatSync(s).isSymbolicLink(); } catch { return false; } } });
      copied.push(rel);
    }
  }
  return copied;
}

export async function stashCount(root) {
  const r = await git(root, ['stash', 'list']);
  return r.code === 0 ? r.stdout.trim().split('\n').filter(Boolean).length : 0;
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

const statusPaths = (out) => out.split('\n').filter(Boolean).map((l) => l.slice(3).split(' -> ').pop().replace(/^"|"$/g, ''));

/**
 * Merge branch worktree vào branch hiện tại của repo chính. Lỗi → tự abort.
 * Repo chính đang có thay đổi dở:
 *  - nếu KHÔNG đụng file mà branch sửa → merge kèm --autostash (git tự cất rồi trả lại thay đổi, không phải stash tay);
 *  - nếu trùng file → dừng và liệt kê file trùng để bạn tự quyết.
 */
export async function mergeBranch(root, branch, message) {
  const dirtyOut = (await git(root, ['-c', 'core.quotepath=false', 'status', '--porcelain', '--untracked-files=no'])).stdout;
  const dirty = statusPaths(dirtyOut);
  if (dirty.length) {
    const changed = new Set((await git(root, ['-c', 'core.quotepath=false', 'diff', '--name-only', `HEAD...${branch}`])).stdout.split('\n').filter(Boolean));
    const overlap = dirty.filter((f) => changed.has(f));
    if (overlap.length) throw new Error('Repo chính đang sửa dở đúng những file mà task này thay đổi — hãy commit hoặc bỏ thay đổi ở các file sau rồi merge lại:\n' + overlap.map((f) => '  ' + f).join('\n'));
  }
  // Máy chưa cấu hình git identity → dùng identity dự phòng chỉ cho commit merge này
  const hasId = (await git(root, ['config', 'user.email'])).stdout.trim();
  const idArgs = hasId ? [] : ['-c', 'user.name=agy-orchestrator', '-c', 'user.email=agy@localhost'];
  const r = await git(root, [...idArgs, 'merge', '--no-ff', ...(dirty.length ? ['--autostash'] : []), '-m', message, branch]);
  if (r.code !== 0) {
    await git(root, ['merge', '--abort']);
    const old = /unknown option.*autostash/i.test(r.stderr) ? '\n(git quá cũ, chưa hỗ trợ --autostash: hãy commit thay đổi dở rồi merge lại, hoặc cập nhật git ≥ 2.27)' : '';
    throw new Error('Merge thất bại (đã abort): ' + (r.stdout + r.stderr).trim() + old);
  }
  return (r.stdout + (/autostash/i.test(r.stderr) ? '\n' + r.stderr : '')).trim();
}

export async function removeWorktree(root, wt, branch, { deleteBranch = true } = {}) {
  const out = [];
  if (wt && fs.existsSync(wt)) {
    // Gỡ các link (node_modules, .venv, assets…) trước để git không đụng vào dữ liệu thật
    unlinkShared(root, wt);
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
